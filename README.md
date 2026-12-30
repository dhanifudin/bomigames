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

## Worlds

Each world in `src/themes/<name>/` lists its games, what each game asks and what the passport collects. A game picks one game type: `quiz`, `memory`, `painter`, `catch`, `fly` or `guess`. Register a new world in `src/themes/index.ts`.

## Levels

Every game has 8 levels, the last one a boss. `src/themes/levels.ts` sets what each level asks, per age band. Hearts, timer, streak and stars are in `src/core/session.ts`.

## Add a country or animal

Countries: add an entry in `src/data/countries.ts` and its code in `src/data/flags.ts`. Animals: add an entry in `src/themes/animals/data.ts` with its OpenMoji code, and check `rules.ts` so no fair answer is offered as wrong.

## Credits

Flags from [flag-icons](https://github.com/lipis/flag-icons) (MIT). Animal, food and home pictures from [OpenMoji](https://openmoji.org), CC BY-SA 4.0.
