#!/usr/bin/env python3
"""Picks the Quranic words for stages 4 to 6 and fetches their recordings.

Usage: python3 -I scripts/hijaiyah-words.py DOWNLOADS SHEET

Text: Tanzil Project (tanzil.net), "simple" text, CC BY 3.0, copied unchanged.
Sound: huggingface.co/datasets/quranhive/quran_word_by_word_audio, CC BY 4.0.
Writes src/themes/hijaiyah/words.json, public/audio/hijaiyah/kata-*.mp3 and a
page in SHEET that puts every word beside its recording, for checking.
Words judged wrong go in SKIP and the script is run again.
"""
import io, json, shutil, subprocess, sys, time, urllib.error, urllib.request, zipfile
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
OUT = ROOT / 'public' / 'audio' / 'hijaiyah'
WORDS = ROOT / 'src' / 'themes' / 'hijaiyah' / 'words.json'
TEXT_URL = 'https://tanzil.net/pub/download/index.php?quranType=simple&outType=txt-2&agree=true'
AUDIO_URL = 'https://huggingface.co/datasets/quranhive/quran_word_by_word_audio/resolve/main/'
ARCHIVE = 'qh-quran-word-audio-files.zip'
# Recordings to leave out, as "sss_aaa_www".
SKIP = set()

LETTERS = set('ابتثجحخدذرزسشصضطظعغفقكلمنهويأإ')
TANWIN = set('\u064b\u064c\u064d')
SHADDA, SUKUN = '\u0651', '\u0652'
FATHA, DAMMA, KASRA = '\u064e', '\u064f', '\u0650'
MARKS = TANWIN | {SHADDA, SUKUN, FATHA, DAMMA, KASRA}
PER_LENGTH = {2: 10, 3: 14, 4: 14}


def pieces(word):
    """Each letter with the marks written on it."""
    out = []
    for char in word:
        if char in MARKS and out:
            out[-1] += char
        elif char in LETTERS:
            out.append(char)
        else:
            return None
    return out


def long_vowel(parts):
    return any((b == 'ا' and FATHA in a) or (b == 'و' and DAMMA in a) or (b == 'ي' and KASRA in a)
               for a, b in zip(parts, parts[1:]))


def stage_of(parts):
    joined = ''.join(parts)
    if SHADDA in joined:
        return 6
    if SUKUN in joined:
        return 5
    if TANWIN & set(joined) or long_vowel(parts):
        return 4
    return None


def fetch(url, span=None, head=False):
    headers = {'User-Agent': 'audio-build-script', **({'Range': f'bytes={span[0]}-{span[1]}'} if span else {})}
    request = urllib.request.Request(url, headers=headers, method='HEAD' if head else 'GET')
    for attempt in range(5):
        try:
            with urllib.request.urlopen(request, timeout=60) as response:
                return int(response.headers['Content-Length']) if head else response.read()
        except urllib.error.HTTPError:
            raise
        except OSError:
            # A dropped connection is worth another try.
            time.sleep(3 * (attempt + 1))
    sys.exit(f'cannot reach {url}')


class Remote(io.RawIOBase):
    """A file on a server, read in pieces, so that 1.5 GB need not be downloaded."""
    BLOCK = 1 << 18

    def __init__(self, url):
        self.url, self.at, self.blocks = url, 0, {}
        self.size = fetch(url, head=True)

    def seekable(self):
        return True

    def readable(self):
        return True

    def tell(self):
        return self.at

    def seek(self, offset, whence=0):
        self.at = offset + (0 if whence == 0 else self.at if whence == 1 else self.size)
        return self.at

    def read(self, n=-1):
        n = self.size - self.at if n < 0 else min(n, self.size - self.at)
        if n <= 0:
            return b''
        first, last = self.at // self.BLOCK, (self.at + n - 1) // self.BLOCK
        missing = [i for i in range(first, last + 1) if i not in self.blocks]
        if missing:
            start = missing[0] * self.BLOCK
            data = fetch(self.url, (start, min((missing[-1] + 1) * self.BLOCK, self.size) - 1))
            for i in range(missing[0], missing[-1] + 1):
                self.blocks[i] = data[(i - missing[0]) * self.BLOCK:][:self.BLOCK]
        data = b''.join(self.blocks[i] for i in range(first, last + 1))
        offset = self.at - first * self.BLOCK
        self.at += n
        return data[offset:offset + n]


