import { wayOut } from '../../src/core/mission';
import { ruleFor } from '../../src/themes/logic/maze';
import { answersAt, freeKey, PIECES, square, squarePuzzle } from '../../src/themes/logic/rules';
import { TOPICS } from '../../src/themes/science';
import { WORDS as VOCABULARY } from '../../src/themes/words/data';
import { astray, dense, judge, route, shapeOf, touched } from '../../src/core/trace';
import { complete, solve } from '../../src/core/mission';
import { rupiah } from '../../src/themes/math/draw';
import { around, storyTask } from '../../src/themes/math/tasks';
import { shuffle } from '../../src/core/random';
import { digits, holds, lineClues, lopsided, numberPattern, oddOne, orders, shapeKey, turned } from '../../src/themes/logic/rules';
import { PLANETS } from '../../src/themes/space/data';
import { answerOf, makeSums, written, wrongNumbers } from '../../src/themes/math/sums';
import { existsSync } from 'node:fs';
import { QURAN_WORDS, TAJWID, VERSES } from '../../src/themes/hijaiyah/quran';
import { nameClip, soundClip, wordClip } from '../../src/themes/hijaiyah/sounds';
import { LETTERS, WORDS } from '../../src/themes/hijaiyah/data';
import { describe, expect, it } from 'vitest';
import { gamesFor, isGold, missingForGold } from '../../src/core/collection';
import { pickVoice } from '../../src/core/audio';
import { addMarks, finishLevel, load, track, unlocked } from '../../src/core/progress';
import { looksAlike, makeQuestions } from '../../src/core/round';
import { BANDS, heartsFor, Session, timerFor } from '../../src/core/session';
import { routes, WORLD_GAMES } from '../../src/themes/ids';
import { canPlay, GAMES, ITEMS, WORLDS, worldOfGame } from '../../src/themes';
import { ANIMALS, FOODS, type FoodId } from '../../src/themes/animals/data';
import { suspects } from '../../src/themes/animals';
import { wrongFoods } from '../../src/themes/animals/rules';
import { LEVEL_COUNT, levelSpec } from '../../src/themes/levels';
import { COUNTRIES, OFF_MAP } from '../../src/data/countries';
import { DOTS } from '../../src/themes/hijaiyah/trivia';
import { numberTrivia } from '../../src/themes/math/trivia';
import { FLAG_SHAPES } from '../../src/games/painter/shapes';
import { byNumeric, mainCentre, viewFor, BOUNDS, REGIONS } from '../../src/games/quiz/geo';

const memory = (initial?: string) => {
  let value = initial ?? null;
  return { getItem: () => value, setItem: (_: string, v: string) => { value = v; } };
};

describe('country data', () => {
  it('has 48 unique countries, complete in both languages', () => {
    expect(COUNTRIES).toHaveLength(48);
    expect(new Set(COUNTRIES.map((c) => c.code)).size).toBe(48);
    for (const c of COUNTRIES) {
      for (const text of [c.name, c.capital, c.fact]) {
        expect(text.id.trim(), c.code).not.toBe('');
        expect(text.en.trim(), c.code).not.toBe('');
      }
    }
  });

  it('has a map shape inside its continent view for every country on the map', () => {
    for (const c of COUNTRIES.filter((c) => !OFF_MAP.includes(c.code))) {
      const shape = byNumeric(c.numeric);
      expect(shape, c.code).toBeDefined();
      const [lon, lat] = mainCentre(shape!);
      const [west, south, east, north] = BOUNDS[c.continent];
      expect(lon >= west && lon <= east && lat >= south && lat <= north, `${c.code} ${lon},${lat}`).toBe(true);
    }
  });

  it('has two more lines of trivia for every country, animal, space body and science topic', () => {
    for (const id of ['countries', 'animals', 'space', 'science']) {
      const world = WORLDS.find((w) => w.id === id)!;
      for (const item of world.items) {
        expect(item.trivia, item.id).toHaveLength(2);
        const lines = [item.fact, ...item.trivia!];
        for (const line of lines) {
          expect(line.id.trim(), item.id).not.toBe('');
          expect(line.en.trim(), item.id).not.toBe('');
        }
        expect(new Set(lines.map((l) => l.id)).size, item.id).toBe(3);
        expect(new Set(lines.map((l) => l.en)).size, item.id).toBe(3);
      }
    }
    // Letters and numbers have at least two lines, built from what the games already teach.
    for (const id of ['hijaiyah', 'math']) {
      for (const item of WORLDS.find((w) => w.id === id)!.items) {
        expect(item.trivia!.length, item.id).toBeGreaterThanOrEqual(2);
        for (const line of item.trivia!) {
          expect(line.id.trim(), item.id).not.toBe('');
          expect(line.en, item.id).not.toMatch(/undefined|NaN/);
        }
      }
    }
    expect(Object.keys(DOTS).sort()).toEqual(LETTERS.map((l) => l.id).sort());
    expect(numberTrivia(7).map((l) => l.en)).toEqual(['7 is 3 plus 4.', 'A week has 7 days.']);
    expect(numberTrivia(10)[0].en).toBe('10 is 5 plus 5: double 5.');
    const ids = WORLDS.flatMap((w) => w.items.map((i) => i.id));
    expect(new Set(ids).size).toBe(ids.length);
  });

  it('only paints flags that exist and never the Saudi flag', () => {
    for (const code of Object.keys(FLAG_SHAPES)) expect(COUNTRIES.some((c) => c.code === code)).toBe(true);
    expect(FLAG_SHAPES).not.toHaveProperty('sa');
  });
});

describe('questions', () => {
  it('gives five different answers, each once among unique choices', () => {
    for (let run = 0; run < 200; run++) {
      const questions = makeQuestions(COUNTRIES, 6, { avoidLookalikes: true });
      expect(new Set(questions.map((q) => q.answer.code)).size).toBe(5);
      for (const q of questions) {
        const codes = q.choices.map((c) => c.code);
        expect(codes).toHaveLength(6);
        expect(new Set(codes).size).toBe(6);
        expect(codes.filter((c) => c === q.answer.code)).toHaveLength(1);
        expect(codes.some((a) => codes.some((b) => looksAlike(a, b)))).toBe(false);
      }
    }
  });

  it('can favour look-alike flags on hard levels', () => {
    for (const q of makeQuestions(COUNTRIES, 4, { length: 24, preferLookalikes: true })) {
      if (q.answer.code === 'au') expect(q.choices.map((c) => c.code)).toContain('nz');
    }
  });
});

