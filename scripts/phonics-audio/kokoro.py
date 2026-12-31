"""Shared by words.py and sounds.py: the Kokoro voice (Apache 2.0), with the exact time of every sound it says."""
import json, os, re, subprocess, tempfile, wave
import numpy as np
import onnxruntime as ort

SR = 24000
HERE = os.path.dirname(os.path.abspath(__file__))


class Kokoro:
    def __init__(self, folder, voice='af_heart', threads=1):
        so = ort.SessionOptions()
        so.intra_op_num_threads = threads
        self.net = ort.InferenceSession(os.path.join(folder, 'model_ts.onnx'), so)
        self.vocab = json.load(open(os.path.join(folder, 'tokenizer.json')))['model']['vocab']
        self.style = np.fromfile(os.path.join(folder, f'{voice}.bin'), np.float32).reshape(-1, 1, 256)

    def run(self, ipa, speed):
        """The sound wave, and the sample where each character of `ipa` starts (index 0 is the lead-in silence)."""
        ids = [self.vocab[c] for c in ipa]
        wav, durations = self.net.run(None, {
            self.net.get_inputs()[0].name: np.array([[0, *ids, 0]], np.int64),
            'style': self.style[len(ids)], 'speed': np.array([speed], np.float32)})
        wav, durations = wav.squeeze(), durations.squeeze()
        # The reported times run 3 frames (75 ms) late; Kokoro's own library subtracts them too.
        at = (np.r_[0, np.cumsum(durations)] - 3) * (len(wav) / durations.sum())
        return wav, np.maximum(at, 0)

    # On its own a short word gets a stray "uh" in front, so it is said after a pause and cut out there.
    CARRIER = 'sˈA ðə wˈɜɹd. '

    def word(self, ipa, speed=0.85):
        wav, at = self.run(f'{self.CARRIER}{ipa}.', speed)
        n = len(self.CARRIER)
        # Cut at the quietest 20 ms of the pause. ('valid': half-empty windows at the edges would look quiet.)
        a, b, w = int(at[n - 1]), int(at[n + 1]) + SR // 50, SR // 50
        quiet = np.convolve(wav[a:b] ** 2, np.ones(w), 'valid')
        return trim(wav[a + int(np.argmin(quiet)) + w // 2:])


def trim(x, before=0.03, after=0.08, floor=0.006):
    loud = np.where(np.abs(x) > floor * np.abs(x).max())[0]
    y = x[max(0, loud[0] - int(before * SR)): loud[-1] + int(after * SR)].copy()
    return fade(y, 5, 15)


def fade(x, ms_in, ms_out):
    x = x.copy()
    a, b = int(ms_in * SR / 1000), int(ms_out * SR / 1000)
    x[:a] *= np.linspace(0, 1, a)
    x[-b:] *= np.linspace(1, 0, b)
    return x


def save_mp3(path, x, peak=0.85, kbps=40):
    x = x / max(1e-6, np.abs(x).max()) * peak
    with tempfile.TemporaryDirectory() as d:
        w = os.path.join(d, 'a.wav')
        with wave.open(w, 'wb') as f:
            f.setnchannels(1); f.setsampwidth(2); f.setframerate(SR)
            f.writeframes((x * 32767).astype(np.int16).tobytes())
        subprocess.run(['ffmpeg', '-nostdin', '-loglevel', 'error', '-y', '-i', w, '-ac', '1', '-b:a', f'{kbps}k', '-map_metadata', '-1', path], check=True)


# The IPA of every sound the games name, in Kokoro's spelling (A = eɪ, I = aɪ, O = oʊ, W = aʊ, Y = ɔɪ).
SOUND_IPA = {
    'a': 'æ', 'b': 'b', 'c': 'k', 'd': 'd', 'e': 'ɛ', 'f': 'f', 'g': 'ɡ', 'h': 'h', 'i': 'ɪ', 'j': 'ʤ', 'k': 'k', 'l': 'l', 'm': 'm',
    'n': 'n', 'o': 'ɑ', 'p': 'p', 'q': 'kw', 'r': 'ɹ', 's': 's', 't': 't', 'u': 'ʌ', 'v': 'v', 'w': 'w', 'x': 'ks', 'y': 'j', 'z': 'z',
    'sh': 'ʃ', 'ch': 'ʧ', 'th': 'θ', 'ck': 'k', 'ng': 'ŋ', 'nk': 'ŋk', 'ee': 'i', 'ea': 'i', 'oo': 'u', 'ai': 'A', 'ay': 'A', 'oa': 'O',
    'igh': 'I', 'ou': 'W', 'ow': 'W', 'oi': 'Y', 'oy': 'Y', 'ar': 'ɑɹ', 'or': 'ɔɹ', 'er': 'ɜɹ', 'ir': 'ɜɹ', 'ur': 'ɜɹ', 'aw': 'ɔ',
    'air': 'ɛɹ', 'ear': 'ɪɹ', 'll': 'l', 'ss': 's', 'ff': 'f', 'zz': 'z', 'wh': 'w', 'qu': 'kw',
}
VOWEL = re.compile('[æɛɪɑʌiuAOIWYɔɜə]')


def ipa_of(units):
    """Sound units -> IPA with the stress mark in front of the first vowel."""
    s = ''.join(SOUND_IPA[u] for u in units)
    m = VOWEL.search(s)
    return s[:m.start()] + 'ˈ' + s[m.start():]


def from_espeak(ipa):
    """espeak-ng's American spelling of the same sounds -> Kokoro's."""
    for a, b in (('tʃ', 'ʧ'), ('dʒ', 'ʤ'), ('eɪ', 'A'), ('aɪ', 'I'), ('aʊ', 'W'), ('ɔɪ', 'Y'), ('oʊ', 'O'), ('oːɹ', 'ɔɹ'), ('ɜː', 'ɜɹ'),
                 ('ɚ', 'əɹ'), ('ɐ', 'ə'), ('ᵻ', 'ɪ'), ('ː', ''), ('\u0303', '')):
        ipa = ipa.replace(a, b)
    return ipa
