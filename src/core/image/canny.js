export function canny(gray, width, height, { sensitivity, low, high }) {
  const magnitude = new Float32Array(gray.length);
  const direction = new Uint8Array(gray.length);
  const offsets = [1, width + 1, width, width - 1];
  for (let y = 1; y < height - 1; y++) {
    for (let x = 1; x < width - 1; x++) {
      const i = y * width + x;
      const top = i - width;
      const bottom = i + width;
      const gx = gray[top + 1] - gray[top - 1] + 2 * (gray[i + 1] - gray[i - 1]) + gray[bottom + 1] - gray[bottom - 1];
      const gy = gray[bottom - 1] - gray[top - 1] + 2 * (gray[bottom] - gray[top]) + gray[bottom + 1] - gray[top + 1];
      magnitude[i] = Math.hypot(gx, gy) * sensitivity / 4;
      direction[i] = (Math.round(Math.atan2(gy, gx) * 4 / Math.PI) + 4) % 4;
    }
  }
  const edges = new Uint8Array(gray.length);
  const queue = new Int32Array(gray.length);
  let tail = 0;
  for (let i = width; i < gray.length - width; i++) {
    const value = magnitude[i];
    const offset = offsets[direction[i]];
    if (value < low || value === 0 || value < magnitude[i - offset] || value <= magnitude[i + offset]) continue;
    if (value >= high) {
      edges[i] = 2;
      queue[tail++] = i;
    } else edges[i] = 1;
  }
  for (let head = 0; head < tail; head++) {
    const i = queue[head];
    for (let dy = -1; dy <= 1; dy++) {
      for (let dx = -1; dx <= 1; dx++) {
        const neighbor = i + dy * width + dx;
        if (edges[neighbor] !== 1) continue;
        edges[neighbor] = 2;
        queue[tail++] = neighbor;
      }
    }
  }
  for (let i = 0; i < edges.length; i++) edges[i] = Number(edges[i] === 2);
  return edges;
}
