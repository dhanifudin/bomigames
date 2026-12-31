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

/** Text with its Arabic writing set apart, so that it can be shown larger and in its own font. */
const withArabic = (text: string): (Node | string)[] =>
  text.split(/([\u0600-\u06FF]+)/).filter(Boolean)
    .map((part) => (/[\u0600-\u06FF]/.test(part) ? el('bdi', { class: 'ar', lang: 'ar', dir: 'rtl' }, part) : part));

/**
 * Collected stamps one at a time, large, with what there is to know about each.
 * Opens on `start` and steps through `items` by button, arrow key or swipe.
 */
export function gallery(items: readonly Item[], start: Item, lang: Lang): void {
  const data = load();
  let at = Math.max(0, items.indexOf(start));
  const card = el('div', { class: 'card' });
  const dialog = el('dialog', { class: 'gallery', tabindex: '-1', 'aria-label': UI.passport[lang] }, card);
  // A line with Arabic writing in it is for reading: the voice of the page would stumble over it.
  const said = (item: Item) => [`${item.name[lang]}.`, item.about[lang], item.fact[lang], ...(item.trivia ?? []).map((line) => line[lang])]
    .filter((line) => !/[\u0600-\u06FF]/.test(line)).join(' ');

  const show = (next: number) => {
    at = (next + items.length) % items.length;
    const item = items[at];
    const marks = data.marks[item.id] ?? [];
    const gold = isGold(marks, item.id, data.band);
    const missing = missingForGold(marks, item.id, data.band);
    const step = (label: string, sign: string, by: number) => {
      const b = button('tool step', sign, () => show(at + by));
      b.setAttribute('aria-label', label);
      b.disabled = items.length < 2;
      return b;
    };
    const shut = button('tool shut', '✕', () => dialog.close());
    shut.setAttribute('aria-label', UI.close[lang]);
    card.dataset.code = item.id;
    card.classList.toggle('gold', gold);
    card.replaceChildren(
      shut,
      item.picture ? el('img', { class: item.picture.w === item.picture.h ? 'big' : 'big flag', src: item.picture.src, alt: '' }) : el('span', { class: 'glyph big', lang: 'ar' }, item.glyph!),
      el('h2', {}, gold ? `👑 ${item.name[lang]}` : item.name[lang]),
      el('p', { class: 'about' }, item.about[lang]),
      el('h3', {}, UI.didYouKnow[lang]),
      el('ul', { class: 'facts' }, ...[item.fact, ...(item.trivia ?? [])].map((line) => el('li', {}, ...withArabic(line[lang])))),
      ...(missing.length ? [el('p', { class: 'missing' }, `${UI.missing[lang]}: ${missing.map((g) => g.title[lang]).join(', ')}.`)] : []),
      el('div', { class: 'turn' },
        step(UI.previous[lang], '◀', -1),
        button('tool', `🔊 ${UI.readAloud[lang]}`, () => speak(said(item), lang)),
        el('span', { class: 'count' }, `${at + 1} / ${items.length}`),
        step(UI.nextStamp[lang], '▶', 1)),
    );
    card.scrollTop = 0;
    // Escape must still close it after the button that was pressed is gone.
    if (dialog.open) dialog.focus();
    speak(said(item), lang);
  };

  // Heard on the page, not the card: redrawing the card drops the focus from its buttons.
  const keys = (event: KeyboardEvent) => {
    if (event.key === 'ArrowLeft') show(at - 1);
    if (event.key === 'ArrowRight') show(at + 1);
  };
  addEventListener('keydown', keys);
  // A tap on the dark surround closes it; a sideways swipe on the card turns to the next.
  dialog.addEventListener('click', (event) => { if (event.target === dialog) dialog.close(); });
  let downX: number | null = null;
  card.addEventListener('pointerdown', (event) => { downX = event.clientX; });
  card.addEventListener('pointerup', (event) => {
    const moved = downX === null ? 0 : event.clientX - downX;
    downX = null;
    if (Math.abs(moved) > 60 && items.length > 1) show(at + (moved < 0 ? 1 : -1));
  });
  // Leaving the page by a link or the back button takes the card away with it.
  const leave = () => dialog.close();
  addEventListener('popstate', leave);
  dialog.addEventListener('close', () => { removeEventListener('popstate', leave); removeEventListener('keydown', keys); globalThis.speechSynthesis?.cancel(); dialog.remove(); });

  document.body.append(dialog);
  show(at);
  dialog.showModal();
}

export function passport(lang: Lang): HTMLElement {
  const data = load();
  const detail = el('p', { class: 'detail', 'aria-live': 'polite' });

  const card = (world: World) => (item: Item) => stamp(item, lang, () => {
    // What there is to know is the reward for collecting; an empty place only says so.
    if (data.stamps.includes(item.id)) {
      detail.textContent = '';
      return gallery(world.items.filter((i) => data.stamps.includes(i.id)), item, lang);
    }
    detail.textContent = `${item.name[lang]}. ${UI.locked[lang]}.`;
    speak(detail.textContent, lang);
  });

  const section = (world: World) => el('div', { class: 'collection', id: `collection-${world.id}` },
    el('h2', {}, world.title[lang]),
    el('p', { class: 'tagline' }, tallyText(data, lang, world.items)),
    ...Object.entries(world.groups).map(([group, title]) => el('section', {},
      el('h3', {}, title[lang]),
      el('div', { class: 'stamps' }, ...world.items.filter((i) => i.group === group).map(card(world))))),
  );

  return el('main', { class: 'passport' }, el('h1', {}, UI.passport[lang]), ...WORLDS.map(section), detail);
}
