"""
Build the pure phonics sound clips in public/audio/phonics/<id>.mp3 with one natural voice
(Kokoro-82M, Apache-2.0, voice "af_heart") and verify every clip acoustically.

Why cut sounds out of syllables: a speech model asked for a lone consonant ("s") tends to add a
vowel, and stretching audio afterwards makes it sound robotic. So each sound is spoken inside a
short syllable, slowly (the voice itself slows down, nothing is time-stretched), and cut at the
acoustic boundary:
  * Short vowels: the vowel of h_t / p_t words (voiceless both sides, so the voiced stretch IS the vowel).
  * Long vowels and teams (ai ee igh oa oo ue ar or ou): the vowel on its own – it is a whole syllable.
  * Voiceless fricatives (s sh f th): the hiss after a vowel ("iss"), lengthened by looping the hiss.
  * Voiced continuants (v z m n ng l): the tail after "uh" ("uhv").
  * Stops, affricates, glides (b c d g h j k p q r t w y, ch, ck): consonant + a very short "uh"
    (about 70 ms), the way phonics teachers model them.
  * x: the k burst followed by the s hiss.

Usage (needs numpy, scipy, kokoro-onnx and ffmpeg with libmp3lame):
  python build_kokoro.py --kokoro-dir path/with/kokoro-v1.0.onnx+voices-v1.0.bin --out ../../public/audio/phonics
"""
import argparse, json, os, subprocess, sys, tempfile
import numpy as np
from scipy.signal import resample_poly

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import build as B  # acoustic helpers and checks
from build import SR, FR, frames, rms, is_voiced, centroid, longest_run, loop_noise, check, save_wav, fade

VOICE = 'af_heart'

SHORT_VOWELS = {'a': 'hˈæt', 'e': 'pˈɛt', 'i': 'hˈɪt', 'o': 'hˈɑt', 'u': 'hˈʌt'}
WHOLE_VOWELS = {'ai': 'ˈeɪ', 'ee': 'ˈiː', 'igh': 'ˈaɪ', 'oa': 'ˈoʊ', 'oo': 'ˈuː', 'ue': 'jˈuː',
                'ar': 'ˈɑːɹ', 'or': 'ˈɔːɹ', 'ou': 'ˈaʊ'}
HISSES = {'s': 'ˈɪs', 'sh': 'ˈɪʃ', 'f': 'ˈɪf', 'th': 'ˈɪθ'}
VOICED_TAILS = {'v': ('ˈʌv', 'voiced'), 'z': ('ˈʌz', 'voiced'), 'm': ('ˈʌm', 'nasal'),
                'n': ('ˈʌn', 'nasal'), 'ng': ('ˈʌŋ', 'nasal'), 'l': ('ˈʌl', 'voiced')}
CV = {'b': 'bˈʌ', 'd': 'dˈʌ', 'g': 'ɡˈʌ', 'p': 'pˈʌ', 't': 'tˈʌ', 'k': 'kˈʌ', 'j': 'ʤˈʌ', 'ch': 'ʧˈʌ',
      'w': 'wˈʌ', 'y': 'jˈʌ', 'h': 'hˈʌ', 'q': 'kwˈʌ', 'r': 'ɹˈʌ'}
ALIASES = {'c': 'k', 'ck': 'k'}


class Voice:
    def __init__(self, d):
        from kokoro_onnx import Kokoro
        self.k = Kokoro(os.path.join(d, 'kokoro-v1.0.onnx'), os.path.join(d, 'voices-v1.0.bin'))

    def say(self, ipa, speed):
        s, sr = self.k.create(ipa, voice=VOICE, speed=speed, lang='en-us', is_phonemes=True)
        x = resample_poly(np.asarray(s, dtype=float), SR, sr)
        idx = np.where(np.abs(x) > 0.01)[0]
        x = x[idx[0]: idx[-1] + 1] if len(idx) else x
        return x / max(1e-6, np.abs(x).max()) * 0.9


def voiced_core(x):
    v = [is_voiced(w) for w in frames(x)]
    a, b = longest_run(v)
    return a, b


def short_vowel(x):
    a, b = voiced_core(x)
    core = x[a * FR: b * FR]
    return core[int(len(core) * 0.12): int(len(core) * 0.88)]


def hiss_tail(x):
    _, end = voiced_core(x)
    fs = frames(x)
    loudest = max((rms(w) for w in fs[end:]), default=0)
    tail = [rms(w) > 0.08 * loudest and not is_voiced(w) for w in fs[end:]]
    a, b = longest_run(tail)
    core = x[(end + a) * FR: (end + b) * FR]
    if len(core) > 4 * FR:
        core = core[FR:-FR]
    return loop_noise(core, 0.55) if len(core) > 0.05 * SR else core


