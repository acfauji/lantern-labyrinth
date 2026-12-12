// Randomized Prim: grow a tree from the start, each step carving into a random cell
// on the frontier. Short, bushy branches and many junctions, so the maze is full of
// choices and easy to get turned around in.

import { DIRS, carve, indexOf, inBounds } from './grid.js';

export function carvePrim(grid, random) {
  const frontier = [];
  const startX = 1;
  const startY = 1;
  grid.seen[indexOf(grid, startX, startY)] = 1;
  const push = (x, y) => {
    for (const dir of DIRS) {
      const nx = x + dir.dx;
      const ny = y + dir.dy;
      if (inBounds(grid, nx, ny) && !grid.seen[indexOf(grid, nx, ny)]) frontier.push({ x: nx, y: ny, fromX: x, fromY: y });
    }
  };
  push(startX, startY);

  while (frontier.length > 0) {
    const at = Math.floor(random() * frontier.length);
    const { x, y, fromX, fromY } = frontier[at];
    frontier.splice(at, 1);
    if (grid.seen[indexOf(grid, x, y)]) continue;
    for (const dir of DIRS) {
      if (fromX + dir.dx === x && fromY + dir.dy === y) carve(grid, fromX, fromY, dir);
    }
    grid.seen[indexOf(grid, x, y)] = 1;
    push(x, y);
  }
  return { name: 'prim', label: 'Randomized Prim' };
}
