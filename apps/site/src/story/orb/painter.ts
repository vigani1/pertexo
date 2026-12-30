import { camera } from '../camera/view.ts';
import { viewport } from '../camera/viewport.ts';
import { find, stage } from '../elements.ts';
import { mix } from '../interpolation.ts';
import { clock } from '../timeline/clock.ts';
import { wireBuffers } from '../workflow/wires.ts';
import { WIRE_NAMES } from '../workflow/workflow.ts';
import { FORM } from './look.ts';
import type { Orb } from './orb.ts';
import { createProgram, type OrbProgram } from './program.ts';

/** What the program can draw, by its numbers in orb.vert. */
const LAYER = {
  beads: 0,
  glow: 2,
  ring: 3,
  litWires: 4,
  burst: 5,
  core: 6,
  shade: 7,
  plainWires: 8,
  dust: 9,
  threads: 10,
  wave: 11,
  beam: 12,
  hole: 13,
  stars: 14,
  items: 15,
} as const;
type Layer = (typeof LAYER)[keyof typeof LAYER];

/** Below this nothing can be seen. */
const FAINTEST = 0.003;
const RING_GAP = 0.16;
const LIGHT_STRANDS = 3;

/** How many beads the app gives a Core of this size, without its steps. */
function beadCount(radius: number) {
  const size = (radius * 2) / 0.72;
  if (size < 48) return 190;
  if (size < 140) return mix(190, 640, (size - 48) / 92);
  if (size < 180) return mix(640, 1400, (size - 140) / 40);
  return Math.min(11_000, 1400 * (size / 180) ** 1.6);
}

/** The ways the program is run. Light adds up; dark things cover what is behind them. */
function createBrush(gl: WebGL2RenderingContext, { locate }: OrbProgram) {
  const layer = locate('L');
  return {
    addLight() {
      gl.blendFunc(gl.ONE, gl.ONE);
    },
    cover() {
      gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
    },
    points(kind: Layer, count: number) {
      gl.uniform1i(layer, kind);
      gl.drawArrays(gl.POINTS, 0, count);
    },
    ribbons(kind: Layer, segments: number, count: number) {
      gl.uniform1i(layer, kind);
      gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, segments * 2 + 2, count);
    },
    square(kind: Layer) {
      gl.uniform1i(layer, kind);
      gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
    },
    squares(kind: Layer, count: number) {
      gl.uniform1i(layer, kind);
      gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, count);
    },
  };
}
type Brush = ReturnType<typeof createBrush>;

function describeOrb(
  { set, locate }: OrbProgram,
  gl: WebGL2RenderingContext,
  orb: Orb,
) {
  const { form, colors } = orb;
  set('res', viewport.width, viewport.height);
  set('ratio', viewport.pixelRatio);
  set('T', clock.elapsed);
  set('orb', orb.x, orb.y, orb.r, orb.light);
  gl.uniform2i(locate('form'), form.from, form.to);
  set('k', form.share);
  set('gap', RING_GAP);
  set('haze', orb.haze);
  set('zoom', camera.zoom);
  set('swell', Math.min(0.9, 0.22 * orb.energy));
  set('shine', orb.shine);
  set('loose', orb.loose);
  set('daze', ...orb.daze);
  set('c0', ...colors[0]);
  set('c1', ...colors[1]);
  set('c2', ...colors[2]);
  set('burst', ...orb.burst);
  set('shade', ...orb.shade);
  set('wave', ...orb.wave);
  set('beam', ...orb.beam);
  set('squash', ...orb.squash);
  set('roll', orb.roll);
  set('hole', ...orb.hole);
  set('sun', orb.sun);
  set('many', orb.split);
  set('touch', ...orb.touch);
}

function describeWires({ locate }: OrbProgram, gl: WebGL2RenderingContext) {
  gl.uniformMatrix4fv(locate('M'), false, camera.matrix.toFloat32Array());
  gl.uniform2fv(locate('cord'), wireBuffers.curves);
  gl.uniform4fv(locate('power'), wireBuffers.light);
  gl.uniform2fv(locate('near'), wireBuffers.depths);
  gl.uniform4fv(locate('rect'), wireBuffers.plain);
}

/** What lies on the board, under the orb. */
function paintBoardLight(brush: Brush, { set }: OrbProgram, orb: Orb) {
  if (orb.hole[3] > FAINTEST) {
    brush.cover();
    brush.square(LAYER.hole);
  }
  brush.addLight();
  set('param', orb.dust);
  brush.points(LAYER.dust, viewport.quality < 1 ? 160 : 320);
  if (orb.wave[3] > FAINTEST) brush.square(LAYER.wave);
  if (orb.beam[3] > FAINTEST) brush.square(LAYER.beam);
  brush.ribbons(LAYER.plainWires, 48, WIRE_NAMES.length);
  const isAnyLit = wireBuffers.light.some(
    (value, index) => index % 4 === 1 && value > FAINTEST,
  );
  if (isAnyLit)
    brush.ribbons(LAYER.litWires, 48, WIRE_NAMES.length * LIGHT_STRANDS);
  if (orb.shade[3] > 0.01) {
    brush.cover();
    brush.square(LAYER.shade);
    brush.addLight();
  }
  if (orb.glow > FAINTEST) {
    set('param', orb.glow);
    brush.square(LAYER.glow);
  }
  if (orb.burst[3] > FAINTEST) brush.square(LAYER.burst);
}

