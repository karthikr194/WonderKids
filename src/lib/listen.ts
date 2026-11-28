/**
 * Listen to the child once, using the browser's speech recognition (Web Speech API).
 * Chrome, Edge and Safari support it; Firefox does not. In Chrome the audio is sent to
 * Google's servers to be turned into text, which is why a grown-up must allow it first.
 */

interface RecognitionAlternative { transcript: string; confidence: number }
interface RecognitionResultEvent { results: ArrayLike<ArrayLike<RecognitionAlternative> & { isFinal: boolean }> }
interface RecognitionErrorEvent { error: string }
interface Recognition {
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

export const canListen = () => !!ctor();

export type ListenFailure = 'unsupported' | 'denied' | 'no-speech' | 'offline' | 'stopped' | 'error';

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

export function stopListening() {
  try { active?.abort(); } catch { /* already stopped */ }
  active = null;
}

/** Listen for up to `maxMs`; resolves with every alternative the recogniser offers. */
export function listenOnce(lang = 'en-US', maxMs = 7000): Promise<ListenOutcome> {
  const Ctor = ctor();
  if (!Ctor) return Promise.resolve({ ok: false, reason: 'unsupported' });
  stopListening();

  return new Promise(resolve => {
    const rec = new Ctor();
    active = rec;
    rec.lang = lang;
    rec.continuous = false;
    rec.interimResults = false;
    rec.maxAlternatives = 5;

    let settled = false;
    const done = (o: ListenOutcome) => {
      if (settled) return;
      settled = true;
      clearTimeout(timer);
      if (active === rec) active = null;
      resolve(o);
    };
    const timer = setTimeout(() => { try { rec.stop(); } catch { /* ignore */ } }, maxMs);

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
