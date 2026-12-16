# Phonics clip builder

Rebuilds `public/audio/phonics/*.mp3` with the Kokoro voice and checks each clip (length,
loudness, voicing, hiss/hum). The build fails if any clip fails its check. Output is deterministic.

```bash
python3 -m venv .venv && .venv/bin/pip install kokoro-onnx numpy scipy
# model: kokoro-v1.0.onnx + voices-v1.0.bin from github.com/thewh1teagle/kokoro-onnx/releases (model-files-v1.0)
.venv/bin/python build_kokoro.py --kokoro-dir path/to/kokoro --out ../../public/audio/phonics
```

Needs `ffmpeg` with libmp3lame. `build.py` holds the shared acoustic helpers and checks (and the
previous Piper-based builder). See the docstring in `build_kokoro.py` for how each sound is made.
