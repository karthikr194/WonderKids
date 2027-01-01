"""
Make the single phonics sounds in public/audio/phonics/<id>.mp3 and check each one acoustically.

  python scripts/phonics-audio/sounds.py --kokoro kokoro/ --piper en_US-kristin-medium.onnx      (see README.md)

The voice reports when each sound starts, so a sound is cut out exactly instead of being guessed from the wave:
  * short and long vowels: from the steady middle of a slow syllable (Piper's "kristin" voice, which holds
    vowels longest). Checked: the two main
    resonances (formants F1, F2) must be close to published values for American women, so "a", "e" and "u"
    can never end up sounding alike.
  * m n ng l f v s z sh th: the end of a slow syllable ("ummm"). Checked: voiced or not, and how high the hiss is.
  * p t k ch h: only the puff of air, with no "uh" after it. Checked: no voice.
  * b d g j w y r qu: said with the shortest possible "uh", because they cannot be said without a vowel.
  * ai, igh, oi, ar, ... : the whole sound.
"""
import argparse, os, sys
import numpy as np
from scipy.signal import resample_poly
from kokoro import HERE, SOUND_IPA, SR, Kokoro, fade, save_mp3, trim

# F1, F2 in Hz (Peterson & Barney 1952 and Hillenbrand et al. 1995, women).
VOWELS = {'a': (860, 2050), 'e': (630, 2150), 'i': (450, 2300), 'o': (850, 1220), 'u': (753, 1400), 'ee': (350, 2780), 'oo': (390, 1050), 'aw': (650, 980)}
HELD = {'m': 'hum', 'n': 'hum', 'ng': 'hum', 'l': 'hum', 'v': 'buzz', 'z': 'buzz', 'f': 'hiss', 's': 'hiss', 'sh': 'hiss', 'th': 'hiss'}
PUFF = ['p', 't', 'k', 'ch', 'h']
SHORT = ['b', 'd', 'g', 'j', 'w', 'y', 'r', 'q']
WHOLE = ['ai', 'oa', 'igh', 'ou', 'oi', 'ar', 'or', 'er', 'air', 'ear']
HUMAN = ['s', 'sh', 'th', 'z', 'x']  # recordings of people, made by build.py: these are left alone
SAME = {'c': 'k', 'ck': 'k', 'ay': 'ai', 'ea': 'ee', 'oy': 'oi', 'ow': 'ou', 'ir': 'er', 'ur': 'er'}


def rms(w): return float(np.sqrt((w ** 2).mean()))

