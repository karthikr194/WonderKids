/**
 * Pre-recorded natural speech for fixed words and phrases (public/audio/voice/<lang>/<file>.mp3).
 * English is spoken by Kokoro (af_heart), Tamil by Meta's MMS Tamil voice – see scripts/voice.
 * Anything not in the bank falls back to the device's speech engine.
 */
import bank from './voice-bank.json';

export type BankLanguage = 'en' | 'ta';

const EDGES = /^[\s"'“”‘’.,!?;:।…–—-]+|[\s"'“”‘’.,!?;:।…–—-]+$/g;

/** The bank's key for a text. Single characters keep their case ("A" is a letter name, "a" a word). */
export function normalizeSpoken(text: string): string {
  const t = text.normalize('NFC').replace(/\s+/g, ' ').replace(EDGES, '');
  return t.length > 1 ? t.toLowerCase() : t;
}

const table = bank as Record<BankLanguage, Record<string, string>>;

/** URL of the recording for this text, if there is one. */
export function voiceClip(language: string, text: string): string | undefined {
  const lang = language.slice(0, 2) as BankLanguage;
  const file = table[lang]?.[normalizeSpoken(text)];
  return file ? `/audio/voice/${lang}/${file}.mp3` : undefined;
}
