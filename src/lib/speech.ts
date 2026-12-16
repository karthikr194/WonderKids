/**
 * Speech helpers.
 *
 * Phonics needs *pure sounds* ("buh", not "bee"), which Web Speech cannot produce from a letter,
 * so every phoneme carries a spoken respelling (`say`). If a recording exists at
 * /audio/phonics/<id>.mp3 it is played instead – drop real recordings in and they win automatically.
 *
 * In the Android app the WebView has no Web Speech, so the phone's own text-to-speech is used.
 */
import { Capacitor } from '@capacitor/core';
import { TextToSpeech } from '@capacitor-community/text-to-speech';
import { voiceClip } from '../learning/voiceBank';

const nativeTts = Capacitor.isNativePlatform();

let soundOn = true;
let generation = 0;
let cachedVoice: SpeechSynthesisVoice | null | undefined;

export const setSoundEnabled = (on: boolean) => {
  soundOn = on;
  if (!on) stopSpeaking();
};
export const isSoundEnabled = () => soundOn;

const synth = (): SpeechSynthesis | null =>
  typeof window !== 'undefined' && 'speechSynthesis' in window ? window.speechSynthesis : null;

const PREFERRED = [/samantha/i, /google us english/i, /aria|jenny|ava|emma/i, /karen|serena|moira|tessa/i, /female/i];

function chooseVoice(): SpeechSynthesisVoice | null {
  const s = synth();
  if (!s) return null;
  if (cachedVoice !== undefined && cachedVoice !== null) return cachedVoice;
  const english = s.getVoices().filter(v => /^en[-_]/i.test(v.lang));
  if (!english.length) return null;
  for (const re of PREFERRED) {
    const hit = english.find(v => re.test(v.name) && /^en[-_](US|GB|AU)/i.test(v.lang));
    if (hit) return (cachedVoice = hit);
  }
  return (cachedVoice = english.find(v => /^en[-_]US/i.test(v.lang)) ?? english[0]);
}

if (synth()) {
  // Voices load asynchronously in most browsers.
  synth()!.addEventListener?.('voiceschanged', () => { cachedVoice = undefined; });
}

export interface Utterance {
  text: string;
  rate?: number;
  pitch?: number;
  /** Silence after this part, in ms. */
  pause?: number;
  /** Called when this part starts (for highlighting letters while sounding out). */
  onStart?: () => void;
}
export type Part = string | Utterance;

export const sleep = (ms: number) => new Promise<void>(r => setTimeout(r, ms));

const stopListeners = new Set<() => void>();
export function onSpeechStop(listener: () => void) {
  stopListeners.add(listener);
  return () => { stopListeners.delete(listener); };
}

export function stopSpeaking() {
  stopListeners.forEach(listener => listener());
  generation++;
  if (nativeTts) void TextToSpeech.stop().catch(() => undefined);
  const engine = synth();
  engine?.cancel();
  if (engine?.paused) engine.resume();
  currentAudio?.pause();
  currentAudio = null;
  endCurrentClip?.();
}

function utterNative(u: Utterance): Promise<void> {
  u.onStart?.();
  const speaking = TextToSpeech.speak({ text: u.text, lang: 'en-US', rate: u.rate ?? 0.85, pitch: u.pitch ?? 1.1, category: 'playback' })
    .catch(() => undefined);
  // Never leave the UI waiting if the engine stalls.
  return Promise.race([speaking, sleep(3000 + u.text.length * 250)]);
}

async function utter(u: Utterance): Promise<void> {
  // A natural recording beats any speech engine.
  const clip = voiceClip('en', u.text);
  if (clip) {
    u.onStart?.();
    const r = await playFile(clip, (u.rate ?? 0.85) < 0.7 ? 0.8 : 1);
    if (r !== 'missing') return;
  }
  if (nativeTts) return utterNative(u);
  const s = synth();
  if (!s) return Promise.resolve();
  return new Promise<void>(resolve => {
    const ut = new SpeechSynthesisUtterance(u.text);
    ut.rate = u.rate ?? 0.85;
    ut.pitch = u.pitch ?? 1.1;
    ut.lang = 'en-US';
    const v = chooseVoice();
    if (v) { ut.voice = v; ut.lang = v.lang; }
    let done = false;
    const finish = () => { if (!done) { done = true; resolve(); } };
    ut.onend = finish;
    ut.onerror = finish;
    // Some engines never fire onend – never leave the UI waiting.
    setTimeout(finish, 1500 + u.text.length * 220);
    if (!clip) u.onStart?.();
    s.speak(ut);
  });
}

