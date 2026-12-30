#!/usr/bin/env python3
"""Picks the material for Hijaiyah stages 7 to 9 and fetches its recordings.

Usage: python3 -I scripts/hijaiyah-more.py DOWNLOADS SHEET

Stage 7: words of five to seven letters. Stage 8: short verses, word by word.
Stage 9: words that show exactly one rule of tajwid.

Text: Tanzil Project (tanzil.net), "simple" text, CC BY 3.0, copied unchanged.
Sound: huggingface.co/datasets/quranhive/quran_word_by_word_audio, CC BY 4.0.
Writes src/themes/hijaiyah/more.json, public/audio/hijaiyah/kata-*.mp3 for the
new words only, and SHEET/more.html, which puts everything beside its
recording and names the rule the script found, for an ustadz to check.
"""
import importlib.util, json, re, shutil, subprocess, sys
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
spec = importlib.util.spec_from_file_location('words', ROOT / 'scripts' / 'hijaiyah-words.py')
base = importlib.util.module_from_spec(spec)
spec.loader.exec_module(base)

MORE = ROOT / 'src' / 'themes' / 'hijaiyah' / 'more.json'
SUKUN, SHADDA = base.SUKUN, base.SHADDA
LONG = {5: 10, 6: 8, 7: 6}
VERSES = [112, 113, 114, 108, 103, 110, 109, 107, 106, 105, 1]
MOST_WORDS = 6
PER_RULE = 8
THROAT = 'ءأإهعحغخ'
HIDING = 'تثجدذزسشصضطظفقك'


def rules(word):
    """The rules of tajwid seen inside one word, one entry for each place."""
    found = []
    found += ['ghunnah'] * len(re.findall(f'[نم]{SHADDA}', word))
    found += ['qalqalah'] * len(re.findall(f'[قطبجد]{SUKUN}', word))
    found += ['izhar'] * len(re.findall(f'ن{SUKUN}[{THROAT}]', word))
    # This text leaves the sukun off a nun that is hidden or changed.
    for after in re.findall('ن([\u0621-\u064a])', word):
        found.append('iqlab' if after == 'ب' else 'ikhfa' if after in HIDING else 'other')
    # Tanwin, and a nun or mim at the end, depend on the next word.
    if base.TANWIN & set(word) or re.search(f'[نم]{SUKUN}?$', word):
        found.append('other')
    return found


def verses_of(text):
    out = {}
    for line in text.splitlines():
        if line.count('|') == 2:
            surah, ayah, verse = line.split('|')
            words = verse.split()
            # The opening formula is a verse of its own only in the first surah.
            if int(ayah) == 1 and int(surah) != 1:
                words = words[4:]
            out[int(surah), int(ayah)] = words
    return out


