export function segmentDistanceSquared(x, y, a, b) {
  const dx = b[0] - a[0];
  const dy = b[1] - a[1];
  const length = dx * dx + dy * dy;
  const t = length ? Math.max(0, Math.min(1, ((x - a[0]) * dx + (y - a[1]) * dy) / length)) : 0;
  return (x - a[0] - t * dx) ** 2 + (y - a[1] - t * dy) ** 2;
}

export function simplifyPath(points, tolerance) {
  if (points.length < 3 || !tolerance) return points;
  const keep = new Uint8Array(points.length);
  const last = points.length - 1;
  const intervals = [[0, last]];
  keep[0] = keep[last] = 1;
  while (intervals.length) {
    const [first, end] = intervals.pop();
    let farthest = first;
    let distance = tolerance ** 2;
    for (let i = first + 1; i < end; i++) {
      const candidate = segmentDistanceSquared(...points[i], points[first], points[end]);
      if (candidate > distance) {
        distance = candidate;
        farthest = i;
      }
    }
    if (farthest === first) continue;
    keep[farthest] = 1;
    intervals.push([first, farthest], [farthest, end]);
  }
  const simplified = points.filter((_, index) => keep[index]);
  const closed = points[0][0] === points[last][0] && points[0][1] === points[last][1];
  return closed && simplified.length < 4 ? points : simplified;
}
