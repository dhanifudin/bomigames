import { speak } from '../core/audio';
import { gamesFor, isGold, missingForGold } from '../core/collection';
import { UI, type Lang } from '../core/i18n';
import { load, type Save } from '../core/progress';
import { CONTINENTS, COUNTRIES, type Continent, type Country } from '../data/countries';
import { flagUrl } from '../data/flags';
import type { GameId } from '../themes/countries/levels';
import { button, el, icon } from './dom';

/** Countries collected, and how many of those are gold. */
export function tally(data: Save): { collected: number; gold: number } {
  const owned = COUNTRIES.filter((c) => data.stamps.includes(c.code));
  return { collected: owned.length, gold: owned.filter((c) => isGold(data.marks[c.code] ?? [], c.code, data.band)).length };
}

export const tallyText = (data: Save, lang: Lang): string => {
  const { collected, gold } = tally(data);
  return `${collected}/${COUNTRIES.length} ${UI.collected[lang]}, ${gold} ${UI.gold[lang]}`;
};

/** A country stamp with one small mark per game. `fresh` highlights a mark just earned. */
export function stamp(country: Country, lang: Lang, onClick: () => void, fresh?: GameId): HTMLButtonElement {
  const data = load();
  const marks = data.marks[country.code] ?? [];
  const owned = data.stamps.includes(country.code);
  const gold = owned && isGold(marks, country.code, data.band);
  const games = gamesFor(country.code);

  const node = button(`stamp${owned ? '' : ' empty'}${gold ? ' gold' : ''}`, '', onClick);
  node.dataset.code = country.code;
  node.setAttribute('aria-label', [
    country.name[lang],
    owned ? `${marks.length}/${games.length} ${UI.marks[lang]}` : UI.locked[lang],
    gold ? UI.gold[lang] : '',
  ].filter(Boolean).join(', '));
  const row = el('span', { class: 'marks' }, ...games.map((game) => {
    const got = marks.includes(game.id);
    const mark = icon(game.art, `mark${got ? ' got' : ''}${game.id === fresh ? ' new' : ''}`);
    mark.dataset.mark = game.id;
    mark.title = game.title[lang];
    return mark;
  }));
  if (gold) node.append(el('span', { class: 'crown', 'aria-hidden': 'true' }, '👑'));
  node.append(el('img', { src: flagUrl(country.code), alt: '' }), el('span', {}, country.name[lang]), row);
  return node;
}

export function passport(lang: Lang): HTMLElement {
  const data = load();
  const detail = el('p', { class: 'detail', 'aria-live': 'polite' });

  const pages = (Object.keys(CONTINENTS) as Continent[]).map((continent) => {
    const stamps = COUNTRIES.filter((c) => c.continent === continent).map((country) =>
      stamp(country, lang, () => {
        const parts = [`${country.name[lang]}.`];
        if (data.stamps.includes(country.code)) {
          parts.push(`${UI.capital[lang]}: ${country.capital[lang]}.`, country.fact[lang]);
          const missing = missingForGold(data.marks[country.code] ?? [], country.code, data.band);
          if (missing.length) parts.push(`${UI.missing[lang]}: ${missing.map((g) => g.title[lang]).join(', ')}.`);
        } else {
          parts.push(`${UI.locked[lang]}.`);
        }
        detail.textContent = parts.join(' ');
        speak(detail.textContent, lang);
      }));
    return el('section', {}, el('h2', {}, CONTINENTS[continent][lang]), el('div', { class: 'stamps' }, ...stamps));
  });

  return el('main', { class: 'passport' },
    el('h1', {}, UI.passport[lang]),
    el('p', { class: 'tagline' }, tallyText(data, lang)),
    ...pages,
    detail,
  );
}
