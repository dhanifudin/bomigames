import '@fontsource/baloo-2/latin-700.css';
import '@fontsource/nunito/latin-600.css';
import '@fontsource/nunito/latin-800.css';
import './style.css';
import { unlockOnFirstTap } from './core/audio';
import { UI } from './core/i18n';
import { load, save } from './core/progress';
import { GAMES } from './games/registry';
import { button, el } from './portal/dom';
import { home } from './portal/home';
import { passport } from './portal/passport';
import { play } from './portal/play';

const app = document.querySelector<HTMLElement>('#app')!;
let dispose = () => {};

function render(): void {
  dispose();
  dispose = () => {};
  const data = load();
  const { lang } = data;
  document.documentElement.lang = lang;

  const [, route, id] = location.hash.split('/');
  const game = GAMES.find((g) => g.id === id);
  let page: HTMLElement;
  if (route === 'play' && game) {
    const view = play(game, lang);
    page = view.node;
    dispose = view.dispose;
  } else {
    page = route === 'passport' ? passport(lang) : home(lang);
  }

  const toggle = (label: string, change: Partial<typeof data>) =>
    button('tool', label, () => { save({ ...load(), ...change }); render(); });
  const bar = el('nav', { class: 'bar' },
    el('a', { class: 'tool home-link', href: '#/' }, UI.home[lang]),
    toggle(UI.switchLang[lang], { lang: lang === 'id' ? 'en' : 'id' }),
    toggle(data.sound ? UI.soundOn[lang] : UI.soundOff[lang], { sound: !data.sound }),
  );
  if (page.classList.contains('home')) bar.querySelector<HTMLElement>('.home-link')!.style.visibility = 'hidden';
  app.replaceChildren(bar, page);
  scrollTo(0, 0);
}

unlockOnFirstTap();
addEventListener('hashchange', render);
render();
