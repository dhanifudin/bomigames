import { expect, test, type Page } from '@playwright/test';

type Point = { x: number; y: number };
type Band = '4-5' | '6-7' | '8-10';

/** Opens the site as a player of a given age who has passed the earlier levels. */
async function open(page: Page, path: string, { band = '4-5' as Band | null, passed = 0, marks = {} as Record<string, string[]>, stage = null as number | null } = {}) {
  // Levels already passed belong to the game named in the address.
  const game = path.split('/')[2];
  const stars = Object.fromEntries(Array.from({ length: passed }, (_, i) => [`${stage ? `${game}.s${stage}` : game}:${i + 1}`, 1]));
  await page.addInitScript((save) => {
    localStorage.setItem('bomi-e2e', '1');
    if (!localStorage.getItem('bomigames.v1')) localStorage.setItem('bomigames.v1', save);
  }, JSON.stringify({ stamps: Object.keys(marks), marks, lang: 'id', sound: true, band, stage, coins: 0, stars }));
  const errors: string[] = [];
  page.on('pageerror', (e) => errors.push(e.message));
  // This machine has no sound card; Chromium says so now and then when a long test plays many sounds.
  const noDevice = 'The AudioContext encountered an error from the audio device';
  page.on('console', (m) => { if (m.type() === 'error' && !m.text().startsWith(noDevice)) errors.push(m.text()); });
  await page.goto(path || '/');
  if (path.startsWith('/play/')) await start(page);
  return errors;
}

/** Gets past the card that announces what a level adds, when there is one. */
async function start(page: Page) {
  const button = page.locator('.start');
  // A locked address lands on the level map or the game list instead.
  await button.or(page.locator('.board')).or(page.locator('.path')).or(page.locator('.shelf')).first().waitFor();
  if (await button.isVisible()) await button.click();
}

async function tapBoard(page: Page, point: Point, timeout = 15_000) {
  // Time limit: the level can end, and the canvas disappear, just before this runs.
  const box = await page.locator('.board canvas').boundingBox({ timeout });
  if (box) await page.mouse.click(box.x + point.x, box.y + point.y);
}

/** The right thing to tap now, for any kind of level. */
const rightMove = (): Point | null => {
  const s = (window as any).__bomi;
  if (!s?.scene?.isActive() || s.busy || s.moving) return null;
  const point = s.answerPoint?.();
  if (point) return point;
  const list = s.targetList();
  if (s.peek) {
    const codes = s.peek();
    const up = s.tiles.findIndex((t: any) => t.state === 'up');
    return list.find((t: any) => up < 0 || codes[+t.id] === codes[up]) ?? null;
  }
  return list.find((t: any) => t.id.startsWith('region') && t.correct) ?? list.find((t: any) => t.correct) ?? null;
};

async function play(page: Page, move: () => Point | null = rightMove) {
  const result = page.locator('.result');
  const end = Date.now() + 250_000;
  while (Date.now() < end) {
    if (await result.isVisible()) return;
    // Games played by dragging say which piece goes where.
    const drag = await page.evaluate(() => {
      const s = (window as any).__bomi;
      return s?.dragStep && s.scene?.isActive() && !s.busy ? s.dragStep() : null;
    }).catch(() => null);
    const box = drag && await page.locator('.board canvas').boundingBox({ timeout: 3000 }).catch(() => null);
    if (drag && box) {
      await page.mouse.move(box.x + drag.from.x, box.y + drag.from.y);
      await page.mouse.down();
      // Each mouse event waits for a frame, and frames are slow here: one move is enough.
      await page.mouse.move(box.x + drag.to.x, box.y + drag.to.y);
      await page.mouse.up();
      continue;
    }
    // Games played by tracing say where the finger should go.
    const strokes = await page.evaluate(() => {
      const s = (window as any).__bomi;
      if (!s?.traceStep || !s.scene?.isActive() || s.busy) return null;
      (window as any).__shape = s.glyph;
      return s.traceStep();
    }).catch(() => null);
    const paper = strokes && await page.locator('.board canvas').boundingBox({ timeout: 3000 }).catch(() => null);
    if (strokes && paper) {
      for (const stroke of strokes as Point[][]) {
        // The shape may be finished before the last stroke, and the next one shown
        // while a slow stroke is still being drawn: the rest would land on that one.
        if (await page.evaluate(() => { const s = (window as any).__bomi; return !s || s.done || s.glyph !== (window as any).__shape; }).catch(() => true)) break;
        await page.mouse.move(paper.x + stroke[0].x, paper.y + stroke[0].y);
        await page.mouse.down();
        for (const p of stroke.slice(1)) await page.mouse.move(paper.x + p.x, paper.y + p.y);
        await page.mouse.up();
      }
      continue;
    }
    const point = await page.evaluate(move).catch(() => null);
    if (point) {
      await tapBoard(page, point, 3000).catch(() => {});
      // A bush that was just opened grows back soon: pick what it showed straight away.
      const again = await page.evaluate(() => {
        const s = (window as any).__bomi;
        return s?.spots instanceof Map && s.scene?.isActive() && !s.busy ? s.answerPoint() : null;
      }).catch(() => null);
      if (again && again.x === point.x && again.y === point.y) await tapBoard(page, again, 3000).catch(() => {});
      // Running games need jumps timed to a tenth of a second, which taps sent from
      // here miss when frames are slow. After one real tap the page jumps for itself.
      await page.evaluate(() => {
        const w = window as any;
        if (!w.__bomi?.leap || w.__leaper) return;
        w.__leaper = setInterval(() => {
          const s = w.__bomi;
          // The scene may be torn down between two ticks.
          try { if (s?.leap && s.scene?.isActive() && s.answerPoint()) s.leap(); } catch { /* gone */ }
        }, 30);
      }).catch(() => {});
      // Flying games leave a quarter of the flight to steer back from a cloud to the
      // right gate, less than one slow turn of this loop. The page steers likewise.
      if (move === rightMove) await page.evaluate(() => {
        const w = window as any;
        if (!w.__bomi?.clouds || w.__steerer) return;
        w.__steerer = setInterval(() => {
          const s = w.__bomi;
          try { if (s?.clouds && s.scene?.isActive() && !s.busy) s.move((s.answerPoint().x * s.u) / s.w); } catch { /* gone */ }
        }, 30);
      }).catch(() => {});
    }
    await page.waitForTimeout(150);
  }
  await expect(result).toBeVisible();
}