describe('world map', () => {
  it('has every country inside the part of the world shown for it', () => {
    for (const c of COUNTRIES.filter((c) => !OFF_MAP.includes(c.code))) {
      const [west, south, east, north] = REGIONS[c.continent];
      const [lon, lat] = mainCentre(byNumeric(c.numeric)!);
      expect(lon > west && lon < east && lat > south && lat < north, c.code).toBe(true);
    }
  });

  it('shows the whole world only where there is room for it', () => {
    expect(viewFor('europe', true, 1000, 600)).toBe(BOUNDS.world);
    expect(viewFor('europe', true, 320, 400)).toBe(REGIONS.europe);
    expect(viewFor('europe', true, 740, 200)).toBe(REGIONS.europe);
    expect(viewFor('europe', false, 320, 400)).toBe(BOUNDS.europe);
  });
});

describe('session', () => {
  it('adds a bonus on top of the coin for a right answer', () => {
    const session = new Session(3, 2);
    session.right(2);
    expect(session.coins).toBe(3);
    session.right();
    expect(session.coins).toBe(4);
  });

  it('makes early levels safe and later ones losable', () => {
    expect([1, 3, 4, 8].map((l) => heartsFor('4-5', l))).toEqual([5, 5, 3, 3]);
    expect([1, 5, 6, 8].map((l) => heartsFor('8-10', l))).toEqual([3, 3, 2, 2]);
    expect(timerFor('4-5', 8)).toBe(0);
    expect([3, 4].map((l) => timerFor('6-7', l))).toEqual([0, 15]);
    expect([3, 4].map((l) => timerFor('8-10', l))).toEqual([0, 10]);
  });

  it('doubles coins from the third right answer in a row, and a miss resets', () => {
    const s = new Session(3, 10);
    s.right(); s.right();
    expect(s.coins).toBe(2);
    s.right();
    expect(s.coins).toBe(4);
    s.wrong(); s.right();
    expect(s.coins).toBe(5);
  });

  it('awards stars by hearts lost and ends at zero hearts', () => {
    for (const [misses, stars] of [[0, 3], [1, 2], [2, 1]]) {
      const s = new Session(3, 2);
      for (let i = 0; i < misses; i++) s.wrong();
      s.right(); s.right();
      expect(s.stars).toBe(stars);
    }
    const s = new Session(3, 1);
    s.wrong(); s.wrong(); s.wrong(); s.wrong(); s.right();
    expect([s.hearts, s.dead, s.won, s.stars, s.coins]).toEqual([0, true, false, 0, 0]);
  });
});