def _voiced_tail(x, kind):
    fs = frames(x)
    en = np.array([rms(w) for w in fs])
    peak = int(np.argmax(en))
    lr = np.array([B.low_ratio(w) for w in fs])
    cut = None
    for i in range(peak + 2, len(fs) - 3):
        drop = en[i] < en[peak] * 0.55
        if (kind == 'nasal' and lr[i] > 2.5 and drop) or (kind == 'voiced' and drop):
            cut = i
            break
    if cut is None:
        cut = int(len(fs) * 0.55)
    core = x[cut * FR:]
    keep = [rms(w) > 0.006 for w in frames(core)]
    a, b = longest_run(keep)
    return core[a * FR: b * FR]


def clipped_cv(x, vowel_ms=70, min_ms=140):
    """Consonant + ~70 ms of the vowel; glides (w y r) blend into the vowel, so keep at least min_ms."""
    fs = frames(x)
    start = next((i for i in range(len(fs) - 3)
                  if all(is_voiced(w) and centroid(w) < 2200 and rms(w) > 0.05 for w in fs[i:i + 3])), len(fs))
    end = max(start * FR + int(vowel_ms / 1000 * SR), int(min_ms / 1000 * SR))
    return x[:min(len(x), end)]


def checked(sid, kind, x):
    """build.check, adapted to natural (unstretched) speech: short vowels are 0.2–0.8 s; every
    consonant must last long enough to be heard (>= 0.12 s, continuants >= 0.2 s)."""
    row = check(sid, 'voiced' if kind == 'vowel' else kind, x)
    d = row['dur']
    if kind == 'vowel':
        row['ok'] = row['ok'] and row['voiced'] >= 0.9 and 0.2 <= d <= 0.8
    elif kind in ('voiced', 'nasal'):
        row['ok'] = row['ok'] and d >= 0.2
    elif kind == 'clipped':
        row['ok'] = row['ok'] and d >= 0.12
    return row


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument('--kokoro-dir', required=True)
    ap.add_argument('--out', required=True)
    ap.add_argument('--report', default='report.json')
    args = ap.parse_args()
    os.makedirs(args.out, exist_ok=True)
    v = Voice(args.kokoro_dir)
    clips, report = {}, {}

    def best_of(sid, kind, make, source, speeds=(0.7, 0.6, 0.8, 0.9, 0.55, 1.0)):
        """Try a few speaking speeds (deterministic) and keep the first take that passes its checks."""
        for speed in speeds:
            x = make(speed)
            row = checked(sid, kind, x)
            if row['ok']:
                break
        clips[sid], report[sid] = x, {**row, 'source': source, 'speed': speed}

    for sid, ipa in SHORT_VOWELS.items():
        best_of(sid, 'vowel', lambda sp, i=ipa: short_vowel(v.say(i, sp)), f'vowel of [{ipa}]', (0.6, 0.55, 0.7, 0.5, 0.8))
    for sid, ipa in WHOLE_VOWELS.items():
        best_of(sid, 'word', lambda sp, i=ipa: v.say(i, sp), f'[{ipa}]', (0.8, 0.9, 0.7, 1.0))
    for sid, ipa in HISSES.items():
        kind = 'faint' if sid == 'th' else 'hiss' if sid in ('s', 'sh') else 'voiceless'
        best_of(sid, kind, lambda sp, i=ipa: hiss_tail(v.say(i, sp)), f'hiss after [{ipa}]', (0.6, 0.5, 0.7, 0.8, 0.45))
    for sid, (ipa, kind) in VOICED_TAILS.items():
        best_of(sid, kind, lambda sp, i=ipa, k=kind: _voiced_tail(v.say(i, sp), k), f'tail of [{ipa}]', (0.6, 0.5, 0.45, 0.4, 0.7))
    for sid, ipa in CV.items():
        best_of(sid, 'clipped', lambda sp, i=ipa: clipped_cv(v.say(i, sp)), f'[{ipa}] clipped', (0.9, 0.8, 1.0, 0.7))

    k_burst = clips['k'][: int(0.07 * SR)]
    xs = np.concatenate([k_burst, clips['s'][: int(0.35 * SR)]])
    clips['x'], report['x'] = xs, {**check('x', 'hiss', xs), 'source': 'k burst + s'}
    for alias, src in ALIASES.items():
        clips[alias], report[alias] = clips[src], {**report[src], 'source': f'same as {src}'}

    with tempfile.TemporaryDirectory() as d:
        for sid, x in clips.items():
            w = os.path.join(d, f'{sid}.wav')
            pad = np.zeros(int(0.03 * SR))
            save_wav(w, np.concatenate([pad, fade(x, 8, 30), pad]))
            subprocess.run(['ffmpeg', '-nostdin', '-loglevel', 'error', '-y', '-i', w, '-ac', '1', '-ar', '22050',
                            '-codec:a', 'libmp3lame', '-b:a', '48k', os.path.join(args.out, f'{sid}.mp3')], check=True)
    json.dump(report, open(args.report, 'w'), indent=1, ensure_ascii=False)
    failed = [k for k, r in report.items() if not r['ok']]
    for k, r in report.items():
        print(f"{k:3} {'OK ' if r['ok'] else 'BAD'} {r}")
    print('FAILED:', failed or 'none')
    sys.exit(1 if failed else 0)


if __name__ == '__main__':
    main()
