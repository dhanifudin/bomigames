import { expect, test, type Page } from '@playwright/test';

type Point = { x: number; y: number };

async function open(page: Page, hash: string) {
  await page.addInitScript(() => localStorage.setItem('bomi-e2e', '1'));
  const errors: string[] = [];
  page.on('pageerror', (e) => errors.push(e.message));
  page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()); });
  await page.goto(`./${hash}`);
  return errors;
}

async function tapBoard(page: Page, point: Point, timeout = 15_000) {
  // Time limit: the round can end, and the canvas disappear, just before this runs.
  const box = await page.locator('.board canvas').boundingBox({ timeout });
  if (box) await page.mouse.click(box.x + point.x, box.y + point.y);
}

/** Plays one round by always tapping the right thing. */
async function finishRound(page: Page, next: () => Point | null) {
  const result = page.locator('.result');
  const started = Date.now();
  let seen = '';
  for (let step = 0; step < 200; step++) {
    if (await result.isVisible()) return;
    const point = await page.evaluate(next).catch(() => null);
    if (point) await tapBoard(page, point, 3000).catch(() => {});
    const now = await page.evaluate(() => { const s = (window as any).__bomi; return `question ${s.index} busy ${s.busy} fps ${Math.round(s.game?.loop.actualFps ?? 0)}`; }).catch(() => '');
    if (now && now.split(' busy')[0] !== seen) { seen = now.split(' busy')[0]; console.log(`${test.info().title.slice(0, 20)} ${Math.round((Date.now() - started) / 1000)}s ${now}`); }
    await page.waitForTimeout(150);
  }
  await expect(result).toBeVisible();
}

const rightCard = () => {
  const s = (window as any).__bomi;
  if (!s?.scene?.isActive() || s.busy) return null;
  return s.targetList().find((t: any) => t.correct) ?? null;
};

const players: Record<string, () => Point | null> = {
  'flag-match': rightCard,
  'capital-rocket': rightCard,
  'flag-painter': () => {
    const s = (window as any).__bomi;
    if (!s?.scene?.isActive() || s.busy) return null;
    const list = s.targetList();
    return list.find((t: any) => t.id.startsWith('region') && t.correct)
      ?? list.find((t: any) => t.id.startsWith('paint') && t.correct) ?? null;
  },
  'flag-memory': () => {
    const s = (window as any).__bomi;
    if (!s?.scene?.isActive() || s.busy) return null;
    const codes = s.peek();
    const down = s.targetList();
    const up = codes.map((_: string, i: number) => i).filter((i: number) => s.tiles[i].state === 'up');
    return down.find((t: any) => !up.length || codes[+t.id] === codes[up[0]]) ?? null;
  },
  'map-explorer': () => {
    const s = (window as any).__bomi;
    if (!s?.scene?.isActive() || s.busy) return null;
    return s.answerPoint();
  },
};

for (const [id, player] of Object.entries(players)) {
  for (const level of ['easy', 'hard']) {
    test(`${id} ${level}: a full round earns stamps that survive a reload`, async ({ page }) => {
      const errors = await open(page, `#/play/${id}`);
      await page.locator(`[data-level="${level}"]`).click();
      await finishRound(page, player);
      const earned = await page.locator('.result .stamp').count();
      expect(earned).toBeGreaterThan(0);
      await page.goto('./#/passport');
      await page.reload();
      await expect(page.locator('.stamp:not(.empty)')).toHaveCount(earned);
      expect(errors).toEqual([]);
    });
  }
}

test('wrong answers lead to a hint and no stamp for that country', async ({ page }) => {
  const errors = await open(page, '#/play/flag-match');
  await page.locator('[data-level="easy"]').click();
  await page.waitForFunction(() => (window as any).__bomi?.targetList().length === 2);
  const wrong = await page.evaluate(() => (window as any).__bomi.targetList().find((t: any) => !t.correct));
  await tapBoard(page, wrong);
  await page.waitForTimeout(500);
  await tapBoard(page, wrong);
  await finishRound(page, rightCard);
  await expect(page.locator('.result .stamp')).toHaveCount(4);
  expect(errors).toEqual([]);
});

test('cards from earlier screens stop listening for taps', async ({ page }) => {
  await open(page, '#/play/flag-match');
  await page.locator('[data-level="easy"]').click();
  await page.waitForFunction(() => (window as any).__bomi?.targetList().length === 2);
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

test('the board keeps its place from question to question', async ({ page }) => {
  await open(page, '#/play/flag-match');
  await page.locator('[data-level="easy"]').click();
  await page.waitForFunction(() => (window as any).__bomi?.targetList().length === 2);
  const before = await page.locator('.board').boundingBox();
  await page.locator('.prompt h1').evaluate((h) => { h.textContent = 'Mana bendera Amerika Serikat? Mana bendera Amerika Serikat?'; });
  expect(await page.locator('.board').boundingBox()).toEqual(before);
});

for (const [name, width, height] of [['small phone', 320, 568], ['sideways phone', 740, 360]] as const) {
  test(`a game fits on a ${name} without scrolling`, async ({ page }) => {
    await page.setViewportSize({ width, height });
    await open(page, '#/play/flag-match');
    await page.locator('[data-level="hard"]').click();
    await page.waitForFunction(() => (window as any).__bomi?.targetList().length === 6);
    expect(await page.evaluate(() => [document.documentElement.scrollWidth, document.documentElement.scrollHeight])).toEqual([width, height]);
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
  await open(page, '#/play/flag-match');
  await page.locator('[data-level="easy"]').tap();
  await expect.poll(() => page.evaluate(() => (window as any).__spoken.length)).toBe(2);
  const [first, second] = await page.evaluate(() => (window as any).__spoken);
  expect(first).toEqual({ text: ' ', inTap: true });
  expect(second.text).toContain('Mana bendera');
});

test('language choice is remembered', async ({ page }) => {
  await open(page, '');
  await page.getByRole('button', { name: 'English' }).click();
  await expect(page.getByRole('link', { name: /Flag Match/ })).toBeVisible();
  await page.reload();
  await expect(page.getByRole('link', { name: /Flag Match/ })).toBeVisible();
});

test('leaving a game removes its canvas', async ({ page }) => {
  const errors = await open(page, '#/play/map-explorer');
  await page.locator('[data-level="medium"]').click();
  await expect(page.locator('canvas')).toHaveCount(1);
  await page.locator('.home-link').click();
  await expect(page.locator('canvas')).toHaveCount(0);
  expect(errors).toEqual([]);
});
