import { simplifyPath } from '../geometry/distance.js';

const offsets = [[-1, -1], [0, -1], [1, -1], [1, 0], [1, 1], [0, 1], [-1, 1], [-1, 0]];

function neighbors(i, edges, width, height) {
  const x = i % width;
  const y = Math.floor(i / width);
  return offsets.flatMap(([dx, dy], direction) => {
    const index = i + dx + dy * width;
    if (x + dx < 0 || x + dx >= width || y + dy < 0 || y + dy >= height || !edges[index]) return [];
    if (dx && dy && (edges[i + dx] || edges[i + dy * width])) return [];
    return [[index, direction]];
  });
}

export function extractContours(edges, width, height, settings) {
  const components = new Int32Array(edges.length);
  const used = new Uint8Array(edges.length);
  const degree = new Uint8Array(edges.length);
  const contours = [];
  let component = 0;
  for (let i = 0; i < edges.length; i++) {
    if (!edges[i] || components[i]) continue;
    const pixels = [i];
    components[i] = ++component;
    for (let head = 0; head < pixels.length; head++) {
      const pixel = pixels[head];
      const adjacent = neighbors(pixel, edges, width, height);
      degree[pixel] = adjacent.length;
      for (const [next] of adjacent) {
        if (components[next]) continue;
        components[next] = component;
        pixels.push(next);
      }
    }
    if (settings.filter && pixels.length < settings.contourSize) {
      for (const pixel of pixels) edges[pixel] = components[pixel] = 0;
      continue;
    }

    function trace(start, next, direction) {
      const path = [start];
      let previous = start;
      while (true) {
        used[previous] |= 1 << direction;
        used[next] |= 1 << ((direction + 4) % 8);
        path.push(next);
        if (next === start || degree[next] !== 2) break;
        const remaining = neighbors(next, edges, width, height).find(([, d]) => !(used[next] & (1 << d)));
        if (!remaining) break;
        previous = next;
        [next, direction] = remaining;
      }
      const points = path.map(pixel => [pixel % width + 0.5, Math.floor(pixel / width) + 0.5]);
      contours.push({ component, closed: next === start, points: simplifyPath(points, settings.simplify) });
    }

    for (const endpoints of [true, false]) {
      for (const pixel of pixels) {
        if ((degree[pixel] !== 2) !== endpoints) continue;
        for (const [next, direction] of neighbors(pixel, edges, width, height)) {
          if (!(used[pixel] & (1 << direction))) trace(pixel, next, direction);
        }
      }
    }
  }
  return { contours, components };
}
