import { chime, hush, playClip, speak } from '../core/audio';
import { TWISTS, UI, type Lang } from '../core/i18n';
import { addMarks, finishLevel, load, track } from '../core/progress';
import { isGold } from '../core/collection';
import { heartsFor, Session, type Band } from '../core/session';
import type { GameHost } from '../games/types';
import { isAdventure, ITEMS, stepAfter, worldOfGame } from '../themes';
import { LEVEL_COUNT, levelSpec, type LevelSpec } from '../themes/levels';
import type { Game } from '../themes/types';
import { button, el, icon } from './dom';
import { BACK, COIN, HEART, HEART_LOST, SPEAKER, STAR, STAR_EMPTY } from './icons';
import { MASCOT } from './mascot';
import { gallery, stamp } from './passport';

const SCENES = {
  quiz: () => import('../games/quiz/scene'),
  memory: () => import('../games/memory/scene'),
  painter: () => import('../games/painter/scene'),
  catch: () => import('../games/catch/scene'),
  fly: () => import('../games/fly/scene'),
  guess: () => import('../games/guess/scene'),
  arrange: () => import('../games/arrange/scene'),
  drag: () => import('../games/drag/scene'),
  trace: () => import('../games/trace/scene'),
  join: () => import('../games/join/scene'),
  run: () => import('../games/run/scene'),
  explore: () => import('../games/explore/scene'),
  maze: () => import('../games/maze/scene'),
};

