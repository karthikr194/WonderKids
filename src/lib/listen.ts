/**
 * Listen to the child once.
 * - In the browser: the Web Speech API. Chrome, Edge and Safari support it; Firefox does not.
 *   In Chrome the audio is sent to Google's servers to be turned into text, which is why a
 *   grown-up must allow it first.
 * - In the Android app: the phone's own speech recogniser, through a Capacitor plugin
 *   (an Android WebView has no Web Speech API).
 */
import { Capacitor } from '@capacitor/core';
import { SpeechRecognition as NativeSpeech } from '@capacitor-community/speech-recognition';

interface RecognitionAlternative { transcript: string; confidence: number }
interface RecognitionResultEvent { results: ArrayLike<ArrayLike<RecognitionAlternative> & { isFinal: boolean }> }
interface RecognitionErrorEvent { error: string }
interface Recognition {
  onaudiostart: (() => void) | null;
  lang: string;
  continuous: boolean;
  interimResults: boolean;
  maxAlternatives: number;
  onresult: ((e: RecognitionResultEvent) => void) | null;
  onerror: ((e: RecognitionErrorEvent) => void) | null;
  onend: (() => void) | null;
  start(): void;
  stop(): void;
  abort(): void;
}
type RecognitionCtor = new () => Recognition;

const ctor = (): RecognitionCtor | undefined => {
  if (typeof window === 'undefined') return undefined;
  const w = window as unknown as { SpeechRecognition?: RecognitionCtor; webkitSpeechRecognition?: RecognitionCtor };
  return w.SpeechRecognition ?? w.webkitSpeechRecognition;
};

const native = () => Capacitor.isNativePlatform();

export const canListen = () => native() || !!ctor();

export type ListenFailure = 'unsupported' | 'denied' | 'no-mic' | 'no-speech' | 'offline' | 'stopped' | 'error';

export type ListenOutcome =
  | { ok: true; alternatives: string[] }
  | { ok: false; reason: ListenFailure };

// ---------- grown-up permission ----------

const CONSENT_KEY = 'wonderkids:listen-consent';
export type ListenConsent = 'allowed' | 'declined' | undefined;

export function readListenConsent(): ListenConsent {
  try {
    const v = localStorage.getItem(CONSENT_KEY);
    return v === 'allowed' || v === 'declined' ? v : undefined;
  } catch { return undefined; }
}

export function writeListenConsent(v: Exclude<ListenConsent, undefined> | null) {
  try {
    if (v) localStorage.setItem(CONSENT_KEY, v);
    else localStorage.removeItem(CONSENT_KEY);
  } catch { /* fine – asks again next time */ }
}

// ---------- one listening turn ----------

let active: Recognition | null = null;
let finishActive: (() => void) | null = null;
let nativeActive = false;

/** Indian, British… speakers are understood much better by a recogniser for their own English. */
export function listenLang(): string {
  try {
    const own = [...(navigator.languages ?? []), navigator.language].filter(l => /^en-[A-Z]{2}$/i.test(l ?? ''))[0];
    const zone = Intl.DateTimeFormat().resolvedOptions().timeZone;
    if (zone === 'Asia/Kolkata' || zone === 'Asia/Calcutta') return 'en-IN';
    return own ?? 'en-US';
  } catch { return 'en-US'; }
}

/** The child has finished speaking: stop the microphone and judge what was heard so far. */
export function finishListening() {
  if (nativeActive) void NativeSpeech.stop().catch(() => undefined);
  else finishActive?.();
}

export function stopListening() {
  try { active?.abort(); } catch { /* already stopped */ }
  active = null;
  finishActive = null;
  if (nativeActive) { nativeActive = false; void NativeSpeech.stop().catch(() => undefined); }
}

/**
 * Find out what is wrong with the microphone, after the recogniser failed to open it.
 * This must not run before the recogniser: Safari only lets it start directly from a tap, and on
 * Android phones it fails while the microphone is still being let go by something else.
 */
async function warmUpMic(): Promise<ListenFailure | null> {
  const md = typeof navigator !== 'undefined' ? navigator.mediaDevices : undefined;
  if (!md?.getUserMedia) return null; // let the recogniser try on its own
  try {
    const stream = await md.getUserMedia({ audio: { echoCancellation: true, noiseSuppression: true } });
    stream.getTracks().forEach(t => t.stop()); // free it for the recogniser
    return null;
  } catch (e) {
    const name = (e as { name?: string }).name;
    if (name === 'NotAllowedError' || name === 'SecurityError') return 'denied';
    if (name === 'NotFoundError' || name === 'OverconstrainedError') return 'no-mic';
    if (name === 'NotReadableError' || name === 'AbortError') return 'no-mic'; // in use by another app, or a driver problem
    return null;
  }
}

/**
 * Android app: ask for the microphone now (shows the system prompt if it hasn't been answered).
 * 'blocked' means it was refused for good and only the phone's settings can allow it.
 */
export async function requestMicPermission(): Promise<'granted' | 'denied' | 'blocked'> {
  if (!native()) return 'granted'; // the browser asks on first listen
  try {
    let perm = (await NativeSpeech.checkPermissions()).speechRecognition;
    if (perm === 'granted') return 'granted';
    perm = (await NativeSpeech.requestPermissions()).speechRecognition;
    return perm === 'granted' ? 'granted' : perm === 'denied' ? 'blocked' : 'denied';
  } catch {
    return 'denied';
  }
}