/** The stars circle it, so half of them go behind. */
function paintStars(brush: Brush, { set }: OrbProgram, orb: Orb, side: -1 | 1) {
  const [strength, , gone] = orb.daze;
  if (strength <= FAINTEST || gone >= 1) return;
  brush.cover();
  set('param', side);
  brush.squares(LAYER.stars, 5);
  brush.addLight();
}

/** The dark inside, a few faint threads, then the beads. The further of two goes first. */
function paintBalls(brush: Brush, { set }: OrbProgram, orb: Orb) {
  const count = beadCount(orb.r) * (viewport.quality < 1 ? 0.7 : 1);
  const far = Math.sin(clock.elapsed * 0.8) > 0 ? -1 : 1;
  const { apart } = orb.form;
  set('count', count);
  for (const offset of apart > 0.001 ? [apart * far, -apart * far] : [0]) {
    set('param', offset);
    brush.cover();
    brush.square(LAYER.core);
    brush.addLight();
    brush.ribbons(LAYER.threads, 60, orb.r > 60 ? 9 : 5);
    brush.points(LAYER.beads, Math.ceil(count));
  }
}

function paintOrb(brush: Brush, program: OrbProgram, orb: Orb) {
  paintStars(brush, program, orb, -1);
  if (orb.split > 0) {
    brush.cover();
    brush.squares(LAYER.items, 200);
    brush.addLight();
  }
  // While it is two hundred, there is no one orb to draw.
  if (orb.r < 1.5) return;
  paintBalls(brush, program, orb);
  paintStars(brush, program, orb, 1);
  program.set('param', orb.form.detail);
  const { from, to } = orb.form;
  const hasRing = (form: number) =>
    form === FORM.waiting || form === FORM.attempts;
  if (hasRing(from) || hasRing(to)) brush.ribbons(LAYER.ring, 96, 4);
}

/** A picture nobody sees, for getting the graphics card ready. */
function createRehearsalTarget(gl: WebGL2RenderingContext) {
  const texture = gl.createTexture();
  const framebuffer = gl.createFramebuffer();
  gl.bindTexture(gl.TEXTURE_2D, texture);
  gl.texStorage2D(gl.TEXTURE_2D, 1, gl.RGBA8, 16, 16);
  gl.bindFramebuffer(gl.FRAMEBUFFER, framebuffer);
  gl.framebufferTexture2D(
    gl.FRAMEBUFFER,
    gl.COLOR_ATTACHMENT0,
    gl.TEXTURE_2D,
    texture,
    0,
  );
  return framebuffer;
}

function createPainter(canvas: HTMLCanvasElement) {
  const gl = canvas.getContext('webgl2', {
    alpha: true,
    premultipliedAlpha: true,
    antialias: true,
    depth: false,
    powerPreference: 'high-performance',
  });
  if (!gl) throw new Error('WebGL 2 is unavailable.');
  const program = createProgram(gl);
  gl.bindVertexArray(gl.createVertexArray());
  gl.enable(gl.BLEND);
  const brush = createBrush(gl, program);
  brush.addLight();
  let rehearsalTarget: WebGLFramebuffer | undefined;

  const draw = (orb: Orb, target: WebGLFramebuffer | null) => {
    const width = Math.round(viewport.width * viewport.pixelRatio);
    const height = Math.round(viewport.height * viewport.pixelRatio);
    if (canvas.width !== width || canvas.height !== height) {
      canvas.width = width;
      canvas.height = height;
    }
    gl.bindFramebuffer(gl.FRAMEBUFFER, target);
    gl.viewport(0, 0, width, height);
    gl.clearColor(0, 0, 0, 0);
    gl.clear(gl.COLOR_BUFFER_BIT);
    describeOrb(program, gl, orb);
    describeWires(program, gl);
    paintBoardLight(brush, program, orb);
    paintOrb(brush, program, orb);
  };

  return {
    paint(orb: Orb) {
      draw(orb, null);
    },
    /** Draws it out of sight. */
    rehearse(orb: Orb) {
      rehearsalTarget ??= createRehearsalTarget(gl);
      draw(orb, rehearsalTarget);
    },
  };
}

function startPainter() {
  try {
    return createPainter(find('#field', HTMLCanvasElement, stage));
  } catch (error) {
    // The page draws a simpler orb and the wires itself.
    console.warn(error);
    stage.classList.add('flat');
    return null;
  }
}

/** Draws the orb, its light and the wires. Null where the browser has no WebGL 2. */
export const painter = startPainter();
