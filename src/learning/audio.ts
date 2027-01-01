import { isSoundEnabled, stopSpeaking, onSpeechStop } from '../lib/speech';
import { Capacitor } from '@capacitor/core';
import { TextToSpeech } from '@capacitor-community/text-to-speech';
import { mayUseDeviceSpeech, pickVoice, spokenLetter } from './voices';
import type { Lesson } from './curriculum';

import recordings from './recordings.json';
import { voiceClip } from './voiceBank';

export type AudioKind = 'name' | 'sound' | 'word' | 'sentence';
export type Playback = 'idle' | 'playing' | 'paused' | 'unavailable';

let controller: { pause: () => void; resume: () => void } | undefined;
export const pauseTeachingAudio = () => controller?.pause();
export const resumeTeachingAudio = () => controller?.resume();

const assets = new Set<string>(recordings);

/** English sounds (IPA) -> the shared phonics clip in public/audio/phonics (see scripts/phonics-audio). */
export const ENGLISH_SOUND_CLIPS: Record<string, string> = {
  'æ': 'a', b: 'b', k: 'k', d: 'd', 'ɛ': 'e', f: 'f', 'ɡ': 'g', h: 'h', 'aɪ': 'igh', 'dʒ': 'j', l: 'l', m: 'm',
  n: 'n', 'ɒ': 'o', p: 'p', kw: 'q', r: 'r', s: 's', t: 't', 'ʌ': 'u', v: 'v', w: 'w', z: 'z', j: 'y', 'ɪ': 'i',
  'eɪ': 'ai', 'iː': 'ee', 'əʊ': 'oa', 'juː': 'ue', ks: 'x', 'ʃ': 'sh', 'tʃ': 'ch', 'θ': 'th', 'ŋ': 'ng', 'uː': 'oo', 'aʊ': 'ou',
};

export const recordingPath = (lesson: Lesson, kind: AudioKind) => {
  const path = `/learning/audio/${lesson.language}/${lesson.id}-${kind}.mp3`;
  if (assets.has(path)) return path;
  const clip = kind === 'sound' && lesson.language === 'en' && lesson.phoneme ? ENGLISH_SOUND_CLIPS[lesson.phoneme] : undefined;
  if (clip) return `/audio/phonics/${clip}.mp3`;
  // Natural recordings from the voice bank. In Tamil a letter's sound is the letter itself.
  if (kind === 'sound' && lesson.language === 'en') return undefined;
  const text = kind === 'name' || kind === 'sound' ? lesson.letter : kind === 'word' ? lesson.word : lesson.sentence;
  return voiceClip(lesson.language, text);
};

export function playTeachingAudio(lesson: Lesson, kind: AudioKind, slow: boolean, update: (state: Playback) => void, override?: string) {
  stopSpeaking();
  if (!isSoundEnabled()) return;
  const recorded = override ? voiceClip(lesson.language, override) : recordingPath(lesson, kind);
  let audio: HTMLAudioElement | undefined;
  let timer: ReturnType<typeof setTimeout> | undefined;
  let cancelled = false;
  const unsubscribe = onSpeechStop(() => {
    cancelled = true;
    controller = undefined;
    audio?.pause();
    clearTimeout(timer);
    unsubscribe();
    update('idle');
  });
  const finish = (state: Playback) => {
    if (cancelled) return;
    cancelled = true;
    controller = undefined;
    clearTimeout(timer);
    unsubscribe();
    update(state);
  };
  const fallback = () => {
    if (cancelled) return;
    // Isolated sounds require recordings. Speaking a glyph would often play its name or add a vowel.
    if (!mayUseDeviceSpeech(kind, lesson.language)) { finish('unavailable'); return; }
    const message = override ?? (kind === 'name' || kind === 'sound' ? spokenLetter(lesson.letter) : kind === 'word' ? lesson.word : lesson.sentence);
    // The Android app's WebView has no Web Speech: use the phone's own voice (Google's Tamil and Hindi voices are good).
    if (Capacitor.isNativePlatform()) { speakNative(message); return; }
    if (!('speechSynthesis' in window) || !('SpeechSynthesisUtterance' in window)) {
      finish('unavailable');
      return;
    }
    const synth = window.speechSynthesis;
    const voice = pickVoice(synth.getVoices(), lesson.locale, !navigator.onLine);
    if (!voice) { finish('unavailable'); return; }
    const utterance = new SpeechSynthesisUtterance(message);
    utterance.voice = voice;
    utterance.lang = voice.lang;
    utterance.rate = slow ? 0.65 : 0.85;
    utterance.onend = () => finish('idle');
    utterance.onerror = () => finish('unavailable');
    const watchdog = () => setTimeout(() => {
      finish('unavailable');
      synth.cancel();
    }, 3500 + message.length * 240);
    timer = watchdog();
    controller = {
      pause: () => {
        clearTimeout(timer);
        synth.pause();
        update('paused');
      },
      resume: () => {
        timer = watchdog();
        synth.resume();
        update('playing');
      },
    };
    update('playing');
    if (synth.paused) synth.resume();
    synth.speak(utterance);
  };
  function speakNative(message: string) {
    const say = () => {
      update('playing');
      TextToSpeech.speak({ text: message, lang: lesson.locale, rate: slow ? 0.6 : 0.85, category: 'playback' })
        .then(() => finish('idle'), () => finish('unavailable'));
    };
    TextToSpeech.isLanguageSupported({ lang: lesson.locale }).then(({ supported }) => {
      if (cancelled) return;
      if (!supported) { finish('unavailable'); return; }
      // Native speech cannot pause: pausing stops it and resuming says it again.
      controller = { pause: () => { void TextToSpeech.stop(); update('paused'); }, resume: say };
      say();
    }, () => finish('unavailable'));
  }
  if (recorded) {
    audio = new Audio(recorded);
    audio.playbackRate = slow ? 0.7 : 1;
    audio.onended = () => finish('idle');
    let failed = false;
    const fail = () => {
      if (failed || cancelled) return;
      failed = true;
      clearTimeout(timer);
      audio?.pause();
      fallback();
    };
    audio.onerror = fail;
    const clip = audio;
    let playVersion = 0;
    const start = () => {
      const version = ++playVersion;
      clearTimeout(timer);
      timer = setTimeout(fail, 10_000);
      update('playing');
      clip.play().then(
        () => { if (version === playVersion) clearTimeout(timer); },
        () => { if (version === playVersion) fail(); },
      );
    };
    controller = {
      pause: () => {
        playVersion++;
        clearTimeout(timer);
        clip.pause();
        update('paused');
      },
      resume: start,
    };
    start();
  } else fallback();
}
