"""
Record the voice bank: natural speech for every fixed text WonderKids speaks.

  English: Kokoro-82M (Apache-2.0), voice af_heart.
  Tamil:   Meta MMS-TTS Tamil (facebook/mms-tts-tam, CC BY-NC 4.0), loaded from safetensors only.

Every take is transcribed by Whisper (faster-whisper "medium") and compared with the text; the
best of a few takes is kept, and the report lists anything that still scores low so a person can
listen to it. Output: public/audio/voice/<lang>/<id>.mp3 plus src/learning/voice-bank.json.
Existing clips are kept (the id is a hash of language, voice and spoken text), so reruns are quick.

  node scripts/voice/collect.mjs > texts.json
  python build.py --texts texts.json --kokoro-dir DIR --mms-dir DIR --whisper-dir DIR \
                  --out ../../public/audio/voice --bank ../../src/learning/voice-bank.json
"""
import argparse, difflib, hashlib, json, os, re, subprocess, sys, tempfile, unicodedata
import numpy as np
import soundfile as sf
from scipy.signal import resample_poly

SR = 24000
VOICES = {'en': 'kokoro:af_heart', 'ta': 'mms-tts-tam'}


def clip_id(lang, say):
    return hashlib.sha1(f'{lang}|{VOICES[lang]}|{say}'.encode()).hexdigest()[:12]


def trim(x, sr):
    x = np.asarray(x, dtype=float)
    if sr != SR:
        x = resample_poly(x, SR, sr)
    idx = np.where(np.abs(x) > 0.02 * max(np.abs(x).max(), 1e-6))[0]
    if len(idx):
        x = x[max(0, idx[0] - int(0.02 * SR)): idx[-1] + int(0.06 * SR)]
    return x / max(np.abs(x).max(), 1e-6) * 0.9


def letters(t):
    t = unicodedata.normalize('NFC', t.lower())
    return re.sub(r'[^\w]|_', '', t)


def score(text, heard):
    a, b = letters(text), letters(heard)
    return difflib.SequenceMatcher(None, a, b).ratio() if a else 0.0


class English:
    def __init__(self, d):
        from kokoro_onnx import Kokoro
        self.k = Kokoro(os.path.join(d, 'kokoro-v1.0.onnx'), os.path.join(d, 'voices-v1.0.bin'))

    def takes(self, say):
        for speed in (0.9, 0.85, 1.0):
            s, sr = self.k.create(say, voice='af_heart', speed=speed, lang='en-us')
            yield trim(s, sr)


class Tamil:
    def __init__(self, d):
        import torch
        from transformers import VitsModel, AutoTokenizer
        self.torch = torch
        self.tok = AutoTokenizer.from_pretrained(d)
        self.model = VitsModel.from_pretrained(d, use_safetensors=True).eval()
        self.model.speaking_rate = 0.9  # a little slower for children

    def takes(self, say):
        for seed in range(4):
            self.torch.manual_seed(seed)
            with self.torch.no_grad():
                w = self.model(**self.tok(say, return_tensors='pt')).waveform[0].numpy()
            yield trim(w, self.model.config.sampling_rate)


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument('--texts', required=True)
    ap.add_argument('--kokoro-dir', required=True)
    ap.add_argument('--mms-dir', required=True)
    ap.add_argument('--whisper-dir', required=True)
    ap.add_argument('--out', required=True)
    ap.add_argument('--bank', required=True)
    ap.add_argument('--report', default='voice-report.json')
    ap.add_argument('--only', choices=['en', 'ta'])
    ap.add_argument('--limit', type=int)
    args = ap.parse_args()

    from faster_whisper import WhisperModel
    whisper = WhisperModel(args.whisper_dir, device='cpu', compute_type='int8')
    texts = json.load(open(args.texts))
    bank = {'en': {}, 'ta': {}}
    report = {}
    engines = {}
    for lang in ('en', 'ta'):
        items = texts[lang][: args.limit] if args.limit else texts[lang]
        if args.only and args.only != lang:
            # keep what was built before for the other language
            old = json.load(open(args.bank)) if os.path.exists(args.bank) else {}
            bank[lang] = old.get(lang, {})
            continue
        os.makedirs(os.path.join(args.out, lang), exist_ok=True)
        for n, item in enumerate(items):
            key, say = item['key'], item['say']
            cid = clip_id(lang, say)
            path = os.path.join(args.out, lang, f'{cid}.mp3')
            bank[lang][key] = cid
            if os.path.exists(path):
                continue
            if lang not in engines:
                engines[lang] = English(args.kokoro_dir) if lang == 'en' else Tamil(args.mms_dir)
            best = None
            with tempfile.TemporaryDirectory() as d:
                for x in engines[lang].takes(say):
                    wav = os.path.join(d, 'take.wav')
                    sf.write(wav, x, SR)
                    segs, _ = whisper.transcribe(wav, language=lang, beam_size=5, without_timestamps=True,
                                                 condition_on_previous_text=False, vad_filter=False)
                    heard = ' '.join(s.text for s in segs).strip()
                    sc = score(say, heard)
                    if best is None or sc > best[0]:
                        best = (sc, heard, x)
                    if sc >= 0.9:
                        break
                sc, heard, x = best
                sf.write(os.path.join(d, 'best.wav'), x, SR)
                subprocess.run(['ffmpeg', '-nostdin', '-loglevel', 'error', '-y', '-i', os.path.join(d, 'best.wav'),
                                '-ac', '1', '-ar', '24000', '-codec:a', 'libmp3lame', '-b:a', '40k', path], check=True)
            report[f'{lang}:{key}'] = {'say': say, 'heard': heard, 'score': round(sc, 2)}
            print(f'{lang} {n + 1}/{len(items)} {sc:.2f} {say!r} -> {heard!r}', flush=True)

    # Only list clips that exist (a text removed from the app drops out of the bank).
    os.makedirs(os.path.dirname(os.path.abspath(args.bank)), exist_ok=True)
    with open(args.bank, 'w') as f:
        json.dump({l: dict(sorted(v.items())) for l, v in bank.items()}, f, ensure_ascii=False, indent=0)
        f.write('\n')
    old = json.load(open(args.report)) if os.path.exists(args.report) else {}
    old.update(report)
    json.dump(old, open(args.report, 'w'), ensure_ascii=False, indent=1)
    low = {k: v for k, v in old.items() if v['score'] < 0.6}
    print(f'low-scoring clips: {len(low)} (see {args.report})')


if __name__ == '__main__':
    main()
