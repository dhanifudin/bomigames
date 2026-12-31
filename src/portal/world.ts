import { speak, voiceProblem } from '../core/audio';
import { TWISTS, UI, type Lang } from '../core/i18n';
import { load, save, track, unlocked, type Save } from '../core/progress';
import { BANDS, type Band } from '../core/session';
import { canPlay, isAdventure, pathOf, worldOfGame } from '../themes';
import { LEVEL_COUNT, levelSpec } from '../themes/levels';
import type { Game, World } from '../themes/types';
import { button, el, icon } from './dom';
import { BACK, COIN, LOCK, STAR, STAR_EMPTY } from './icons';
import { MASCOT } from './mascot';

const trackStars = (stars: Record<string, number>, key: string): number =>
  Array.from({ length: LEVEL_COUNT }, (_, i) => stars[`${key}:${i + 1}`] ?? 0).reduce((a, b) => a + b, 0);

/** Stars earned in a game, and how many there are to earn, over all its stages. */
export function gameStars(stars: Record<string, number>, game: Game): [earned: number, total: number] {
  const keys = game.stages?.map((s) => track(game, s)) ?? [game.id];
  return [keys.reduce((sum, key) => sum + trackStars(stars, key), 0), keys.length * LEVEL_COUNT * 3];
}

function ageChooser(lang: Lang, onPick: (band: Band) => void): HTMLElement {
  speak(UI.pickAge[lang], lang);
  const picks = BANDS.map((band) => {
    const b = button('level age-pick', `${UI[({ '4-5': 'grade4', '6-7': 'grade6', '8-10': 'grade8' } as const)[band]][lang]} (${band} ${UI.age[lang]})`, () => onPick(band));
    b.dataset.band = band;
    return b;
  });
  return el('div', { class: 'ages' }, icon(MASCOT, 'mascot big'), el('h1', {}, UI.pickAge[lang]), el('div', { class: 'levels' }, ...picks));
}

function stageChooser(world: World, lang: Lang, onPick: (stage: number) => void): HTMLElement {
  speak(UI.pickStage[lang], lang);
  const picks = world.stages!.map((stage) => {
    const b = button('level stage-pick', '', () => onPick(stage.id));
    b.append(el('strong', {}, stage.title[lang]), el('span', {}, stage.about[lang]));
    b.dataset.stage = String(stage.id);
    return b;
  });
  return el('div', { class: 'ages' }, icon(MASCOT, 'mascot big'), el('h1', {}, UI.pickStage[lang]), el('div', { class: 'levels' }, ...picks));
}

/** Title, coins and age or stage, shared by the game list and a game's level map. */
function frame(world: World, lang: Lang, redraw: () => void, title: string, body: (data: Save, band: Band) => Node[]): HTMLElement {
  const data = load();
  const choose = (change: Partial<Save>) => { save({ ...load(), ...change }); redraw(); };
  const stage = world.stages?.find((s) => s.id === data.stage);
  if (world.stages && !stage) return el('main', { class: 'world' }, stageChooser(world, lang, (id) => choose({ stage: id })));
  if (!world.stages && !data.band) return el('main', { class: 'world' }, ageChooser(lang, (band) => choose({ band })));
  const problem = data.sound ? voiceProblem(lang) : null;
  const warning = world.stages && !data.sound ? UI.needSound[lang]
    : problem ? UI[problem === 'unsupported' ? 'noSpeech' : 'noVoice'][lang] : null;
  return el('main', { class: 'world' },
    ...(warning ? [el('p', { class: 'notice' }, warning)] : []),
    el('h1', {}, title),
    el('p', { class: 'wallet' },
      el('span', { class: 'age' }, icon(COIN), `${data.coins} ${UI.coins[lang]}`),
      stage
        ? button('tool stage', `${stage.title[lang]} · ${UI.stageButton[lang]}`, () => choose({ stage: null }))
        : button('tool', `${data.band} ${UI.age[lang]}`, () => choose({ band: null }))),
    ...body(data, data.band ?? '6-7'),
  );
}

/** The road through a world: one hands-on mission after another, each opened by the one before. */
function adventure(world: World, data: Save, band: Band, lang: Lang): HTMLElement[] {
  const path = pathOf(world, data.stage);
  if (!path.length) return [];
  const starsAt = ({ game, level }: { game: Game; level: number }) => data.stars[`${track(game, data.stage)}:${level}`] ?? 0;
  const nodes = path.map((step, i) => {
    const { game, level } = step;
    const boss = level === LEVEL_COUNT;
    const open = i === 0 || starsAt(path[i - 1]) > 0;
    const stars = starsAt(step);
    const name = `${game.title[lang]}, ${boss ? UI.boss[lang] : `${UI.level[lang]} ${level}`}`;
    const node = el(open ? 'a' : 'span', {
      class: `node step${boss ? ' boss' : ''}${open ? '' : ' closed'}`, style: `--tint:${game.color}`,
      'aria-label': open ? `${name}, ${stars} ${UI.stars[lang]}` : `${name}, ${UI.locked_level[lang]}`,
    });
    node.dataset.game = game.id;
    node.dataset.level = String(level);
    if (open) node.setAttribute('href', `/play/${game.id}/${level}?road`);
    node.append(open ? icon(game.art, 'art') : icon(LOCK),
      el('span', { class: 'stars' }, ...[1, 2, 3].map((n) => icon(n <= stars ? STAR : STAR_EMPTY))));
    const { twist } = levelSpec(game, level, band, data.stage ?? undefined);
    if (open && boss) node.append(el('span', { class: 'sign', 'aria-hidden': 'true' }, '👑'));
    else if (open && twist) node.append(el('span', { class: 'sign', title: TWISTS[twist].text[lang], 'aria-hidden': 'true' }, TWISTS[twist].icon));
    return el('li', {}, node);
  });
  const tale = taleOf(world, data);
  return [...(tale ? [el('p', { class: 'tale' }, tale[lang])] : []), el('ol', { class: 'path adventure' }, ...nodes)];
}

