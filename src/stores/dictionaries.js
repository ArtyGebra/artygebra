const files = import.meta.glob('../locales/*.json', { eager: true, import: 'default' });

export const dictionaries = Object.fromEntries(Object.entries(files)
  .map(([path, data]) => [path.split('/').at(-1).slice(0, -5), data])
  .filter(([, data]) => typeof data.meta?.name === 'string'));

export const languages = Object.entries(dictionaries).map(([id, data]) => ({ id, name: data.meta.name }));
