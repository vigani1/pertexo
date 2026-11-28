import {
  CAMERA_DISTANCE,
  EDGE_FADE_START,
  HALO_INNER_RADIUS,
  SPRITE_STOPS,
} from './orb-model';

export const orbVertexShader = `#version 300 es
precision highp float;

layout(location = 0) in vec4 a_particle;
layout(location = 1) in vec3 a_swatchAndScatter;
layout(location = 2) in vec2 a_corner;

uniform vec4 u_layout; // width, height, half of the short side, sphere radius
uniform vec2 u_backingSize; // drawing buffer in CSS pixels
uniform vec3 u_grain; // base size, bead scale, strength
uniform vec4 u_motion; // speed, amplitude, loosen, glow
uniform vec4 u_frame; // time, energy, assembly progress, scatter spread
uniform vec3 u_palette[3];
uniform bool u_ink;

out vec2 v_corner;
flat out vec4 v_ink;
flat out int v_halo;

void main() {
  // Quads retain fractional centres and can cover the full halo at any DPR.
  vec2 corner = a_corner;
  v_corner = corner;
  vec2 centre = u_layout.xy * 0.5;
  float halfSide = u_layout.z;
  float radius = u_layout.w;
  v_halo = gl_InstanceID == 0 ? 1 : 0;
  if (v_halo == 1) {
    v_ink = vec4(u_palette[1], u_frame.z);
    if (!u_ink) {
      gl_Position = vec4(2.0, 2.0, 0.0, 1.0);
      return;
    }
    centre += corner * halfSide;
  } else {
    vec3 point = a_particle.xyz;
    float seed = a_particle.w;
    float t = u_frame.x * u_motion.x;
    float amplitude = u_motion.y * u_frame.y;
    float wave =
      sin(point.x * 2.0 + t * 1.5) * cos(point.y * 2.0 + t * 1.2) * 0.15 +
      sin(point.z * 3.0 - t * 2.0) * 0.1 +
      sin(length(point.xy) * 4.0 + t) * 0.05;
    float breathe = 0.95 + sin(t * 0.5) * 0.05 * amplitude;
    float scale = (1.0 + wave * amplitude) * breathe;
    if (u_motion.z > 0.5 && seed > 0.8)
      scale += (sin(t * 1.3 + seed * 40.0) * 0.5 + 0.5) * 0.45;

    vec3 p = point * scale;
    float cosY = cos(t * 0.1);
    float sinY = sin(t * 0.1);
    float cosX = cos(t * 0.05);
    float sinX = sin(t * 0.05);
    float rotatedX = p.x * cosY + p.z * sinY;
    float rotatedZ = -p.x * sinY + p.z * cosY;
    float projectedY = p.y * cosX - rotatedZ * sinX;
    float depth = p.y * sinX + rotatedZ * cosX;
    float perspective = ${String(CAMERA_DISTANCE)} / (${String(CAMERA_DISTANCE)} - depth * 0.9);
    vec2 offset = vec2(rotatedX, projectedY) * radius * perspective +
                  a_swatchAndScatter.yz * u_frame.w;
    float reach = length(offset) / halfSide;
    float edge = clamp((1.0 - reach) / (1.0 - ${String(EDGE_FADE_START)}), 0.0, 1.0);

    float alpha = max(0.06, 0.35 + 0.55 * sin(t * 2.0 + seed * 10.0));
    alpha *= (0.35 + 0.65 * ((depth + 1.0) / 2.0)) * u_motion.w;
    alpha *= (0.25 + 0.75 * u_frame.z) * edge * u_grain.z;
    v_ink = vec4(u_palette[int(a_swatchAndScatter.x)], clamp(alpha, 0.0, 1.0));
    float size = u_grain.x * u_grain.y * (1.0 + seed * 1.2) * perspective;
    centre += offset + corner * size;
  }
  gl_Position = vec4(centre / u_backingSize * vec2(2.0, -2.0) + vec2(-1.0, 1.0), 0.0, 1.0);
}
`;

export const orbFragmentShader = `#version 300 es
precision highp float;

in vec2 v_corner;
flat in vec4 v_ink;
flat in int v_halo;
uniform bool u_ink;
uniform vec4 u_layout;
out vec4 colour;

${gradient('light', SPRITE_STOPS.light)}
${gradient('ink', SPRITE_STOPS.ink)}
${gradient('halo', SPRITE_STOPS.halo)}

void main() {
  float distance = length(v_corner);
  if (distance >= 1.0 || v_ink.a <= 0.0) discard;
  float opacity;
  if (v_halo == 1) {
    float inner = ${String(HALO_INNER_RADIUS)} * u_layout.w / u_layout.z;
    opacity = halo(max(0.0, (distance - inner) / (1.0 - inner)));
  } else {
    opacity = u_ink ? ink(distance) : light(distance);
  }
  float alpha = opacity * v_ink.a;
  colour = vec4(v_ink.rgb * alpha, alpha);
}
`;

function gradient(
  name: string,
  stops: readonly (readonly [number, number])[],
): string {
  const format = (value: number) => value.toFixed(2);
  const segments = stops.slice(1).map(([end, opacity], index) => {
    const [start, previous] = stops[index] ?? [0, 0];
    return `if (d < ${format(end)}) return mix(${format(previous)}, ${format(opacity)}, (d - ${format(start)}) / (${format(end)} - ${format(start)}));`;
  });
  return `float ${name}(float d) { ${segments.join('\n')} return 0.0; }`;
}
