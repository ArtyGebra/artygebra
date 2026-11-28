import { penroseFields } from '../config/processing.js';
import { validate } from './image/validation.js';
import { decode, smooth } from './image/preprocess.js';
import { tuneImage } from './image/automatic.js';
import { canny } from './image/canny.js';
import { extractContours } from './image/contours.js';
import { segment } from './image/regions.js';
import { fail } from './image/failure.js';
import { generatePatch } from './penrose/subdivision.js';
import { assignTiles } from './penrose/assignment.js';
import { generateScript } from './geogebra/generate.js';

export async function processImage(file, settings, report) {
  const start = performance.now();
  report('decode');
  await validate(file);
  const { gray, width, height } = await decode(file, settings.resolution);
  report('edges');
  const tuned = settings.auto ? tuneImage(gray, width, height, settings) : null;
  const effective = tuned ? { ...settings, ...tuned } : settings;
  const edges = canny(smooth(gray, width, height, effective.blur), width, height, effective);
  if (!edges.includes(1)) fail('noEdges');
  report('contours');
  const { contours } = extractContours(edges, width, height, settings);
  report('regions');
  const segmentation = segment(edges, width, height, settings.filter ? settings.regionArea : 1);
  report('tiles');
  const warnings = [];
  let { depth } = settings;
  let result;
  do {
    result = assignTiles(generatePatch(width, height, depth, settings.tileScale),
      segmentation, contours, width, height, settings);
    if (!result.exceeded) break;
    depth--;
  } while (depth >= penroseFields.depth[1]);
  if (result.exceeded) fail('limit');
  if (depth < settings.depth) warnings.push({ key: 'lowerDetail', depth });
  const { tiles } = result;
  if (!tiles.length) fail('noGeometry');
  report('geometry');
  const thin = tiles.filter(tile => tile.type === 0).length;
  report('script');
  let script;
  try {
    script = generateScript(tiles, width, height, settings);
  } catch (error) {
    console.error(error);
    fail('script');
  }
  return {
    width, height, tiles, script, warnings, tuned,
    stats: { regions: segmentation.regions.length, tiles: tiles.length, thin, thick: tiles.length - thin,
      duration: Math.round(performance.now() - start), bytes: new Blob([script]).size },
  };
}
