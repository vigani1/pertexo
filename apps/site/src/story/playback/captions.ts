import { soundIsMuted } from '../audio/mixer.ts';
import { isSpeaking } from '../audio/voice.ts';
import { find, findAll, setText, stage } from '../elements.ts';
import { px } from '../geometry.ts';
import { clamp } from '../interpolation.ts';
import { clock } from '../timeline/clock.ts';
import { AT, STORY_END } from '../timeline/moments.ts';
import { CHAPTERS, CHAPTERS_END, LINES } from '../timeline/script.ts';

const cover = find('#cover', HTMLElement, stage);
const ending = find('#ending', HTMLElement, stage);
const line = find('#line', HTMLElement, stage);
const detail = find('#detail', HTMLElement, stage);
const dots = findAll('#rail button', HTMLButtonElement, stage);

function renderCover() {
  const shown = 1 - clamp(clock.position / 0.55);
  cover.style.opacity = String(shown);
  cover.style.transform = `translateY(${px((1 - shown) * -24)})`;
  cover.hidden = shown <= 0;
  ending.hidden = clock.position <= STORY_END - 1.5;
  stage.dataset.at =
    clock.position < 0.55
      ? 'start'
      : clock.position > AT.ending
        ? 'end'
        : 'story';
}

/** Starts the words' entrance again. */
function enter(element: HTMLElement) {
  element.classList.remove('in');
  void element.offsetWidth;
  element.classList.add('in');
}

function renderLine() {
  const said = LINES.find(
    ({ from, to }) => clock.position >= from && clock.position < to,
  );
  const text = said?.text ?? '';
  if (line.textContent === text) return;
  setText(line, text);
  setText(detail, said?.written?.detail ?? '');
  enter(line);
  enter(detail);
}

function renderDots() {
  dots.forEach((dot, index) => {
    const from = CHAPTERS[index]?.from ?? 0;
    const to = CHAPTERS[index + 1]?.from ?? CHAPTERS_END;
    const isPast = clock.position >= to;
    const isCurrent = clock.position >= from && !isPast;
    dot.classList.toggle('was', isPast);
    dot.classList.toggle('is', isCurrent);
    if (isCurrent) dot.setAttribute('aria-current', 'step');
    else dot.removeAttribute('aria-current');
  });
}

/** The words around the picture. */
export function renderCaptions() {
  renderCover();
  renderLine();
  renderDots();
  stage.classList.toggle('speaking', isSpeaking() && !soundIsMuted());
}
