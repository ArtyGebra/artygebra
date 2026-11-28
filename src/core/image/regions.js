// Four-connected free space is dual to the eight-connected edge barriers.
export function segment(edges, width, height, minimum) {
  const labels = new Int32Array(edges.length);
  const queue = new Int32Array(edges.length);
  const cells = [null];
  for (let i = 0; i < edges.length; i++) {
    if (labels[i] || edges[i]) continue;
    const id = cells.length;
    let tail = 1;
    let exterior = false;
    queue[0] = i;
    labels[i] = id;
    for (let head = 0; head < tail; head++) {
      const at = queue[head];
      const x = at % width;
      const y = Math.floor(at / width);
      if (!x || x === width - 1 || !y || y === height - 1) exterior = true;
      for (const next of [x ? at - 1 : -1, x + 1 < width ? at + 1 : -1, at - width, at + width]) {
        if (next < 0 || next >= labels.length || edges[next] || labels[next]) continue;
        labels[next] = id;
        queue[tail++] = next;
      }
    }
    cells.push({ id, area: tail, exterior, neighbors: new Set() });
  }

  // Adjacent labels across runs of edge pixels define nesting depth.
  function scan(start, step, count) {
    let previous = 0;
    for (let i = 0; i < count; i++) {
      const id = labels[start + i * step];
      if (!id) continue;
      if (previous && previous !== id) {
        cells[previous].neighbors.add(id);
        cells[id].neighbors.add(previous);
      }
      previous = id;
    }
  }
  for (let y = 0; y < height; y++) scan(y * width, 1, width);
  for (let x = 0; x < width; x++) scan(x, width, height);

  const frontier = cells.slice(1).filter(cell => cell.exterior);
  for (const cell of frontier) cell.level = 0;
  for (let i = 0; i < frontier.length; i++) {
    const cell = frontier[i];
    for (const id of cell.neighbors) {
      if (cells[id].level !== undefined) continue;
      cells[id].level = cell.level + 1;
      frontier.push(cells[id]);
    }
  }
  const regions = cells.slice(1).filter(cell => !cell.exterior && cell.level % 2 === 1 && cell.area >= minimum)
    .map(({ id, area }) => ({ id, area }));
  const accepted = new Set(regions.map(region => region.id));
  for (let i = 0; i < labels.length; i++) if (!accepted.has(labels[i])) labels[i] = 0;
  return { labels, regions };
}
