export const app = {
  name: 'ArtyGebra',
  language: 'en',
  theme: 'plexus',
  mode: 'dark',
  storageKey: 'artygebra.preferences.v1',
  formats: { png: 'image/png', jpg: 'image/jpeg', jpeg: 'image/jpeg' },
  maxBytes: 20 * 1024 ** 2,
  maxPixels: 24_000_000,
  filename: 'artygebra-output.js',
};
export const accept = [...Object.keys(app.formats).map(ext => '.' + ext), ...new Set(Object.values(app.formats))].join(',');
