import { segmentDistanceSquared } from '../geometry/distance.js';

export function assignTiles(patch, segmentation, contours, width, height, settings) {
  const cellSize = 16;
  const buckets = new Map();
  const cell = value => Math.floor(value / cellSize);
  const columns = Math.ceil(width / cellSize) + 2;
  const bucket = (x, y) => (y + 1) * columns + x + 1;
  if (settings.edges) {
    for (const { component, points } of contours) {
      for (let i = 1; i < points.length; i++) {
        const a = points[i - 1], b = points[i];
        for (let y = cell(Math.min(a[1], b[1])); y <= cell(Math.max(a[1], b[1])); y++) {
          for (let x = cell(Math.min(a[0], b[0])); x <= cell(Math.max(a[0], b[0])); x++) {
            const key = bucket(x, y);
            if (!buckets.has(key)) buckets.set(key, []);
            buckets.get(key).push({ a, b, component });
          }
        }
      }
    }
  }

  const tiles = [];
  for (const tile of patch) {
    const { x, y, edge } = tile;
    if (x < 0 || x >= width || y < 0 || y >= height) continue;
    const region = segmentation.labels[Math.floor(y) * width + Math.floor(x)];
    const distance = settings.thickness + edge * settings.tolerance;
    let closest = distance ** 2;
    let component = 0;
    if (settings.edges) {
      for (let row = Math.max(0, cell(y - distance)); row <= cell(Math.min(height - 1, y + distance)); row++) {
        for (let column = Math.max(0, cell(x - distance)); column <= cell(Math.min(width - 1, x + distance)); column++) {
          for (const { a, b, component: candidate } of buckets.get(bucket(column, row)) ?? []) {
            const squared = segmentDistanceSquared(x, y, a, b);
            if (squared <= closest) {
              closest = squared;
              component = candidate;
            }
          }
        }
      }
    }
    if (!component && !(region && settings.interiors)) continue;
    if (tiles.length === settings.maxTiles) return { tiles: [], exceeded: true };
    tiles.push({ type: tile.type, vertices: tile.vertices, group: region ? 'R' + region : 'E' + component, edge: Boolean(component) });
  }
  return { tiles, exceeded: false };
}
