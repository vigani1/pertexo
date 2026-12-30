import { stage } from '../elements.js';

// Stage dimensions are in CSS pixels, while the canvas scales by pixelRatio.
const viewport = {
  width: 1,
  height: 1,
  portrait: false,
  pixelRatio: 1,
  quality: 1,
};
function measureStage() {
  const r = stage.getBoundingClientRect();
  viewport.width = r.width || 1;
  viewport.height = r.height || 1;
  viewport.portrait = viewport.width / viewport.height < 0.85;
  viewport.pixelRatio = Math.max(
    1,
    Math.min(devicePixelRatio || 1, 2, 2400 / viewport.width) *
      (viewport.quality < 1 ? 0.75 : 1),
  );
}

export { measureStage, viewport };