const ready = (page: Page) =>
  page.waitForFunction(() => { const s = (window as any).__bomi; return s?.scene?.isActive() && !s.busy && s.targetList().length > 0; });

/** Waits until the board takes input, then taps one of its targets. */
async function tapTarget(page: Page, pick: string) {
  await ready(page);
  const point = await page.evaluate((body) => new Function('s', 'list', body)((window as any).__bomi, (window as any).__bomi.targetList()), pick);
  await tapBoard(page, point as Point);
}

const saved = (page: Page) => page.evaluate(() => JSON.parse(localStorage.getItem('bomigames.v1')!));

for (const [game, band] of [
  ['flag-match', '4-5'], ['flag-memory', '4-5'], ['flag-painter', '4-5'], ['map-explorer', '4-5'], ['capital-quiz', '6-7'],
  ['flag-catch', '4-5'], ['capital-rocket', '6-7'],
  ['math-count', '4-5'], ['math-sum', '4-5'], ['math-memory', '6-7'], ['math-catch', '4-5'], ['math-fly', '6-7'],
  ['space-match', '4-5'], ['space-memory', '6-7'], ['space-guess', '4-5'], ['space-order', '6-7'], ['space-fly', '4-5'],
  ['math-count', '6-7'], ['math-count', '8-10'], ['math-sum', '6-7'], ['math-sum', '8-10'], ['math-memory', '8-10'], ['math-fly', '8-10'],
  ['math-build', '4-5'], ['math-build', '6-7'], ['math-build', '8-10'], ['math-sort', '8-10'], ['logic-sort', '4-5'], ['logic-sort', '8-10'],
  ['animal-home', '4-5'], ['animal-feed', '6-7'],
  ['science-sort', '4-5'], ['science-sort', '8-10'], ['science-explore', '6-7'], ['science-run', '4-5'], ['science-body', '6-7'],
  ['bahasa-write', '6-7'], ['bahasa-run', '8-10'], ['bahasa-build', '4-5'], ['bahasa-build', '8-10'], ['bahasa-join', '6-7'], ['bahasa-explore', '4-5'],
  ['english-run', '4-5'], ['english-build', '6-7'], ['english-explore', '8-10'],
  ['animal-explore', '4-5'], ['space-build', '6-7'],
  ['logic-maze', '4-5'], ['logic-maze', '8-10'], ['logic-square', '4-5'], ['logic-square', '8-10'], ['logic-fit', '6-7'],
  ['flag-continent', '6-7'], ['flag-explore', '8-10'], ['capital-join', '6-7'],
  ['math-line', '4-5'], ['math-line', '8-10'],
  ['math-run', '4-5'], ['math-run', '8-10'], ['space-run', '6-7'], ['flag-run', '4-5'],
  ['math-join', '4-5'], ['math-join', '6-7'],
  ['math-write', '4-5'], ['math-write', '8-10'],
  ['logic-next', '4-5'], ['logic-next', '8-10'], ['logic-odd', '6-7'], ['logic-balance', '8-10'], ['logic-mirror', '4-5'], ['logic-line', '8-10'],
  ['animal-match', '4-5'], ['animal-memory', '4-5'], ['animal-catch', '4-5'], ['animal-fly', '4-5'], ['animal-guess', '4-5'],
] as const) {
  for (const level of [1, 8]) {
    test(`${game} level ${level} can be won and is saved (${band})`, async ({ page }) => {
      const errors = await open(page, `/play/${game}/${level}`, { band, passed: level - 1 });
      await play(page);
      await expect(page.locator('.result.won')).toBeVisible();
      const data = await saved(page);
      // Games of timing are won, but not always without a slip.
      if (game.endsWith('catch') || game.endsWith('fly') || game.endsWith('rocket') || game.endsWith('run')) expect(data.stars[`${game}:${level}`]).toBeGreaterThan(0);
      else expect(data.stars[`${game}:${level}`]).toBe(3);
      expect(data.stamps.length).toBeGreaterThan(0);
      expect(data.coins).toBeGreaterThan(0);
      expect(errors).toEqual([]);
    });
  }
}

