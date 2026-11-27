# Phonics clip builder

Rebuilds `public/audio/phonics/*.mp3` and checks each clip (length, loudness, voicing, hiss/hum).
The build fails if any clip fails its check. Output is deterministic.

```bash
python3 -m venv .venv && .venv/bin/pip install piper-tts onnx numpy
# voice: en_US-ljspeech-high.onnx + .onnx.json from huggingface.co/rhasspy/piper-voices (en/en_US/ljspeech/high)
# Commons recordings (converted to 22.05 kHz mono WAV, named as in build.py):
#   Voiceless_alveolar_sibilant, Voiceless_palato-alveolar_sibilant, Voiced_alveolar_sibilant, Voiceless_dental_fricative
.venv/bin/python build.py --piper-model en_US-ljspeech-high.onnx --commons-wav commons-wav/ --out ../../public/audio/phonics
```

Needs `ffmpeg` and `lame`. See the docstring in `build.py` for how each sound is made and checked.
