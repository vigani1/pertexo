import {
  CURVE_POINTS,
  PLAIN_WIRES,
  WIRE_DEPTH,
  WIRE_LIGHT,
} from '../board/connections.js';
import { camera } from '../camera/view.js';
import { measureStage, viewport } from '../camera/viewport.js';
import { clock } from '../clock.js';
import { byId, stage } from '../elements.js';
import { mix } from '../interpolation.js';
import fragmentShader from '../orb.frag?raw';
import vertexShader from '../orb.vert?raw';

const canvas = byId('field');
let webgl = null;
const uniforms = {};
let warmFramebuffer = null;
function bootWebGL() {
  webgl = canvas.getContext('webgl2', {
    alpha: true,
    premultipliedAlpha: true,
    antialias: true,
    depth: false,
    powerPreference: 'high-performance',
  });
  if (!webgl) throw Error('WebGL2 unavailable');
  const program = webgl.createProgram();
  for (const [shaderType, source] of [
    [webgl.VERTEX_SHADER, vertexShader],
    [webgl.FRAGMENT_SHADER, fragmentShader],
  ]) {
    const shader = webgl.createShader(shaderType);
    webgl.shaderSource(shader, '#version 300 es\n' + source);
    webgl.compileShader(shader);
    if (!webgl.getShaderParameter(shader, webgl.COMPILE_STATUS))
      throw Error(webgl.getShaderInfoLog(shader));
    webgl.attachShader(program, shader);
  }
  webgl.linkProgram(program);
  if (!webgl.getProgramParameter(program, webgl.LINK_STATUS))
    throw Error(webgl.getProgramInfoLog(program));
  webgl.useProgram(program);
  for (
    let i = 0, n = webgl.getProgramParameter(program, webgl.ACTIVE_UNIFORMS);
    i < n;
    i++
  ) {
    const uniformName = webgl.getActiveUniform(program, i).name;
    uniforms[uniformName.replace('[0]', '')] = webgl.getUniformLocation(
      program,
      uniformName,
    );
  }
  webgl.bindVertexArray(webgl.createVertexArray());
  webgl.enable(webgl.BLEND);
  webgl.blendFunc(webgl.ONE, webgl.ONE);
}
function initializeGraphics() {
  measureStage();
  try {
    bootWebGL();
  } catch (e) {
    console.warn(e.message);
    webgl = null;
    stage.classList.add('flat');
  }
}
function createWarmFramebuffer() {
  if (!warmFramebuffer) {
    const x = webgl.createTexture();
    warmFramebuffer = webgl.createFramebuffer();
    webgl.bindTexture(webgl.TEXTURE_2D, x);
    webgl.texStorage2D(webgl.TEXTURE_2D, 1, webgl.RGBA8, 16, 16);
    webgl.bindFramebuffer(webgl.FRAMEBUFFER, warmFramebuffer);
    webgl.framebufferTexture2D(
      webgl.FRAMEBUFFER,
      webgl.COLOR_ATTACHMENT0,
      webgl.TEXTURE_2D,
      x,
      0,
    );
  }
}
// how many beads the app gives a Core of this size, without its steps
function beadCount(r) {
  const source = (r * 2) / 0.72;
  return source < 48
    ? 190
    : source < 140
      ? mix(190, 640, (source - 48) / 92)
      : Math.min(
          11000,
          source < 180
            ? mix(640, 1400, (source - 140) / 40)
            : 1400 * (source / 180) ** 1.6,
        );
}
function paintOrb(orb, hidden = false) {
  const pixelWidth = Math.round(viewport.width * viewport.pixelRatio),
    pixelHeight = Math.round(viewport.height * viewport.pixelRatio);
  if (canvas.width !== pixelWidth || canvas.height !== pixelHeight) {
    canvas.width = pixelWidth;
    canvas.height = pixelHeight;
  }
  webgl.bindFramebuffer(webgl.FRAMEBUFFER, hidden ? warmFramebuffer : null);
  webgl.viewport(0, 0, pixelWidth, pixelHeight);
  webgl.clearColor(0, 0, 0, 0);
  webgl.clear(webgl.COLOR_BUFFER_BIT);
  const writeUniform = (n, ...uniformName) =>
    uniforms[n] &&
    webgl['uniform' + uniformName.length + 'f'](uniforms[n], ...uniformName);
  writeUniform('res', viewport.width, viewport.height);
  writeUniform('ratio', viewport.pixelRatio);
  writeUniform('T', clock.elapsed);
  writeUniform('orb', orb.x, orb.y, orb.r, orb.light);
  webgl.uniform2i(uniforms.form, orb.from, orb.to);
  writeUniform('k', orb.k);
  writeUniform('gap', orb.gap);
  writeUniform('haze', orb.haze);
  writeUniform('zoom', camera.view.z);
  writeUniform('swell', Math.min(0.9, 0.22 * orb.energy));
  writeUniform('shine', orb.shine);
  writeUniform('loose', orb.loose);
  writeUniform('daze', ...orb.daze);
  writeUniform('c0', ...orb.c[0]);
  writeUniform('c1', ...orb.c[1]);
  writeUniform('c2', ...orb.c[2]);
  writeUniform('burst', ...orb.burst);
  writeUniform('shade', ...orb.shade);
  writeUniform('wave', ...orb.wave);
  writeUniform('beam', ...orb.beam);
  writeUniform('squash', ...orb.squash);
  writeUniform('roll', orb.roll);
  writeUniform('hole', ...orb.hole);
  writeUniform('sun', orb.sun);
  writeUniform('many', orb.many);
  writeUniform('touch', ...orb.touch);
  webgl.uniformMatrix4fv(uniforms.M, false, camera.matrix.toFloat32Array());
  webgl.uniform2fv(uniforms.cord, CURVE_POINTS);
  webgl.uniform4fv(uniforms.power, WIRE_LIGHT);
  webgl.uniform2fv(uniforms.near, WIRE_DEPTH);
  webgl.uniform4fv(uniforms.rect, PLAIN_WIRES);
  const add = () => webgl.blendFunc(webgl.ONE, webgl.ONE),
    over = () => webgl.blendFunc(webgl.ONE, webgl.ONE_MINUS_SRC_ALPHA),
    points = (layer, n) => {
      webgl.uniform1i(uniforms.L, layer);
      webgl.drawArrays(webgl.POINTS, 0, n);
    };
  const ribbons = (layer, n, count) => {
      webgl.uniform1i(uniforms.L, layer);
      webgl.drawArraysInstanced(webgl.TRIANGLE_STRIP, 0, n * 2 + 2, count);
    },
    quad = (layer) => {
      webgl.uniform1i(uniforms.L, layer);
      webgl.drawArrays(webgl.TRIANGLE_STRIP, 0, 4);
    };
  if (orb.hole[3] > 0.003) {
    over();
    quad(13);
  }
  add();
  writeUniform('param', orb.dust);
  points(9, viewport.quality < 1 ? 160 : 320);
  if (orb.wave[3] > 0.003) quad(11);
  if (orb.beam[3] > 0.003) quad(12);
  ribbons(8, 48, 10); // the plain connections
  if (WIRE_LIGHT.some((uniformName, i) => i % 4 === 1 && uniformName > 0.003))
    ribbons(4, 48, 30);
  if (orb.shade[3] > 0.01) {
    over();
    quad(7);
    add();
  }
  if (orb.glow > 0.003) {
    writeUniform('param', orb.glow);
    quad(2);
  }
  if (orb.burst[3] > 0.003) quad(5);
  const stars = (side) => {
    if (orb.daze[0] > 0.003 && orb.daze[2] < 1) {
      over();
      writeUniform('param', side);
      webgl.uniform1i(uniforms.L, 14);
      webgl.drawArraysInstanced(webgl.TRIANGLE_STRIP, 0, 4, 5);
      add();
    }
  };
  stars(-1);
  // the ball: its dark inside, a few faint threads, then the beads. The further of two goes first.
  if (orb.many) {
    over();
    webgl.uniform1i(uniforms.L, 15);
    webgl.drawArraysInstanced(webgl.TRIANGLE_STRIP, 0, 4, 200);
    add();
  }
  if (orb.r < 1.5) return; // it is all of those just now
  const n = beadCount(orb.r) * (viewport.quality < 1 ? 0.7 : 1),
    far = Math.sin(clock.elapsed * 0.8) > 0 ? -1 : 1;
  writeUniform('count', n);
  for (const p of orb.apart > 0.001
    ? [orb.apart * far, -orb.apart * far]
    : [0]) {
    writeUniform('param', p);
    over();
    quad(6);
    add();
    ribbons(10, 60, orb.r > 60 ? 9 : 5);
    points(0, Math.ceil(n));
  }
  stars(1);
  writeUniform('param', orb.param);
  if (orb.to === 1 || orb.to === 2 || orb.from === 1 || orb.from === 2)
    ribbons(3, 96, 4);
}

export { createWarmFramebuffer, initializeGraphics, paintOrb, webgl };