describe('levels', () => {
  const ladder = (game: (typeof GAMES)[number], band: (typeof BANDS)[number]) =>
    Array.from({ length: LEVEL_COUNT }, (_, i) => levelSpec(game, i + 1, band));

  it('has a page for every world and game', () => {
    expect(WORLD_GAMES).toEqual(Object.fromEntries(WORLDS.map((w) => [w.id, w.games.map((g) => g.id)])));
    expect(routes()).toHaveLength(1 + WORLDS.length * 2 + GAMES.length * (1 + LEVEL_COUNT));
  });

  it('has unique game and item names across worlds', () => {
    expect(new Set(GAMES.map((g) => g.id)).size).toBe(GAMES.length);
    expect(new Set(ITEMS.map((i) => i.id)).size).toBe(ITEMS.length);
    for (const item of ITEMS) expect(item.picture?.src ?? item.glyph, item.id).toBeTruthy();
  });

  it('builds fair questions for every game, level and age', () => {
    for (const game of GAMES) {
      const items = new Set(worldOfGame(game).items.map((i) => i.id));
      for (const band of BANDS) {
        for (const spec of ladder(game, band)) {
          const where = `${game.id} ${band} ${spec.level}`;
          expect(spec.boss).toBe(spec.level === LEVEL_COUNT);
          // Boards of lines are checked board by board, further down.
          if (game.mechanic === 'join') continue;
          if (game.pairs) {
            const pairs = game.pairs(spec);
            expect(new Set(pairs.map((p) => p.key ?? p.id)).size, where).toBe(spec.count);
          }
          if (!game.questions) continue;
          const questions = game.questions(spec);
          // Two words can start with the same letter; every other game asks about different things.
          if (game.mechanic === 'arrange' || game.id.startsWith('math') || game.id.startsWith('science')) expect(questions, where).toHaveLength(spec.count);
          // Space has only ten things to ask about, and an order question is about several of them.
          // Puzzles are made up afresh, so the same skill is asked again and again.
          else if (game.kind === 'order' || game.id.startsWith('logic')) expect(questions, where).toHaveLength(spec.count);
          else if (game.id.startsWith('space')) expect(new Set(questions.map((q) => q.item)).size, where).toBe(Math.min(spec.count, questions.length));
          else expect(new Set(questions.map((q) => q.item)).size, where).toBe(spec.count);
          for (const q of questions) {
            expect(items.has(q.item), where).toBe(true);
            if (game.kind === 'map') continue;
            if (q.pieces) {
              // A word is built from letter tiles, with spare ones on harder levels.
              const tiles = q.choices.map((c) => c.arabic ?? c.id);
              if (game.id.startsWith('logic')) expect(new Set(tiles).size, where).toBe(tiles.length);
              expect(q.pieces.join(''), where).toBe(q.answer);
              for (const piece of q.pieces) expect(tiles, where).toContain(piece);
              expect(tiles.length, where).toBe(spec.choices + spec.decoys);
              continue;
            }
            const ids = q.choices.map((c) => c.id);
            expect(ids.length, where).toBeGreaterThanOrEqual(2);
            expect(ids.length, where).toBeLessThanOrEqual(spec.choices);
            expect(new Set(ids).size, where).toBe(ids.length);
            expect(ids.filter((id) => id === q.answer), where).toHaveLength(1);
          }
        }
      }
    }
  }, 30_000);

  it('never gets easier from one level to the next', () => {
    for (const game of GAMES) {
      for (const band of BANDS) {
        const levels = ladder(game, band);
        for (let i = 1; i < levels.length; i++) {
          const [before, now] = [levels[i - 1], levels[i]];
          const where = `${game.id} ${band} level ${now.level}`;
          expect(now.count, where).toBeGreaterThanOrEqual(before.count);
          if (game.mechanic !== 'memory' && game.kind !== 'map') expect(now.choices, where).toBeGreaterThanOrEqual(before.choices);
          expect(now.decoys, where).toBeGreaterThanOrEqual(before.decoys);
          expect(now.peek, where).toBeLessThanOrEqual(before.peek);
          expect(now.speed, where).toBeLessThanOrEqual(before.speed);
        }
      }
    }
  });

  it('changes something on every level, beyond the number of questions', () => {
    for (const game of GAMES) {
      for (const band of BANDS) {
        const rules = ladder(game, band).map(({ level, boss, twist, count, ...rest }) =>
          // In memory the number of pairs is the difficulty itself, and the map has no answer cards.
          JSON.stringify({ ...rest, pairs: game.mechanic === 'memory' ? count : 0, choices: ['memory', 'painter'].includes(game.mechanic) || game.kind === 'map' ? 0 : rest.choices }));
        for (let i = 1; i < rules.length; i++) expect(rules[i], `${game.id} ${band} level ${i + 1}`).not.toBe(rules[i - 1]);
      }
    }
  });

  it('never asks for more flags than there are to paint', () => {
    const painter = GAMES.find((g) => g.id === 'flag-painter')!;
    for (const band of BANDS) {
      for (let level = 1; level <= LEVEL_COUNT; level++) {
        const { tier, threeParts, count } = levelSpec(painter, level, band);
        const flags = COUNTRIES.filter((c) => c.tier <= tier && c.code in FLAG_SHAPES && (!threeParts || FLAG_SHAPES[c.code].length >= 3));
        expect(flags.length, `${band} ${level}`).toBeGreaterThanOrEqual(count);
      }
    }
  });

  it('brings in new countries and animals as levels go up', () => {
    for (const items of [COUNTRIES, ANIMALS]) {
      expect([1, 2, 3].map((tier) => items.filter((i) => i.tier === tier).length)).toEqual([items.length / 3, items.length / 3, items.length / 3]);
    }
    const match = GAMES.find((g) => g.id === 'animal-match')!;
    const tiers = (level: number) => match.questions!(levelSpec(match, level, '6-7')).map((q) => ANIMALS.find((a) => a.id === q.item)!.tier);
    for (let run = 0; run < 10; run++) {
      expect(Math.max(...tiers(1))).toBe(1);
      expect(tiers(3).filter((t) => t === 2).length).toBeGreaterThanOrEqual(3);
      expect(tiers(6).filter((t) => t === 3).length).toBeGreaterThanOrEqual(3);
    }
  });

  it('lights fewer places on the map as levels go up', () => {
    const map = GAMES.find((g) => g.id === 'map-explorer')!;
    const asked = (level: number) => map.questions!(levelSpec(map, level, '4-5'));
    for (const q of asked(1)) expect(q.lit).toHaveLength(2);
    for (const q of asked(4)) expect(q.lit).toHaveLength(0);
    expect(asked(5).every((q) => q.hidePicture)).toBe(true);
  });

  it('gives the youngest no reading and no timer', () => {
    const open = GAMES.filter((g) => canPlay(g, '4-5'));
    expect(open.map((g) => g.id)).not.toContain('capital-quiz');
    expect(open.map((g) => g.id)).not.toContain('capital-rocket');
    for (const spec of open.flatMap((g) => ladder(g, '4-5'))) {
      expect(spec.names).toBe(false);
      expect(spec.seconds).toBe(0);
    }
  });

  const guess = () => GAMES.find((g) => g.id === 'animal-guess')!;
  const animal = (id: string) => ANIMALS.find((a) => a.id === id)!;

  it('gives three hints that never name the animal, each clue belonging to one', () => {
    for (const kind of ['simple', 'tricky'] as const) {
      for (const lang of ['id', 'en'] as const) {
        const clues = ANIMALS.map((a) => a.clues[kind][lang]);
        expect(new Set(clues).size).toBe(ANIMALS.length);
        for (const a of ANIMALS) expect(a.clues[kind][lang].toLowerCase(), a.id).not.toContain(a.name[lang].toLowerCase());
      }
    }
    for (const q of guess().questions!(levelSpec(guess(), 6, '8-10'))) {
      expect(q.hints).toHaveLength(3);
      expect(q.hints![2]).toEqual({ text: animal(q.item).clues.tricky });
    }
    for (const q of guess().questions!(levelSpec(guess(), 8, '8-10'))) {
      expect(q.hints![0].text.en).toContain(animal(q.item).clues.tricky.en);
    }
  });

  it('never lets the first hint point at just one or two animals', () => {
    for (const band of BANDS) {
      for (let level = 1; level <= LEVEL_COUNT; level++) {
        const spec = levelSpec(guess(), level, band);
        for (const answer of ANIMALS) {
          const board = [answer, ...suspects(answer, spec)];
          const where = `${answer.id} ${band} ${level}`;
          const trait = answer.home === 'ice' ? 'food' : 'home';
          expect(new Set(board).size, where).toBe(spec.choices);
          expect(board.filter((a) => a[trait] === answer[trait]).length, where).toBeGreaterThanOrEqual(3);
          const twins = ANIMALS.filter((a) => a.home === answer.home && a.food === answer.food).length;
          if (twins > 1) expect(board.filter((a) => a.home === answer.home && a.food === answer.food).length, where).toBeGreaterThanOrEqual(level >= 6 ? twins : 2);
        }
      }
    }
  });

  it('never offers a food a child could argue for as wrong', () => {
    const foods = Object.keys(FOODS) as FoodId[];
    for (const animal of ANIMALS.filter((a) => a.id !== 'bear')) {
      const wrong = wrongFoods(animal, foods);
      expect(wrong, animal.id).not.toContain(animal.food);
      expect(wrong.length, animal.id).toBeGreaterThanOrEqual(3);
      if (animal.food === 'plants') expect(wrong, animal.id).not.toContain('carrot');
      if (animal.food === 'fish') expect(wrong, animal.id).not.toContain('meat');
    }
  });
});

