import { UI, type Lang } from '../core/i18n';
import { load } from '../core/progress';
import { COUNTRIES } from '../data/countries';
import { COMING_SOON, GAMES } from '../games/registry';
import { el } from './dom';

export function home(lang: Lang): HTMLElement {
  const cards = GAMES.map((game) => {
    const art = el('span', { class: 'art' });
    art.innerHTML = game.art;
    return el('a', { class: 'sticker', href: `#/play/${game.id}`, style: `--tint:${game.color}` },
      art,
      el('strong', {}, game.title[lang]),
      el('span', {}, game.blurb[lang]),
      el('span', { class: 'age' }, `${game.minAge}+ ${UI.age[lang]}`),
    );
  });
  const soon = COMING_SOON.map((title) =>
    el('div', { class: 'sticker soon' }, el('strong', {}, title[lang]), el('span', {}, UI.soon[lang])));

  return el('main', { class: 'home' },
    el('h1', {}, 'BomiGames'),
    el('p', { class: 'tagline' }, UI.tagline[lang]),
    el('a', { class: 'passport-link', href: '#/passport' },
      el('strong', {}, UI.passport[lang]),
      el('span', {}, `${load().stamps.length}/${COUNTRIES.length} ${UI.collected[lang]}`)),
    el('div', { class: 'shelf' }, ...cards, ...soon),
  );
}
