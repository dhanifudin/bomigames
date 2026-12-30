import { speak, voiceProblem } from '../core/audio';
import { TWISTS, UI, type Lang } from '../core/i18n';
import { load, save, unlocked, type Save } from '../core/progress';
import { BANDS, type Band } from '../core/session';
import { canPlay, worldOfGame } from '../themes';
import { LEVEL_COUNT, levelSpec } from '../themes/levels';
import type { Game, World } from '../themes/types';
import { button, el, icon } from './dom';
import { BACK, COIN, LOCK, STAR, STAR_EMPTY } from './icons';
import { MASCOT } from './mascot';

export const gameStars = (stars: Record<string, number>, game: Game): number =>
  Array.from({ length: LEVEL_COUNT }, (_, i) => stars[`${game.id}:${i + 1}`] ?? 0).reduce((a, b) => a + b, 0);

function ageChooser(lang: Lang, onPick: (band: Band) => void): HTMLElement {
  speak(UI.pickAge[lang], lang);
  const picks = BANDS.map((band) => {
    const b = button('level age-pick', `${band} ${UI.age[lang]}`, () => onPick(band));
    b.dataset.band = band;
    return b;
  });
  return el('div', { class: 'ages' }, icon(MASCOT, 'mascot big'), el('h1', {}, UI.pickAge[lang]), el('div', { class: 'levels' }, ...picks));
}

/** Title, coins and age, shared by the game list and a game's level map. */
function frame(lang: Lang, redraw: () => void, title: string, body: (data: Save, band: Band) => Node[]): HTMLElement {
  const data = load();
  const choose = (band: Band | null) => { save({ ...load(), band }); redraw(); };
  if (!data.band) return el('main', { class: 'world' }, ageChooser(lang, choose));
  const problem = data.sound ? voiceProblem(lang) : null;
  return el('main', { class: 'world' },
    ...(problem ? [el('p', { class: 'notice' }, UI[problem === 'unsupported' ? 'noSpeech' : 'noVoice'][lang])] : []),
    el('h1', {}, title),
    el('p', { class: 'wallet' },
      el('span', { class: 'age' }, icon(COIN), `${data.coins} ${UI.coins[lang]}`),
      button('tool', `${data.band} ${UI.age[lang]}`, () => choose(null))),
    ...body(data, data.band),
  );
}

export function gameList(world: World, lang: Lang, redraw: () => void): HTMLElement {
  return frame(lang, redraw, world.title[lang], (data, band) => [
    el('div', { class: 'shelf' }, ...world.games.map((game) => {
      const open = canPlay(game, band);
      const card = el(open ? 'a' : 'div', { class: `sticker${open ? '' : ' soon'}`, style: `--tint:${game.color}` },
        icon(game.art, 'art'),
        el('strong', {}, game.title[lang]),
        el('span', {}, game.blurb[lang]),
        open
          ? el('span', { class: 'age' }, icon(STAR), `${gameStars(data.stars, game)}/${LEVEL_COUNT * 3}`)
          : el('span', { class: 'age' }, icon(LOCK), `${game.from.split('-')[0]}+ ${UI.age[lang]}`),
      );
      card.dataset.game = game.id;
      if (open) card.setAttribute('href', `/game/${game.id}`);
      return card;
    })),
  ]);
}

export function levelMap(game: Game, lang: Lang, redraw: () => void): HTMLElement {
  return frame(lang, redraw, game.title[lang], (data, band) => {
    const nodes = Array.from({ length: LEVEL_COUNT }, (_, i) => {
      const level = i + 1;
      const boss = level === LEVEL_COUNT;
      const open = unlocked(data.stars, game.id, level);
      const stars = data.stars[`${game.id}:${level}`] ?? 0;
      const name = boss ? UI.boss[lang] : `${UI.level[lang]} ${level}`;
      const label = open ? `${name}, ${stars} ${UI.stars[lang]}` : `${name}, ${UI.locked_level[lang]}`;
      const node = el(open ? 'a' : 'span', { class: `node${boss ? ' boss' : ''}${open ? '' : ' closed'}`, 'aria-label': label });
      node.dataset.level = String(level);
      if (open) node.setAttribute('href', `/play/${game.id}/${level}`);
      node.append(
        open ? el('strong', {}, boss ? '👑' : String(level)) : icon(LOCK),
        el('span', { class: 'stars' }, ...[1, 2, 3].map((n) => icon(n <= stars ? STAR : STAR_EMPTY))),
      );
      const { twist } = levelSpec(game, level, band);
      if (twist && !boss) node.append(el('span', { class: 'sign', title: TWISTS[twist].text[lang], 'aria-hidden': 'true' }, TWISTS[twist].icon));
      return el('li', {}, node);
    });
    const world = worldOfGame(game);
    const back = el('a', { class: 'tool up', href: `/world/${world.id}` }, icon(BACK), world.title[lang]);
    return [el('ol', { class: 'path' }, ...nodes), back];
  });
}
