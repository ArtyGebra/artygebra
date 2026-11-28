import { automatic, imageFields } from '../../config/processing.js';

function percentile(histogram, total, fraction) {
  const rank = Math.max(1, Math.ceil(total * fraction));
  let count = 0;
  for (let i = 0; i < histogram.length; i++) {
    count += histogram[i];
    if (count >= rank) return i;
  }
  return 0;
}

export function tuneImage(gray, width, height, settings) {
  const gradients = new Uint32Array(256);
  const texture = new Uint32Array(256);
  const stride = Math.max(1, Math.floor(Math.sqrt(gray.length / automatic.sampleTarget)));
  let count = 0;
  let nonzero = 0;
  for (let y = 1; y < height - 1; y += stride) {
    for (let x = 1; x < width - 1; x += stride) {
      const index = y * width + x;
      const left = gray[index - 1], right = gray[index + 1];
      const above = gray[index - width], below = gray[index + width];
      const strength = Math.min(255, Math.round(Math.hypot(right - left, below - above) / 2));
      const residual = Math.min(255, Math.round(Math.abs(gray[index] - (left + right + above + below) / 4)));
      gradients[strength]++;
      texture[residual]++;
      count++;
      if (strength) nonzero++;
    }
  }
  if (!nonzero) return { blur: settings.blur, sensitivity: settings.sensitivity, low: settings.low, high: settings.high };
  const noise = percentile(texture, count, automatic.noisePercentile);
  gradients[0] = 0;
  const typicalEdge = percentile(gradients, nonzero, automatic.edgePercentile);
  const blurStep = imageFields.blur[3];
  const blur = Math.min(automatic.maxBlur, Number((Math.round((automatic.baseBlur + noise / automatic.noiseScale) / blurStep) * blurStep).toFixed(1)));
  const sensitivity = typicalEdge < automatic.faintEdge ? automatic.boost : imageFields.sensitivity[0];
  const high = Math.max(automatic.minHigh, Math.min(automatic.maxHigh,
    Math.round(Math.max(typicalEdge * automatic.edgeWeight, noise * automatic.noiseWeight) * sensitivity)));
  const low = Math.max(imageFields.low[1], Math.round(high * automatic.lowRatio));
  return { blur, sensitivity, low, high };
}