const EVERY_CODE = ('id my th jp cn kr in sa tr au nz fr de it gb nl eg za ng us ca mx br ar '
  + 'sg ph vn bn pk ae qa es pt ch se gr ru ma ke gh dz cu jm pe cl co pg fj').split(' ');
const everyCountry = (games: string[]) => Object.fromEntries(EVERY_CODE.map((code) => [code, games]));
const countryStamps = '#collection-countries';

test('each game adds only its own mark, and marks survive a reload', async ({ page }) => {
  await open(page, '/play/flag-memory/1', { marks: everyCountry(['flag-match']) });
  await play(page);
  await expect(page.locator('.result .stamp')).toHaveCount(3);
  await expect(page.locator('.result .mark.new[data-mark="flag-memory"]')).toHaveCount(3);
  await page.goto('/passport');
  await page.reload();
  await expect(page.locator(`${countryStamps} .stamp:not(.empty)`)).toHaveCount(48);
  await expect(page.locator('.mark.got[data-mark="flag-match"]')).toHaveCount(48);
  await expect(page.locator('.mark.got[data-mark="flag-memory"]')).toHaveCount(3);
  await expect(page.locator('.mark.got[data-mark="map-explorer"]')).toHaveCount(0);
  await expect(page.locator('.stamp.gold')).toHaveCount(0);
});

test('the last mark turns a country gold', async ({ page }) => {
  await open(page, '/play/flag-memory/1', { marks: everyCountry(['flag-match', 'flag-painter', 'map-explorer', 'flag-catch', 'flag-run']) });
  await play(page);
  await expect(page.locator('.result .stamp.gold')).toHaveCount(3);
  await expect(page.locator('.new-gold')).toContainText('Cap emas baru');
  await page.goto('/passport');
  await expect(page.locator('.stamp.gold')).toHaveCount(3);
  await expect(page.locator(`${countryStamps} .tagline`)).toContainText('48/48 cap terkumpul, 3 emas');
});

test('stamps from the first version stay, with marks still to earn', async ({ page }) => {
  await page.addInitScript(() => localStorage.setItem('bomigames.v1', '{"stamps":["id"],"lang":"id"}'));
  await page.goto('/passport');
  await expect(page.locator('.stamp:not(.empty)')).toHaveCount(1);
  await page.locator('.stamp[data-code="id"]').click();
  await expect(page.locator('.gallery .missing')).toContainText('Masih kurang: Tebak Bendera');
});

test('passing a level unlocks the next one in that game only', async ({ page }) => {
  await open(page, '/play/flag-match/1');
  await play(page);
  await page.locator('.result a.level:not(.next)').click();
  await page.reload();
  await expect(page.locator('a.node')).toHaveCount(2);
  await page.locator('.up').click();
  await page.locator('[data-game="flag-memory"]').click();
  await expect(page.locator('a.node')).toHaveCount(1);
});

test('a locked level or game cannot be opened from its address', async ({ page }) => {
  await open(page, '/play/flag-match/5');
  await expect(page.locator('.path')).toBeVisible();
  await expect(page.locator('.board')).toHaveCount(0);
  // Capital Quiz needs reading, so the youngest get the game list instead.
  await page.goto('/play/capital-quiz/1');
  await expect(page.locator('.shelf.old [data-game]')).toHaveCount(7);
  await expect(page.locator('.shelf.old a[data-game]')).toHaveCount(5);
});

/** Draws strokes, given in the pixels of the board, with the mouse. */
async function draw(page: Page, strokes: Point[][]) {
  const paper = (await page.locator('.board canvas').boundingBox())!;
  for (const stroke of strokes) {
    await page.mouse.move(paper.x + stroke[0].x, paper.y + stroke[0].y);
    await page.mouse.down();
    for (const p of stroke.slice(1)) await page.mouse.move(paper.x + p.x, paper.y + p.y);
    await page.mouse.up();
  }
}
const idle = (page: Page) => page.waitForFunction(() => { const s = (window as any).__bomi; return s?.scene?.isActive() && !s.busy && !s.done && s.traceStep; });
const written = (page: Page) => page.evaluate(() => { const s = (window as any).__bomi; return { done: s.done as boolean, strokes: s.strokes.length as number }; });

