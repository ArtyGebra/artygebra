import { fail } from './failure.js';

export async function decode(file, resolution) {
  let bitmap;
  try {
    bitmap = await createImageBitmap(file);
  } catch {
    fail('decode');
  }
  try {
    const ratio = Math.min(1, resolution / Math.max(bitmap.width, bitmap.height));
    const width = Math.max(1, Math.round(bitmap.width * ratio));
    const height = Math.max(1, Math.round(bitmap.height * ratio));
    const canvas = new OffscreenCanvas(width, height);
    const context = canvas.getContext('2d', { willReadFrequently: true });
    context.fillStyle = 'white';
    context.fillRect(0, 0, width, height);
    context.drawImage(bitmap, 0, 0, width, height);
    const { data } = context.getImageData(0, 0, width, height);
    const gray = new Float32Array(width * height);
    for (let i = 0; i < gray.length; i++) {
      gray[i] = 0.2126 * data[4 * i] + 0.7152 * data[4 * i + 1] + 0.0722 * data[4 * i + 2];
    }
    return { gray, width, height };
  } finally {
    bitmap.close();
  }
}

export function smooth(gray, width, height, sigma) {
  if (!sigma) return gray;
  const radius = Math.ceil(sigma * 3);
  const kernel = Array.from({ length: 2 * radius + 1 }, (_, index) =>
    Math.exp(-((index - radius) ** 2) / (2 * sigma ** 2)));
  const sum = kernel.reduce((total, value) => total + value, 0);
  const horizontal = new Float32Array(gray.length);
  const result = new Float32Array(gray.length);
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      for (let k = -radius; k <= radius; k++) {
        const sample = y * width + Math.max(0, Math.min(width - 1, x + k));
        horizontal[y * width + x] += gray[sample] * kernel[k + radius] / sum;
      }
    }
  }
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      for (let k = -radius; k <= radius; k++) {
        const sample = Math.max(0, Math.min(height - 1, y + k)) * width + x;
        result[y * width + x] += horizontal[sample] * kernel[k + radius] / sum;
      }
    }
  }
  return result;
}
