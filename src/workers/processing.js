import { processImage } from '../core/process.js';

self.onmessage = async ({ data: { file, settings } }) => {
  try {
    const result = await processImage(file, settings, stage => self.postMessage({ stage }));
    self.postMessage({ result });
  } catch (error) {
    if (!error.code) console.error(error);
    self.postMessage({ error: typeof error.code === 'string' ? error.code : 'worker' });
  }
};
