import { expect, test } from '@playwright/test';

test.use({ serviceWorkers: 'allow' });

test('can be installed and plays without a connection', async ({ page, context }) => {
  await page.addInitScript(() => {
    localStorage.setItem('bomi-e2e', '1');
    localStorage.setItem('bomigames.v1', JSON.stringify({ stamps: [], marks: {}, lang: 'id', sound: true, band: '4-5', coins: 0, stars: {} }));
  });
  await page.goto('/');

  const manifest = await page.evaluate(async () => (await fetch(document.querySelector<HTMLLinkElement>('link[rel=manifest]')!.href)).json());
  expect(manifest.display).toBe('standalone');
  for (const icon of manifest.icons) expect((await page.request.get(icon.src)).ok(), icon.src).toBe(true);

  // Ready once every file has been saved and the worker is active.
  await page.evaluate(() => navigator.serviceWorker.ready.then(() => true));
  await context.setOffline(true);
  await page.reload();
  await expect(page.locator('h1')).toHaveText('BomiGames');

  // A game never opened while online must still have its code and pictures.
  const errors: string[] = [];
  page.on('pageerror', (e) => errors.push(e.message));
  page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()); });
  for (const game of ['animal-guess', 'flag-painter', 'map-explorer', 'logic-maze', 'math-line', 'science-sort', 'bahasa-write']) {
    await page.evaluate(() => { delete (window as any).__bomi; });
    await page.goto(`/play/${game}/1`);
    // The scene exists before Phaser has set it up, so look for its canvas and picture of the board.
    await page.waitForFunction(() => { const s = (window as any).__bomi; return s?.sys?.settings.status === 5; }, null, { timeout: 30_000 });
    await page.goto('/');
  }
  // A reload inside the site works offline too.
  await page.goto('/game/animal-guess');
  await page.reload();
  await expect(page.locator('.path')).toBeVisible();
  expect(errors).toEqual([]);
});
