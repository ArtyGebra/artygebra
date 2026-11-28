import { writable } from 'svelte/store';
import { app } from '../config/app.js';
import { imageFields, penroseFields } from '../config/processing.js';
import { geoFields, prefixPattern } from '../config/geogebra.js';
import { dictionaries } from './dictionaries.js';

export const groups = { image: imageFields, penrose: penroseFields, geogebra: geoFields };
const fields = { ...imageFields, ...penroseFields, ...geoFields };
const defaults = {
  ...Object.fromEntries(Object.entries(fields).map(([key, value]) => [key, Array.isArray(value) ? value[0] : value])),
  theme: app.theme, language: app.language,
};

export function normalize(input) {
  const output = { ...defaults };
  for (const [key, field] of Object.entries(fields)) {
    const value = input?.[key];
    if (Array.isArray(field) && typeof value === 'number' && Number.isFinite(value)) {
      const [, min, max, step] = field;
      output[key] = Number(Math.min(max, Math.max(min, min + Math.round((value - min) / step) * step)).toFixed(4));
    } else if (typeof field === 'boolean' && typeof value === 'boolean') output[key] = value;
  }
  if (typeof input?.prefix === 'string' && prefixPattern.test(input.prefix)) output.prefix = input.prefix;
  if (['dark', 'light'].includes(input?.theme)) output.theme = input.theme;
  if (typeof input?.language === 'string' && Object.hasOwn(dictionaries, input.language)) {
    output.language = input.language;
  }
  if (output.low >= output.high) output.low = output.high - 1;
  return output;
}

let stored;
try {
  stored = JSON.parse(localStorage.getItem(app.storageKey));
} catch {
  // Storage can be disabled by browser policy.
}
export const preferences = writable(normalize(stored));
preferences.subscribe(value => {
  try {
    localStorage.setItem(app.storageKey, JSON.stringify(value));
  } catch {
    // Keep session preferences usable without local storage.
  }
  document.documentElement.dataset.theme = value.theme;
  document.documentElement.lang = value.language;
});
export const reset = () => preferences.set({ ...defaults });
export const update = (key, value) => preferences.update(current => normalize({ ...current, [key]: value }));
