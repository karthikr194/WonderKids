# Phonics sound credits

Built by the scripts in `scripts/phonics-audio/`, which also check every sound acoustically.

## Human recordings (Wikimedia Commons)

These clips are cut and looped from IPA reference recordings. As adaptations they are shared
under the same licence, [CC BY-SA 3.0](https://creativecommons.org/licenses/by-sa/3.0/).

| Clip | Original | Author / uploader |
| --- | --- | --- |
| `s.mp3` | [Voiceless alveolar sibilant.ogg](https://commons.wikimedia.org/wiki/File:Voiceless_alveolar_sibilant.ogg) | Peter Isotalo |
| `sh.mp3` | [Voiceless palato-alveolar sibilant.ogg](https://commons.wikimedia.org/wiki/File:Voiceless_palato-alveolar_sibilant.ogg) | Peter Isotalo |
| `th.mp3` | [Voiceless dental fricative.ogg](https://commons.wikimedia.org/wiki/File:Voiceless_dental_fricative.ogg) | Peter Isotalo (uploader) |
| `z.mp3` | [Voiced alveolar sibilant.ogg](https://commons.wikimedia.org/wiki/File:Voiced_alveolar_sibilant.ogg) | Karmosin (uploader) |
| `x.mp3` | contains the `s.mp3` hiss above | Peter Isotalo |

## Synthesised clips

- Short vowels, `ee`, `oo` and `aw`: [Piper](https://github.com/rhasspy/piper) (MIT licence) with the `en_US-kristin-medium`
  voice, trained on public-domain [LibriVox](https://librivox.org/) recordings.
- All other sounds, and all words, sentences and phrases in `public/audio/words/`:
  [Kokoro-82M](https://huggingface.co/hexgrad/Kokoro-82M) (Apache 2.0 licence), voice `af_heart`.