for (const band of ['4-5', '8-10'] as const) {
  test(`the writing game refuses a scribble and another number (${band})`, async ({ page }) => {
    const errors = await open(page, '/play/math-write/1', { band });
    await idle(page);
    const { asked, side } = await page.evaluate(() => { const s = (window as any).__bomi; return { asked: s.glyph.text as string, side: s.paper.side / s.u, x: s.paper.x / s.u }; });
    const paper = await page.evaluate(() => { const s = (window as any).__bomi; return { x: s.paper.x / s.u, y: s.paper.y / s.u }; });
    const hearts = parseInt((await page.locator('.hearts').getAttribute('aria-label'))!, 10);
    // A zigzag over the whole paper passes over every part of the number.
    await draw(page, [Array.from({ length: 15 }, (_, i) => ({ x: paper.x + side * (i % 2 ? 0.85 : 0.15), y: paper.y + side * (0.12 + i * 0.055) }))]);
    await expect(page.locator('.hearts')).toHaveAttribute('aria-label', `${hearts - 1} nyawa`);
    expect(await written(page)).toEqual({ done: false, strokes: 0 });
    // Another number, written well: an 8 has a 3 inside it, a 0 hides a 1.
    const other = asked === '3' || asked === '0' ? '8' : asked === '8' ? '3' : asked === '1' ? '0' : '1';
    await idle(page);
    // Written in one stroke, as a hand does: lifting the pen after the half that is a 3 would be a 3.
    await draw(page, [(await page.evaluate((text) => (window as any).__bomi.routeOf(text) as Point[][], other)).flat()]);
    expect((await written(page)).done).toBe(false);
    expect((await saved(page)).stamps).toEqual([]);
    // The number that was asked for is accepted. The oldest have one heart left by now, too few
    // for a plan that writes around what is already on the paper; their levels are won in the tests above.
    if (band === '8-10') return expect(errors).toEqual([]);
    // The plan is rough, so a second pass may be needed for what the first left out.
    for (let pass = 0; pass < 3 && !(await written(page)).done; pass++) {
      await idle(page);
      await draw(page, (await page.evaluate(() => (window as any).__bomi.traceStep())) ?? []);
    }
    expect((await written(page)).done).toBe(true);
    expect(errors).toEqual([]);
  });
}

test('the writing game counts the dots of a letter', async ({ page }) => {
  const errors = await open(page, '/play/hijaiyah-write/1', { band: null, stage: 1 });
  await idle(page);
  // Ask for Ba: a bowl with one dot below.
  const dot = await page.evaluate(() => {
    const s = (window as any).__bomi;
    s.queue[0] = { ...s.queue[0], text: 'ب' };
    s.ask();
    const at = s.shape.marks[0].at.map((i: number) => s.shape.samples[i]);
    const mid = { x: at.reduce((sum: number, p: Point) => sum + p.x, 0) / at.length, y: at.reduce((sum: number, p: Point) => sum + p.y, 0) / at.length };
    const px = (p: Point) => ({ x: (s.paper.x + p.x * s.paper.side) / s.u, y: (s.paper.y + p.y * s.paper.side) / s.u });
    return { marks: s.shape.marks.map((m: { room: number }) => m.room), first: px(mid), second: px({ x: mid.x + 0.07, y: mid.y }) };
  });
  expect(dot.marks).toEqual([1]);
  // The bowl alone is not yet Ba.
  const strokes: Point[][] = await page.evaluate(() => (window as any).__bomi.traceStep());
  const size = (stroke: Point[]) => Math.max(...stroke.map((p) => p.x)) - Math.min(...stroke.map((p) => p.x));
  const bowl = strokes.filter((stroke) => size(stroke) > 40);
  expect(bowl.length).toBeGreaterThan(0);
  await draw(page, bowl);
  expect((await written(page)).done).toBe(false);
  await expect(page.locator('.hearts')).toHaveAttribute('aria-label', '5 nyawa');
  // One dot makes it Ba. A second dot, as for Ta, is not reached: the letter is done.
  await draw(page, [[dot.first]]);
  await expect.poll(async () => (await written(page)).done).toBe(true);

  // Ba again, with two dots before the bowl: the second dot is one too many.
  await idle(page);
  await page.evaluate(() => { const s = (window as any).__bomi; s.queue[0] = { ...s.queue[0], text: 'ب' }; s.ask(); });
  await draw(page, [[dot.first], [dot.second]]);
  await expect(page.locator('.hearts')).toHaveAttribute('aria-label', '4 nyawa');
  expect(await written(page)).toEqual({ done: false, strokes: 1 });
  expect(errors).toEqual([]);
});

test('a wrong answer costs a heart, comes back later, and lowers the stars', async ({ page }) => {
  const errors = await open(page, '/play/flag-match/1');
  await tapTarget(page, 'return list.find((t) => !t.correct)');
  await expect(page.locator('.hearts')).toHaveAttribute('aria-label', '4 nyawa');
  await expect(page.locator('.hud .mascot')).toHaveAttribute('data-mood', 'sad');
  await play(page);
  await expect(page.locator('.result.won .score')).toHaveAttribute('aria-label', '2 bintang');
  // Four questions, and the missed country earns no mark this time.
  expect((await saved(page)).stamps).toHaveLength(3);
  expect(errors).toEqual([]);
});

test('losing all hearts fails the level, and retry starts fresh', async ({ page }) => {
  const errors = await open(page, '/play/flag-match/1', { band: '8-10' });
  for (let i = 0; i < 3; i++) await tapTarget(page, 'return list.find((t) => !t.correct)');
  await expect(page.locator('.result.lost')).toBeVisible({ timeout: 30_000 });
  expect((await saved(page)).stars).toEqual({});
  await page.locator('.retry').click();
  await expect(page.locator('.hearts')).toHaveAttribute('aria-label', '3 nyawa');
  await ready(page);
  expect(errors).toEqual([]);
});

