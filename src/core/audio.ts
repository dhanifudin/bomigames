import type { Lang } from './i18n';
import { load } from './progress';

let unlocked = false;
let ctx: AudioContext | undefined;

/** Older Android reports Indonesian as "in". Malay is the closest stand-in. */
const PREFIXES: Record<Lang, string[]> = { id: ['id', 'in', 'ms'], en: ['en'] };

export function pickVoice<V extends { lang: string }>(voices: readonly V[], lang: Lang): V | undefined {
  for (const prefix of PREFIXES[lang]) {
    const found = voices.find((v) => v.lang.toLowerCase().split(/[-_]/)[0] === prefix);
    if (found) return found;
  }
  return undefined;
}

const canSpeak = (): boolean => 'speechSynthesis' in globalThis && 'SpeechSynthesisUtterance' in globalThis;

/** Why this device may stay silent, so the page can say so. */
export function voiceProblem(lang: Lang): 'unsupported' | 'missing' | null {
  if (!canSpeak()) return 'unsupported';
  const voices = speechSynthesis.getVoices();
  return voices.length && !pickVoice(voices, lang) ? 'missing' : null;
}

/**
 * Phones only allow sound that starts inside a tap. Games speak after loading,
 * so the first tap has to open both speech and audio straight away.
 * "pointerdown" does not count as a tap on touch screens; these events do.
 */
export function unlockOnFirstTap(): void {
  const events = ['touchend', 'click', 'keydown'];
  const unlock = () => {
    events.forEach((name) => removeEventListener(name, unlock, true));
    unlocked = true;
    if (canSpeak()) {
      const silent = new SpeechSynthesisUtterance(' ');
      silent.volume = 0;
      speechSynthesis.speak(silent);
    }
    if ('AudioContext' in globalThis) {
      ctx ??= new AudioContext();
      void ctx.resume();
    }
  };
  events.forEach((name) => addEventListener(name, unlock, true));
  // Voices load in the background; asking early has them ready for the first question.
  if (canSpeak()) speechSynthesis.getVoices();
}

let waiting: ReturnType<typeof setTimeout> | undefined;
/** Kept so the browser does not discard an utterance while it is still playing. */
let current: SpeechSynthesisUtterance | undefined;

export function speak(text: string, lang: Lang): void {
  if (!unlocked || !load().sound || !canSpeak()) return;
  const u = new SpeechSynthesisUtterance(text);
  const voice = pickVoice(speechSynthesis.getVoices(), lang);
  if (voice) u.voice = voice;
  u.lang = voice?.lang.replace('_', '-') ?? (lang === 'id' ? 'id-ID' : 'en-US');
  u.rate = 0.9;
  current = u;
  const go = () => { speechSynthesis.resume(); speechSynthesis.speak(current!); };
  clearTimeout(waiting);
  if (speechSynthesis.speaking || speechSynthesis.pending) {
    // Some phones drop speech queued in the same instant as cancel().
    speechSynthesis.cancel();
    waiting = setTimeout(go, 120);
  } else {
    go();
  }
}

/** Recordings, fetched once. */
const clips = new Map<string, Promise<AudioBuffer>>();
let playing: AudioBufferSourceNode | undefined;
let wanted = '';

/** Plays a recording through the same audio the first tap opened. */
export function playClip(url: string): void {
  if (!unlocked || !load().sound || !('AudioContext' in globalThis)) return;
  const audio = ctx ??= new AudioContext();
  void audio.resume();
  hush();
  wanted = url;
  let clip = clips.get(url);
  if (!clip) {
    clip = fetch(url).then((r) => (r.ok ? r.arrayBuffer() : Promise.reject(new Error(url)))).then((b) => audio.decodeAudioData(b));
    clips.set(url, clip);
  }
  clip.then((buffer) => {
    // A newer request may have arrived while this one was loading.
    if (wanted !== url) return;
    playing = audio.createBufferSource();
    playing.buffer = buffer;
    playing.connect(audio.destination);
    playing.start();
  }).catch(() => clips.delete(url));
}

export function hush(): void {
  wanted = '';
  playing?.stop();
  playing = undefined;
  clearTimeout(waiting);
  if (canSpeak()) speechSynthesis.cancel();
}

const TUNES = { good: [523, 659, 784], bad: [220, 196], flip: [440], win: [523, 659, 784, 1047], lose: [392, 330, 262, 196] };

/** A streak raises the pitch by one semitone per step. */
export function chime(name: keyof typeof TUNES, streak = 0): void {
  if (!unlocked || !load().sound || !('AudioContext' in globalThis)) return;
  ctx ??= new AudioContext();
  void ctx.resume();
  TUNES[name].forEach((freq, i) => {
    const at = ctx!.currentTime + i * 0.11;
    const osc = ctx!.createOscillator();
    const gain = ctx!.createGain();
    osc.type = 'triangle';
    osc.frequency.value = freq * 2 ** (Math.min(streak, 8) / 12);
    gain.gain.setValueAtTime(0.18, at);
    gain.gain.exponentialRampToValueAtTime(0.001, at + 0.18);
    osc.connect(gain).connect(ctx!.destination);
    osc.start(at);
    osc.stop(at + 0.2);
  });
}

/** Plays recordings one after another, a short breath apart. */
export function playClips(urls: readonly string[]): void {
  if (!unlocked || !load().sound || !('AudioContext' in globalThis) || !urls.length) return;
  const audio = ctx ??= new AudioContext();
  void audio.resume();
  hush();
  const key = urls.join(' ');
  wanted = key;
  const loaded = urls.map((url) => {
    let clip = clips.get(url);
    if (!clip) {
      clip = fetch(url).then((r) => (r.ok ? r.arrayBuffer() : Promise.reject(new Error(url)))).then((b) => audio.decodeAudioData(b));
      clips.set(url, clip);
    }
    return clip;
  });
  Promise.all(loaded).then((buffers) => {
    if (wanted !== key) return;
    let at = audio.currentTime + 0.05;
    const sources = buffers.map((buffer) => {
      const source = audio.createBufferSource();
      source.buffer = buffer;
      source.connect(audio.destination);
      source.start(at);
      at += buffer.duration + 0.12;
      return source;
    });
    // Hushing stops the one in `playing`; it stands for the whole row.
    playing = { stop: () => sources.forEach((source) => source.stop()) } as AudioBufferSourceNode;
  }).catch(() => urls.forEach((url) => clips.delete(url)));
}
