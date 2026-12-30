import fragmentShader from './orb.frag?raw';
import vertexShader from './orb.vert?raw';

function addShader(
  gl: WebGL2RenderingContext,
  program: WebGLProgram,
  type: GLenum,
  source: string,
) {
  const shader = gl.createShader(type);
  if (!shader) throw new Error('The browser gave up its WebGL context.');
  gl.shaderSource(shader, `#version 300 es\n${source}`);
  gl.compileShader(shader);
  if (gl.getShaderParameter(shader, gl.COMPILE_STATUS) !== true)
    throw new Error(gl.getShaderInfoLog(shader) ?? 'A shader did not compile.');
  gl.attachShader(program, shader);
}

function listUniforms(gl: WebGL2RenderingContext, program: WebGLProgram) {
  const uniforms = new Map<string, WebGLUniformLocation | null>();
  const count = Number(gl.getProgramParameter(program, gl.ACTIVE_UNIFORMS));
  for (let index = 0; index < count; index++) {
    const name = gl.getActiveUniform(program, index)?.name;
    if (name !== undefined)
      uniforms.set(
        name.replace('[0]', ''),
        gl.getUniformLocation(program, name),
      );
  }
  return uniforms;
}

/** Builds the one program that draws everything, and finds what it can be told. */
export function createProgram(gl: WebGL2RenderingContext) {
  const program = gl.createProgram();
  addShader(gl, program, gl.VERTEX_SHADER, vertexShader);
  addShader(gl, program, gl.FRAGMENT_SHADER, fragmentShader);
  gl.linkProgram(program);
  if (gl.getProgramParameter(program, gl.LINK_STATUS) !== true)
    throw new Error(
      gl.getProgramInfoLog(program) ?? 'The program did not link.',
    );
  gl.useProgram(program);
  const uniforms = listUniforms(gl, program);
  const locate = (name: string) => uniforms.get(name) ?? null;

  /** Sets a number, or a vector of up to four. */
  function set(name: string, ...values: readonly number[]) {
    const location = locate(name);
    if (!location) return;
    const [x = 0, y = 0, z = 0, w = 0] = values;
    if (values.length === 1) gl.uniform1f(location, x);
    else if (values.length === 2) gl.uniform2f(location, x, y);
    else if (values.length === 3) gl.uniform3f(location, x, y, z);
    else gl.uniform4f(location, x, y, z, w);
  }
  return { locate, set };
}

export type OrbProgram = ReturnType<typeof createProgram>;
