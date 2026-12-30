# BomiGames

Country mini games for children aged 4 to 10, in Indonesian and English. Progress is stored only in the browser.

## Run

```bash
npm install
npm run dev        # local server
npm run typecheck
npm test           # unit tests
npm run build      # output in dist/
npm run e2e        # browser tests against the build
```

Browser tests need Chromium once: `npx playwright install chromium`.

## Deploy

1. Push to the `main` branch of a GitHub repository.
2. In **Settings > Pages**, set **Source** to **GitHub Actions**.

`.github/workflows/deploy.yml` checks, builds and publishes on every push.

## Add a country

Add one entry in `src/data/countries.ts` and its code to the list in `src/data/flags.ts`. The unit tests check that the map has its shape.

## Add a game

Create `src/games/<name>/scene.ts` with a default-exported class that extends `BoardScene`, then add one entry to `src/games/registry.ts`.
