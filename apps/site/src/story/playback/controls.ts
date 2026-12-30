import { prefetchVoices } from '../audio/voice.ts';
import { viewport } from '../camera/viewport.ts';
import { find, findAll, stage } from '../elements.ts';
import { CHAPTERS } from '../timeline/script.ts';
import { pointer } from '../visitor.ts';
import {
  followPageVisibility,
  openChapter,
  resumePlayback,
  returnToCover,
  startPlayback,
  takeOver,
  wakeStory,
} from './playback.ts';
import { scrollToTime } from './scroll.ts';
import { toggleSound } from './sound-switch.ts';

const COPIED_FOR = 1800;
const SCROLL_KEYS = /^(?:Arrow|Page|Home|End)/u;

const button = (id: string) => find(`#${id}`, HTMLButtonElement, stage);

function followScrolling() {
  for (const gesture of ['wheel', 'touchmove'])
    addEventListener(gesture, takeOver, { passive: true });
  addEventListener('scroll', wakeStory, { passive: true });
  addEventListener('keydown', ({ key, target }) => {
    const isSpace = key === ' ' && target === document.body;
    if (SCROLL_KEYS.test(key) || isSpace) takeOver();
  });
}

function followPointer() {
  stage.addEventListener('pointermove', ({ pointerType, clientX, clientY }) => {
    if (pointerType === 'touch') return;
    pointer.target = [
      (2 * clientX) / viewport.width - 1,
      1 - (2 * clientY) / viewport.height,
    ];
    pointer.present = true;
    wakeStory();
  });
  stage.addEventListener('pointerleave', () => {
    pointer.present = false;
  });
}

/** Gets the voice ready once someone reaches for the button. */
function prepareVoiceFor(play: HTMLButtonElement) {
  for (const reach of ['pointerenter', 'focus'])
    play.addEventListener(reach, prefetchVoices);
}

/** The orb notices when someone reaches for the button. */
function connectPlay() {
  const play = button('begin');
  play.addEventListener('click', () => void startPlayback());
  prepareVoiceFor(play);
  for (const reach of ['pointerenter', 'focus'])
    play.addEventListener(reach, () => {
      stage.classList.add('inviting');
    });
  for (const leave of ['pointerleave', 'blur'])
    play.addEventListener(leave, () => {
      stage.classList.remove('inviting');
    });
}

function connectResume() {
  const resume = button('resume');
  resume.addEventListener('click', () => void resumePlayback());
  prepareVoiceFor(resume);
}

function connectChapters() {
  findAll('#rail button', HTMLButtonElement, stage).forEach((dot, index) => {
    const chapter = CHAPTERS[index];
    if (!chapter) return;
    dot.addEventListener('click', () => {
      openChapter(chapter);
    });
  });
}

function connectCopy() {
  const copy = button('copy');
  const commands = find('#command code', HTMLElement, stage);
  const label = copy.getAttribute('aria-label') ?? '';
  async function copyCommands() {
    try {
      await navigator.clipboard.writeText(commands.textContent);
      copy.dataset.state = 'copied';
      copy.setAttribute('aria-label', 'Copied');
    } catch {
      // Without the clipboard they are selected, ready to copy by hand.
      getSelection()?.selectAllChildren(commands);
    }
    setTimeout(() => {
      delete copy.dataset.state;
      copy.setAttribute('aria-label', label);
    }, COPIED_FOR);
  }
  copy.addEventListener('click', () => void copyCommands());
}

export function connectControls() {
  followScrolling();
  followPointer();
  connectPlay();
  connectResume();
  connectChapters();
  connectCopy();
  button('audio').addEventListener('click', () => {
    toggleSound();
    wakeStory();
  });
  button('reset').addEventListener('click', () => {
    takeOver();
    scrollToTime(0, 'smooth');
  });
  button('again').addEventListener('click', returnToCover);
  document.addEventListener('visibilitychange', followPageVisibility);
}
