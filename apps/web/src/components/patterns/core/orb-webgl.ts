import { resizeCanvas } from '@/lib/canvas-scene';
import {
  orbInkGrain,
  type OrbAppearance,
  type OrbLayout,
  type OrbPainter,
  type OrbParticle,
} from './orb-model';
import { orbFragmentShader, orbVertexShader } from './orb-shaders';

const QUAD_CORNERS = [-1, -1, 1, -1, -1, 1, 1, 1] as const;
const FLOATS_PER_PARTICLE = 7;
const PARTICLE_OFFSET = QUAD_CORNERS.length * Float32Array.BYTES_PER_ELEMENT;

export function createWebGlOrb(
  canvas: HTMLCanvasElement,
  gl: WebGL2RenderingContext,
): WebGlOrb | undefined {
  const program = linkProgram(gl);
  if (!program) return undefined;
  // WebGL can return null when the context is lost during setup.
  const buffer = gl.createBuffer() as WebGLBuffer | null;
  if (!buffer) {
    gl.deleteProgram(program);
    return undefined;
  }
  return new WebGlOrb(canvas, gl, program, buffer);
}

class WebGlOrb implements OrbPainter {
  readonly #uniforms;
  #layout?: OrbLayout;
  #appearance?: OrbAppearance;
  #count = 0;

  constructor(
    private readonly canvas: HTMLCanvasElement,
    private readonly gl: WebGL2RenderingContext,
    private readonly program: WebGLProgram,
    private readonly buffer: WebGLBuffer,
  ) {
    this.#uniforms = {
      layout: gl.getUniformLocation(program, 'u_layout'),
      backingSize: gl.getUniformLocation(program, 'u_backingSize'),
      grain: gl.getUniformLocation(program, 'u_grain'),
      motion: gl.getUniformLocation(program, 'u_motion'),
      frame: gl.getUniformLocation(program, 'u_frame'),
      palette: gl.getUniformLocation(program, 'u_palette[0]'),
      ink: gl.getUniformLocation(program, 'u_ink'),
    };

    gl.useProgram(program);
    gl.clearColor(0, 0, 0, 0);
    gl.enable(gl.BLEND);
    gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
    const stride = FLOATS_PER_PARTICLE * Float32Array.BYTES_PER_ELEMENT;
    gl.vertexAttribPointer(0, 4, gl.FLOAT, false, stride, PARTICLE_OFFSET);
    gl.vertexAttribPointer(
      1,
      3,
      gl.FLOAT,
      false,
      stride,
      PARTICLE_OFFSET + 4 * Float32Array.BYTES_PER_ELEMENT,
    );
    gl.enableVertexAttribArray(0);
    gl.enableVertexAttribArray(1);
    gl.vertexAttribDivisor(0, 1);
    gl.vertexAttribDivisor(1, 1);
    gl.vertexAttribPointer(2, 2, gl.FLOAT, false, 0, 0);
    gl.enableVertexAttribArray(2);
  }

  resize(layout: OrbLayout): void {
    const { width, height, half, radius, pixelRatio } = layout;
    const { canvas, gl } = this;
    this.#layout = layout;
    resizeCanvas(canvas, width, height, pixelRatio);
    gl.viewport(0, 0, canvas.width, canvas.height);
    gl.uniform4f(this.#uniforms.layout, width, height, half, radius);
    gl.uniform2f(
      this.#uniforms.backingSize,
      canvas.width / pixelRatio,
      canvas.height / pixelRatio,
    );
    this.#setGrain();
  }

  setParticles(particles: readonly OrbParticle[]): void {
    // The first instance is the halo; each subsequent instance is a seed.
    const packed = new Float32Array(
      QUAD_CORNERS.length + (particles.length + 1) * FLOATS_PER_PARTICLE,
    );
    packed.set(QUAD_CORNERS);
    particles.forEach(
      ({ x, y, z, seed, swatch, scatterX, scatterY }, index) => {
        packed.set(
          [x, y, z, seed, swatch, scatterX, scatterY],
          QUAD_CORNERS.length + (index + 1) * FLOATS_PER_PARTICLE,
        );
      },
    );
    this.gl.bindBuffer(this.gl.ARRAY_BUFFER, this.buffer);
    this.gl.bufferData(this.gl.ARRAY_BUFFER, packed, this.gl.STATIC_DRAW);
    this.#count = particles.length + 1;
  }

  setAppearance(appearance: OrbAppearance): void {
    const { gl } = this;
    const { motion, palette, ink } = appearance;
    this.#appearance = appearance;
    gl.uniform4f(
      this.#uniforms.motion,
      motion.speed,
      motion.amplitude,
      Number(motion.loosen),
      motion.glow,
    );
    gl.uniform3fv(
      this.#uniforms.palette,
      palette.flat().map((channel) => channel / 255),
    );
    gl.uniform1i(this.#uniforms.ink, Number(ink));
    gl.blendFunc(gl.ONE, ink ? gl.ONE_MINUS_SRC_ALPHA : gl.ONE);
    this.#setGrain();
  }

  render(time: number, energy: number, assembly: number, spread: number): void {
    if (!this.#layout || this.#layout.half <= 0) return;
    const { gl } = this;
    gl.uniform4f(this.#uniforms.frame, time, energy, assembly, spread);
    gl.clear(gl.COLOR_BUFFER_BIT);
    gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, this.#count);
  }

  dispose(): void {
    const { gl } = this;
    gl.useProgram(null);
    gl.disableVertexAttribArray(0);
    gl.disableVertexAttribArray(1);
    gl.disableVertexAttribArray(2);
    gl.deleteProgram(this.program);
    gl.deleteBuffer(this.buffer);
  }

  #setGrain(): void {
    if (!this.#layout || !this.#appearance) return;
    const { scale, strength } = orbInkGrain(this.#appearance, this.#layout);
    this.gl.uniform3f(
      this.#uniforms.grain,
      this.#layout.baseSize,
      scale,
      strength,
    );
  }
}

function linkProgram(gl: WebGL2RenderingContext): WebGLProgram | undefined {
  const vertex = compileShader(gl, gl.VERTEX_SHADER, orbVertexShader);
  if (!vertex) return undefined;
  const fragment = compileShader(gl, gl.FRAGMENT_SHADER, orbFragmentShader);
  const program = fragment ? gl.createProgram() : null;
  if (fragment && program) {
    gl.attachShader(program, vertex);
    gl.attachShader(program, fragment);
    gl.linkProgram(program);
  }
  gl.deleteShader(vertex);
  if (fragment) gl.deleteShader(fragment);
  if (!program) return undefined;
  if (gl.getProgramParameter(program, gl.LINK_STATUS) === true) return program;
  gl.deleteProgram(program);
  return undefined;
}

function compileShader(
  gl: WebGL2RenderingContext,
  stage: GLenum,
  source: string,
): WebGLShader | undefined {
  const shader = gl.createShader(stage);
  if (!shader) return undefined;
  gl.shaderSource(shader, source);
  gl.compileShader(shader);
  if (gl.getShaderParameter(shader, gl.COMPILE_STATUS) === true) return shader;
  gl.deleteShader(shader);
  return undefined;
}