for (const game of ['animal-catch', 'animal-fly']) {
  test(`${game}: the wrong choice costs a heart`, async ({ page }) => {
    const errors = await open(page, `/play/${game}/1`);
    for (let i = 0; i < 300; i++) {
      if ((await page.locator('.hearts').getAttribute('aria-label')) !== '5 nyawa') break;
      // Steer at something wrong: the other gate, or under a wrong falling thing.
      const point = await page.evaluate(() => {
        const s = (window as any).__bomi;
        if (!s?.scene?.isActive() || s.busy) return null;
        const wrong = s.targetList().filter((t: any) => !t.correct).sort((a: any, b: any) => b.y - a.y)[0];
        return wrong ? { x: wrong.x, y: (s.h * 0.95) / s.u } : null;
      }).catch(() => null);
      if (point) await tapBoard(page, point, 3000).catch(() => {});
      await page.waitForTimeout(200);
    }
    await expect(page.locator('.hearts')).toHaveAttribute('aria-label', '4 nyawa');
    await play(page);
    await expect(page.locator('.result.won')).toBeVisible();
    expect(errors).toEqual([]);
  });
}

test('asking for hints reveals them one by one and gives up the bonus', async ({ page }) => {
  const errors = await open(page, '/play/animal-guess/1');
  const heading = page.locator('.ask');
  await ready(page);
  await expect(heading).toContainText('Siapa aku?');
  await tapTarget(page, "return list.find((t) => t.id === 'hint')");
  await expect(heading).not.toContainText('Siapa aku?');
  const second = await heading.textContent();
  await tapTarget(page, "return list.find((t) => t.id === 'hint')");
  await expect(heading).not.toHaveText(second!);
  await ready(page);
  expect(await page.evaluate(() => (window as any).__bomi.targetList().some((t: any) => t.id === 'hint'))).toBe(false);
  await tapTarget(page, 'return list.find((t) => t.correct)');
  await expect(page.locator('.purse')).toHaveText('1');
  // Game time runs far slower than the clock in a headless browser.
  await expect(heading).toContainText('Siapa aku?', { timeout: 30_000 });
  expect(errors).toEqual([]);
});

test('a wrong guess costs a heart and a quick one earns a bonus', async ({ page }) => {
  const errors = await open(page, '/play/animal-guess/1');
  await tapTarget(page, "return list.find((t) => !t.correct && !t.id.startsWith('hint'))");
  await expect(page.locator('.hearts')).toHaveAttribute('aria-label', '4 nyawa');
  await expect(page.locator('.purse')).toHaveText('0');
  await tapTarget(page, 'return list.find((t) => t.correct)');
  await expect(page.locator('.purse')).toHaveText('3');
  expect(errors).toEqual([]);
});

test('painting with wrong colours runs out of hearts', async ({ page }) => {
  await open(page, '/play/flag-painter/4', { band: '8-10', passed: 3 });
  for (let i = 0; i < 40 && !(await page.locator('.result').isVisible()); i++) {
    const point = await page.evaluate(() => {
      const s = (window as any).__bomi;
      if (!s?.scene?.isActive() || s.busy) return null;
      const list = s.targetList();
      const region = list.find((t: any) => t.id.startsWith('region'));
      if (s.brush && region && !region.correct) return region;
      // Pick a colour that does not belong on that area.
      return list.find((t: any) => t.id.startsWith('paint') && t.id !== `paint-${s.regions[0].color}` && t.id !== `paint-${s.brush}`);
    }).catch(() => null);
    if (point) await tapBoard(page, point, 3000).catch(() => {});
    await page.waitForTimeout(500);
  }
  await expect(page.locator('.result.lost')).toBeVisible({ timeout: 30_000 });
});

test('memory only takes a heart for forgetting a card already seen', async ({ page }) => {
  await open(page, '/play/flag-memory/1');
  await ready(page);
  const [partner, other] = await page.evaluate(() => {
    const codes: string[] = (window as any).__bomi.peek();
    const p = codes.indexOf(codes[0], 1);
    return [p, codes.findIndex((c, i) => i > 0 && c !== codes[0])];
  });
  const flip = (i: number) => tapTarget(page, `return list.find((t) => t.id === '${i}')`);
  const hearts = page.locator('.hearts');
  await flip(0); await flip(other);
  // The partner of card 0 has never been turned up, so this miss is free too.
  await flip(0); await flip(other);
  await ready(page);
  await expect(hearts).toHaveAttribute('aria-label', '5 nyawa');
  // Now card 0 is known, and picking something else for its partner costs a heart.
  await flip(partner); await flip(other);
  await expect(hearts).toHaveAttribute('aria-label', '4 nyawa');
});

test('running out of time costs a heart', async ({ page }) => {
  await open(page, '/play/flag-match/4', { band: '8-10', passed: 3 });
  await ready(page);
  await expect(page.locator('.timer')).toBeVisible();
  await expect(page.locator('.hearts')).toHaveAttribute('aria-label', '2 nyawa', { timeout: 120_000 });
});

test('a first visit asks the age, and it can be changed', async ({ page }) => {
  await open(page, '/game/flag-match', { band: null });
  await page.locator('[data-band="6-7"]').click();
  await expect(page.locator('a.node')).toHaveCount(1);
  expect((await saved(page)).band).toBe('6-7');
  await page.getByRole('button', { name: '6-7 tahun' }).click();
  await expect(page.locator('[data-band]')).toHaveCount(3);
});