async function listenNative(lang: string, maxMs: number): Promise<ListenOutcome> {
  try {
    const { available } = await NativeSpeech.available();
    if (!available) return { ok: false, reason: 'unsupported' };
    let perm = (await NativeSpeech.checkPermissions()).speechRecognition;
    if (perm !== 'granted') perm = (await NativeSpeech.requestPermissions()).speechRecognition;
    if (perm !== 'granted') return { ok: false, reason: 'denied' };
  } catch {
    return { ok: false, reason: 'error' };
  }
  stopListening();
  nativeActive = true;
  const timer = setTimeout(() => { if (nativeActive) void NativeSpeech.stop().catch(() => undefined); }, maxMs);
  try {
    const { matches } = await NativeSpeech.start({ language: lang, maxResults: 5, partialResults: false, popup: false });
    return matches?.length ? { ok: true, alternatives: matches } : { ok: false, reason: 'no-speech' };
  } catch (e) {
    if (!nativeActive) return { ok: false, reason: 'stopped' };
    const msg = String((e as { message?: string }).message ?? e).toLowerCase();
    const reason: ListenFailure =
      /permission/.test(msg) ? 'denied'
      : /network|server/.test(msg) ? 'offline'
      : /audio/.test(msg) ? 'no-mic'
      : /no match|no speech|timeout|didn't understand/.test(msg) ? 'no-speech'
      : 'error';
    return { ok: false, reason };
  } finally {
    clearTimeout(timer);
    nativeActive = false;
  }
}

export interface ListenOptions {
  lang?: string;
  /** How long to listen once the microphone is open. */
  maxMs?: number;
  /** Stop as soon as what was heard so far is right, instead of waiting for the recogniser to decide. */
  accept?: (alternatives: string[]) => boolean;
}

/** Listen once; resolves with every alternative the recogniser offers. Call it directly from a tap. */
export async function listenOnce({ lang = listenLang(), maxMs = 8000, accept }: ListenOptions = {}): Promise<ListenOutcome> {
  if (native()) return listenNative(lang, maxMs);
  const Ctor = ctor();
  if (!Ctor) return { ok: false, reason: 'unsupported' };
  stopListening();

  const first = await recognise(Ctor, lang, maxMs, accept);
  if (first.ok || (first.reason !== 'denied' && first.reason !== 'no-mic')) return first;
  const micProblem = await warmUpMic();
  // The microphone itself is fine (it was busy for a moment, or was allowed just now): one more go.
  return micProblem ? { ok: false, reason: micProblem } : recognise(Ctor, lang, maxMs, accept);
}

function recognise(Ctor: RecognitionCtor, lang: string, maxMs: number, accept?: ListenOptions['accept']): Promise<ListenOutcome> {
  return new Promise(resolve => {
    const rec = new Ctor();
    active = rec;
    rec.lang = lang;
    rec.continuous = false;
    rec.interimResults = true; // short words often never get a "final" result
    rec.maxAlternatives = 5;

    /** Everything heard so far, latest guess first. */
    let heard: string[] = [];
    let settled = false;
    let timer: ReturnType<typeof setTimeout> | undefined;
    const done = (o: ListenOutcome) => {
      if (settled) return;
      settled = true;
      clearTimeout(timer);
      if (active === rec) { active = null; finishActive = null; }
      resolve(o);
    };
    const settle = (reason: ListenFailure) => done(heard.length ? { ok: true, alternatives: heard } : { ok: false, reason });
    const stop = () => {
      try { rec.stop(); } catch { /* ignore */ }
      clearTimeout(timer);
      timer = setTimeout(() => settle('no-speech'), 2500); // some browsers never say they stopped
    };
    finishActive = stop;
    // The listening window starts when audio actually flows, not while the permission question is open.
    rec.onaudiostart = () => { clearTimeout(timer); timer = setTimeout(stop, maxMs); };
    // If the recogniser never opens the microphone at all, give up rather than hang.
    timer = setTimeout(() => { try { rec.abort(); } catch { /* ignore */ } settle('error'); }, 30_000);

    rec.onresult = e => {
      const results = Array.from(e.results);
      const texts = results.flatMap(r => Array.from(r, a => a.transcript));
      const whole = results.map(r => r[0]?.transcript ?? '').join(' ');
      heard = [...new Set([...(results.length > 1 ? [whole] : []), ...texts, ...heard])].filter(t => t.trim());
      if (accept?.(heard) || results.every(r => r.isFinal)) {
        settle('no-speech');
        try { rec.abort(); } catch { /* ignore */ }
      }
    };
    rec.onerror = e => {
      const reason: ListenFailure =
        e.error === 'not-allowed' || e.error === 'service-not-allowed' ? 'denied'
        : e.error === 'audio-capture' ? 'no-mic'
        : e.error === 'no-speech' ? 'no-speech'
        : e.error === 'network' ? 'offline'
        : e.error === 'aborted' ? 'stopped'
        : 'error';
      settle(reason);
    };
    rec.onend = () => settle('no-speech');

    try {
      rec.start();
    } catch {
      done({ ok: false, reason: 'error' });
    }
  });
}