def main():
    downloads, sheet = Path(sys.argv[1]), Path(sys.argv[2])
    for folder in (downloads / 'words', sheet, base.OUT):
        folder.mkdir(parents=True, exist_ok=True)
    text = (downloads / 'quran-simple.txt').read_text()
    verses = verses_of(text)
    old = {w['ref'] for w in json.loads(base.WORDS.read_text())['words']}
    seen = {''.join(p[0] for p in w['pieces']) for w in json.loads(base.WORDS.read_text())['words']}
    recordings = base.Recordings()
    used = set()

    def sound(ref):
        cached = downloads / 'words' / f'{ref}.mp3'
        if not cached.exists():
            data = recordings.read(ref)
            if not data:
                return False
            cached.write_bytes(data)
        used.add(ref)
        return True

    long_words, count = [], {}
    for surah, ayah, number, word in base.candidates(text):
        parts = base.pieces(word)
        ref = f'{surah:03}_{ayah:03}_{number:03}'
        if not parts or len(parts) not in LONG or 'لل' in ''.join(p[0] for p in parts) or SHADDA in parts[0]:
            continue
        skeleton = ''.join(p[0] for p in parts)
        if skeleton in seen or count.get(len(parts), 0) >= LONG[len(parts)] or not sound(ref):
            continue
        seen.add(skeleton)
        count[len(parts)] = count.get(len(parts), 0) + 1
        long_words.append({'ref': ref, 'stage': 7, 'text': word, 'pieces': parts})

    lines = []
    for surah in VERSES:
        for ayah in sorted(a for s, a in verses if s == surah):
            words = verses[surah, ayah]
            if len(words) < 2 or len(words) > MOST_WORDS or any(w in ('يَا', 'هَا') for w in words):
                continue
            refs = [f'{surah:03}_{ayah:03}_{n:03}' for n in range(1, len(words) + 1)]
            if all(sound(ref) for ref in refs):
                lines.append({'ref': f'{surah:03}_{ayah:03}', 'words': [{'ref': r, 'text': w} for r, w in zip(refs, words)]})

    tajwid, per, shown = [], {}, set()
    for surah in range(114, 1, -1):
        for ayah in sorted(a for s, a in verses if s == surah):
            words = verses[surah, ayah]
            if any(w in ('يَا', 'هَا') for w in words):
                continue
            for number, word in enumerate(words, 1):
                found = rules(word)
                ref = f'{surah:03}_{ayah:03}_{number:03}'
                bare = re.sub('[\u064b-\u0652\u0670]', '', word)
                if len(found) != 1 or found[0] == 'other' or 'لل' in bare or word.startswith(tuple(c + SHADDA for c in 'نم')) or bare in shown:
                    continue
                # A doubled first letter is only read that way after the word before it.
                if len(word) > 2 and word[2] == SHADDA or len(word) > 1 and word[1] == SHADDA:
                    continue
                if not 3 <= len(bare) <= 7 or per.get(found[0], 0) >= PER_RULE or not sound(ref):
                    continue
                shown.add(bare)
                per[found[0]] = per.get(found[0], 0) + 1
                tajwid.append({'ref': ref, 'rule': found[0], 'text': word})

    for ref in sorted(used - old):
        target = base.OUT / f'kata-{ref}.mp3'
        subprocess.run(['ffmpeg', '-v', 'error', '-y', '-i', str(downloads / 'words' / f'{ref}.mp3'),
                        '-ac', '1', '-ar', '44100', '-b:a', '64k', str(target)], check=True)
    for ref in used:
        shutil.copy(base.OUT / f'kata-{ref}.mp3', sheet / f'kata-{ref}.mp3')

    MORE.write_text(json.dumps({'long': long_words, 'verses': lines, 'tajwid': tajwid}, ensure_ascii=False, indent=1) + '\n')
    player = lambda ref: f'<audio controls preload="none" src="kata-{ref}.mp3"></audio>'
    rows = ''.join(f'<tr><th dir="rtl">{w["text"]}</th><td>stage 7<br><code>{w["ref"]}</code></td><td>{player(w["ref"])}</td></tr>' for w in long_words)
    rows += ''.join(f'<tr><th dir="rtl">{w["text"]}</th><td><b>{w["rule"]}</b><br><code>{w["ref"]}</code></td><td>{player(w["ref"])}</td></tr>' for w in tajwid)
    rows += ''.join(f'<tr><th dir="rtl">{" ".join(w["text"] for w in v["words"])}</th><td>verse<br><code>{v["ref"]}</code></td>'
                    f'<td>{"".join(player(w["ref"]) for w in v["words"])}</td></tr>' for v in lines)
    (sheet / 'more.html').write_text(
        '<!doctype html><meta charset="utf-8"><title>Hijaiyah stages 7 to 9</title>'
        '<style>body{font-family:system-ui;max-width:52rem;margin:auto;padding:1rem}th{font-size:2.2rem;padding:0 1rem}'
        'td{padding:.4rem}audio{display:block;height:2rem}</style>'
        f'<h1>Hijaiyah stages 7 to 9</h1><p>Check each word against its recording, and each rule named.</p><table>{rows}</table>')
    print(len(long_words), 'long words;', len(lines), 'verses;', {k: v for k, v in per.items()}, '; new clips', len(used - old))


if __name__ == '__main__':
    main()
