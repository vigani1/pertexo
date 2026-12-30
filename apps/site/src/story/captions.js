import { soundIsRunning, soundState } from './audio/sound.js';
import { STORY_END, clock, reducedMotion, scrollRange } from './clock.js';
import { byId, stage } from './elements.js';
import { clamp } from './interpolation.js';
import lines from './lines.json';

const setCaptionText = (id, v) => {
  if (byId(id).textContent !== v) byId(id).textContent = v;
};
const CHAPTERS = [
  { label: 'Build', seekTo: 2.9 },
  { label: 'Draft', seekTo: 8.3 },
  { label: 'Publish', seekTo: 11.6 },
  { label: 'Start', seekTo: 15.5 },
  { label: 'Retry', seekTo: 18.7 },
  { label: 'Recover', seekTo: 25.7 },
  { label: 'Approve', seekTo: 29.7 },
  { label: 'For each', seekTo: 33.2 },
  { label: 'Agent', seekTo: 43.1 },
  { label: 'Inspect', seekTo: 47.6 },
  { label: 'Uncertain calls', seekTo: 51.8 },
];
let rail;
function installRail(take) {
  rail = CHAPTERS.map(({ label, seekTo }) => {
    const b = document.createElement('button');
    b.innerHTML = `<span>${label}</span><i></i>`;
    b.setAttribute('aria-label', label);
    b.onclick = () => {
      take();
      scrollTo({
        top: (seekTo / STORY_END) * scrollRange(),
        behavior: reducedMotion ? 'auto' : 'smooth',
      });
    };
    byId('rail').append(b);
    return b;
  });
}
const CHAPTER_BOUNDARIES = [
  0, 4.8, 9.7, 12.9, 17, 21.2, 26.9, 30.4, 35.8, 44.9, 48.2, 52.9,
];
function renderCaptions() {
  const c = 1 - clamp(clock.position / 0.55);
  byId('cover').style.opacity = c;
  byId('cover').style.transform = `translateY(${(1 - c) * -24}px)`;
  byId('cover').hidden = c <= 0;
  const end = clock.position > STORY_END - 1.5;
  if (byId('ending').hidden === end) byId('ending').hidden = !end;
  stage.dataset.at =
    clock.position < 0.55 ? 'start' : clock.position > 52.8 ? 'end' : 'story';
  const s = lines.find(
      (s) => clock.position >= s.from && clock.position < s.to,
    ),
    line = s ? s.line : '',
    L = byId('line');
  if (L.textContent !== line) {
    L.textContent = line;
    setCaptionText('detail', s ? s.detail : '');
    for (const e of [L, byId('detail')]) {
      e.classList.remove('in');
      void e.offsetWidth;
      e.classList.add('in');
    }
  }
  rail.forEach((b, i) => {
    const k =
      clock.position >= CHAPTER_BOUNDARIES[i + 1]
        ? 'was'
        : clock.position >= CHAPTER_BOUNDARIES[i]
          ? 'is'
          : '';
    if (b.className !== k) {
      b.className = k;
      if (k === 'is') b.setAttribute('aria-current', 'step');
      else b.removeAttribute('aria-current');
    }
  });
  stage.classList.toggle(
    'speaking',
    !!soundState.source && soundIsRunning() && !soundState.muted,
  );
}

export { installRail, renderCaptions };
