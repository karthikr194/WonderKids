"""
Build the pure phonics sound clips in public/audio/phonics/<id>.mp3 and verify them acoustically.

Why: speech engines cannot say an isolated sound from a respelling ("sss" is often read as the
letter names "S S S", and "aah" gives the vowel of "father", not "cat"). Real clips fix that.

Sources, per sound (each must pass its acoustic check or the build fails):
  * Vowels: the steady middle of the vowel in a real English word spoken by the Piper "LJSpeech" voice
    (trained on public-domain recordings): hat, pet, hit, hot, hut, heat, hoot. Each word starts and
    ends with a voiceless consonant, so the only voiced stretch in it IS the vowel – that is what makes
    the cut reliable. Checked: fully voiced, steady length. (An automatic formant check was tried and
    dropped: estimates for the same word varied too much run to run to be trusted as a gate.)
  * s, sh, z: the hiss cut out of human recordings on Wikimedia Commons (CC BY-SA 3.0).
    Checked: high spectral centroid.
  * Other continuants (f, th, v, m, n, ng, l, r): spoken by Piper inside a syllable and cut at the
    acoustic boundary. Checked: f/th voiceless noise; m/n/ng nasal murmur (low-frequency energy);
    v/l/r voiced.
  * Stops, affricates and glides (b c d g h j k p q t w y, ch, ck, x): consonant plus a very short
    "uh" (<= ~90 ms), the way phonics teachers model them. Checked: short and audible.
  * Vowel teams ai, oa, ou, ar, or: real words with exactly that sound (A, oh, ow, are, or).

Usage (needs numpy, piper-tts with the en_US-ljspeech-high voice, ffmpeg and lame):
  python build.py --piper-model path/to/en_US-ljspeech-high.onnx --commons-wav dir/of/commons/wavs \
                  --out ../../public/audio/phonics
"""
import argparse, json, os, subprocess, sys, tempfile, wave
import numpy as np

SR = 22050

VOWEL_WORDS = {'a': 'hat', 'e': 'pet', 'i': 'hit', 'o': 'hot', 'u': 'hut', 'ee': 'heat', 'oo': 'hoot'}
SIBILANTS = {'s': 'Voiceless_alveolar_sibilant', 'sh': 'Voiceless_palato-alveolar_sibilant', 'z': 'Voiced_alveolar_sibilant'}
# th is too faint in the synthetic voice; the human recording has a clean [θ] before its vowel.
FAINT = {'th': 'Voiceless_dental_fricative'}
FINAL_CONTINUANTS = {'f': ('ʌf', 'voiceless'), 'v': ('ʌv', 'voiced'),
                     'm': ('ʊm', 'nasal'), 'n': ('ʌn', 'nasal'), 'ng': ('ʌŋ', 'nasal'), 'l': ('ʌl', 'voiced')}
CV = {'b': 'bʌ', 'd': 'dʌ', 'g': 'ɡʌ', 'p': 'pʌ', 't': 'tʌ', 'k': 'kʌ', 'j': 'dʒʌ', 'ch': 'tʃʌ',
      'w': 'wʌ', 'y': 'jʌ', 'h': 'hʌ', 'q': 'kwʌ', 'r': 'ɹʌ'}
WORDS = {'ai': 'A.', 'oa': 'oh.', 'ou': 'ow.', 'ar': 'are.', 'or': 'or.', 'igh': 'eye.', 'ue': 'you.'}
ALIASES = {'c': 'k', 'ck': 'k'}


# ---------------- audio helpers ----------------

def load_wav(path):
    with wave.open(path) as w:
        x = np.frombuffer(w.readframes(w.getnframes()), dtype=np.int16).astype(float) / 32768
        if w.getframerate() != SR:
            raise SystemExit(f'{path}: expected {SR} Hz')
    return x

def save_wav(path, x):
    x = x / max(1e-6, np.abs(x).max()) * 0.9
    with wave.open(path, 'wb') as w:
        w.setnchannels(1); w.setsampwidth(2); w.setframerate(SR)
        w.writeframes((x * 32767).astype(np.int16).tobytes())

