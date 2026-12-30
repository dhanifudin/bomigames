import type { Lang } from './i18n';
import { load } from './progress';

let unlocked = false;
let ctx: AudioContext | undefined;

export function unlockOnFirstTap(): void {
  addEventListener('pointerdown', () => { unlocked = true; }, { once: true, capture: true });
  addEventListener('keydown', () => { unlocked = true; }, { once: true, capture: true });
}

export function speak(text: string, lang: Lang): void {
  if (!unlocked || !load().sound || !('speechSynthesis' in globalThis)) return;
  const u = new SpeechSynthesisUtterance(text);
  u.lang = lang === 'id' ? 'id-ID' : 'en-US';
  const voice = speechSynthesis.getVoices().find((v) => v.lang.replace('_', '-').startsWith(lang));
  if (voice) u.voice = voice;
  u.rate = 0.9;
  speechSynthesis.cancel();
  speechSynthesis.speak(u);
}

export function hush(): void {
  if ('speechSynthesis' in globalThis) speechSynthesis.cancel();
}

const TUNES = { good: [523, 659, 784], bad: [220, 196], flip: [440], win: [523, 659, 784, 1047] };

export function chime(name: keyof typeof TUNES): void {
  if (!unlocked || !load().sound || !('AudioContext' in globalThis)) return;
  ctx ??= new AudioContext();
  void ctx.resume();
  TUNES[name].forEach((freq, i) => {
    const at = ctx!.currentTime + i * 0.11;
    const osc = ctx!.createOscillator();
    const gain = ctx!.createGain();
    osc.type = 'triangle';
    osc.frequency.value = freq;
    gain.gain.setValueAtTime(0.18, at);
    gain.gain.exponentialRampToValueAtTime(0.001, at + 0.18);
    osc.connect(gain).connect(ctx!.destination);
    osc.start(at);
    osc.stop(at + 0.2);
  });
}