describe('progress', () => {
  it('marks a country once per game and reports only new marks', () => {
    const store = memory();
    expect(addMarks('flag-match', ['id', 'id', 'jp'], store)).toEqual(['id', 'jp']);
    expect(addMarks('flag-match', ['jp', 'fr'], store)).toEqual(['fr']);
    expect(addMarks('flag-memory', ['jp'], store)).toEqual(['jp']);
    expect(load(store).stamps).toEqual(['id', 'jp', 'fr']);
    expect(load(store).marks).toEqual({ id: ['flag-match'], jp: ['flag-match', 'flag-memory'], fr: ['flag-match'] });
  });

  it('drops unknown or damaged marks', () => {
    const store = memory('{"marks":{"id":["flag-match","nope",3],"jp":"x","fr":[]}}');
    expect(load(store).marks).toEqual({ id: ['flag-match'] });
    expect(load(memory('{"marks":7}')).marks).toEqual({});
  });

  it.each(['not json', 'null', '5', '{"stamps":"x"}'])('survives damaged data %s', (raw) => {
    expect(load(memory(raw))).toEqual({ stamps: [], marks: {}, lang: 'id', sound: true, band: null, stage: null, coins: 0, stars: {} });
  });

  it('keeps stamps from the first version', () => {
    const old = memory('{"stamps":["id","jp"],"lang":"en","sound":false}');
    expect(load(old)).toEqual({ stamps: ['id', 'jp'], marks: {}, lang: 'en', sound: false, band: null, stage: null, coins: 0, stars: {} });
  });

  it('unlocks the next level and keeps the best stars', () => {
    const store = memory();
    expect(unlocked(load(store).stars, 'flag-match', 2)).toBe(false);
    finishLevel('flag-match:1', 0, 2, store);
    expect(unlocked(load(store).stars, 'flag-match', 2)).toBe(false);
    finishLevel('flag-match:1', 3, 5, store);
    finishLevel('flag-match:1', 1, 5, store);
    expect(load(store).stars).toEqual({ 'flag-match:1': 3 });
    expect(load(store).coins).toBe(12);
    expect(unlocked(load(store).stars, 'flag-match', 2)).toBe(true);
    expect(unlocked(load(store).stars, 'flag-memory', 2)).toBe(false);
  });

  it('survives storage that throws', () => {
    const broken = { getItem: () => { throw new Error('no'); }, setItem: () => { throw new Error('no'); } };
    expect(load(broken).stamps).toEqual([]);
    expect(() => addMarks('flag-match', ['id'], broken)).not.toThrow();
  });
});

describe('voice choice', () => {
  const voices = (...langs: string[]) => langs.map((lang) => ({ lang }));

  it('prefers Indonesian, including the old Android code, then Malay', () => {
    expect(pickVoice(voices('en-US', 'ms-MY', 'id-ID'), 'id')?.lang).toBe('id-ID');
    expect(pickVoice(voices('en-US', 'ms-MY', 'in_ID'), 'id')?.lang).toBe('in_ID');
    expect(pickVoice(voices('en-US', 'ms-MY'), 'id')?.lang).toBe('ms-MY');
  });

  it('never reads Indonesian with an English voice', () => {
    expect(pickVoice(voices('en-US', 'hi-IN'), 'id')).toBeUndefined();
  });
});

describe('collection', () => {
  it('offers painter marks only for the simple flags', () => {
    expect(COUNTRIES.filter((c) => gamesFor(c.code).some((g) => g.id === 'flag-painter'))).toHaveLength(11);
    expect(gamesFor('id')).toHaveLength(11);
    expect(gamesFor('br')).toHaveLength(10);
    expect(gamesFor('tiger')).toHaveLength(8);
    expect(gamesFor('bear')).toHaveLength(6);
  });

  it('turns gold on the marks the age can reach', () => {
    const noReading = ['flag-match', 'flag-memory', 'map-explorer', 'flag-catch', 'flag-run'];
    expect(isGold(noReading, 'br', '4-5')).toBe(true);
    expect(isGold(noReading, 'br', '8-10')).toBe(false);
    expect(missingForGold(noReading, 'id', '6-7').map((g) => g.id)).toEqual(['flag-painter', 'capital-quiz', 'flag-continent', 'flag-explore', 'capital-join', 'capital-rocket']);
  });
});

describe('hijaiyah', () => {
  const study = GAMES.filter((g) => g.stages);

  it('has 28 letters, split over the three groups', () => {
    expect(new Set(LETTERS.map((l) => l.char)).size).toBe(28);
    expect([1, 2, 3].map((t) => LETTERS.filter((l) => l.tier === t).length)).toEqual([10, 9, 9]);
  });

  it('builds fair questions for every stage and level, without ages or timers', () => {
    for (const game of study) {
      for (const stage of game.stages!) {
        for (let level = 1; level <= LEVEL_COUNT; level++) {
          const spec = levelSpec(game, level, '8-10', stage);
          expect(spec, game.id).toEqual(levelSpec(game, level, '4-5', stage));
          expect(spec.seconds).toBe(0);
          const where = `${game.id} stage ${stage} level ${level}`;
          if (game.glyphs || game.missions || game.mechanic === 'join') continue;
          if (game.pairs) {
            expect(new Set(game.pairs(spec).map((p) => p.key ?? p.id)).size, where).toBe(spec.count);
            continue;
          }
          const questions = game.questions!(spec);
          expect(questions, where).toHaveLength(spec.count);
          for (const q of questions) {
            if (q.pieces) continue;
            expect(q.choices.filter((c) => c.id === q.answer), where).toHaveLength(1);
            expect(new Set(q.choices.map((c) => c.arabic)).size, where).toBe(q.choices.length);
            expect(q.choices.length, where).toBeGreaterThanOrEqual(2);
          }
        }
      }
    }
  });

  it('only builds words from letters that are taught', () => {
    const chars = new Set(LETTERS.map((l) => l.char));
    for (const word of WORDS) for (const c of word.text) expect(chars.has(c), word.text).toBe(true);
  });

  it('keeps each stage its own stars', () => {
    const game = study[0];
    expect([1, 2].map((s) => track(game, s))).toEqual([`${game.id}.s1`, `${game.id}.s2`]);
    expect(track(GAMES[0], 2)).toBe(GAMES[0].id);
  });
});

