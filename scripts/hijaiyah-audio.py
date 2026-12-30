#!/usr/bin/env python3
"""Builds the Hijaiyah letter recordings in public/audio/hijaiyah/.

Usage: python3 -I scripts/hijaiyah-audio.py DOWNLOADS SHEET

DOWNLOADS holds the two source files (fetched when missing, about 240 MB):
  letters.zip  huggingface.co/datasets/Reinjin/Pelafalan_Huruf_Hijaiyah (AFL-3.0)
  names.ogg    Wikimedia Commons, Arabic alphabet read by Ibraheem alex (GFDL 1.2+)
SHEET receives a page for checking every clip by ear.

A recording judged wrong is replaced by naming another take in hijaiyah-takes.json,
next to this script, as {"ba-a": "<file name inside letters.zip>"}.
Needs ffmpeg.
"""
import array, io, json, re, shutil, subprocess, sys, urllib.request, wave, zipfile
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
OUT = ROOT / 'public' / 'audio' / 'hijaiyah'
# The ids of src/themes/hijaiyah/data.ts, in the order both sources use.
LETTERS = ('alif ba ta tsa jim hha kho dal dzal ro zai sin syin shod dhod tho zho ain ghoin '
           'fa qof kaf lam mim nun wau hah ya').split()
# Arabic order puts ha before waw, the reverse of the order taught in Indonesia.
SPOKEN = [*LETTERS[:25], 'hah', 'wau', 'ya']
VOWELS = {'fathah': 'a', 'kasroh': 'i', 'dommah': 'u'}
SOURCES = {
    'letters.zip': 'https://huggingface.co/datasets/Reinjin/Pelafalan_Huruf_Hijaiyah/resolve/main/dataset.zip',
    'names.ogg': 'https://commons.wikimedia.org/wiki/Special:FilePath/%D8%AD%D8%B1%D9%88%D9%81_%D8%A7%D9%84%D8%A3%D8%A8%D8%AC%D8%AF%D9%8A%D8%A9_%D8%A7%D9%84%D8%B9%D8%B1%D8%A8%D9%8A%D8%A9_Arabic_alphabet.ogg',
}
LICENCES = {
    'LICENSE-AFL-3.0.txt': 'https://raw.githubusercontent.com/spdx/license-list-data/main/text/AFL-3.0.txt',
    'LICENSE-GFDL-1.3.txt': 'https://raw.githubusercontent.com/spdx/license-list-data/main/text/GFDL-1.3-only.txt',
}
CREDITS = """Hijaiyah recordings used by BomiGames

Letters with fathah, kasrah and dhammah (files <letter>-a, -i, -u.mp3)
  "Pelafalan Huruf Hijaiyah" by Reinjin: students of Pondok Tahfidz Yanbuul Qur'an
  Menawan, Kudus. https://huggingface.co/datasets/Reinjin/Pelafalan_Huruf_Hijaiyah
  Licence: Academic Free License 3.0 (LICENSE-AFL-3.0.txt).
  Changes: one take chosen per sound, silence trimmed, level evened, MP3.

Letter names (files nama-<letter>.mp3)
  "Arabic alphabet" read by Ibraheem alex (Arabic Wikipedia), from Wikimedia Commons.
  https://commons.wikimedia.org/wiki/File:%D8%AD%D8%B1%D9%88%D9%81_%D8%A7%D9%84%D8%A3%D8%A8%D8%AC%D8%AF%D9%8A%D8%A9_%D8%A7%D9%84%D8%B9%D8%B1%D8%A8%D9%8A%D8%A9_Arabic_alphabet.ogg
  Licence: GNU Free Documentation License 1.2 or later, no invariant sections;
  distributed here under 1.3 (LICENSE-GFDL-1.3.txt).
  Changes: cut into one file per letter, level evened, MP3.

Words of the Quran (files kata-<surah>_<verse>_<word>.mp3)
  "quran_word_by_word_audio" by QuranHive.
  https://huggingface.co/datasets/quranhive/quran_word_by_word_audio
  Licence: CC BY 4.0, https://creativecommons.org/licenses/by/4.0/
  Changes: mono MP3.

Text of those words
  Tanzil Project, https://tanzil.net, "simple" text, CC BY 3.0. Copyright (C) 2007-2026
  Tanzil Project. The words are copied unchanged.
"""


def fetch(url, path):
    if path.exists():
        return
    print('downloading', path.name)
    request = urllib.request.Request(url, headers={'User-Agent': 'audio-build-script'})
    part = path.with_suffix(path.suffix + '.part')
    with urllib.request.urlopen(request) as response, part.open('wb') as out:
        shutil.copyfileobj(response, out)
    part.rename(path)


def ffmpeg(args, data=None):
    return subprocess.run(['ffmpeg', '-v', 'error', '-y', *args], input=data, capture_output=True, check=True)


def encode(source, target, extra=(), data=None):
    ffmpeg([*extra, '-i', source, '-af', 'loudnorm=I=-16:TP=-1.5,afade=t=in:d=0.01',
            '-ac', '1', '-ar', '44100', '-b:a', '64k', str(target)], data)


