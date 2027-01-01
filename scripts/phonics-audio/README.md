# Phonics recordings

| Script | Makes |
| --- | --- |
| `sounds.py` | the single sounds in `public/audio/phonics/`, and checks each one (vowel resonances, voicing, hiss, length) |
| `words.py` | every word, sentence and phrase in `public/audio/words/`; stops if a word's pronunciation differs from the sounds the games split it into |
| `list.mjs` | the list of what `words.py` must record |
| `index.mjs` | `src/data/spokenClips.ts`, the recordings the app may play |
| `build.py` | the older builder. Only its clips cut from human recordings (`s`, `sh`, `th`, `z`, `x`) are still used |

```bash
python3 -m venv .venv && .venv/bin/pip install piper-tts onnxruntime scipy
# kokoro/: model_ts.onnx (onnx/model.onnx of huggingface.co/onnx-community/Kokoro-82M-v1.0-ONNX-timestamped),
#          tokenizer.json and voices/af_heart.bin (as af_heart.bin) of onnx-community/Kokoro-82M-v1.0-ONNX
# voice:   en_US-kristin-medium.onnx + .onnx.json from huggingface.co/rhasspy/piper-voices (en/en_US/kristin/medium)
node scripts/phonics-audio/list.mjs > list.json
.venv/bin/python scripts/phonics-audio/words.py --kokoro kokoro/ --list list.json
.venv/bin/python scripts/phonics-audio/sounds.py --kokoro kokoro/ --piper en_US-kristin-medium.onnx
node scripts/phonics-audio/index.mjs
```

Needs `ffmpeg`. Record a single word again with `--only cat`. Afterwards let a speech recogniser (we used Whisper) write down
the word clips: a first sound that was cut off ("hat" heard as "at") shows up at once.
