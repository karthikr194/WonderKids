# Phonics sounds

One short clip per sound, named after the phoneme `id` in `src/data/phonics.ts`
(`a.mp3` … `z.mp3`, `sh.mp3`, `ch.mp3`, `th.mp3`, `ck.mp3`, `ng.mp3`, `ee.mp3`, `oo.mp3`, `ai.mp3`,
`oa.mp3`, `ar.mp3`, `or.mp3`, `ou.mp3`, plus `igh.mp3` and `ue.mp3` for long i/u).
The English course reuses them through `ENGLISH_SOUND_CLIPS` in `src/learning/audio.ts`.

They are generated and checked by `scripts/phonics-audio/build_kokoro.py` (one natural voice, Kokoro) – see `CREDITS.md`.
Browsers cannot say a pure sound from text (they read "sss" as "S S S"), which is why these exist.

**To use a real teacher's voice instead,** replace any file with your own recording of the *pure*
sound ("b" as a short "buh", "s" as a hiss), under 1.5 seconds, leading silence trimmed. A missing
file falls back to the speech engine.