describe('words of the Quran', () => {
  it('has enough of every length for each word stage, spelled from its pieces', () => {
    expect(new Set(QURAN_WORDS.map((w) => w.ref)).size).toBe(QURAN_WORDS.length);
    for (const w of QURAN_WORDS) expect(w.pieces.join(''), w.ref).toBe(w.text);
    for (const stage of [4, 5, 6]) {
      const lengths = QURAN_WORDS.filter((w) => w.stage === stage).map((w) => w.pieces.length);
      expect(lengths.filter((n) => n === 3).length, `${stage}`).toBeGreaterThanOrEqual(5);
      expect(lengths.filter((n) => n === 4).length, `${stage}`).toBeGreaterThanOrEqual(6);
    }
  });

  it('puts each word in the stage of its hardest mark', () => {
    for (const w of QURAN_WORDS) {
      if (w.stage === 7) {
        expect(w.pieces.length, w.ref).toBeGreaterThanOrEqual(5);
        continue;
      }
      expect(w.text.includes('\u0651'), w.ref).toBe(w.stage === 6);
      if (w.stage === 5) expect(w.text, w.ref).toContain('\u0652');
      if (w.stage === 4) expect(w.text, w.ref).not.toContain('\u0652');
    }
  });

  it('has a recording for every clip a game can ask for', () => {
    const clips = [
      ...QURAN_WORDS.map((w) => wordClip(w.ref)),
      ...VERSES.flatMap((v) => v.words.map((w) => wordClip(w.ref))),
      ...TAJWID.map((w) => wordClip(w.ref)),
      ...LETTERS.flatMap((l) => [nameClip(l), soundClip(l, 'a'), soundClip(l, 'i'), soundClip(l, 'u')]),
    ];
    for (const clip of clips) expect(existsSync(`public${clip}`), clip).toBe(true);
  });
});

describe('sums', () => {
  it('stays in range, never goes below zero and offers the right answer among wrong ones', () => {
    for (const band of BANDS) {
      for (const tier of [1, 2, 3] as const) {
        for (const sum of makeSums(band, tier, 200)) {
          const n = answerOf(sum);
          expect(n, written(sum)).toBeGreaterThanOrEqual(band === '8-10' && sum.op !== '×' ? 6 : 0);
          expect(n, written(sum)).toBeLessThanOrEqual(band === '4-5' ? 10 : band === '6-7' ? 20 : 100);
          if (band !== '8-10') expect(sum.op).not.toBe('×');
          for (const near of ['avoid', 'any', 'prefer'] as const) {
            const wrong = wrongNumbers(n, 5, near, 20);
            expect(new Set([n, ...wrong]).size, `${n} ${near}`).toBe(6);
            expect(Math.min(...wrong)).toBeGreaterThanOrEqual(0);
          }
        }
      }
    }
  });
});

describe('planets', () => {
  it('lines up outwards from the Sun, or inwards when asked backwards', () => {
    const game = GAMES.find((g) => g.id === 'space-order')!;
    for (const band of BANDS) {
      for (let level = 1; level <= LEVEL_COUNT; level++) {
        const spec = levelSpec(game, level, band);
        for (const q of game.questions!(spec)) {
          const places = q.pieces!.map((id) => PLANETS.find((p) => p.id === id)!.order!);
          expect(places).toEqual([...places].sort((a, b) => (spec.reverse ? b - a : a - b)));
          expect(places).toHaveLength(spec.choices);
        }
      }
    }
  });
});

describe('puzzles', () => {
  it('has one order only for every set of line clues', () => {
    for (let i = 0; i < 200; i++) {
      for (const n of [2, 3, 4, 5]) {
        const order = shuffle(Array.from({ length: n }, (_, k) => k));
        for (const hard of [false, true]) {
          const clues = lineClues(order, hard);
          expect(orders(n).filter((o) => clues.every((c) => holds(c, o)))).toEqual([order]);
        }
      }
    }
  });

  it('has one intruder only', () => {
    for (const band of BANDS) {
      for (const tier of [1, 2, 3] as const) {
        for (let i = 0; i < 200; i++) {
          const { things, answer, why, with: k } = oddOne(band, tier, 4);
          const value = (x: unknown): string | number => {
            const n = x as number;
            const f = x as { shape: string; color: string };
            if (why === 'color') return f.color;
            if (why === 'shape') return f.shape;
            if (why === 'count') return n;
            if (why === 'even') return n % 2;
            if (why === 'times') return Number(n % k! === 0);
            return digits(n);
          };
          const all = (things as unknown[]).map(value);
          expect(all.filter((v) => v === all[answer]), `${band} ${tier} ${why} ${JSON.stringify(things)}`).toHaveLength(1);
          expect(new Set(all.filter((_, j) => j !== answer)).size).toBe(1);
        }
      }
    }
  });

  it('continues number patterns by their rule', () => {
    for (let i = 0; i < 100; i++) {
      for (const band of ['6-7', '8-10'] as const) {
        for (const tier of [1, 2, 3] as const) {
          const { cells, next } = numberPattern(band, tier);
          const all = [...cells, next];
          expect(Math.min(...all), `${band} ${tier} ${all}`).toBeGreaterThanOrEqual(0);
          if (band === '6-7') expect(new Set(all.slice(1).map((n, j) => n - all[j])).size, `${all}`).toBe(1);
          else if (tier === 1) expect(all.slice(1).every((n, j) => n === all[j] * 2)).toBe(true);
          else if (tier === 2) expect(next - cells[4]).toBe(cells[4] - cells[2]);
          else expect(next - cells[4]).toBe((cells[1] - cells[0]) * 5);
        }
      }
    }
  });

  it('draws keys that only one turn can make', () => {
    for (let i = 0; i < 100; i++) {
      const cells = lopsided(4 + (i % 3));
      const views = [0, 1, 2, 3].flatMap((q) => [shapeKey(turned(cells, q)), shapeKey(turned(cells, q, true))]);
      expect(new Set(views).size).toBe(8);
    }
  });
});

