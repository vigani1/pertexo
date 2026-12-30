const TAU = Math.PI * 2;
const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)),
  mix = (a, b, k) => a + (b - a) * k,
  mixVector = (a, b, k) => a.map((v, index) => mix(v, b[index], k));
const ease = (a, b, t) => {
  const u = clamp((t - a) / (b - a));
  return u * u * (3 - 2 * u);
};
// a smooth curve through the keys that never overshoots one
function interpolateKeys(keys, field, time) {
  let index = keys.findIndex((key) => key.time > time);
  if (index < 0) return keys.at(-1)[field];
  if (index === 0) return keys[0][field];
  index--;
  const slope = (keyIndex) =>
      keyIndex < 0 || keyIndex >= keys.length - 1
        ? 0
        : (keys[keyIndex + 1][field] - keys[keyIndex][field]) /
          (keys[keyIndex + 1].time - keys[keyIndex].time),
    tangent = (keyIndex) => {
      const a = slope(keyIndex - 1),
        b = slope(keyIndex);
      return a * b <= 0 ? 0 : (2 * a * b) / (a + b);
    },
    duration = keys[index + 1].time - keys[index].time,
    u = (time - keys[index].time) / duration,
    u2 = u * u,
    u3 = u2 * u;
  return (
    (2 * u3 - 3 * u2 + 1) * keys[index][field] +
    (u3 - 2 * u2 + u) * duration * tangent(index) +
    (3 * u2 - 2 * u3) * keys[index + 1][field] +
    (u3 - u2) * duration * tangent(index + 1)
  );
}

export { TAU, clamp, ease, interpolateKeys, mix, mixVector };