def measure(blob):
    """Seconds of speech, its start and end, and how far it stands above the noise."""
    pcm = ffmpeg(['-i', 'pipe:0', '-ac', '1', '-ar', '16000', '-f', 's16le', 'pipe:1'], blob).stdout
    samples = array.array('h', pcm)
    step = 320  # 20 ms
    levels = [(sum(s * s for s in samples[i:i + step]) / step) ** 0.5 for i in range(0, len(samples) - step, step)]
    if len(levels) < 5:
        return None
    peak = max(levels)
    loud = [i for i, v in enumerate(levels) if v > peak * 0.12]
    if peak < 500 or not loud:
        return None
    quiet = sorted(levels)[len(levels) // 10] + 1
    start, end = max(0, loud[0] - 3) * 0.02, (loud[-1] + 6) * 0.02
    clipped = sum(abs(s) > 32000 for s in samples) / len(samples)
    return {'length': end - start, 'start': start, 'end': end, 'clear': min(peak / quiet, 100), 'clipped': clipped}


def rank(takes):
    """Best first: clean, undistorted and of a typical length."""
    lengths = sorted(m['length'] for _, m in takes)
    typical = lengths[len(lengths) // 2]
    return sorted(takes, key=lambda t: (t[1]['clipped'] > 0.001, abs(t[1]['length'] - typical) > typical * 0.3, -t[1]['clear']))


def split_names(source):
    log = subprocess.run(['ffmpeg', '-i', str(source), '-af', 'silencedetect=noise=-35dB:d=0.12', '-f', 'null', '-'],
                         capture_output=True, text=True, check=True).stderr
    starts = [float(x) for x in re.findall(r'silence_start: ([\d.]+)', log)]
    ends = [float(x) for x in re.findall(r'silence_end: ([\d.]+)', log)]
    # What lies between two silences is speech; ignore clicks.
    speech = [(a, b) for a, b in zip(ends, starts[1:]) if b - a > 0.2]
    if len(speech) != 28:
        sys.exit(f'expected 28 letter names, found {len(speech)}')
    return speech


def main():
    downloads, sheet = Path(sys.argv[1]), Path(sys.argv[2])
    for folder in (downloads, sheet, OUT):
        folder.mkdir(parents=True, exist_ok=True)
    for name, url in SOURCES.items():
        fetch(url, downloads / name)
    for name, url in LICENCES.items():
        fetch(url, OUT / name)
    (OUT / 'CREDITS.txt').write_text(CREDITS)
    takes_file = Path(__file__).with_name('hijaiyah-takes.json')
    chosen = json.loads(takes_file.read_text()) if takes_file.exists() else {}

    for letter, (start, end) in zip(SPOKEN, split_names(downloads / 'names.ogg')):
        encode(str(downloads / 'names.ogg'), OUT / f'nama-{letter}.mp3', ['-ss', str(max(0, start - 0.05)), '-to', str(end + 0.1)])

    archive = zipfile.ZipFile(downloads / 'letters.zip')
    folders = {}
    for name in archive.namelist():
        match = re.search(r'(\d+)\. [A-Za-z]+_(fathah|kasroh|dommah)/[^/]+\.wav$', name)
        if match:
            key = f'{SPOKEN[(int(match[1]) - 1) // 3]}-{VOWELS[match[2]]}'
            folders.setdefault(key, []).append(name)
    if len(folders) != 84:
        sys.exit(f'expected 84 sounds, found {len(folders)}')

    others = {}
    for key, names in sorted(folders.items()):
        # Two dozen takes, spread over the speakers, are plenty to choose from.
        sample = sorted(names)[::max(1, len(names) // 24)]
        takes = [(n, m) for n in sample if (m := measure(archive.read(n)))]
        best = rank(takes)[:4]
        if key in chosen:
            best = [(chosen[key], measure(archive.read(chosen[key]))), *[t for t in best if t[0] != chosen[key]]][:4]
        others[key] = []
        for i, (name, m) in enumerate(best):
            target = OUT / f'{key}.mp3' if i == 0 else sheet / f'{key}-{i}.mp3'
            encode('pipe:0', target, ['-ss', str(m['start']), '-t', str(m['length'])], archive.read(name))
            others[key].append(name)
        print(key, end=' ', flush=True)
    write_sheet(sheet, others)


def write_sheet(sheet, takes):
    chars = dict(zip(LETTERS, 'ابتثجحخدذرزسشصضطظعغفقكلمنوهي'))
    marks = {'a': '\u064e', 'i': '\u0650', 'u': '\u064f'}
    for path in OUT.glob('*.mp3'):
        shutil.copy(path, sheet / path.name)
    player = lambda f: f'<audio controls preload="none" src="{f}"></audio>'
    rows = [f'<tr><th>{chars[l]}</th><td>nama-{l}</td><td>{player(f"nama-{l}.mp3")}</td></tr>' for l in LETTERS]
    for letter in LETTERS:
        for vowel, mark in marks.items():
            key = f'{letter}-{vowel}'
            spare = ''.join(f'<div>{player(f"{key}-{i}.mp3")} <code>{n}</code></div>' for i, n in enumerate(takes[key]) if i)
            rows.append(f'<tr><th>{chars[letter]}{mark}</th><td>{key}<br><code>{takes[key][0]}</code></td>'
                        f'<td>{player(f"{key}.mp3")}<details><summary>other takes</summary>{spare}</details></td></tr>')
    (sheet / 'index.html').write_text(
        '<!doctype html><meta charset="utf-8"><title>Hijaiyah listening sheet</title>'
        '<style>body{font-family:system-ui;max-width:52rem;margin:auto;padding:1rem}th{font-size:3rem;padding:0 1rem}'
        'td{border-top:1px solid #ccc;padding:.5rem}code{font-size:.75rem}</style>'
        '<h1>Check every sound</h1><p>Letter names first, then each letter with its three vowels. '
        'Note the key (such as <b>ba-a</b>) of any that is wrong or unclear.</p><table>' + ''.join(rows) + '</table>')
    print('\nlistening sheet:', sheet / 'index.html')


if __name__ == '__main__':
    main()
