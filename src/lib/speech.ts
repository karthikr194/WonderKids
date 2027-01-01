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
import { SPOKEN_CLIPS } from '../data/spokenClips';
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
  const offline = typeof navigator !== 'undefined' && navigator.onLine === false;
  if (cachedVoice && (cachedVoice.localService || !offline)) return cachedVoice;
  // Some voices (Chrome's "Google …") are spoken on a server, so they are silent without internet.
  const english = s.getVoices().filter(v => /^en[-_]/i.test(v.lang) && (v.localService || !offline));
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
  /** A phonics sound to play instead of saying the text, e.g. 's' or 'sh' (the text is the fallback). */
  sound?: string;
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
  if (engine && (engine.speaking || engine.pending)) lastCancel = Date.now();
  engine?.cancel();
  if (engine?.paused) engine.resume();
  currentAudio?.pause();
  currentAudio = null;
  endCurrentClip?.();
}

function utterNative(u: Utterance): Promise<void> {
  const speaking = TextToSpeech.speak({ text: u.text, lang: 'en-US', rate: u.rate ?? 0.85, pitch: u.pitch ?? 1.1, category: 'playback' })
    .catch(() => undefined);
  // Never leave the UI waiting if the engine stalls.
  return Promise.race([speaking, sleep(3000 + u.text.length * 250)]);
}

/** Chrome and Android drop words that are spoken straight after a cancel, so leave a short gap. */
const CANCEL_GAP = 90;
let lastCancel = 0;
/** Browsers may throw away an utterance nobody holds on to, and then it goes silent halfway. */
const speakingNow = new Set<SpeechSynthesisUtterance>();

function utterOnce(s: SpeechSynthesis, u: Utterance, voice: SpeechSynthesisVoice | null): Promise<'ok' | 'failed'> {
  return new Promise(resolve => {
    const ut = new SpeechSynthesisUtterance(u.text);
    ut.rate = u.rate ?? 0.85;
    ut.pitch = u.pitch ?? 1.1;
    ut.lang = voice?.lang ?? 'en-US';
    if (voice) ut.voice = voice;
    speakingNow.add(ut);
    const finish = (r: 'ok' | 'failed') => { speakingNow.delete(ut); resolve(r); };
    ut.onend = () => finish('ok');
    ut.onerror = e => finish(e.error === 'interrupted' || e.error === 'canceled' ? 'ok' : 'failed');
    // Some engines never fire onend – never leave the UI waiting.
    setTimeout(() => finish('ok'), 1500 + u.text.length * 220);
    if (s.paused) s.resume();
    s.speak(ut);
  });
}

async function utterWeb(u: Utterance): Promise<void> {
  const s = synth();
  if (!s) return;
  const mine = generation;
  const gap = lastCancel + CANCEL_GAP - Date.now();
  if (gap > 0) await sleep(gap);
  if (mine !== generation) return;
  const voice = chooseVoice();
  const r = await utterOnce(s, u, voice);
  // The chosen voice can fail (a server voice with a poor connection): say it once more with one on the device.
  if (r === 'failed' && mine === generation) {
    await utterOnce(s, u, s.getVoices().find(v => /^en[-_]/i.test(v.lang) && v.localService && v !== voice) ?? null);
  }
}

/** One part: a phonics sound, a recorded word or phrase, or else the device's own voice. */
async function utter(u: Utterance): Promise<void> {
  const mine = generation;
  u.onStart?.();
  // A lone capital is a letter's name, which only the voice bank has ("a" in the phonics words is the word).
  const own = u.sound ? soundUrl(u.sound) : /^[A-Z]$/.test(u.text) && voiceClip('en', u.text) ? undefined : spokenClip(u.text);
  if (own && (await playClip(own)) !== 'missing') return;
  if (mine !== generation) return;
  // The wider voice bank: everyday words and instructions outside phonics.
  const bank = !u.sound && !own && voiceClip('en', u.text);
  if (bank && (await playClip(bank, (u.rate ?? 0.85) < 0.7 ? 0.8 : 1)) !== 'missing') return;
  if (mine !== generation) return;
  await (nativeTts ? utterNative(u) : utterWeb(u));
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

// ---------- recorded sounds, words and phrases ----------

let currentAudio: HTMLAudioElement | null = null;
let endCurrentClip: (() => void) | null = null;

const soundUrl = (id: string) => `/audio/phonics/${id}.mp3`;
const spoken = new Set<string>(SPOKEN_CLIPS);
/** File name of a recorded word or phrase: "What’s this?" -> "whats-this". */
export const clipSlug = (text: string) => text.toLowerCase().replace(/[’']/g, '').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
const spokenClip = (text: string) => {
  const slug = clipSlug(text);
  return spoken.has(slug) ? `/audio/words/${slug}.mp3` : undefined;
};

/** Players are kept and reused: no gap while blending, and iPhones only let players started by a tap make sound. */
const players = new Map<string, HTMLAudioElement>();
function player(url: string) {
  const a = players.get(url) ?? new Audio(url);
  a.preload = 'auto';
  players.delete(url);
  players.set(url, a); // most recently used last
  if (players.size > 60) players.delete(players.keys().next().value!);
  return a;
}

type ClipResult = 'played' | 'missing' | 'stopped';

/** Play a recording. Always settles – also when stopSpeaking() interrupts it. */
function playClip(url: string, rate = 1): Promise<ClipResult> {
  if (typeof Audio === 'undefined') return Promise.resolve('missing');
  return new Promise<ClipResult>(resolve => {
    const a = player(url);
    let settled = false;
    const done = (r: ClipResult) => {
      if (settled) return;
      settled = true;
      clearTimeout(guard);
      if (endCurrentClip === stop) endCurrentClip = null;
      resolve(r);
    };
    const stop = () => done('stopped');
    const guard = setTimeout(() => done('missing'), 8000 / rate);
    // A clip that failed to load may work next time (a dropped connection), so it is not remembered as missing.
    const failed = () => { if (!settled) players.delete(url); done('missing'); };
    currentAudio = a;
    endCurrentClip = stop;
    a.onended = () => done('played');
    a.onerror = failed;
    a.playbackRate = rate;
    if (a.currentTime) a.currentTime = 0;
    a.play().catch(failed);
  });
}

/** Play one phoneme: the recorded clip if there is one, otherwise its spoken respelling. */
export async function playPhoneme(id: string, say: string, opts: { rate?: number } = {}) {
  if (!soundOn) return;
  stopSpeaking();
  const mine = generation;
  const r = await playClip(soundUrl(id));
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
  parts.forEach(p => typeof Audio !== 'undefined' && player(soundUrl(p.id))); // load them all first, so the sounds join up
  for (const p of parts) {
    if (mine !== generation) return;
    p.onStart?.();
    const r = await playClip(soundUrl(p.id));
    if (r === 'stopped' || mine !== generation) return;
    if (r === 'missing') {
      await (nativeTts ? utterNative : utterWeb)({ text: p.say, rate: 0.55, pitch: 1 });
    }
    if (p.pause) await sleep(p.pause);
  }
  if (word && mine === generation) {
    word.onStart?.();
    await utter({ text: word.text, rate: word.rate ?? 0.75 });
  }
}
