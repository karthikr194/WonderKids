"""
Record the voice bank: natural speech for every fixed text WonderKids speaks.

  English: Kokoro-82M (Apache-2.0), voice af_heart.
  Tamil:   Meta MMS-TTS Tamil (facebook/mms-tts-tam, CC BY-NC 4.0), loaded from safetensors only.

Every take is transcribed by Whisper (faster-whisper "medium") and compared with the text; the
best of a few takes is kept. A text whose best take still scores below MIN_SCORE gets no clip (the
app uses the device voice for it). Output: public/audio/voice/<lang>/<id>.mp3 plus src/learning/voice-bank.json.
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
# A take that Whisper cannot recognise at least this well is not shipped: the app then falls back
# to the device's own voice, which is better than a recording that says the wrong thing.
MIN_SCORE = 0.5
VOICES = {'en': 'kokoro:af_heart', 'ta': 'mms-tts-tam:r0.8n0.3x2'}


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


ONES = 'zero one two three four five six seven eight nine ten eleven twelve thirteen fourteen fifteen sixteen seventeen eighteen nineteen'.split()
TENS = 'twenty thirty forty fifty sixty seventy eighty ninety'.split()


def say_number(n):
    if n < 20:
        return ONES[n]
    if n < 100:
        return TENS[n // 10 - 2] + ('' if n % 10 == 0 else ' ' + ONES[n % 10])
    if n < 1000:
        rest = n % 100
        return ONES[n // 100] + ' hundred' + ('' if rest == 0 else ' and ' + say_number(rest))
    return str(n)


def score(text, heard):
    # Whisper writes "thirty" as "30": compare words with words.
    if not re.search(r'\d', text):
        heard = re.sub(r'\d+', lambda m: ' ' + say_number(int(m.group())) + ' ', heard)
    a, b = letters(text), letters(heard)
    if 'and' in heard and 'and' not in text.lower():
        b = letters(heard.replace(' and ', ' '))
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
        # Tested against Whisper on common words: a lower noise scale is clearer, and MMS says
        # a short word far more clearly when it says it twice ("ஆடு, ஆடு.") than once.
        self.model.noise_scale = 0.3

    @staticmethod
    def spoken(say):
        return say if len(say.split()) > 2 or say.endswith(('.', '?', '!')) else f'{say}, {say}.'

    def takes(self, say):
        text = self.spoken(say)
        for rate in (0.8, 0.65):
            self.model.speaking_rate = rate
            for seed in range(3):
                self.torch.manual_seed(seed)
                with self.torch.no_grad():
                    w = self.model(**self.tok(text, return_tensors='pt')).waveform[0].numpy()
                yield trim(w, self.model.config.sampling_rate)


def save(args, bank, old_report, report):
    # Only list clips that exist (a text removed from the app drops out of the bank).
    os.makedirs(os.path.dirname(os.path.abspath(args.bank)), exist_ok=True)
    with open(args.bank, 'w') as f:
        json.dump({l: dict(sorted(v.items())) for l, v in bank.items()}, f, ensure_ascii=False, indent=0)
        f.write('\n')
    old_report.update(report)
    json.dump(old_report, open(args.report, 'w'), ensure_ascii=False, indent=1)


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
    old_report = json.load(open(args.report)) if os.path.exists(args.report) else {}
    rejected = {k: v.get('id') for k, v in old_report.items() if v.get('rejected')}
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
            if os.path.exists(path):
                bank[lang][key] = cid
                continue
            if rejected.get(f'{lang}:{key}') == cid:
                continue
            if lang not in engines:
                engines[lang] = English(args.kokoro_dir) if lang == 'en' else Tamil(args.mms_dir)
            best = None
            with tempfile.TemporaryDirectory() as d:
                for x in engines[lang].takes(say):
                    wav = os.path.join(d, 'take.wav')
                    sf.write(wav, x, SR)
                    segs, _ = whisper.transcribe(wav, language=lang, beam_size=2, without_timestamps=True,
                                                 condition_on_previous_text=False, vad_filter=False)
                    heard = ' '.join(s.text for s in segs).strip()
                    sc = score(Tamil.spoken(say) if lang == 'ta' else say, heard)
                    if best is None or sc > best[0]:
                        best = (sc, heard, x)
                    if sc >= (0.9 if lang == 'en' else 0.75):  # MMS rarely transcribes perfectly
                        break
                sc, heard, x = best
                report[f'{lang}:{key}'] = {'say': say, 'heard': heard, 'score': round(sc, 2), 'id': cid}
                print(f'{lang} {n + 1}/{len(items)} {sc:.2f} {say!r} -> {heard!r}', flush=True)
                if n % 25 == 0:  # progress survives an interrupted run
                    save(args, bank, old_report, report)
                if sc < MIN_SCORE:
                    report[f'{lang}:{key}']['rejected'] = True
                    continue
                bank[lang][key] = cid
                sf.write(os.path.join(d, 'best.wav'), x, SR)
                subprocess.run(['ffmpeg', '-nostdin', '-loglevel', 'error', '-y', '-i', os.path.join(d, 'best.wav'),
                                '-ac', '1', '-ar', '24000', '-codec:a', 'libmp3lame', '-b:a', '40k', path], check=True)

    save(args, bank, old_report, report)
    old = old_report
    low = [k for k, v in old.items() if v.get('rejected')]
    print(f'not shipped (score below {MIN_SCORE}): {len(low)} (see {args.report})')


if __name__ == '__main__':
    main()
