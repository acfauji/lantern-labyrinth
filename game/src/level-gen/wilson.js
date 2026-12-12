// Wilson: every cell joins the maze by a loop-erased random walk from an unvisited
// cell to the tree already carved. Uniform spanning trees: no bias at all, so every
// shape of maze is equally likely, and the result looks hand-drawn. A walk that runs
// away for too long is restarted; a final sweep joins anything left, so it always ends.

import { DIRS, carve, indexOf, inBounds } from './grid.js';

const MAX_WALK = 4000000;

export function carveWilson(grid, random) {
  const width = grid.width;
  const height = grid.height;
  const inTree = new Uint8Array(width * height);
  inTree[indexOf(grid, 1, 1)] = 1;
  let joined = 1;
  const total = (width - 2) * (height - 2);

  const unvisited = () => {
    for (let attempt = 0; attempt < 400; attempt += 1) {
      const x = 1 + Math.floor(random() * (width - 2));
      const y = 1 + Math.floor(random() * (height - 2));
      if (!inTree[indexOf(grid, x, y)]) return { x, y };
    }
    for (let y = 1; y < height - 1; y += 1) {
      for (let x = 1; x < width - 1; x += 1) if (!inTree[indexOf(grid, x, y)]) return { x, y };
    }
    return null;
  };

  while (joined < total) {
    const start = unvisited();
    if (!start) break;
    const direction = new Int8Array(width * height).fill(-1);
    let x = start.x;
    let y = start.y;
    let steps = 0;
    while (!inTree[indexOf(grid, x, y)] && steps < MAX_WALK) {
      const options = [];
      for (let d = 0; d < DIRS.length; d += 1) {
        if (inBounds(grid, x + DIRS[d].dx, y + DIRS[d].dy)) options.push(d);
      }
      const d = options[Math.floor(random() * options.length)];
      direction[indexOf(grid, x, y)] = d;
      x += DIRS[d].dx;
      y += DIRS[d].dy;
      steps += 1;
    }
    if (!inTree[indexOf(grid, x, y)]) continue; // ran away: try another walk
    x = start.x;
    y = start.y;
    while (!inTree[indexOf(grid, x, y)]) {
      inTree[indexOf(grid, x, y)] = 1;
      joined += 1;
      const d = DIRS[direction[indexOf(grid, x, y)]];
      carve(grid, x, y, d);
      x += d.dx;
      y += d.dy;
    }
  }

  // Safety sweep: join any cell a runaway walk left out, by walking to the tree.
  for (let y = 1; y < height - 1; y += 1) {
    for (let x = 1; x < width - 1; x += 1) {
      if (inTree[indexOf(grid, x, y)]) continue;
      let cx = x;
      let cy = y;
      while (!inTree[indexOf(grid, cx, cy)]) {
        const options = DIRS.filter((dir) => inBounds(grid, cx + dir.dx, cy + dir.dy));
        const dir = options[Math.floor(random() * options.length)];
        carve(grid, cx, cy, dir);
        cx += dir.dx;
        cy += dir.dy;
      }
    }
  }
  return { name: 'wilson', label: 'Wilson' };
}
