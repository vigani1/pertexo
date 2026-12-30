import { blurAt } from '../camera/focus.js';
import { clock } from '../clock.js';
import { byId } from '../elements.js';

const board = byId('board'),
  appendBoardElement = (className, html, x, y, width) => {
    const element = document.createElement('div');
    element.className = className;
    element.innerHTML = html;
    if (x !== undefined)
      Object.assign(element.style, { left: x + 'px', top: y + 'px' });
    if (width) element.style.width = width + 'px';
    board.append(element);
    return element;
  };
const statusMark = (status) => `<i class="mark ${status}"></i>`;
// The faint cover draw gives the browser a chance to paint each part.
function showBoardElement(
  element,
  opacity,
  offsetY = 0,
  scale = 1,
  z = 0,
  tilt = 0,
) {
  const value = opacity > 0.01 ? opacity : clock.position < 0.4 ? 0.012 : 0;
  if (element.storyOpacity !== value) {
    element.storyOpacity = value;
    element.style.visibility = value ? 'visible' : 'hidden';
    element.style.opacity = value;
  }
  const cacheKey = offsetY + '|' + scale + '|' + z + '|' + tilt;
  if (element.storyTransform !== cacheKey) {
    element.storyTransform = cacheKey;
    element.style.transform =
      offsetY || z || tilt || scale !== 1
        ? `translate3d(0,${offsetY}px,${z}px) scale(${scale})${tilt ? ` rotateX(${tilt}deg)` : ''}`
        : '';
  }
}
// Paint each blur level behind the curtain so the first focus pull doesn't stutter.
const prepaint = { blurDose: 0 };
let warmed = 0;

function softenBoardElement(element, x, y, width, height) {
  const blur =
    clock.position < 0.4
      ? Math.round(
          (0.4 +
            15 *
              (((element.prepaintIndex ??= warmed++) * 10 + prepaint.blurDose) /
                90) **
                1.6) *
            2,
        ) / 2
      : element.storyOpacity > 0.01
        ? Math.round(blurAt(x, y, width, height) * 1.5) / 2
        : 0;
  if (element.storyBlur !== blur) {
    element.storyBlur = blur;
    element.style.filter = blur
      ? `blur(${blur}px) brightness(${1 - blur * 0.07})`
      : '';
  }
}
const setBoardHtml = (id, value) => {
  const element = typeof id === 'string' ? byId(id) : id;
  if (element.storyHtml !== value) {
    element.storyHtml = value;
    element.innerHTML = value;
  }
};
const toggleBoardClass = (element, className, on) => {
  const cacheKey = '_' + className;
  if (element[cacheKey] !== on) {
    element[cacheKey] = on;
    element.classList.toggle(className, on);
  }
};

export {
  appendBoardElement,
  board,
  prepaint,
  setBoardHtml,
  showBoardElement,
  softenBoardElement,
  statusMark,
  toggleBoardClass,
};
