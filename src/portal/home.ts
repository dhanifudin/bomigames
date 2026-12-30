import { t, UI, type Lang } from '../core/i18n';
import { load } from '../core/progress';
import { GAMES, LEVEL_COUNT } from '../themes/countries/levels';
import { el, icon } from './dom';
import { GLOBE, STAR } from './icons';
import { MASCOT } from './mascot';
import { tallyText } from './passport';
import { gameStars } from './world';

export const COUNTRIES_TITLE = t('Dunia Negara', 'Country World');
const SOON = [t('Dunia Hewan', 'Animal World'), t('Dunia Angka', 'Number World'), t('Dunia Antariksa', 'Space World')];

export function home(lang: Lang): HTMLElement {
  const data = load();
  const world = el('a', { class: 'sticker', href: '#/world/countries', style: '--tint:#ffc93c' },
    icon(GLOBE, 'art'),
    el('strong', {}, COUNTRIES_TITLE[lang]),
    el('span', { class: 'age' }, icon(STAR), `${GAMES.reduce((sum, g) => sum + gameStars(data.stars, g), 0)}/${GAMES.length * LEVEL_COUNT * 3}`),
  );
  const soon = SOON.map((title) =>
    el('div', { class: 'sticker soon' }, el('strong', {}, title[lang]), el('span', {}, UI.soon[lang])));

  return el('main', { class: 'home' },
    el('h1', {}, 'BomiGames'),
    icon(MASCOT, 'mascot big'),
    el('p', { class: 'tagline' }, UI.tagline[lang]),
    el('a', { class: 'passport-link', href: '#/passport' },
      el('strong', {}, UI.passport[lang]),
      el('span', {}, tallyText(data, lang))),
    el('div', { class: 'shelf' }, world, ...soon),
  );
}
