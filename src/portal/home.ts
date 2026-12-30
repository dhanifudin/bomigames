import { t, UI, type Lang } from '../core/i18n';
import { load } from '../core/progress';
import { ITEMS, WORLDS } from '../themes';
import { el, icon } from './dom';
import { STAR } from './icons';
import { MASCOT } from './mascot';
import { tallyText } from './passport';
import { gameStars } from './world';

const SOON = [t('Dunia Angka', 'Number World'), t('Dunia Antariksa', 'Space World')];

export function home(lang: Lang): HTMLElement {
  const data = load();
  const worlds = WORLDS.map((world) => el('a', { class: 'sticker', href: `/world/${world.id}`, style: `--tint:${world.color}` },
    icon(world.art, 'art'),
    el('strong', {}, world.title[lang]),
    el('span', { class: 'age' }, icon(STAR),
      world.games.map((g) => gameStars(data.stars, g)).reduce(([a, b], [c, d]) => [a + c, b + d], [0, 0]).join('/')),
  ));
  const soon = SOON.map((title) =>
    el('div', { class: 'sticker soon' }, el('strong', {}, title[lang]), el('span', {}, UI.soon[lang])));

  return el('main', { class: 'home' },
    el('h1', {}, 'BomiGames'),
    icon(MASCOT, 'mascot big'),
    el('p', { class: 'tagline' }, UI.tagline[lang]),
    el('a', { class: 'passport-link', href: '/passport' },
      el('strong', {}, UI.passport[lang]),
      el('span', {}, tallyText(data, lang, ITEMS))),
    el('div', { class: 'shelf' }, ...worlds, ...soon),
    el('p', { class: 'credit' },
      `${UI.credit[lang]} `,
      el('a', { href: 'https://openmoji.org', rel: 'noopener', target: '_blank' }, 'OpenMoji'),
      ', CC BY-SA 4.0'),
    el('p', { class: 'credit' },
      `${UI.soundCredit[lang]} `,
      el('a', { href: '/audio/hijaiyah/CREDITS.txt', target: '_blank' }, 'CREDITS'),
      `. ${UI.textCredit[lang]} `,
      el('a', { href: 'https://tanzil.net', rel: 'noopener', target: '_blank' }, 'Tanzil')),
  );
}