/** Steps of a world's road already won, and the line of its tale reached: it ends when the last step is won. */
function roadSoFar(world: World, data: Save): { won: number; all: number } {
  const path = pathOf(world, data.stage);
  return { won: path.filter(({ game, level }) => (data.stars[`${track(game, data.stage)}:${level}`] ?? 0) > 0).length, all: path.length };
}

function taleOf(world: World, data: Save) {
  const { won, all } = roadSoFar(world, data);
  return world.story?.[won === all ? world.story.length - 1 : Math.floor((won / all) * (world.story.length - 1))];
}

const backTo = (world: World, lang: Lang): HTMLElement =>
  el('a', { class: 'tool up', href: `/world/${world.id}` }, icon(BACK), world.title[lang]);

/** The adventure road on a page of its own. */
export function roadPage(world: World, lang: Lang, redraw: () => void): HTMLElement {
  return frame(world, lang, redraw, `${UI.adventure[lang]}: ${world.title[lang]}`, (data, band) =>
    [...adventure(world, data, band, lang), backTo(world, lang)]);
}

export function gameList(world: World, lang: Lang, redraw: () => void): HTMLElement {
  return frame(world, lang, redraw, world.title[lang], (data, band) => {
    const card = (game: Game) => {
      const open = !!game.stages || canPlay(game, band);
      const card = el(open ? 'a' : 'div', { class: `sticker${open ? '' : ' soon'}`, style: `--tint:${game.color}` },
        icon(game.art, 'art'),
        el('strong', {}, game.title[lang]),
        el('span', {}, game.blurb[lang]),
        open
          ? el('span', { class: 'age' }, icon(STAR), `${trackStars(data.stars, track(game, data.stage))}/${LEVEL_COUNT * 3}`)
          : el('span', { class: 'age' }, icon(LOCK), `${game.from.split('-')[0]}+ ${UI.age[lang]}`),
      );
      card.dataset.game = game.id;
      if (open) card.setAttribute('href', `/game/${game.id}`);
      return card;
    };
    const games = world.games.filter((g) => !g.stages || g.stages.includes(data.stage!));
    const shelf = (kind: 'new' | 'old', title: string, list: Game[]) =>
      (list.length ? [el('h2', {}, title), el('div', { class: `shelf ${kind}` }, ...list.map(card))] : []);
    const { won, all } = roadSoFar(world, data);
    const tale = taleOf(world, data);
    const road = el('a', { class: 'sticker road', href: `/adventure/${world.id}`, style: `--tint:${world.color}` },
      icon(world.art, 'art'),
      el('strong', {}, UI.adventure[lang]),
      ...(tale ? [el('span', {}, tale[lang])] : []),
      el('span', { class: 'age' }, icon(STAR), `${won}/${all} ${UI.steps[lang]}`));
    return [
      ...(all ? [road] : []),
      ...shelf('new', UI.newGames[lang], games.filter(isAdventure)),
      ...shelf('old', UI.oldGames[lang], games.filter((g) => !isAdventure(g))),
    ];
  });
}

export function levelMap(game: Game, lang: Lang, redraw: () => void): HTMLElement {
  return frame(worldOfGame(game), lang, redraw, game.title[lang], (data, band) => {
    const key = track(game, data.stage);
    const nodes = Array.from({ length: LEVEL_COUNT }, (_, i) => {
      const level = i + 1;
      const boss = level === LEVEL_COUNT;
      const open = unlocked(data.stars, key, level);
      const stars = data.stars[`${key}:${level}`] ?? 0;
      const name = boss ? UI.boss[lang] : `${UI.level[lang]} ${level}`;
      const label = open ? `${name}, ${stars} ${UI.stars[lang]}` : `${name}, ${UI.locked_level[lang]}`;
      const node = el(open ? 'a' : 'span', { class: `node${boss ? ' boss' : ''}${open ? '' : ' closed'}`, 'aria-label': label });
      node.dataset.level = String(level);
      if (open) node.setAttribute('href', `/play/${game.id}/${level}`);
      node.append(
        open ? el('strong', {}, boss ? '👑' : String(level)) : icon(LOCK),
        el('span', { class: 'stars' }, ...[1, 2, 3].map((n) => icon(n <= stars ? STAR : STAR_EMPTY))),
      );
      const { twist } = levelSpec(game, level, band, data.stage ?? undefined);
      if (twist && !boss) node.append(el('span', { class: 'sign', title: TWISTS[twist].text[lang], 'aria-hidden': 'true' }, TWISTS[twist].icon));
      return el('li', {}, node);
    });
    return [el('ol', { class: 'path' }, ...nodes), backTo(worldOfGame(game), lang)];
  });
}
