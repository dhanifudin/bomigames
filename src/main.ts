import '@fontsource/baloo-2/latin-700.css';
import '@fontsource/nunito/latin-600.css';
import '@fontsource/nunito/latin-800.css';
import '@fontsource/scheherazade-new/arabic-700.css';
import './style.css';
import { unlockOnFirstTap } from './core/audio';
import { UI } from './core/i18n';
import { registerOffline } from './core/offline';
import { load, save, track, unlocked } from './core/progress';
import { button, el } from './portal/dom';
import { home } from './portal/home';
import { passport } from './portal/passport';
import { play } from './portal/play';
import { startRouter } from './portal/router';
import { gameList, levelMap, roadPage } from './portal/world';
import { canPlay, findGame, findWorld, WORLDS } from './themes';
import { LEVEL_COUNT } from './themes/levels';

const app = document.querySelector<HTMLElement>('#app')!;
let dispose = () => {};

function render(): void {
  dispose();
  dispose = () => {};
  const data = load();
  const { lang } = data;
  document.documentElement.lang = lang;

  // /world/<id>, /adventure/<id>, /game/<id>, /play/<id>/<level>
  const [, route, id, number] = location.pathname.split('/');
  const found = findGame(id);
  // Study games need a chosen stage that they cover; the others need an age.
  const open = found && (found.stages ? found.stages.includes(data.stage!) : data.band && canPlay(found, data.band));
  const game = open ? found : undefined;
  const level = Number(number);
  if (route === 'play' && game && Number.isInteger(level) && level >= 1 && level <= LEVEL_COUNT
    && unlocked(data.stars, track(game, data.stage), level)) {
    // A game has the whole screen; its own back button leads to the level map.
    const view = play(game, level, data.band ?? '6-7', lang, game.stages ? data.stage! : 0);
    dispose = view.dispose;
    app.replaceChildren(view.node);
    scrollTo(0, 0);
    return;
  }
  const list = (worldId: string) => gameList(findWorld(worldId) ?? WORLDS[0], lang, render);
  const page = route === 'game' || route === 'play'
    ? game ? levelMap(game, lang, render) : list(WORLDS.find((w) => w.games.includes(found!))?.id ?? '')
    : route === 'world' ? list(id)
    : route === 'adventure' ? roadPage(findWorld(id) ?? WORLDS[0], lang, render)
    : route === 'passport' ? passport(lang) : home(lang);

  const toggle = (label: string, change: Partial<typeof data>) =>
    button('tool', label, () => { save({ ...load(), ...change }); render(); });
  const bar = el('nav', { class: 'bar' },
    el('a', { class: 'tool home-link', href: '/' }, UI.home[lang]),
    toggle(UI.switchLang[lang], { lang: lang === 'id' ? 'en' : 'id' }),
    toggle(data.sound ? UI.soundOn[lang] : UI.soundOff[lang], { sound: !data.sound }),
  );
  if (page.classList.contains('home')) bar.querySelector<HTMLElement>('.home-link')!.style.visibility = 'hidden';
  app.replaceChildren(bar, page);
  scrollTo(0, 0);
}

unlockOnFirstTap();
startRouter(render);
registerOffline();