def voiced_fraction(x):
    n, hits, total = int(0.04 * SR), 0, 0
    for i in range(0, len(x) - n, n // 2):
        w = x[i:i + n]
        if rms(w) < 0.1 * np.abs(x).max() * 0.3: continue
        total += 1
        ac = np.correlate(w, w, 'full')[n - 1:]
        lags = np.arange(SR // 350, SR // 110)
        hits += (ac[lags] * n / (n - lags)).max() / ac[0] > 0.5
    return hits / max(total, 1)

def centroid(x):
    s = np.abs(np.fft.rfft(x)) ** 2
    return float((s * np.fft.rfftfreq(len(x), 1 / SR)).sum() / s.sum())

def formants(x):
    """F1 and F2 by linear prediction at 11 kHz."""
    sr, order = 11000, 11
    y, n = resample_poly(x, 11, 24), int(0.035 * sr)
    found = []
    for c in range(0, len(y) - n, n // 3):
        w = np.append(y[c], y[c + 1:c + n] - 0.97 * y[c:c + n - 1]) * np.hamming(n)
        ac = np.correlate(w, w, 'full')[n - 1:n + order]
        r = ac[np.abs(np.subtract.outer(np.arange(order), np.arange(order)))] + np.eye(order) * ac[0] * 1e-5
        roots = np.roots(np.r_[1, -np.linalg.solve(r, ac[1:order + 1])])
        roots = roots[roots.imag > 1e-3]
        f, width = np.angle(roots) * sr / 2 / np.pi, -np.log(np.abs(roots)) * sr / np.pi
        f = np.sort(f[(width < 500) & (f > 250) & (f < 5000)])
        if len(f) > 1: found.append(f[:2])
    return np.median(found, 0) if found else np.array([1.0, 1.0])

def distance(f, target): return float(abs(np.log(f[0] / target[0])) + abs(np.log(f[1] / target[1])))


PIPER_IPA = {'a': 'æ', 'e': 'ɛ', 'i': 'ɪ', 'o': 'ɑː', 'u': 'ʌ', 'ee': 'iː', 'oo': 'uː', 'aw': 'ɔː'}
AROUND = ('bˈ{}b', 'hˈ{}', 'hˈ{}v', 'wˈ{}f', 'bˈ{}d', 'hˈ{}d', 'bˈ{}ɡ', 'wˈ{}l')


class Maker:
    def __init__(self, voice, piper_model):
        from piper import PiperVoice, SynthesisConfig
        self.voice, self.piper, self.synthesis = voice, PiperVoice.load(piper_model), SynthesisConfig

    def spans(self, ipa, speed):
        n = len(self.voice.CARRIER)
        wav, at = self.voice.run(f'{self.voice.CARRIER}{ipa}.', speed)
        return wav, [int(t) for t in at[n + 1:]]  # start of each character of ipa, then of the full stop

    def vowel(self, sid):
        """The 0.4 s of a slowly said vowel whose resonances are closest to the target."""
        best = None
        for around in AROUND:
            for slow in (1.8, 3.0):
                cfg = self.synthesis(length_scale=slow, noise_scale=0.0, noise_w_scale=0.0)
                x = np.concatenate([c.audio_float_array for c in self.piper.synthesize(f'[[{around.format(PIPER_IPA[sid])}]]', cfg)])
                x = resample_poly(x, 160, 147)  # 22050 -> 24000 Hz
                for size, start in [(int(l * SR), i) for l in (0.4, 0.3) for i in range(0, len(x) - int(l * SR), SR // 40)]:
                    y = x[start:start + size]
                    parts = np.array_split(y, 4)
                    if min(map(rms, parts)) < 0.45 * max(map(rms, parts)) or voiced_fraction(y) < 0.9: continue
                    # Steady: the resonances must be right at the start and at the end, not only on average.
                    d = distance(formants(y), VOWELS[sid]) + 0.5 * max(distance(formants(p), VOWELS[sid]) for p in np.array_split(y, 2))
                    if best is None or d < best[0]: best = (d, y)
        return fade(best[1], 25, 70)

    def held(self, sid):
        if sid in ('l', 'v', 'z'):  # these keep their voice only between two vowels
            wav, at = self.spans(f'ˈʌ{SOUND_IPA[sid] * 4}ˈʌ', 0.6)
            return fade(wav[at[2] + SR // 20:at[6] - SR // 20], 25, 40)
        wav, at = self.spans(f'ˈʌ{SOUND_IPA[sid] * 4}', 0.6)
        x = trim(wav[at[2] + SR // 16:at[6] + SR // 5], 0, 0.02, 0.08)
        return fade(x[:int(0.55 * SR)], 20, 60)

    def puff(self, sid):
        wav, at = self.spans(f'{SOUND_IPA[sid]}ˈʌ', 0.7)
        x = wav[at[0] - SR // 20:at[3]]  # the pause before it is silent, and the puff can start early
        # The voice starts where the regular beat of the vowel begins: stop just before it.
        n = int(0.03 * SR)
        for i in range(0, len(x) - n, SR // 500):
            w = x[i:i + n]
            ac = np.correlate(w, w, 'full')[n - 1:]
            lags = np.arange(SR // 350, SR // 140)
            if rms(w) > 0.15 * np.abs(x).max() * 0.3 and centroid(w) < 1500 and (ac[lags] * n / (n - lags)).max() / ac[0] > 0.6: break
        i += n // 4
        return fade(trim(x[:i], 0.005, 0, 0.03), 2, 12)

    def short(self, sid):
        wav, at = self.spans(f'{SOUND_IPA[sid]}ˈʌ', 0.8)
        vowel = at[len(SOUND_IPA[sid]) + 1]
        return fade(trim(wav[at[0] - SR // 40:vowel + int(0.1 * SR)], 0.01, 0), 5, 45)

    def ending(self, ipa, first):
        wav, at = self.spans(ipa, 0.7)
        return fade(trim(wav[at[first]:at[-1] + SR // 5], 0, 0.03), 5, 30)

    def make(self, sid):
        if sid in VOWELS: return self.vowel(sid)
        if sid in HELD: return self.held(sid)
        if sid in PUFF: return self.puff(sid)
        if sid in SHORT: return self.short(sid)
        if sid == 'x': return self.ending('ˈɑks', 2)
        if sid == 'nk': return self.ending('ˈɪŋk', 2)
        if sid == 'ue': return self.voice.word('jˈu', 0.7)
        return self.voice.word('ˈ' + SOUND_IPA[sid], 0.7)


def check(sid, x):
    voiced, high, long = voiced_fraction(x), centroid(x), len(x) / SR
    info = f'{long:.2f}s voiced {voiced:.2f} centre {high:.0f}Hz'
    if sid in VOWELS:
        f = formants(x)
        own = distance(f, VOWELS[sid])
        nearest = min(VOWELS, key=lambda v: distance(f, VOWELS[v]))
        return own < 0.3 and nearest == sid and voiced > 0.8, f'{info} F1 {f[0]:.0f} F2 {f[1]:.0f} (want {VOWELS[sid]})'
    if sid in ('m', 'n', 'ng', 'l'): return voiced > 0.7 and high < 900 and long > 0.15, info
    if sid in ('v', 'z'): return voiced > 0.4 and long > 0.12, info
    if sid in ('f', 's', 'sh', 'th'): return voiced < 0.3 and high > {'s': 5000, 'sh': 2500}.get(sid, 1500) and long > 0.12, info
    if sid in PUFF: return voiced < 0.35 and 0.02 < long < 0.35, info
    if sid in SHORT: return long < 0.36, info
    return 0.1 < long < 1.1, info


if __name__ == '__main__':
    ap = argparse.ArgumentParser()
    ap.add_argument('--kokoro', required=True)
    ap.add_argument('--piper', required=True, help='en_US-kristin-medium.onnx')
    ap.add_argument('--only')
    ap.add_argument('--out', default=os.path.join(HERE, '../../public/audio/phonics'))
    args = ap.parse_args()
    maker = Maker(Kokoro(args.kokoro, threads=2), args.piper)
    ids = args.only.split(',') if args.only else [i for i in [*VOWELS, *HELD, *PUFF, *SHORT, 'nk', 'ue', *WHOLE] if i not in HUMAN]
    os.makedirs(args.out, exist_ok=True)
    bad = []
    for sid in ids:
        x = maker.make(sid)
        ok, info = check(sid, x)
        print(f"{sid:4} {'ok ' if ok else 'BAD'} {info}", flush=True)
        if not ok: bad.append(sid)
        for name in [sid, *[k for k, v in SAME.items() if v == sid]]:
            save_mp3(os.path.join(args.out, f'{name}.mp3'), np.r_[np.zeros(SR // 50), x, np.zeros(SR // 50)], kbps=48)
    print('Failed:', bad or 'none')
    sys.exit(1 if bad else 0)
