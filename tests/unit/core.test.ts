import { describe, expect, it } from 'vitest';
import { gamesFor, isGold, missingForGold } from '../../src/core/collection';
import { pickVoice } from '../../src/core/audio';
import { addMarks, finishLevel, load, unlocked } from '../../src/core/progress';
import { looksAlike, makeQuestions } from '../../src/core/round';
import { BANDS, heartsFor, Session, timerFor } from '../../src/core/session';
import { canPlay, GAMES, LEVEL_COUNT, levelSpec } from '../../src/themes/countries/levels';
import { COUNTRIES } from '../../src/data/countries';
import { FLAG_SHAPES } from '../../src/games/painter/shapes';
import { byNumeric, mainCentre, BOUNDS } from '../../src/games/quiz/geo';

const memory = (initial?: string) => {
  let value = initial ?? null;
  return { getItem: () => value, setItem: (_: string, v: string) => { value = v; } };
};

describe('country data', () => {
  it('has 24 unique countries, complete in both languages', () => {
    expect(COUNTRIES).toHaveLength(24);
    expect(new Set(COUNTRIES.map((c) => c.code)).size).toBe(24);
    for (const c of COUNTRIES) {
      for (const text of [c.name, c.capital, c.fact]) {
        expect(text.id.trim(), c.code).not.toBe('');
        expect(text.en.trim(), c.code).not.toBe('');
      }
    }
  });

  it('has a map shape inside its continent view for every country', () => {
    for (const c of COUNTRIES) {
      const shape = byNumeric(c.numeric);
      expect(shape, c.code).toBeDefined();
      const [lon, lat] = mainCentre(shape!);
      const [west, south, east, north] = BOUNDS[c.continent];
      expect(lon >= west && lon <= east && lat >= south && lat <= north, `${c.code} ${lon},${lat}`).toBe(true);
    }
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

describe('session', () => {
  it('gives the youngest more hearts and no timer', () => {
    expect(heartsFor('4-5')).toBe(5);
    expect(heartsFor('8-10')).toBe(3);
    expect(timerFor('4-5', 8)).toBe(0);
    expect(timerFor('6-7', 3)).toBe(0);
    expect(timerFor('6-7', 4)).toBe(15);
    expect(timerFor('8-10', 2)).toBe(10);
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
    Array.from({ length: LEVEL_COUNT }, (_, i) => levelSpec(game.id, i + 1, band));

  it('builds a playable level for every game and age', () => {
    for (const game of GAMES) {
      for (const band of BANDS) {
        for (const spec of ladder(game, band)) {
          expect(spec.count).toBeGreaterThan(0);
          expect(spec.boss).toBe(spec.level === LEVEL_COUNT);
          expect(spec.choices).toBeGreaterThanOrEqual(2);
          if (spec.mechanic === 'painter') {
            expect(spec.count).toBeLessThanOrEqual(Object.keys(FLAG_SHAPES).length);
            expect(spec.decoys).toBeGreaterThan(0);
          }
        }
      }
    }
  });

  it('keeps one kind of play inside each game', () => {
    for (const game of GAMES) {
      for (const band of BANDS) {
        expect(new Set(ladder(game, band).map((s) => `${s.mechanic} ${s.kind}`)).size).toBe(1);
      }
    }
  });

  it('never gets easier from one level to the next', () => {
    for (const game of GAMES) {
      for (const band of BANDS) {
        const levels = ladder(game, band);
        for (let i = 1; i < levels.length; i++) {
          const [before, now] = [levels[i - 1], levels[i]];
          const where = `${game.id} ${band} level ${now.level}`;
          expect(now.count, where).toBeGreaterThanOrEqual(before.count);
          if (now.mechanic === 'quiz' && now.kind !== 'map') expect(now.choices, where).toBeGreaterThanOrEqual(before.choices);
          expect(now.decoys, where).toBeGreaterThanOrEqual(before.decoys);
          expect(now.peek, where).toBeLessThanOrEqual(before.peek);
          expect(Number(now.highlight), where).toBeLessThanOrEqual(Number(before.highlight));
          expect(Number(now.world), where).toBeGreaterThanOrEqual(Number(before.world));
        }
      }
    }
  });

  it('gives the youngest no reading and no timer', () => {
    const open = GAMES.filter((g) => canPlay(g, '4-5'));
    expect(open.map((g) => g.id)).not.toContain('capital-quiz');
    for (const spec of open.flatMap((g) => ladder(g, '4-5'))) {
      expect(spec.names).toBe(false);
      expect(spec.seconds).toBe(0);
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
    expect(load(memory(raw))).toEqual({ stamps: [], marks: {}, lang: 'id', sound: true, band: null, coins: 0, stars: {} });
  });

  it('keeps stamps from the first version', () => {
    const old = memory('{"stamps":["id","jp"],"lang":"en","sound":false}');
    expect(load(old)).toEqual({ stamps: ['id', 'jp'], marks: {}, lang: 'en', sound: false, band: null, coins: 0, stars: {} });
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
  it('offers painter marks only for the eight simple flags', () => {
    expect(COUNTRIES.filter((c) => gamesFor(c.code).some((g) => g.id === 'flag-painter'))).toHaveLength(8);
    expect(gamesFor('id')).toHaveLength(5);
    expect(gamesFor('br')).toHaveLength(4);
  });

  it('turns gold on the marks the age can reach', () => {
    const noReading = ['flag-match', 'flag-memory', 'map-explorer'];
    expect(isGold(noReading, 'br', '4-5')).toBe(true);
    expect(isGold(noReading, 'br', '8-10')).toBe(false);
    expect(missingForGold(noReading, 'id', '6-7').map((g) => g.id)).toEqual(['flag-painter', 'capital-quiz']);
  });
});