test('cards from earlier screens stop listening for taps', async ({ page }) => {
  await open(page, '/play/flag-match/1');
  await ready(page);
  // One redraw per frame, as in real play.
  for (let i = 0; i < 5; i++) {
    await page.evaluate(() => new Promise<void>((done) => {
      const s = (window as any).__bomi;
      s.redraw();
      s.game.events.once('postrender', () => s.game.events.once('postrender', () => done()));
    }));
  }
  await expect.poll(() => page.evaluate(() => (window as any).__bomi.input._list.length)).toBe(2);
});

for (const [name, width, height] of [['small phone', 320, 568], ['sideways phone', 740, 360]] as const) {
  test(`the 16-card boss fits on a ${name} without scrolling`, async ({ page }) => {
    await page.setViewportSize({ width, height });
    await open(page, '/play/flag-memory/8', { band: '8-10', passed: 7 });
    await ready(page).catch(() => {});
    await page.waitForFunction(() => (window as any).__bomi?.scene?.isActive());
    expect(await page.evaluate(() => [document.documentElement.scrollWidth, document.documentElement.scrollHeight])).toEqual([width, height]);
    expect((await page.locator('.board').boundingBox())!.height).toBeGreaterThan(150);
  });
}

test('speech is opened by the first tap, then the question is read', async ({ page }) => {
  await page.addInitScript(() => {
    const spoken: { text: string; inTap: boolean }[] = [];
    let inTap = false;
    // A tap ends with touchend, then click; both count as part of the tap.
    for (const name of ['touchend', 'click']) addEventListener(name, () => { inTap = true; setTimeout(() => { inTap = false; }); }, true);
    const fake = { speaking: false, pending: false, getVoices: () => [], cancel() {}, resume() {},
      speak: (u: SpeechSynthesisUtterance) => { spoken.push({ text: u.text, inTap }); } };
    Object.defineProperty(window, 'speechSynthesis', { value: fake });
    Object.assign(window, { __spoken: spoken });
  });
  await open(page, '/game/flag-match');
  await page.locator('a.node').tap();
  await expect.poll(() => page.evaluate(() => (window as any).__spoken.length)).toBe(2);
  const [first, second] = await page.evaluate(() => (window as any).__spoken);
  expect(first).toEqual({ text: ' ', inTap: true });
  expect(second.text).toContain('Mana bendera');
});

test('language choice is remembered', async ({ page }) => {
  await open(page, '');
  await page.getByRole('button', { name: 'English' }).click();
  await expect(page.getByRole('link', { name: /Country World|Animal World/ }).first()).toBeVisible();
  await page.reload();
  await expect(page.getByRole('link', { name: /Country World|Animal World/ }).first()).toBeVisible();
});

test('an address inside the site opens directly and survives a reload', async ({ page }) => {
  await open(page, '/play/flag-match/1');
  await ready(page);
  await page.reload();
  await ready(page);
  expect(new URL(page.url()).pathname).toBe('/play/flag-match/1');
});

test('links change the address without reloading, and back and forward follow', async ({ page }) => {
  await open(page, '');
  await page.evaluate(() => Object.assign(window, { __same: true }));
  await page.locator('a[href="/world/animals"]').click();
  await page.locator('[data-game="animal-match"]').click();
  await expect(page).toHaveURL(/\/game\/animal-match$/);
  await page.goBack();
  await expect(page.locator('[data-game="animal-match"]')).toBeVisible();
  await page.goForward();
  await expect(page.locator('.path')).toBeVisible();
  expect(await page.evaluate(() => (window as any).__same)).toBe(true);
});

test('an old address with # leads to the new one', async ({ page }) => {
  await open(page, '/#/game/flag-match');
  await expect(page.locator('.path')).toBeVisible();
  expect(new URL(page.url()).pathname).toBe('/game/flag-match');
});

test('a level with something new says so first, on the map and before play', async ({ page }) => {
  await open(page, '/game/flag-match', { passed: 0 });
  await expect(page.locator('.node[data-level="5"] .sign')).toHaveText('🙈');
  await page.evaluate(() => localStorage.setItem('bomigames.v1', JSON.stringify({ stamps: [], lang: 'id', band: '4-5', stars: { 'flag-match:1': 1, 'flag-match:2': 1, 'flag-match:3': 1, 'flag-match:4': 1 } })));
  await page.goto('/play/flag-match/5');
  await expect(page.locator('.intro h1')).toContainText('bersembunyi');
  await expect(page.locator('.board')).toHaveCount(0);
  await page.locator('.start').click();
  await expect(page.locator('.hearts')).toHaveAttribute('aria-label', '3 nyawa');
});

test('hidden cards can still be answered from memory', async ({ page }) => {
  const errors = await open(page, '/play/flag-match/7', { passed: 6 });
  await page.waitForFunction(() => { const s = (window as any).__bomi; return s?.covered && !s.busy; }, null, { timeout: 120_000 });
  await tapTarget(page, 'return list.find((t) => t.correct)');
  await expect(page.locator('.purse')).toHaveText('1');
  expect(errors).toEqual([]);
});

