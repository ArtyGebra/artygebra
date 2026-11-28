import { geometryLimits } from '../../config/processing.js';

export const PHI = (1 + Math.sqrt(5)) / 2;
const split = (a, b) => a.map((coordinate, axis) => coordinate + (b[axis] - coordinate) / PHI);
const key = point => point.map(value => Math.round(value / geometryLimits.epsilon)).join(',');

export function* generatePatch(width, height, depth, scale) {
  const center = [width / 2, height / 2];
  const radius = Math.max(
    Math.hypot(width, height) * geometryLimits.seedMargin,
    Math.max(width, height) * geometryLimits.targetEdgeRatio * scale * PHI ** depth,
  );
  const edge = radius / PHI ** depth;
  // Include potential mirror halves even if their own bounds miss the image.
  const padding = 2 * edge;
  const ring = Array.from({ length: 10 }, (_, index) => {
    const angle = (2 * index - 1) * Math.PI / 10;
    return [center[0] + radius * Math.cos(angle), center[1] + radius * Math.sin(angle)];
  });
  const seams = new Map();
  const seen = new Set();

  function* visit(type, a, b, c, remaining) {
    if ([a, b, c].every(p => p[0] < -padding) || [a, b, c].every(p => p[1] < -padding) ||
        [a, b, c].every(p => p[0] > width + padding) || [a, b, c].every(p => p[1] > height + padding)) return;
    if (remaining) {
      if (type === 0) {
        const p = split(a, b);
        yield* visit(0, c, p, b, remaining - 1);
        yield* visit(1, p, c, a, remaining - 1);
      } else {
        const q = split(b, a);
        const r = split(b, c);
        yield* visit(1, r, c, a, remaining - 1);
        yield* visit(1, q, r, b, remaining - 1);
        yield* visit(0, r, q, a, remaining - 1);
      }
      return;
    }
    // The equal-length sides meet at A. B–C is the mirror seam.
    const seam = type + ':' + [key(b), key(c)].sort().join('|');
    const match = seams.get(seam);
    if (!match) {
      seams.set(seam, a);
      return;
    }
    seams.delete(seam);
    if (seen.has(seam) || key(a) === key(match)) return;
    seen.add(seam);
    const x = (b[0] + c[0]) / 2;
    const y = (b[1] + c[1]) / 2;
    if (x < -edge || x > width + edge || y < -edge || y > height + edge) return;
    yield { type, vertices: [a, b, match, c], x, y, edge };
  }
  for (let i = 0; i < 10; i++) {
    const pair = [ring[i], ring[(i + 1) % 10]];
    if (i % 2 === 0) pair.reverse();
    yield* visit(0, center, ...pair, depth);
  }
}
