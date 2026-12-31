# Phonics sounds

One short clip per sound, named after the phoneme `id` in `src/data/phonics.ts`
(`a.mp3` … `z.mp3`, letter teams such as `sh.mp3` and `igh.mp3`, plus `ue.mp3` for long u).
The English course reuses them through `ENGLISH_SOUND_CLIPS` in `src/learning/audio.ts`.

They are generated and checked by the scripts in `scripts/phonics-audio/` – see `CREDITS.md` for sources.
Browsers cannot say a pure sound from text (they read "sss" as "S S S"), which is why these exist.

**To use a real teacher's voice instead,** replace any file with your own recording of the *pure*
sound ("b" as a short "buh", "s" as a hiss), under 1.5 seconds, leading silence trimmed. A missing
file falls back to the speech engine.
