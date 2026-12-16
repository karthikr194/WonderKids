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
let nativeActive = false;

export function stopListening() {
  try { active?.abort(); } catch { /* already stopped */ }
  active = null;
  if (nativeActive) { nativeActive = false; void NativeSpeech.stop().catch(() => undefined); }
}

/**
 * Ask for the microphone before speech recognition starts, so that
 *  - the browser's permission prompt is answered before the listening time starts counting
 *    (on laptops the prompt used to eat the whole listening window), and
 *  - a laptop with no working microphone, or a blocked one, gets a clear answer.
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

/** Listen for up to `maxMs` once the microphone is open; resolves with every alternative the recogniser offers. */
export async function listenOnce(lang = 'en-US', maxMs = 7000): Promise<ListenOutcome> {
  if (native()) return listenNative(lang, maxMs);
  const Ctor = ctor();
  if (!Ctor) return { ok: false, reason: 'unsupported' };
  stopListening();

  const micProblem = await warmUpMic();
  if (micProblem) return { ok: false, reason: micProblem };

  return new Promise(resolve => {
    const rec = new Ctor();
    active = rec;
    rec.lang = lang;
    rec.continuous = false;
    rec.interimResults = false;
    rec.maxAlternatives = 5;

    let settled = false;
    let timer: ReturnType<typeof setTimeout> | undefined;
    const done = (o: ListenOutcome) => {
      if (settled) return;
      settled = true;
      clearTimeout(timer);
      clearTimeout(startGuard);
      if (active === rec) active = null;
      resolve(o);
    };
    const armTimer = () => {
      clearTimeout(timer);
      timer = setTimeout(() => { try { rec.stop(); } catch { /* ignore */ } }, maxMs);
    };
    // The listening window starts when audio actually flows, not when we ask for it.
    rec.onaudiostart = armTimer;
    // If the recogniser never opens the microphone at all, give up rather than hang.
    const startGuard = setTimeout(() => { if (!settled) { try { rec.abort(); } catch { /* ignore */ } done({ ok: false, reason: 'error' }); } }, maxMs + 8000);

    rec.onresult = e => {
      const alternatives: string[] = [];
      for (let i = 0; i < e.results.length; i++) {
        const r = e.results[i];
        for (let j = 0; j < r.length; j++) alternatives.push(r[j].transcript);
      }
      done(alternatives.length ? { ok: true, alternatives } : { ok: false, reason: 'no-speech' });
    };
    rec.onerror = e => {
      const reason: ListenFailure =
        e.error === 'not-allowed' || e.error === 'service-not-allowed' ? 'denied'
        : e.error === 'audio-capture' ? 'no-mic'
        : e.error === 'no-speech' ? 'no-speech'
        : e.error === 'network' ? 'offline'
        : e.error === 'aborted' ? 'stopped'
        : 'error';
      done({ ok: false, reason });
    };
    rec.onend = () => done({ ok: false, reason: 'no-speech' });

    try {
      rec.start();
    } catch {
      done({ ok: false, reason: 'error' });
    }
  });
}