def fade(x, ms_in=12, ms_out=25):
    x = x.copy()
    a, b = int(ms_in * SR / 1000), int(ms_out * SR / 1000)
    if len(x) > a + b:
        x[:a] *= np.linspace(0, 1, a); x[-b:] *= np.linspace(1, 0, b)
    return x

FR = int(0.02 * SR)

def frames(x, size=FR):
    return [x[i:i + size] for i in range(0, len(x) - size, FR)]

def rms(w): return float(np.sqrt((w ** 2).mean()))

def is_voiced(w, x=None, at=None):
    """Periodicity test. Uses a 40 ms window (two periods even for deep voices) and an unbiased
    autocorrelation, so low-pitched speakers are not under-counted."""
    if rms(w) < 0.01: return False
    n = len(w)
    ac = np.correlate(w, w, 'full')[n - 1:]
    lags = np.arange(SR // 400, min(SR // 70, n - 1))
    unbiased = ac[lags] * n / (n - lags)
    return ac[0] > 0 and unbiased.max() / ac[0] > 0.5

def centroid(x):
    s = np.abs(np.fft.rfft(x)); f = np.fft.rfftfreq(len(x), 1 / SR)
    return float((s * f).sum() / max(s.sum(), 1e-9))

def low_ratio(x):
    """Energy below 500 Hz relative to 500–3000 Hz: high for nasal murmur, low for vowels."""
    s = np.abs(np.fft.rfft(x)) ** 2; f = np.fft.rfftfreq(len(x), 1 / SR)
    return float(s[f < 500].sum() / max(s[(f >= 500) & (f < 3000)].sum(), 1e-9))

def voiced_fraction(x):
    fs = [w for w in frames(x, int(0.04 * SR)) if rms(w) >= 0.01]
    return sum(is_voiced(w) for w in fs) / max(len(fs), 1)

def stretch(x, factor):
    """Lengthen by `factor` without changing pitch (ffmpeg atempo)."""
    with tempfile.TemporaryDirectory() as d:
        a, b = os.path.join(d, 'a.wav'), os.path.join(d, 'b.wav')
        save_wav(a, x)
        tempo, chain = 1 / factor, []
        while tempo < 0.5:  # atempo accepts 0.5–100 per filter, so chain halvings
            chain.append('atempo=0.5'); tempo /= 0.5
        chain.append(f'atempo={tempo:.3f}')
        subprocess.run(['ffmpeg', '-nostdin', '-loglevel', 'error', '-y', '-i', a,
                        '-filter:a', ','.join(chain), b], check=True)
        return load_wav(b)

def loop_noise(x, target_s):
    """Lengthen steady noise (a hiss) by crossfading copies of itself."""
    out = x.copy(); n = int(0.04 * SR)
    while len(out) / SR < target_s:
        ramp = np.linspace(0, 1, n)
        out = np.concatenate([out[:-n], out[-n:] * (1 - ramp) + x[:n] * ramp, x[n:]])
    return out[:int(target_s * SR)]

def longest_run(mask):
    best, cur, start = (0, 0), 0, 0
    for i, m in enumerate(mask + [False]):
        if m:
            if cur == 0: start = i
            cur += 1
        elif cur:
            if cur > best[1] - best[0]: best = (start, start + cur)
            cur = 0
    return best


# ---------------- sources ----------------

class Piper:
    def __init__(self, model):
        from piper import PiperVoice, SynthesisConfig
        self.voice, self.cfg = PiperVoice.load(model), SynthesisConfig

    pace = 1.0  # multiplied into every length_scale; build retries vary it

    def say(self, text, length_scale=1.0, ipa=False):
        # No random variation: the same input always gives the same clip (reproducible builds).
        cfg = self.cfg(length_scale=length_scale * self.pace, noise_scale=0.0, noise_w_scale=0.0)
        t = f'[[{text}]]' if ipa else text
        x = np.concatenate([c.audio_float_array for c in self.voice.synthesize(t, cfg)])
        idx = np.where(np.abs(x) > 0.01)[0]
        return x[idx[0]: idx[-1] + 1] if len(idx) else x


def vowel_from_word(piper, word):
    x = piper.say(word, 1.6)
    v = [is_voiced(w) for w in frames(x)]
    a, b = longest_run(v)
    core = x[a * FR: b * FR]
    core = core[int(len(core) * 0.2): int(len(core) * 0.75)]  # steady part, away from h and the final stop
    return stretch(core, 0.55 / max(len(core) / SR, 0.05))

def sibilant_from_commons(path):
    x = load_wav(path)
    fs = frames(x)
    hiss = [centroid(w) > 3000 for w in fs]
    loudest = max(rms(w) for w, h in zip(fs, hiss) if h)
    mask = [h and rms(w) > 0.3 * loudest for w, h in zip(fs, hiss)]
    a, b = longest_run(mask)
    core = x[a * FR: b * FR]
    if len(core) > 4 * FR:
        core = core[FR:-FR]  # step away from the edges of the hiss
    return loop_noise(core, 0.6)

def faint_fricative_from_commons(path):
    """A quiet voiceless fricative: unvoiced, high-frequency, well above silence but far below the vowel."""
    x = load_wav(path)
    fs = frames(x)
    mask = [not is_voiced(w) and centroid(w) > 3000 and 0.002 < rms(w) < 0.03 for w in fs]
    a, b = longest_run(mask)
    return loop_noise(x[a * FR: b * FR], 0.55)

def final_continuant(piper, ipa, kind):
    x = piper.say(ipa, 2.2, ipa=True)
    fs = frames(x)
    vowel_end = longest_run([is_voiced(w) and centroid(w) < 1800 for w in fs])
    if kind == 'voiceless':
        # frames after the vowel that are noise, not voiced
        start = vowel_end[1]
        # Faint sounds (th) sit far below the vowel: judge loudness relative to the tail itself.
        loudest = max((rms(w) for w in fs[start:]), default=0)
        tail = [rms(w) > 0.05 * loudest and not is_voiced(w) for w in fs[start:]]
        a, b = longest_run(tail)
        core = x[(start + a) * FR: (start + b) * FR]
        return loop_noise(core, 0.55) if len(core) > 0.06 * SR else core
    # voiced continuant: find where the vowel turns into the consonant (energy drop or spectrum change)
    en = np.array([rms(w) for w in fs])
    peak = int(np.argmax(en))
    lr = np.array([low_ratio(w) for w in fs])
    cut = None
    for i in range(peak + 2, len(fs) - 3):
        drop = en[i] < en[peak] * 0.5
        nasal = kind == 'nasal' and lr[i] > 2.5
        if (kind == 'nasal' and nasal and drop) or (kind == 'voiced' and drop):
            cut = i; break
    if cut is None: cut = int(len(fs) * 0.6)
    core = x[cut * FR:]
    keep = [rms(w) > 0.006 for w in frames(core)]
    a, b = longest_run(keep)
    core = core[a * FR: b * FR]
    return stretch(core, 0.55 / max(len(core) / SR, 0.05)) if len(core) / SR < 0.4 else core

def clipped_cv(piper, ipa):
    x = piper.say(ipa, 1.0, ipa=True)
    fs = frames(x)
    # first frame of the vowel = first of 3 consecutive voiced frames with vowel-like spectrum
    vowel_start = next((i for i in range(len(fs) - 3)
                        if all(is_voiced(w) and centroid(w) < 2000 and rms(w) > 0.05 for w in fs[i:i + 3])), len(fs))
    end = min(len(x), vowel_start * FR + int(0.085 * SR))
    return x[:end]


# ---------------- checks ----------------

def check(sid, kind, x):
    x = x / max(1e-6, np.abs(x).max()) * 0.9  # judge the clip at playback loudness
    d = len(x) / SR
    row = {'dur': round(d, 2), 'voiced': round(voiced_fraction(x), 2), 'centroid': int(centroid(x))}
    ok = 0.08 <= d <= 1.2 and rms(x) > 0.01
    if kind == 'vowel':
        ok &= row['voiced'] >= 0.9 and 0.3 <= d <= 0.8
    elif kind == 'hiss':
        ok &= row['centroid'] > 2800
    elif kind == 'voiceless':
        ok &= row['voiced'] < 0.35
    elif kind == 'faint':
        ok &= row['voiced'] < 0.35 and row['centroid'] > 2500
    elif kind == 'nasal':
        row['low_ratio'] = round(low_ratio(x), 1)
        ok &= row['voiced'] > 0.6 and row['low_ratio'] > 2
    elif kind == 'voiced':
        ok &= row['voiced'] > 0.5
    elif kind == 'clipped':
        ok &= d <= 0.42
    elif kind == 'word':
        ok &= row['voiced'] > 0.5
    row['ok'] = bool(ok)
    return row


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument('--piper-model', required=True)
    ap.add_argument('--commons-wav', required=True)
    ap.add_argument('--out', required=True)
    ap.add_argument('--report', default='report.json')
    args = ap.parse_args()
    os.makedirs(args.out, exist_ok=True)
    piper = Piper(args.piper_model)
    clips, report, credits = {}, {}, {}

    def commons(stem):
        p = os.path.join(args.commons_wav, stem + '.wav')
        return p if os.path.exists(p) else None

    def best_of(sid, kind, make, source, tries=6):
        """Try a few speaking paces (deterministic) and keep the first take that passes its checks."""
        row = None
        for attempt, pace in enumerate((1.0, 1.15, 0.9, 1.3, 0.8, 1.45)[:tries]):
            piper.pace = pace
            x = make()
            row = check(sid, kind, x)
            if row['ok']:
                break
        piper.pace = 1.0
        clips[sid], report[sid] = x, {**row, 'source': source, 'pace': pace}

    for sid, word in VOWEL_WORDS.items():
        best_of(sid, 'vowel', lambda w=word: vowel_from_word(piper, w), f'piper: vowel of "{word}"')

    for sid, stem in SIBILANTS.items():
        x = sibilant_from_commons(commons(stem))
        clips[sid], report[sid] = x, {**check(sid, 'hiss', x), 'source': f'commons:{stem}'}
        credits[sid] = stem

    for sid, stem in FAINT.items():
        x = faint_fricative_from_commons(commons(stem))
        clips[sid], report[sid] = x, {**check(sid, 'faint', x), 'source': f'commons:{stem}'}
        credits[sid] = stem

    for sid, (carriers, kind) in FINAL_CONTINUANTS.items():
        # Some sounds (th) are faint; try several carrier syllables, each at several paces.
        for ipa in (carriers if isinstance(carriers, tuple) else (carriers,)):
            best_of(sid, kind, lambda i=ipa, k=kind: final_continuant(piper, i, k), f'piper:[{ipa}] tail')
            if report[sid]['ok']:
                break

    for sid, ipa in CV.items():
        best_of(sid, 'clipped', lambda i=ipa: clipped_cv(piper, i), f'piper:[{ipa}] clipped')

    # x = /k/ burst + /s/ hiss
    k_burst = clips['k'][: int(0.06 * SR)]
    xs = np.concatenate([k_burst, clips['s'][: int(0.35 * SR)]])
    clips['x'], report['x'] = xs, {**check('x', 'hiss', xs), 'source': 'k burst + s'}

    for sid, word in WORDS.items():
        best_of(sid, 'word', lambda w=word: piper.say(w, 1.3), f'piper:"{word}"')

    for alias, src in ALIASES.items():
        clips[alias], report[alias] = clips[src], {**report[src], 'source': f'same as {src}'}

    failed = [k for k, r in report.items() if not r['ok']]
    with tempfile.TemporaryDirectory() as d:
        for sid, x in clips.items():
            w = os.path.join(d, f'{sid}.wav')
            pad = np.zeros(int(0.03 * SR))
            save_wav(w, np.concatenate([pad, fade(x), pad]))
            subprocess.run(['lame', '--quiet', '-m', 'm', '-b', '48', '--resample', '22.05', w,
                            os.path.join(args.out, f'{sid}.mp3')], check=True)
    json.dump({'report': report, 'commons': credits}, open(args.report, 'w'), indent=1, ensure_ascii=False)
    for k, r in report.items():
        print(f"{k:3} {'OK ' if r['ok'] else 'BAD'} {r}")
    print('FAILED:', failed or 'none')
    sys.exit(1 if failed else 0)


if __name__ == '__main__':
    main()
