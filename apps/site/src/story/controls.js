import { prefetchVoices, soundState } from './audio/sound.js';
import { viewport } from './camera/viewport.js';
import { pointer, reducedMotion } from './clock.js';
import { byId, stage } from './elements.js';
import {
  onPageVisibilityChange,
  returnToCover,
  setSoundEnabled,
  startPlayback,
  takeScrollControl,
  wakeStory,
} from './playback.js';

function installControls() {
  for (const n of ['wheel', 'touchmove'])
    addEventListener(n, takeScrollControl, { passive: true });
  addEventListener('scroll', wakeStory, { passive: true });
  addEventListener('keydown', (e) => {
    if (
      /^(Arrow|Page|Home|End)/.test(e.key) ||
      (e.key === ' ' && e.target === document.body)
    )
      takeScrollControl();
  });
  stage.addEventListener('pointermove', (e) => {
    if (e.pointerType === 'touch') return;
    pointer.target = [
      (2 * e.clientX) / viewport.width - 1,
      1 - (2 * e.clientY) / viewport.height,
    ];
    pointer.present = true;
    wakeStory();
  });
  stage.addEventListener('pointerleave', () => {
    pointer.present = false;
  });
  byId('begin').onclick = startPlayback;
  for (const n of ['pointerenter', 'focus'])
    byId('begin').addEventListener(n, () => {
      prefetchVoices();
      stage.classList.add('inviting');
    });
  for (const n of ['pointerleave', 'blur'])
    byId('begin').addEventListener(n, () => stage.classList.remove('inviting'));
  byId('audio').onclick = () => setSoundEnabled(soundState.muted);
  byId('reset').onclick = () => {
    takeScrollControl();
    scrollTo({ top: 0, behavior: reducedMotion ? 'auto' : 'smooth' });
  };
  byId('again').onclick = returnToCover;
  byId('copy').onclick = async () => {
    const b = byId('copy');
    try {
      await navigator.clipboard.writeText(
        byId('command').querySelector('code').textContent,
      );
      b.dataset.state = 'copied';
      b.setAttribute('aria-label', 'Copied');
    } catch {
      getSelection().selectAllChildren(byId('command').querySelector('code'));
    }
    setTimeout(() => {
      delete b.dataset.state;
      b.setAttribute('aria-label', 'Copy the commands');
    }, 1800);
  };
  document.addEventListener('visibilitychange', onPageVisibilityChange);
}

export { installControls };
