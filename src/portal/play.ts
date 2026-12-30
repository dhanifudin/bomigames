import { chime, hush, speak, voiceProblem } from '../core/audio';
import { UI, type Lang } from '../core/i18n';
import { addStamps, load } from '../core/progress';
import type { Level } from '../core/round';
import { COUNTRIES } from '../data/countries';
import type { GameDefinition, GameHost } from '../games/types';
import { button, el } from './dom';
import { stamp } from './passport';

export function play(game: GameDefinition, lang: Lang): { node: HTMLElement; dispose(): void } {
  const node = el('main', { class: 'play' });
  let cleanUp = () => {};
  let disposed = false;

  const chooseLevel = () => {
    const levels = (['easy', 'medium', 'hard'] as Level[]).map((level, i) => {
      const b = button('level', UI[level][lang], () => void start(level));
      b.dataset.level = level;
      b.append(el('span', { 'aria-hidden': 'true' }, '★'.repeat(i + 1)));
      return b;
    });
    node.replaceChildren(el('h1', {}, game.title[lang]), el('p', { class: 'tagline' }, UI.pickLevel[lang]),
      el('div', { class: 'levels' }, ...levels));
    const problem = load().sound ? voiceProblem(lang) : null;
    if (problem) node.append(el('p', { class: 'notice' }, UI[problem === 'unsupported' ? 'noSpeech' : 'noVoice'][lang]));
  };

  const start = async (level: Level) => {
    const text = el('h1', { class: 'ask' }, UI.loading[lang]);
    const picture = el('img', { alt: '', hidden: '' });
    let spoken = '';
    const hear = button('hear', '', () => speak(spoken, lang));
    hear.setAttribute('aria-label', UI.hear[lang]);
    hear.innerHTML = '<svg viewBox="0 0 24 24" width="32" height="32" aria-hidden="true"><path fill="currentColor" d="M3 9v6h4l5 5V4L7 9z"/><path fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" d="M16 8.5a5 5 0 0 1 0 7M18.5 6a9 9 0 0 1 0 12"/></svg>';
    const board = el('div', { class: 'board' });
    node.replaceChildren(el('div', { class: 'prompt' }, picture, text, hear), board);

    try {
      const [Phaser, Scene] = await Promise.all([
        import('phaser'),
        game.load(),
        document.fonts.load('700 24px "Baloo 2"'),
      ]);
      if (disposed || !board.isConnected) return;

      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const size = () => [Math.max(1, Math.round(board.clientWidth * dpr)), Math.max(1, Math.round(board.clientHeight * dpr))];
      const host: GameHost = {
        lang, level,
        prompt(message, image) {
          spoken = message;
          text.textContent = message;
          picture.hidden = !image;
          if (image) picture.src = image;
          speak(message, lang);
        },
        say: (message) => speak(message, lang),
        onComplete: ({ stamps }) => finish(addStamps(stamps)),
      };
      const scene = new Scene(host);
      const [width, height] = size();
      const instance = new Phaser.Game({
        type: Phaser.AUTO,
        parent: board,
        transparent: true,
        banner: false,
        audio: { noAudio: true },
        scale: { mode: Phaser.Scale.NONE, width, height, zoom: 1 / dpr },
        callbacks: { preBoot: (g) => g.registry.set('dpr', dpr) },
        scene: [scene],
      });
      const observer = new ResizeObserver(() => {
        const [w, h] = size();
        if (instance.isBooted && (w !== instance.scale.width || h !== instance.scale.height)) instance.scale.resize(w, h);
      });
      observer.observe(board);
      if (localStorage.getItem('bomi-e2e')) Object.assign(window, { __bomi: scene });
      cleanUp = () => {
        observer.disconnect();
        instance.destroy(true);
        cleanUp = () => {};
      };
    } catch (error) {
      console.error(error);
      text.textContent = UI.loadError[lang];
    }
  };

  const finish = (added: string[]) => {
    cleanUp();
    chime('win');
    const earned = COUNTRIES.filter((c) => added.includes(c.code));
    speak(UI.wellDone[lang], lang);
    node.replaceChildren(
      el('div', { class: 'result' },
        el('h1', {}, UI.wellDone[lang]),
        el('p', { class: 'tagline' }, earned.length ? UI.newStamps[lang] : UI.noStamps[lang]),
        el('div', { class: 'stamps fresh' }, ...earned.map((c) => stamp(c, lang, () => speak(c.name[lang], lang)))),
        el('div', { class: 'actions' },
          button('level', UI.again[lang], chooseLevel),
          el('a', { class: 'level', href: '#/passport' }, UI.passport[lang])),
      ),
    );
  };

  chooseLevel();
  return { node, dispose: () => { disposed = true; hush(); cleanUp(); } };
}
