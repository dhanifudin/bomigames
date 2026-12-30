import { speak } from '../core/audio';
import { gamesFor, isGold, missingForGold } from '../core/collection';
import { UI, type Lang } from '../core/i18n';
import { load, type Save } from '../core/progress';
import { WORLDS } from '../themes';
import type { Item, World } from '../themes/types';
import { button, el, icon } from './dom';

/** Items collected, and how many of those are gold. */
export function tally(data: Save, items: readonly Item[]): { collected: number; gold: number } {
  const owned = items.filter((i) => data.stamps.includes(i.id));
  return { collected: owned.length, gold: owned.filter((i) => isGold(data.marks[i.id] ?? [], i.id, data.band)).length };
}

export const tallyText = (data: Save, lang: Lang, items: readonly Item[]): string => {
  const { collected, gold } = tally(data, items);
  return `${collected}/${items.length} ${UI.collected[lang]}, ${gold} ${UI.gold[lang]}`;
};

/** A collection stamp with one small mark per game. `fresh` highlights a mark just earned. */
export function stamp(item: Item, lang: Lang, onClick: () => void, fresh?: string): HTMLButtonElement {
  const data = load();
  const marks = data.marks[item.id] ?? [];
  const owned = data.stamps.includes(item.id);
  const gold = owned && isGold(marks, item.id, data.band);
  const games = gamesFor(item.id);

  const node = button(`stamp${owned ? '' : ' empty'}${gold ? ' gold' : ''}`, '', onClick);
  node.dataset.code = item.id;
  node.setAttribute('aria-label', [
    item.name[lang],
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
  node.append(item.picture ? el('img', { src: item.picture.src, alt: '' }) : el('span', { class: 'glyph', lang: 'ar' }, item.glyph!), el('span', {}, item.name[lang]), row);
  return node;
}

export function passport(lang: Lang): HTMLElement {
  const data = load();
  const detail = el('p', { class: 'detail', 'aria-live': 'polite' });

  const card = (item: Item) => stamp(item, lang, () => {
    const parts = [`${item.name[lang]}.`];
    if (data.stamps.includes(item.id)) {
      parts.push(item.about[lang], item.fact[lang]);
      const missing = missingForGold(data.marks[item.id] ?? [], item.id, data.band);
      if (missing.length) parts.push(`${UI.missing[lang]}: ${missing.map((g) => g.title[lang]).join(', ')}.`);
    } else {
      parts.push(`${UI.locked[lang]}.`);
    }
    detail.textContent = parts.join(' ');
    speak(detail.textContent, lang);
  });

  const section = (world: World) => el('div', { class: 'collection', id: `collection-${world.id}` },
    el('h2', {}, world.title[lang]),
    el('p', { class: 'tagline' }, tallyText(data, lang, world.items)),
    ...Object.entries(world.groups).map(([group, title]) => el('section', {},
      el('h3', {}, title[lang]),
      el('div', { class: 'stamps' }, ...world.items.filter((i) => i.group === group).map(card)))),
  );

  return el('main', { class: 'passport' }, el('h1', {}, UI.passport[lang]), ...WORLDS.map(section), detail);
}