describe('maths missions', () => {
  it('offers the right answer once among different ones', () => {
    for (const game of GAMES.filter((g) => g.kind === 'think')) {
      for (const band of BANDS) {
        for (let round = 0; round < 40; round++) {
          for (let level = 1; level <= LEVEL_COUNT; level++) {
            for (const q of game.questions!(levelSpec(game, level, band))) {
              const where = `${game.id} ${band} ${level} ${q.prompt.id} ${q.answer}`;
              const ids = q.choices.map((c) => c.id);
              expect(ids.filter((id) => id === q.answer), where).toHaveLength(1);
              expect(new Set(ids).size, where).toBe(ids.length);
              expect(ids.length, where).toBeGreaterThanOrEqual(2);
              expect(q.answer, where).not.toMatch(/NaN|undefined|^-|Rp-/);
            }
          }
        }
      }
    }
  }, 60_000);

  it('works out every story correctly', () => {
    const picture = { src: '', w: 1, h: 1 };
    for (const band of BANDS) {
      for (let level = 1; level <= LEVEL_COUNT; level++) {
        for (let i = 0; i < 300; i++) {
          const task = storyTask(levelSpec({ mechanic: 'quiz', kind: 'think' }, level, band), picture);
          const value = Number(new Function(`return ${task.check}`)());
          expect(Number.isInteger(value) && value >= 0, `${task.prompt.id} ${task.check}`).toBe(true);
          if (task.answer.startsWith('Rp')) expect(task.answer).toBe(rupiah(value));
          else if (task.prompt.id.includes('pukul')) expect(task.answer).toBe(`${Math.floor(value / 60)}.${String(value % 60).padStart(2, '0')}`);
          else expect(task.answer, task.prompt.id).toBe(String(value));
        }
      }
    }
  });

  it('walks round a floor of tiles', () => {
    expect(around([[0, 0]])).toBe(4);
    expect(around([[0, 0], [1, 0], [0, 1], [1, 1]])).toBe(8);
    expect(around([[0, 0], [1, 0], [2, 0], [0, 1]])).toBe(10);
  });
});

describe('missions to do by hand', () => {
  it('can always be finished, and every piece and bin is in order', () => {
    const games = GAMES.filter((g) => g.missions);
    expect(games.length).toBeGreaterThan(0);
    for (const game of games) {
      const items = new Set(worldOfGame(game).items.map((i) => i.id));
      for (const band of BANDS) {
        for (let round = 0; round < 15; round++) {
          for (let level = 1; level <= LEVEL_COUNT; level++) {
            const spec = levelSpec(game, level, band);
            const missions = game.missions!(spec);
            const where = `${game.id} ${band} ${level}`;
            expect(missions, where).toHaveLength(spec.count);
            for (const m of missions) {
              expect(items.has(m.item), `${where} ${m.item}`).toBe(true);
              const bins = new Set(m.bins.map((b) => b.id));
              expect(bins.size, where).toBe(m.bins.length);
              expect(new Set(m.pieces.map((p) => p.id)).size, where).toBe(m.pieces.length);
              for (const p of m.pieces) {
                if (p.home) expect(bins.has(p.home), where).toBe(true);
                expect(!!(p.picture || p.text || p.arabic), where).toBe(true);
              }
              // Sorting bins are never left empty.
              for (const b of m.bins) if (b.target === undefined && b.wants === undefined) expect(m.pieces.some((p) => p.home === b.id), `${where} ${b.id}`).toBe(true);
              const plan = solve(m);
              expect(plan, `${where} ${JSON.stringify(m.bins)} ${m.pieces.map((p) => p.value)}`).not.toBeNull();
              expect(complete(m, plan!), where).toBe(true);
              expect(complete(m, new Map()), where).toBe(false);
            }
          }
        }
      }
    }
  }, 60_000);

  it('sorts each piece of maths into the bin it is worth', () => {
    const game = GAMES.find((g) => g.id === 'math-sort')!;
    const worth = (text: string) => Number(new Function(`return ${text.replace('×', '*').replace('÷', '/').replace('−', '-')}`)());
    for (const band of ['6-7', '8-10'] as const) {
      for (let round = 0; round < 30; round++) {
        for (let level = 1; level <= LEVEL_COUNT; level++) {
          for (const m of game.missions!(levelSpec(game, level, band))) {
            for (const p of m.pieces) {
              const v = worth(p.text!);
              const fits = (id: string): boolean => {
                if (id === 'even') return v % 2 === 0;
                if (id === 'odd') return v % 2 === 1;
                if (id === 'less') return v < 0.5;
                if (id === 'half') return v === 0.5;
                if (id === 'more') return v > 0.5 && v < 1;
                if (id === 'whole') return v === 1;
                const label = m.bins.find((b) => b.id === id)!.label!.en;
                if (label.startsWith('Multiples')) return v % Number(id) === 0;
                if (label.includes('–')) return v >= Number(id) && v <= Number(id) + 9;
                return v === Number(id);
              };
              expect(m.bins.filter((b) => fits(b.id)).map((b) => b.id), `${band} ${level} ${p.text}`).toEqual([p.home]);
            }
          }
        }
      }
    }
  });
});

