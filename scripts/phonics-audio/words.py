"""
Record every word, sentence and phrase of the phonics games in public/audio/words/<slug>.mp3.

  node scripts/phonics-audio/list.mjs > list.json
  python scripts/phonics-audio/words.py --kokoro kokoro/ --list list.json      (needs piper-tts for espeak-ng, onnxruntime, ffmpeg)

A word that the games split into sounds must be pronounced with exactly those sounds, or the build stops.
"""
import argparse, json, os, re, sys
from kokoro import HERE, Kokoro, from_espeak, ipa_of, save_mp3, trim

ap = argparse.ArgumentParser()
ap.add_argument('--kokoro', required=True)
ap.add_argument('--list', required=True)
ap.add_argument('--part', default='0/1', help='do every nth item: 0/4 … 3/4 to share the work')
ap.add_argument('--only', help='comma-separated slugs')
ap.add_argument('--check', action='store_true', help='only compare the pronunciations')
args = ap.parse_args()

OUT = os.path.join(HERE, '../../public/audio/words')
os.makedirs(OUT, exist_ok=True)
slug = lambda t: re.sub(r'[^a-z0-9]+', '-', re.sub('[’\']', '', t.lower())).strip('-')

from piper.phonemize_espeak import EspeakPhonemizer
espeak = EspeakPhonemizer()
# Words espeak gets wrong when it sees them alone.
FIX = {'a': 'ə', 'the': 'ðə', 'tear': 'tˈɪɹ', 'to': 'tˈu', 'yo-yo': 'jˈOjˌO', 'i': 'ˈI'}

# Said slowly, the vowel of these drifts (a recogniser heard "bad" for bed), so they are said at normal speed.
BRISK = {'bed', 'shell', 'net', 'nut', 'tub'}


def ipa(item):
    if item.get('sounds'):
        return ipa_of(item['sounds'])
    if item['text'].lower() in FIX:
        return FIX[item['text'].lower()]
    return ' '.join(from_espeak(''.join(s)) for s in espeak.phonemize('en-us', item['text']))


items = json.load(open(args.list))
wrong = []
for it in items:
    if it.get('units'):
        plain = lambda s: re.sub('[ˈˌ. ]', '', s).replace('ɔ', 'ɑ').replace('ɪŋ', 'iŋ')
        if plain(ipa(it)) != plain(ipa_of(it['units'])):
            wrong.append((it['text'], ipa(it), ipa_of(it['units'])))
if args.check or wrong:
    print('Different sounds:', wrong)
    sys.exit(1 if wrong else 0)

n, of = map(int, args.part.split('/'))
only = set(args.only.split(',')) if args.only else None
voice = Kokoro(args.kokoro)
for i, it in enumerate(items):
    name = slug(it['text'])
    if i % of != n or (only and name not in only):
        continue
    s = ipa(it).rstrip('.')
    x = voice.word(s, 1.0 if name in BRISK else 0.85) if len(it['text'].split()) <= 3 else trim(voice.run(s if s[-1] in '!?' else s + '.', 0.85)[0])
    save_mp3(os.path.join(OUT, f'{name}.mp3'), x)
    print(name, round(len(x) / 24000, 2), flush=True)