/** Speak parts one after another. Starting a new sequence cancels the previous one. */
export async function speakSequence(parts: Part[]): Promise<void> {
  if (!soundOn) { parts.forEach(p => typeof p !== 'string' && p.onStart?.()); return; }
  stopSpeaking();
  const mine = generation;
  for (const part of parts) {
    if (mine !== generation) return;
    const u = typeof part === 'string' ? { text: part } : part;
    await utter(u);
    if (u.pause) await sleep(u.pause);
  }
}

export const speak = (text: string, opts: Omit<Utterance, 'text'> = {}) =>
  speakSequence([{ text, ...opts }]);

/** "A", "B"... spoken as the letter *name* (not the sound). */
export const speakLetterName = (letter: string) => speak(letter.toUpperCase(), { rate: 0.8 });

// ---------- phoneme playback (recording first, speech second) ----------

let currentAudio: HTMLAudioElement | null = null;
let endCurrentClip: (() => void) | null = null;
const clipMissing = new Set<string>();

type ClipResult = 'played' | 'missing' | 'stopped';

/** Play /audio/phonics/<id>.mp3. Always settles – also when stopSpeaking() interrupts it. */
const playClip = (id: string) => playFile(`/audio/phonics/${id}.mp3`);

/** Play a recording. Always settles – also when stopSpeaking() interrupts it. */
function playFile(url: string, rate = 1): Promise<ClipResult> {
  if (clipMissing.has(url)) return Promise.resolve('missing');
  return new Promise<ClipResult>(resolve => {
    let settled = false;
    const done = (r: ClipResult) => {
      if (settled) return;
      settled = true;
      if (endCurrentClip === stop) endCurrentClip = null;
      resolve(r);
    };
    const stop = () => done('stopped');
    const a = new Audio(url);
    a.playbackRate = rate;
    currentAudio = a;
    endCurrentClip = stop;
    a.onended = () => done('played');
    a.onerror = () => { clipMissing.add(url); done('missing'); };
    a.play().catch(err => {
      // Autoplay refusal is not a missing file; only remember real load failures.
      if ((err as DOMException)?.name !== 'NotAllowedError') clipMissing.add(url);
      done('missing');
    });
  });
}

/** Play one phoneme: the recorded clip if there is one, otherwise its spoken respelling. */
export async function playPhoneme(id: string, say: string, opts: { rate?: number } = {}) {
  if (!soundOn) return;
  stopSpeaking();
  const mine = generation;
  const r = await playClip(id);
  if (r !== 'missing' || mine !== generation) return;
  await speak(say, { rate: opts.rate ?? 0.55, pitch: 1 });
}

export interface PhonemePart { id: string; say: string; pause?: number; onStart?: () => void }

/**
 * Sound out a word: each phoneme clip in turn (falling back to speech for any missing clip),
 * then optionally the whole word. Starting anything else cancels it.
 */
export async function playPhonemes(parts: PhonemePart[], word?: { text: string; rate?: number; onStart?: () => void }) {
  if (!soundOn) { parts.forEach(p => p.onStart?.()); word?.onStart?.(); return; }
  stopSpeaking();
  const mine = generation;
  for (const p of parts) {
    if (mine !== generation) return;
    p.onStart?.();
    const r = await playClip(p.id);
    if (r === 'stopped' || mine !== generation) return;
    if (r === 'missing') {
      await utter({ text: p.say, rate: 0.55, pitch: 1 });
    }
    if (p.pause) await sleep(p.pause);
  }
  if (word && mine === generation) {
    word.onStart?.();
    await utter({ text: word.text, rate: word.rate ?? 0.75 });
  }
}
