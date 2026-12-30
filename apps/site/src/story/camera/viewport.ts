/** The stage's size in CSS pixels, and how finely the canvas is drawn. */
export const viewport = {
  width: 1,
  height: 1,
  /** Tall screens, such as phones, get their own framing. */
  portrait: false,
  pixelRatio: 1,
  /** Falls when the device can't keep up. */
  quality: 1,
};

export function measureViewport(stage: Element) {
  const { width, height } = stage.getBoundingClientRect();
  viewport.width = width || 1;
  viewport.height = height || 1;
  viewport.portrait = viewport.width / viewport.height < 0.85;
  viewport.pixelRatio = Math.max(
    1,
    Math.min(devicePixelRatio || 1, 2, 2400 / viewport.width) *
      (viewport.quality < 1 ? 0.75 : 1),
  );
}
