import { describe, expect, it } from 'vitest';
import { pickVoice } from '../../src/core/audio';
import { addStamps, load } from '../../src/core/progress';
import { Attempt, looksAlike, makeQuestions } from '../../src/core/round';
import { COUNTRIES } from '../../src/data/countries';
import { FLAG_SHAPES } from '../../src/games/flag-painter/shapes';
import { byNumeric, mainCentre, BOUNDS } from '../../src/games/map-explorer/geo';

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

  it('hints after two misses', () => {
    const attempt = new Attempt();
    expect(attempt.firstTry).toBe(true);
    attempt.miss();
    expect(attempt.needsHint).toBe(false);
    attempt.miss();
    expect(attempt.needsHint).toBe(true);
  });
});

describe('progress', () => {
  it('saves each stamp once and reports only new ones', () => {
    const store = memory();
    expect(addStamps(['id', 'id', 'jp'], store)).toEqual(['id', 'jp']);
    expect(addStamps(['jp', 'fr'], store)).toEqual(['fr']);
    expect(load(store).stamps).toEqual(['id', 'jp', 'fr']);
  });

  it.each(['not json', 'null', '5', '{"stamps":"x"}'])('survives damaged data %s', (raw) => {
    expect(load(memory(raw))).toEqual({ stamps: [], lang: 'id', sound: true });
  });

  it('survives storage that throws', () => {
    const broken = { getItem: () => { throw new Error('no'); }, setItem: () => { throw new Error('no'); } };
    expect(load(broken).stamps).toEqual([]);
    expect(() => addStamps(['id'], broken)).not.toThrow();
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
