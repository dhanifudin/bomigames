import { t, UI, type Lang } from '../core/i18n';
import { load } from '../core/progress';
import { ITEMS, WORLDS } from '../themes';
import { LEVEL_COUNT } from '../themes/levels';
import { el, icon } from './dom';
import { STAR } from './icons';
import { MASCOT } from './mascot';
import { tallyText } from './passport';
import { gameStars } from './world';

const SOON = [t('Dunia Angka', 'Number World'), t('Dunia Antariksa', 'Space World')];

export function home(lang: Lang): HTMLElement {
  const data = load();
  const worlds = WORLDS.map((world) => el('a', { class: 'sticker', href: `#/world/${world.id}`, style: `--tint:${world.color}` },
    icon(world.art, 'art'),
    el('strong', {}, world.title[lang]),
    el('span', { class: 'age' }, icon(STAR),
      `${world.games.reduce((sum, g) => sum + gameStars(data.stars, g), 0)}/${world.games.length * LEVEL_COUNT * 3}`),
  ));
  const soon = SOON.map((title) =>
    el('div', { class: 'sticker soon' }, el('strong', {}, title[lang]), el('span', {}, UI.soon[lang])));

  return el('main', { class: 'home' },
    el('h1', {}, 'BomiGames'),
    icon(MASCOT, 'mascot big'),
    el('p', { class: 'tagline' }, UI.tagline[lang]),
    el('a', { class: 'passport-link', href: '#/passport' },
      el('strong', {}, UI.passport[lang]),
      el('span', {}, tallyText(data, lang, ITEMS))),
    el('div', { class: 'shelf' }, ...worlds, ...soon),
    el('p', { class: 'credit' },
      `${UI.credit[lang]} `,
      el('a', { href: 'https://openmoji.org', rel: 'noopener', target: '_blank' }, 'OpenMoji'),
      ', CC BY-SA 4.0'),
  );
}
