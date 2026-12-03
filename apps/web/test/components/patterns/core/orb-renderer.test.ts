import { afterEach, describe, expect, it, vi } from 'vitest';
import type { CoreOrbState } from '@/components/patterns/core/orb-model';
import { OrbRenderer } from '@/components/patterns/core/orb-renderer';

const colours = {
  '--core-live': '#0066ff',
  '--core-glint': '#99ffff',
  '--core-accent': '#cc99ff',
  '--core-waiting': '#6633cc',
  '--core-failed': '#cc3333',
  '--core-failed-glint': '#ff9999',
  '--core-succeeded': '#999999',
};

const blue = [0, 0.4, 1];
const coolGlint = [0.6, 1, 1];
const lavender = [0.8, 0.6, 1];
const violet = [0.4, 0.2, 0.8];
const red = [0.8, 0.2, 0.2];
const lightRed = [1, 0.6, 0.6];
const neutral = [0.6, 0.6, 0.6];

const looks = [
  ['live', [1, 1, 0, 1], [...blue, ...coolGlint, ...lavender]],
  ['idle', [0.6, 0.4, 0, 1.32], [...blue, ...coolGlint, ...lavender]],
  ['waiting', [0.45, 0.55, 0, 1.3], [...violet, ...coolGlint, ...lavender]],
  ['failed', [0.35, 0.7, 1, 1.55], [...red, ...lightRed, ...lavender]],
  ['succeeded', [0.5, 0.45, 0, 1.25], [...neutral, ...coolGlint, ...blue]],
] as const;

afterEach(() => {
  vi.restoreAllMocks();
  for (const name of [...Object.keys(colours), '--canvas-composite']) {
    document.documentElement.style.removeProperty(name);
  }
});

describe('Core drawing surfaces', () => {
  it('paints on Canvas 2D when WebGL2 is unavailable', () => {
    const { renderer, visible, primary, canvas2D } = mountOrb({ webGl: false });
    renderer.render(3);

    expect(visible()).toBe(primary);
    expect(primary.width).toBe(340);
    expect(canvas2D.drawImage).toHaveBeenCalled();
    renderer.dispose();
  });

  it('paints on the fallback canvas when a WebGL program cannot link', () => {
    const { renderer, visible, fallback, canvas2D } = mountOrb({
      links: false,
    });
    renderer.render(3);

    expect(visible()).toBe(fallback);
    expect(fallback.width).toBe(340);
    expect(canvas2D.drawImage).toHaveBeenCalled();
    renderer.dispose();
  });

  it('redraws the same moment after a context loss and again when it returns', () => {
    const { renderer, visible, primary, fallback, webGl, canvas2D } =
      mountOrb();
    renderer.render(7);
    const original = webGl.frames.at(-1);
    const lost = new Event('webglcontextlost', { cancelable: true });
    primary.dispatchEvent(lost);

    expect(lost.defaultPrevented).toBe(true);
    expect(visible()).toBe(fallback);
    expect(canvas2D.drawImage).toHaveBeenCalled();

    primary.dispatchEvent(new Event('webglcontextrestored'));
    expect(visible()).toBe(primary);
    expect(webGl.frames).toEqual([original, original]);
    renderer.dispose();
  });

  it.each(looks)(
    'draws the %s state with its motion and palette',
    (state, motion, palette) => {
      for (const [token, colour] of Object.entries(colours)) {
        document.documentElement.style.setProperty(token, colour);
      }
      document.documentElement.style.setProperty(
        '--canvas-composite',
        'source-over',
      );
      const { renderer, primary, visible, webGl } = mountOrb({ state });
      renderer.setEnergy(2);
      renderer.assemble(2);
      renderer.render(2.75);

      expect(visible()).toBe(primary);
      expect(webGl.frames).toEqual([
        {
          u_motion: motion,
          'u_palette[0]': palette,
          u_frame: [2.75, 1.6, 0.875, 10.625],
          u_ink: 1,
          u_layout: [170, 170, 85, expect.closeTo(61.2)],
          u_backingSize: [170, 170],
          u_grain: [expect.closeTo(1.8), 0.6, 1],
        },
      ]);
      renderer.dispose();
    },
  );
});

function mountOrb({
  state = 'live',
  webGl = true,
  links = true,
}: { state?: CoreOrbState; webGl?: boolean; links?: boolean } = {}) {
  const primary = document.createElement('canvas');
  const fallback = document.createElement('canvas');
  const drawingCanvas = webGl ? fallback : primary;
  const canvas2D = {
    canvas: drawingCanvas,
    setTransform: vi.fn(),
    clearRect: vi.fn(),
    drawImage: vi.fn(),
  };
  const gl = recordWebGl(links);
  vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockImplementation(
    function (this: HTMLCanvasElement, type: string) {
      if (this === primary && type === 'webgl2' && webGl) return gl.context;
      if (this === drawingCanvas && type === '2d') {
        // jsdom has no native canvas. Only the drawing methods used here matter.
        return canvas2D as unknown as CanvasRenderingContext2D;
      }
      return null;
    },
  );
  let shown: HTMLCanvasElement | undefined;
  const renderer = new OrbRenderer(state, primary, fallback, (surface) => {
    shown = surface === 'primary' ? primary : fallback;
  });
  renderer.resize(170, 170, 2);
  return {
    renderer,
    primary,
    fallback,
    visible: () => shown,
    webGl: gl,
    canvas2D,
  };
}

function recordWebGl(links: boolean) {
  type Uniforms = Record<string, number | readonly number[]>;
  const frames: Uniforms[] = [];
  const uniforms: Uniforms = {};
  const noop = () => undefined;
  const context = {
    createShader: () => ({}),
    shaderSource: noop,
    compileShader: noop,
    getShaderParameter: () => true,
    createProgram: () => ({}),
    attachShader: noop,
    linkProgram: noop,
    deleteShader: noop,
    getProgramParameter: () => links,
    deleteProgram: noop,
    createBuffer: () => ({}),
    deleteBuffer: noop,
    getUniformLocation: (_program: unknown, name: string) => name,
    useProgram: noop,
    clearColor: noop,
    enable: noop,
    bindBuffer: noop,
    vertexAttribPointer: noop,
    enableVertexAttribArray: noop,
    disableVertexAttribArray: noop,
    vertexAttribDivisor: noop,
    viewport: noop,
    blendFunc: noop,
    bufferData: noop,
    uniform1i: (name: string, value: number) => {
      uniforms[name] = value;
    },
    uniform2f: (name: string, ...values: number[]) => {
      uniforms[name] = values;
    },
    uniform3f: (name: string, ...values: number[]) => {
      uniforms[name] = values;
    },
    uniform4f: (name: string, ...values: number[]) => {
      uniforms[name] = values;
    },
    uniform3fv: (name: string, values: number[]) => {
      uniforms[name] = values;
    },
    clear: noop,
    drawArraysInstanced: () => {
      frames.push({ ...uniforms });
    },
  } as unknown as WebGL2RenderingContext;
  return { context, frames };
}
