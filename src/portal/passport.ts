import { speak } from '../core/audio';
import { UI, type Lang } from '../core/i18n';
import { load } from '../core/progress';
import { CONTINENTS, COUNTRIES, type Continent, type Country } from '../data/countries';
import { flagUrl } from '../data/flags';
import { button, el } from './dom';

export function stamp(country: Country, lang: Lang, onClick: () => void): HTMLButtonElement {
  const node = button('stamp', '', onClick);
  node.dataset.code = country.code;
  node.append(el('img', { src: flagUrl(country.code), alt: '' }), el('span', {}, country.name[lang]));
  return node;
}

export function passport(lang: Lang): HTMLElement {
  const owned = new Set(load().stamps);
  const detail = el('p', { class: 'detail', 'aria-live': 'polite' });

  const pages = (Object.keys(CONTINENTS) as Continent[]).map((continent) => {
    const stamps = COUNTRIES.filter((c) => c.continent === continent).map((country) => {
      const has = owned.has(country.code);
      const node = stamp(country, lang, () => {
        const text = has
          ? `${country.name[lang]}. ${UI.capital[lang]}: ${country.capital[lang]}. ${country.fact[lang]}`
          : `${country.name[lang]}. ${UI.locked[lang]}.`;
        detail.textContent = text;
        speak(text, lang);
      });
      if (!has) node.classList.add('empty');
      return node;
    });
    return el('section', {}, el('h2', {}, CONTINENTS[continent][lang]), el('div', { class: 'stamps' }, ...stamps));
  });

  return el('main', { class: 'passport' },
    el('h1', {}, UI.passport[lang]),
    el('p', { class: 'tagline' }, `${owned.size}/${COUNTRIES.length} ${UI.collected[lang]}`),
    ...pages,
    detail,
  );
}
