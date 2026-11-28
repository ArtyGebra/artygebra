export const imageFields = {
  auto: true,
  resolution: [640, 128, 1280, 1],
  blur: [1.2, 0, 4, 0.1],
  sensitivity: [1, 0.25, 3, 0.05],
  low: [28, 1, 254, 1],
  high: [65, 2, 255, 1],
  contourSize: [12, 2, 1000, 1],
  simplify: [0.8, 0, 6, 0.1],
  regionArea: [60, 4, 10000, 1],
  filter: true,
  thickness: [2, 0, 15, 0.5],
};
export const penroseFields = {
  depth: [8, 5, 10, 1],
  tileScale: [1, 0.5, 2, 0.05],
  maxTiles: [2400, 50, 8000, 1],
  tolerance: [0.2, 0, 0.8, 0.05],
  edges: true,
  interiors: true,
};
export const geometryLimits = { epsilon: 1e-6, seedMargin: 1.7, targetEdgeRatio: 0.024 };

export const automatic = {
  sampleTarget: 48_000,
  noisePercentile: 0.65,
  edgePercentile: 0.87,
  baseBlur: 0.8,
  maxBlur: 2.2,
  noiseScale: 14,
  faintEdge: 22,
  boost: 1.5,
  minHigh: 8,
  maxHigh: 95,
  edgeWeight: 0.65,
  noiseWeight: 3,
  lowRatio: 0.45,
};