class Recordings:
    """One word's recording by its number, a published fix taking its place."""

    def __init__(self):
        self.archive = None

    def read(self, ref):
        try:
            return fetch(f'{AUDIO_URL}fixes/{ref}.mp3')
        except urllib.error.HTTPError:
            pass
        if not self.archive:
            self.archive = zipfile.ZipFile(Remote(AUDIO_URL + ARCHIVE))
            self.names = {n.rsplit('/', 1)[-1]: n for n in self.archive.namelist()}
        name = self.names.get(f'{ref}.mp3')
        return self.archive.read(name) if name else None


def candidates(text):
    """Words of the last part of the Quran, shortest surahs first."""
    verses = {}
    for line in text.splitlines():
        if line.count('|') == 2:
            surah, ayah, verse = line.split('|')
            verses[int(surah), int(ayah)] = verse.split()
    for surah in range(114, 77, -1):
        for ayah in sorted(a for s, a in verses if s == surah):
            words = verses[surah, ayah]
            # The opening formula is not part of the first verse.
            if ayah == 1:
                words = words[4:]
            # Where the two ways of splitting words differ, numbers would not match the recordings.
            if any(w in ('يَا', 'هَا') for w in words):
                continue
            for number, word in enumerate(words, 1):
                yield surah, ayah, number, word


def main():
    downloads, sheet = Path(sys.argv[1]), Path(sys.argv[2])
    for folder in (downloads, sheet, OUT, downloads / 'words'):
        folder.mkdir(parents=True, exist_ok=True)
    source = downloads / 'quran-simple.txt'
    if not source.exists():
        source.write_bytes(fetch(TEXT_URL))
    text = source.read_text()

    chosen, seen, count = [], set(), {}
    recordings = Recordings()
    for surah, ayah, number, word in candidates(text):
        parts = pieces(word)
        ref = f'{surah:03}_{ayah:03}_{number:03}'
        # The name of God is left out: a game marks wrong picks.
        if not parts or len(parts) not in PER_LENGTH or ref in SKIP or 'لل' in ''.join(p[0] for p in parts):
            continue
        # A doubled first letter is only read that way after the word before it.
        if SHADDA in parts[0]:
            continue
        stage = stage_of(parts)
        skeleton = ''.join(p[0] for p in parts)
        if not stage or skeleton in seen or count.get((stage, len(parts)), 0) >= PER_LENGTH[len(parts)]:
            continue
        cached = downloads / 'words' / f'{ref}.mp3'
        if not cached.exists():
            sound = recordings.read(ref)
            if not sound:
                continue
            cached.write_bytes(sound)
        seen.add(skeleton)
        count[stage, len(parts)] = count.get((stage, len(parts)), 0) + 1
        chosen.append({'ref': ref, 'stage': stage, 'text': word, 'pieces': parts})

    for path in OUT.glob('kata-*.mp3'):
        path.unlink()
    for word in chosen:
        target = OUT / f"kata-{word['ref']}.mp3"
        subprocess.run(['ffmpeg', '-v', 'error', '-y', '-i', str(downloads / 'words' / f"{word['ref']}.mp3"),
                        '-ac', '1', '-ar', '44100', '-b:a', '64k', str(target)], check=True)
        shutil.copy(target, sheet / target.name)

    notice = '\n'.join(l.lstrip('# ').rstrip() for l in text.splitlines() if l.startswith('#') and l.strip('#= '))
    WORDS.write_text(json.dumps({'notice': notice, 'words': chosen}, ensure_ascii=False, indent=1) + '\n')
    rows = ''.join(f'<tr><th dir="rtl">{w["text"]}</th><td>stage {w["stage"]}<br><code>{w["ref"]}</code></td>'
                   f'<td><audio controls preload="none" src="kata-{w["ref"]}.mp3"></audio></td></tr>' for w in chosen)
    (sheet / 'words.html').write_text(
        '<!doctype html><meta charset="utf-8"><title>Hijaiyah words</title>'
        '<style>body{font-family:system-ui;max-width:44rem;margin:auto;padding:1rem}th{font-size:2.6rem;padding:0 1rem}'
        'td{border-top:1px solid #ccc;padding:.5rem}</style><h1>Does each recording say the word beside it?</h1>'
        '<p>Note the number (such as <b>114_002_001</b>) of any that does not.</p><table>' + rows + '</table>')
    for stage in (4, 5, 6):
        print('stage', stage, {n: count.get((stage, n), 0) for n in PER_LENGTH})


if __name__ == '__main__':
    main()