test('limited tries end a memory level', async ({ page }) => {
  await open(page, '/play/flag-memory/7', { passed: 6 });
  await ready(page);
  // Turn over two different flags again and again.
  await play(page, () => {
    const s = (window as any).__bomi;
    if (!s?.scene?.isActive() || s.busy) return null;
    const codes = s.peek();
    const up = s.tiles.findIndex((t: any) => t.state === 'up');
    return s.targetList().find((t: any) => up < 0 || codes[+t.id] !== codes[up]) ?? null;
  });
  await expect(page.locator('.result.lost')).toBeVisible();
});

test('a caught stone costs a heart', async ({ page }) => {
  const errors = await open(page, '/play/animal-catch/4', { passed: 3 });
  // Sit under each stone as it comes.
  const hearts = page.locator('.hearts');
  for (let i = 0; i < 400 && (await hearts.getAttribute('aria-label')) === '3 nyawa'; i++) {
    const point = await page.evaluate(() => {
      const s = (window as any).__bomi;
      if (!s?.scene?.isActive() || s.busy) return null;
      const stone = s.targetList().find((t: any) => t.id === 'stone');
      return stone ? { x: stone.x, y: (s.h * 0.95) / s.u } : null;
    });
    if (point) await tapBoard(page, point, 3000).catch(() => {});
    await page.waitForTimeout(250);
  }
  await expect(hearts).not.toHaveAttribute('aria-label', '3 nyawa');
  expect(errors).toEqual([]);
});

test('flying into a cloud costs a heart', async ({ page }) => {
  const errors = await open(page, '/play/animal-fly/4', { passed: 3 });
  // The first cloud heads for the flyer, so doing nothing hits it.
  await expect(page.locator('.hearts')).toHaveAttribute('aria-label', '2 nyawa', { timeout: 120_000 });
  expect(errors).toEqual([]);
});

test('leaving a game removes its canvas', async ({ page }) => {
  const errors = await open(page, '/play/map-explorer/1');
  await expect(page.locator('canvas')).toHaveCount(1);
  await page.locator('.home-link').click();
  await expect(page.locator('canvas')).toHaveCount(0);
  expect(errors).toEqual([]);
});

for (const [game, stage] of [
  ['hijaiyah-write', 1], ['hijaiyah-write', 3], ['hijaiyah-write', 5],
  ['hijaiyah-read', 4], ['hijaiyah-read', 7], ['hijaiyah-match', 7], ['hijaiyah-arrange', 7], ['hijaiyah-verse', 8], ['hijaiyah-tajwid', 9],
  ['hijaiyah-match', 1], ['hijaiyah-match', 2], ['hijaiyah-match', 3], ['hijaiyah-memory', 1], ['hijaiyah-memory', 2], ['hijaiyah-memory', 3],
  ['hijaiyah-match', 4], ['hijaiyah-match', 5], ['hijaiyah-match', 6], ['hijaiyah-memory', 4], ['hijaiyah-memory', 6],
  ['hijaiyah-arrange', 4], ['hijaiyah-arrange', 5], ['hijaiyah-arrange', 6],
  ['hijaiyah-catch', 1], ['hijaiyah-catch', 2], ['hijaiyah-fly', 1], ['hijaiyah-fly', 2], ['hijaiyah-arrange', 3],
] as const) {
  for (const level of [1, 8]) {
    test(`${game} stage ${stage} level ${level} can be won without choosing an age`, async ({ page }) => {
      const errors = await open(page, `/play/${game}/${level}`, { band: null, stage, passed: level - 1 });
      await play(page);
      await expect(page.locator('.result.won')).toBeVisible();
      const data = await saved(page);
      expect(data.stars[`${game}.s${stage}:${level}`]).toBeGreaterThan(0);
      expect(errors).toEqual([]);
    });
  }
}

test('hijaiyah asks for a stage instead of an age, and remembers it', async ({ page }) => {
  await open(page, '/world/hijaiyah', { band: null });
  await expect(page.locator('.age-pick')).toHaveCount(0);
  await page.locator('.stage-pick[data-stage="3"]').click();
  await expect(page.locator('[data-game="hijaiyah-arrange"]')).toBeVisible();
  await expect(page.locator('[data-game="hijaiyah-catch"]')).toHaveCount(0);
  await page.reload();
  await expect(page.locator('.tool.stage')).toContainText('Jilid 3');
  await page.locator('.tool.stage').click();
  await expect(page.locator('.stage-pick')).toHaveCount(9);
});

test('planet order does not show the answer before a mistake', async ({ page }) => {
  await open(page, '/play/space-order/1', { band: '6-7' });
  await ready(page);
  // Above the slots there is only the Sun to count from.
  const above = () => page.evaluate(() => {
    const s = (window as any).__bomi;
    return s.children.list.filter((c: any) => c.type === 'Image' && c.y < s.scale.height * 0.24).length;
  });
  expect(await above()).toBe(1);
});

test('a dodged cloud falls on and leaves the screen', async ({ page }) => {
  await open(page, '/play/animal-fly/4', { band: '6-7', passed: 3 });
  await ready(page);
  const cloud = () => page.evaluate(() => {
    const s = (window as any).__bomi;
    const c = s.clouds[0];
    // Keep to the far side from the cloud.
    if (!c.gone) s.move(c.x < 0.5 ? 0.95 : 0.05);
    return { gone: c.gone, hit: !!c.hit, y: c.view?.y ?? null, row: s.row };
  });
  await expect.poll(async () => (await cloud()).gone, { timeout: 90_000, intervals: [100] }).toBe(true);
  const first = await cloud();
  expect(first.hit).toBe(false);
  await expect.poll(async () => { const now = await cloud(); return now.y === null || now.y > first.y!; }, { timeout: 60_000 }).toBe(true);
});

