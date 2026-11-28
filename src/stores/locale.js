import { derived } from 'svelte/store';
import { app } from '../config/app.js';
import { preferences } from './preferences.js';

import { dictionaries } from './dictionaries.js';

const lookup = (dictionary, key) => key.split('.').reduce((value, part) => value?.[part], dictionary);

export const translate = derived(preferences, ({ language }) => (key, params = {}) => {
  const local = lookup(dictionaries[language], key);
  const fallback = lookup(dictionaries[app.language], key);
  const message = typeof local === 'string' ? local : typeof fallback === 'string' ? fallback : key;
  return message.replace(/\{(\w+)\}/g, (match, name) => Object.hasOwn(params, name) ? params[name] : match);
});