describe('tracing', () => {
  const line = Array.from({ length: 21 }, (_, i) => ({ x: 0.1 + i * 0.04, y: 0.5 }));

  it('counts a shape as traced when the finger follows it', () => {
    const stroke = dense([{ x: 0.1, y: 0.52 }, { x: 0.9, y: 0.48 }]);
    expect(touched(line, stroke, 0.085)).toHaveLength(line.length);
    expect(astray(line, stroke, 0.1)).toBe(0);
  });

  it('sees a scribble elsewhere as astray, and leaves the shape untraced', () => {
    const stroke = dense([{ x: 0.1, y: 0.1 }, { x: 0.9, y: 0.15 }]);
    expect(touched(line, stroke, 0.085)).toHaveLength(0);
    expect(astray(line, stroke, 0.1)).toBe(1);
  });

  it('plans strokes over every part, lifting the pen at a gap', () => {
    const dot = [{ x: 0.5, y: 0.9 }];
    const strokes = route([...line, ...dot], 0.1);
    expect(strokes).toHaveLength(2);
    const all = strokes.flatMap((s) => dense(s));
    expect(touched([...line, ...dot], all, 0.085)).toHaveLength(line.length + 1);
    expect(strokes.every((s) => astray([...line, ...dot], dense(s), 0.08) === 0)).toBe(true);
  });

  describe('judging what was written', () => {
    const rules = { need: 0.9, reach: 0.06, stray: 0.12 };
    const grid = (x0: number, x1: number, y0: number, y1: number) => {
      const out = [];
      for (let x = x0; x <= x1 + 1e-9; x += 0.02) for (let y = y0; y <= y1 + 1e-9; y += 0.02) out.push({ x, y });
      return out;
    };
    const bar = grid(0.1, 0.9, 0.46, 0.54);
    const dot = grid(0.46, 0.54, 0.74, 0.82);
    const along = dense([{ x: 0.1, y: 0.51 }, { x: 0.9, y: 0.49 }]);
    const tap = (x: number, y: number) => [{ x, y }];
    const plain = shapeOf(bar, 0.03);
    const dotted = shapeOf([...bar, ...dot], 0.03);
    const twoDots = shapeOf([...bar, ...grid(0.42, 0.58, 0.74, 0.82)], 0.03);

    it('tells the strokes of a shape from its dots', () => {
      expect([plain.body.length, plain.marks.length]).toEqual([1, 0]);
      expect([dotted.body.length, dotted.marks.map((m) => m.room)]).toEqual([1, [1]]);
      expect(twoDots.marks.map((m) => m.room)).toEqual([2]);
    });

    it('accepts a shape that is followed, and waits while it is half written', () => {
      expect(judge(plain, [along], rules)).toBe('done');
      expect(judge(plain, [dense([{ x: 0.1, y: 0.5 }, { x: 0.5, y: 0.5 }])], rules)).toBe('more');
    });

    it('refuses a scribble over the paper, though it passes over the whole shape', () => {
      const scribble = dense(Array.from({ length: 17 }, (_, i) => ({ x: 0.1 + i * 0.05, y: i % 2 ? 0.2 : 0.8 })));
      expect(judge(plain, [scribble], rules)).toBe('wrong');
    });

    it('refuses a stroke that goes on past the shape', () => {
      const hook = dense([{ x: 0.1, y: 0.5 }, { x: 0.9, y: 0.5 }, { x: 0.9, y: 0.1 }, { x: 0.5, y: 0.1 }]);
      expect(judge(plain, [hook], rules)).toBe('wrong');
    });

    it('counts the dots: none too few, none too many', () => {
      expect(judge(dotted, [along], rules)).toBe('more');
      expect(judge(dotted, [along, tap(0.5, 0.78)], rules)).toBe('done');
      expect(judge(dotted, [tap(0.48, 0.78), tap(0.56, 0.78)], rules)).toBe('wrong');
      expect(judge(twoDots, [along, tap(0.45, 0.78)], rules)).toBe('more');
      expect(judge(twoDots, [along, tap(0.45, 0.78), tap(0.55, 0.78)], rules)).toBe('done');
      expect(judge(twoDots, [tap(0.45, 0.78), tap(0.5, 0.78), tap(0.55, 0.78)], rules)).toBe('wrong');
    });

    it('takes two dabs on one spot as one dot, and a dash as two dots', () => {
      expect(judge(dotted, [tap(0.5, 0.78), tap(0.51, 0.79)], rules)).toBe('more');
      expect(judge(twoDots, [along, dense([{ x: 0.42, y: 0.78 }, { x: 0.58, y: 0.78 }])], rules)).toBe('done');
    });

    it('refuses a dot where the shape has none, but not a touch-up on a stroke', () => {
      expect(judge(plain, [tap(0.5, 0.78)], rules)).toBe('wrong');
      expect(judge(plain, [tap(0.5, 0.6)], rules)).toBe('wrong');
      expect(judge(plain, [tap(0.5, 0.5)], rules)).toBe('more');
    });
  });

  it('gives every tracing game shapes to write, for known items', () => {
    for (const game of GAMES.filter((g) => g.glyphs)) {
      const items = new Set(worldOfGame(game).items.map((i) => i.id));
      for (const stage of game.stages ?? [undefined]) {
        for (const band of game.stages ? (['6-7'] as const) : BANDS) {
          for (let level = 1; level <= LEVEL_COUNT; level++) {
            const spec = levelSpec(game, level, band, stage);
            const glyphs = game.glyphs!(spec);
            expect(glyphs, `${game.id} ${stage} ${band} ${level}`).toHaveLength(spec.count);
            for (const g of glyphs) {
              expect(g.text.length).toBeGreaterThan(0);
              expect(items.has(g.item), g.item).toBe(true);
            }
          }
        }
      }
    }
  });
});

describe('joining with lines', () => {
  it('gives each board partners that cannot be confused', () => {
    for (const game of GAMES.filter((g) => g.mechanic === 'join')) {
      for (const band of BANDS) {
        for (let level = 1; level <= LEVEL_COUNT; level++) {
          const spec = levelSpec(game, level, band);
          expect(spec.count).toBe(spec.choices * spec.rounds);
          for (let round = 0; round < 20; round++) {
            const pairs = game.pairs!({ ...spec, count: spec.choices });
            const where = `${game.id} ${band} ${level}`;
            expect(pairs, where).toHaveLength(spec.choices);
            for (const side of [0, 1]) {
              // A speaker looks like every other speaker; its recording tells it apart.
              const shown = pairs.map((p) => (p.faces?.[side]?.sound ? p.clip : JSON.stringify(p.faces?.[side] ?? p.key ?? p.id)));
              expect(new Set(shown).size, `${where} ${shown}`).toBe(pairs.length);
            }
          }
        }
      }
    }
  });
});