test('an adventure opens one step at a time and leads on to the next', async ({ page }) => {
  await open(page, '/world/math', { band: '6-7' });
  await page.locator('a.road').click();
  await expect(page).toHaveURL(/\/adventure\/math$/);
  const steps = page.locator('.adventure .node');
  await expect(steps.first()).toHaveAttribute('href', '/play/math-build/1?road');
  await expect(steps.nth(1)).toHaveClass(/closed/);
  await steps.first().click();
  await start(page);
  await play(page);
  await expect(page.locator('.result.won')).toBeVisible();
  await expect(page.locator('.result .next')).toHaveAttribute('href', '/play/math-line/1?road');
  await page.locator('.result a.level:not(.next)').click();
  await expect(page).toHaveURL(/\/adventure\/math$/);
  await expect(page.locator('.adventure .node').nth(1)).toHaveAttribute('href', '/play/math-line/1?road');
  // The step won on the road is won in the game's own map too.
  await page.goto('/game/math-build');
  await expect(page.locator('a.node')).toHaveCount(2);
});

test('a world lists its new and old games, with the road as one card', async ({ page }) => {
  await open(page, '/world/math', { band: '6-7' });
  await expect(page.locator('.adventure')).toHaveCount(0);
  await expect(page.locator('a.road')).toContainText('0/');
  await expect(page.locator('.shelf.new [data-game="math-build"]')).toBeVisible();
  await expect(page.locator('.shelf.old [data-game="math-count"]')).toBeVisible();
  // A world of hands-on games only has no shelf of old ones.
  await page.goto('/world/science');
  await expect(page.locator('a.road')).toBeVisible();
  await expect(page.locator('.shelf.new [data-game]')).toHaveCount(4);
  await expect(page.locator('.shelf.old')).toHaveCount(0);
  // A game opened from its card is played level by level, and leads back to its own map.
  await page.locator('[data-game="science-sort"]').click();
  await expect(page.locator('.path .node')).toHaveCount(8);
  await page.locator('a.node').click();
  await start(page);
  await expect(page.locator('.hud .home-link')).toHaveAttribute('href', '/game/science-sort');
  await play(page);
  await expect(page.locator('.result .next')).toHaveAttribute('href', '/play/science-sort/2');
});

test('a wrong drop costs a heart and the piece goes back', async ({ page }) => {
  await open(page, '/play/animal-home/1', { band: '6-7' });
  await page.waitForFunction(() => (window as any).__bomi?.dragStep?.());
  const box = (await page.locator('.board canvas').boundingBox())!;
  const wrong = await page.evaluate(() => {
    const s = (window as any).__bomi;
    const step = s.dragStep();
    const u = s.u;
    // Any bin but the right one.
    const other = [...s.boxes.values()].find((b: any) => Math.abs(b.x / u - step.to.x) > 1 || Math.abs(b.y / u - step.to.y) > 1) as any;
    return { from: step.from, to: { x: other.x / u, y: other.y / u } };
  });
  await page.mouse.move(box.x + wrong.from.x, box.y + wrong.from.y);
  await page.mouse.down();
  await page.mouse.move(box.x + wrong.to.x, box.y + wrong.to.y, { steps: 6 });
  await page.mouse.up();
  await expect(page.locator('.hearts')).toHaveAttribute('aria-label', /^4 /);
  expect(await page.evaluate(() => (window as any).__bomi.placed.size)).toBe(0);
});

test('a collected stamp opens a gallery of what there is to know', async ({ page }) => {
  await open(page, '/passport', { marks: { id: ['flag-match'], jp: ['flag-match'], fr: ['flag-match'], tiger: ['animal-match'] } });
  // An empty place only says that it is empty.
  await page.locator('.stamp[data-code="my"]').click();
  await expect(page.locator('.gallery')).toHaveCount(0);
  await expect(page.locator('.detail')).toContainText('Belum dikumpulkan');
  await page.locator('.stamp[data-code="id"]').click();
  const card = page.locator('.gallery .card');
  await expect(card.locator('h2')).toHaveText('Indonesia');
  await expect(card.locator('.about')).toContainText('Jakarta');
  await expect(card.locator('.facts li')).toHaveCount(3);
  await expect(card.locator('.count')).toHaveText('1 / 3');
  // Next goes to the next collected stamp of the same world, and round again.
  await card.locator('.step').last().click();
  await expect(card.locator('h2')).toHaveText('Jepang');
  await page.keyboard.press('ArrowRight');
  await expect(card.locator('h2')).toHaveText('Prancis');
  await page.keyboard.press('ArrowRight');
  await expect(card.locator('h2')).toHaveText('Indonesia');
  await page.keyboard.press('Escape');
  await expect(page.locator('.gallery')).toHaveCount(0);
  await page.locator('.stamp[data-code="tiger"]').click();
  await expect(page.locator('.gallery .count')).toHaveText('1 / 1');
  await expect(page.locator('.gallery .facts li')).toHaveCount(3);
});
