export function pickVoice<T extends { lang: string; localService: boolean }>(voices: T[], locale: string, offline: boolean) {
  const normalize = (value: string) => value.toLowerCase().replace('_', '-');
  const exact = normalize(locale);
  const base = exact.split('-')[0];
  const suitable = voices.filter(voice => (!offline || voice.localService) && normalize(voice.lang).split('-')[0] === base);
  // Neural voices (Edge's "Natural"/"Online", Google's) pronounce Tamil and Hindi far better.
  const rank = (voice: T) => (normalize(voice.lang) === exact ? 0 : 2) + ((voice as { name?: string }).name?.match(/natural|online|google|neural/i) ? 0 : 1);
  return [...suitable].sort((a, b) => rank(a) - rank(b))[0];
}

/**
 * An English letter *sound* needs a recording (a speech engine reads "b" as "bee"). In Tamil and
 * Hindi a letter is read the way it sounds, so the device voice may say it.
 */
export const mayUseDeviceSpeech = (kind: 'name' | 'sound' | 'word' | 'sentence', language = 'en') => kind !== 'sound' || language !== 'en';

/** What a voice should read for a letter: a Tamil consonant with pulli (க்) is read இக், as children learn it. */
export const spokenLetter = (letter: string) =>
  letter === 'ஃ' ? 'அஃகேனம்' : /^[க-ஹ]்$/.test(letter) ? `இ${letter}` : letter;