export function play(game: Game, level: number, band: Band, lang: Lang, stage: number): { node: HTMLElement; dispose(): void } {
  const node = el('main', { class: 'play' });
  // A level opened from the adventure road leads back to it and on along it; any other to its game's level map.
  const road = isAdventure(game) && new URLSearchParams(location.search).has('road');
  const mapHref = road ? `/adventure/${worldOfGame(game).id}` : `/game/${game.id}`;
  let cleanUp = () => {};
  let disposed = false;
  let moodTimer: ReturnType<typeof setTimeout> | undefined;

  const goldCodes = () => {
    const data = load();
    return data.stamps.filter((code) => isGold(data.marks[code] ?? [], code, band));
  };

  const start = async () => {
    cleanUp();
    const spec: LevelSpec = levelSpec(game, level, band, stage);
    const session = new Session(heartsFor(game.stages ? '6-7' : band, level), spec.count);
    const earned: string[] = [];
    const goldBefore = goldCodes();
    let over = false;

    const back = el('a', { class: 'tool home-link', href: mapHref, 'aria-label': UI.map[lang] });
    back.append(icon(BACK));
    const hearts = el('div', { class: 'hearts', role: 'img' });
    const coins = el('span', { class: 'purse' });
    const mascot = icon(MASCOT, 'mascot');
    mascot.dataset.mood = 'idle';
    const timer = el('div', { class: 'meter timer', hidden: '' }, el('i', {}));
    const boss = el('div', { class: 'meter bosshp', 'aria-label': UI.boss[lang] }, el('i', {}));
    boss.hidden = !spec.boss;

    const text = el('h1', { class: 'ask' }, UI.loading[lang]);
    const picture = el('img', { alt: '', hidden: '' });
    let spoken = '';
    let spokenIn: Lang = lang;
    let recorded: string | undefined;
    const hear = button('hear', '', () => (recorded ? playClip(recorded) : speak(spoken, spokenIn)));
    hear.setAttribute('aria-label', UI.hear[lang]);
    hear.append(icon(SPEAKER));
    const board = el('div', { class: 'board' });

    const refresh = (broken = false) => {
      hearts.setAttribute('aria-label', `${session.hearts} ${UI.hearts[lang]}`);
      hearts.replaceChildren(...Array.from({ length: session.maxHearts }, (_, i) =>
        icon(i < session.hearts ? HEART : HEART_LOST, `heart${broken && i === session.hearts ? ' breaking' : ''}`)));
      coins.replaceChildren(icon(COIN), String(session.coins));
      (boss.firstChild as HTMLElement).style.width = `${100 * (1 - session.solved / session.goal)}%`;
    };
    const mood = (value: 'happy' | 'sad') => {
      clearTimeout(moodTimer);
      mascot.dataset.mood = value;
      moodTimer = setTimeout(() => { mascot.dataset.mood = 'idle'; }, value === 'sad' ? 2400 : 1400);
    };

    refresh();
    node.replaceChildren(
      el('div', { class: 'hud' }, back, hearts, coins, mascot),
      boss, timer,
      el('div', { class: 'prompt' }, picture, text, hear),
      board,
    );

    try {
      const [Phaser, Scene] = await Promise.all([
        import('phaser'),
        SCENES[game.mechanic]().then((m) => m.default),
        document.fonts.load('700 24px "Baloo 2"'),
        ...(game.stages ? [document.fonts.load('700 48px "Scheherazade New"', 'بَ')] : []),
      ]);
      if (disposed || !board.isConnected) return;

      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const size = () => [Math.max(1, Math.round(board.clientWidth * dpr)), Math.max(1, Math.round(board.clientHeight * dpr))];
      const host: GameHost = {
        lang, band, game, spec,
        prompt(message, image, clip, voice = game.voice ?? lang) {
          spokenIn = voice;
          spoken = message;
          recorded = clip;
          text.textContent = message;
          picture.hidden = !image;
          if (image) picture.src = image;
          if (clip) playClip(clip);
          else speak(message, voice);
        },
        say: (message, clip, voice = game.voice ?? lang) => (clip ? playClip(clip) : speak(message, voice)),
        right(bonus) {
          session.right(bonus);
          refresh();
          mood('happy');
          return session.combo;
        },
        wrong() {
          session.wrong();
          refresh(true);
          mood('sad');
          return !session.dead;
        },
        stamp: (code) => { earned.push(...addMarks(game.id, [code])); },
        time(left) {
          timer.hidden = left === null;
          if (left === null) return;
          (timer.firstChild as HTMLElement).style.width = `${left * 100}%`;
          timer.classList.toggle('low', left < 0.3);
        },
        finish: () => {
          if (over) return;
          over = true;
          finish(session, earned, goldCodes().filter((c) => !goldBefore.includes(c)));
        },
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

  const finish = (session: Session, earned: string[], newGold: string[]) => {
    cleanUp();
    finishLevel(`${track(game, stage)}:${level}`, session.stars, session.coins);
    const won = session.won;
    chime(won ? 'win' : 'lose');
    const title = won ? UI.wellDone[lang] : (session.dead ? UI.outOfHearts : UI.outOfTries)[lang];
    speak(title, lang);
    const mascot = icon(MASCOT, `mascot big ${won ? 'cheer' : 'tumble'}`);
    mascot.dataset.mood = won ? 'happy' : 'sad';
    const stamps = ITEMS.filter((c) => earned.includes(c.id));
    const actions = el('div', { class: 'actions' });
    const onward = road ? stepAfter(game, level, stage) : level < LEVEL_COUNT ? { game, level: level + 1 } : undefined;
    if (won && onward) actions.append(el('a', { class: 'level next', href: `/play/${onward.game.id}/${onward.level}${road ? '?road' : ''}` }, UI.next[lang]));
    const again = button('level retry', won ? UI.again[lang] : UI.tryAgain[lang], () => void start());
    actions.append(again, el('a', { class: 'level', href: mapHref }, UI.map[lang]));

    const result = el('div', { class: `result ${won ? 'won' : 'lost'}` }, mascot, el('h1', {}, title));
    if (won) {
      result.append(
        el('div', { class: 'score', role: 'img', 'aria-label': `${session.stars} ${UI.stars[lang]}` },
          ...[1, 2, 3].map((n) => icon(n <= session.stars ? STAR : STAR_EMPTY, 'star'))),
        el('p', { class: 'age' }, icon(COIN), `+${session.coins} ${UI.coins[lang]}`),
      );
    }
    if (stamps.length) {
      result.append(el('p', { class: 'tagline' }, UI.newStamps[lang]),
        el('div', { class: 'stamps fresh' }, ...stamps.map((c) => stamp(c, lang, () => gallery(stamps, c, lang), game.id))));
    }
    const golds = ITEMS.filter((c) => newGold.includes(c.id));
    if (golds.length) {
      result.append(el('p', { class: 'detail new-gold' }, `${UI.newGold[lang]} ${golds.map((c) => c.name[lang]).join(', ')}`));
    }
    result.append(actions);
    node.replaceChildren(result);
  };

  /** Says what is new on this level and waits for the player. */
  const intro = () => {
    const { twist } = levelSpec(game, level, band, stage);
    if (!twist) return void start();
    const { icon: sign, text } = TWISTS[twist];
    const back = el('a', { class: 'tool up', href: mapHref, 'aria-label': UI.map[lang] });
    back.append(icon(BACK));
    node.replaceChildren(el('div', { class: 'intro' },
      el('span', { class: 'sign', 'aria-hidden': 'true' }, sign),
      el('h1', {}, text[lang]),
      button('level start', UI.start[lang], () => void start()),
      back));
    speak(text[lang], lang);
  };

  intro();
  return { node, dispose: () => { disposed = true; clearTimeout(moodTimer); hush(); cleanUp(); } };
}