describe('exploring', () => {
  it('hides exactly the things to find among others that do not belong', () => {
    for (const game of GAMES.filter((g) => g.hunts)) {
      const items = new Set(worldOfGame(game).items.map((i) => i.id));
      for (const band of BANDS) {
        for (let round = 0; round < 15; round++) {
          for (let level = 1; level <= LEVEL_COUNT; level++) {
            const spec = levelSpec(game, level, band);
            const hunts = game.hunts!(spec);
            const where = `${game.id} ${band} ${level}`;
            expect(hunts, where).toHaveLength(spec.rounds);
            for (const hunt of hunts) {
              expect(items.has(hunt.item), hunt.item).toBe(true);
              expect(hunt.things.filter((x) => x.wanted), where).toHaveLength(spec.finds);
              expect(hunt.things.length, where).toBeGreaterThan(spec.finds + 1);
              expect(new Set(hunt.things.map((x) => x.id)).size, where).toBe(hunt.things.length);
            }
          }
        }
      }
    }
  });
});

describe('science', () => {
  it('never puts one thing in two groups of a topic', () => {
    for (const topic of Object.values(TOPICS)) {
      const ids = topic.groups.flatMap((g) => g.things.map((x) => x.id));
      expect(new Set(ids).size, topic.id).toBe(ids.length);
    }
  });
});

describe('words', () => {
  it('splits every Indonesian word into its syllables', () => {
    for (const word of VOCABULARY) {
      expect(word.syllables.join('')).toBe(word.id);
      expect(word.picture.src, word.en).toBeTruthy();
    }
    expect(new Set(VOCABULARY.map((w) => w.en)).size).toBe(VOCABULARY.length);
  });
});

describe('more puzzles', () => {
  it('makes number squares that keep their rule and leave one answer', () => {
    for (const [n, boxed] of [[3, false], [4, true]] as const) {
      for (let round = 0; round < 60; round++) {
        const full = square(n, boxed);
        for (let i = 0; i < n; i++) {
          expect(new Set(full.slice(i * n, i * n + n)).size).toBe(n);
          expect(new Set(full.filter((_, k) => k % n === i)).size).toBe(n);
        }
        if (boxed) expect(new Set([full[0], full[1], full[4], full[5]]).size).toBe(4);
        const blanks = 2 + (round % (n * n - n - 1));
        const puzzle = squarePuzzle(n, boxed, blanks);
        expect([...answersAt(puzzle.cells, n, boxed, puzzle.ask)]).toEqual([puzzle.answer]);
        expect(puzzle.cells[puzzle.ask]).toBeNull();
      }
    }
  });

  it('knows every figure of four and of five squares once', () => {
    expect(new Set(PIECES[4].map(freeKey)).size).toBe(5);
    expect(new Set(PIECES[5].map(freeKey)).size).toBe(12);
    for (const size of [4, 5] as const) for (const cells of PIECES[size]) expect(cells).toHaveLength(size);
  });

  it('lays a way across every maze, on squares that keep the rule', () => {
    const game = GAMES.find((g) => g.id === 'logic-maze')!;
    for (const band of BANDS) {
      for (let level = 1; level <= LEVEL_COUNT; level++) {
        const spec = levelSpec(game, level, band);
        for (let round = 0; round < 10; round++) {
          const mazes = game.mazes!(spec);
          expect(mazes).toHaveLength(spec.count);
          for (const maze of mazes) {
            expect(maze.cells).toHaveLength(maze.size * maze.size);
            expect(wayOut(maze), `${band} ${level}`).not.toBeNull();
          }
          const rule = ruleFor(spec);
          if (!rule.keeps) continue;
          for (let i = 0; i < 30; i++) {
            expect(rule.keeps(Number(rule.good().text)), rule.prompt.en).toBe(true);
            expect(rule.keeps(Number(rule.bad().text)), rule.prompt.en).toBe(false);
          }
        }
      }
    }
  });
});

describe('hijaiyah stages 7 to 9', () => {
  const hijaiyah = (id: string) => GAMES.find((g) => g.id === id)!;

  it('keeps every verse whole and in order', () => {
    expect(VERSES.length).toBeGreaterThan(20);
    const game = hijaiyah('hijaiyah-verse');
    for (let level = 1; level <= LEVEL_COUNT; level++) {
      const spec = { ...levelSpec(game, level, '6-7'), stage: 8 };
      for (let round = 0; round < 10; round++) {
        const missions = game.missions!(spec);
        expect(missions).toHaveLength(spec.count);
        for (const mission of missions) {
          const verse = VERSES.find((v) => v.words.map((w) => w.text).join(' ') === mission.bins.map((b) => b.wants).join(' '));
          expect(verse, `level ${level}`).toBeDefined();
          expect(mission.gentle).toBe(true);
          expect(mission.rtl).toBe(true);
          expect(complete(mission, solve(mission)!)).toBe(true);
        }
      }
    }
  });

  it('gives every tajwid word one rule, and every basket a word', () => {
    const rules = new Set(TAJWID.map((w) => w.rule));
    expect([...rules].sort()).toEqual(['ghunnah', 'ikhfa', 'iqlab', 'izhar', 'qalqalah']);
    expect(new Set(TAJWID.map((w) => w.ref)).size).toBe(TAJWID.length);
    const game = hijaiyah('hijaiyah-tajwid');
    for (let level = 1; level <= LEVEL_COUNT; level++) {
      const spec = { ...levelSpec(game, level, '6-7'), stage: 9 };
      for (let round = 0; round < 10; round++) {
        for (const mission of game.missions!(spec)) {
          expect(mission.gentle).toBe(true);
          expect(mission.bins).toHaveLength(spec.bins);
          for (const bin of mission.bins) expect(mission.pieces.some((p) => p.home === bin.id), bin.id).toBe(true);
          for (const piece of mission.pieces) expect(TAJWID.find((w) => w.ref === piece.id)!.rule).toBe(piece.home);
          expect(complete(mission, solve(mission)!)).toBe(true);
        }
      }
    }
  });

  it('has long words enough for every level of stage 7', () => {
    for (const id of ['hijaiyah-arrange', 'hijaiyah-read', 'hijaiyah-match']) {
      const game = hijaiyah(id);
      for (let level = 1; level <= LEVEL_COUNT; level++) {
        const spec = { ...levelSpec(game, level, '6-7'), stage: 7 };
        const made = game.pairs ? game.pairs(spec) : game.questions!(spec);
        expect(made.length, `${id} level ${level}`).toBeGreaterThan(0);
      }
    }
  });
});
