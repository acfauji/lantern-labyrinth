// Recursive backtracker: a depth-first walk that carves one corridor as deep as it
// can, then backs up to the last cell with an unvisited neighbour. Long winding
// passages, few junctions, and the maze feels like one thread to follow.

import { DIRS, carve, indexOf, inBounds } from './grid.js';

export function carveRecursiveBacktracker(grid, random) {
  const startX = 1;
  const startY = 1;
  const stack = [[startX, startY]];
  grid.seen[indexOf(grid, startX, startY)] = 1;

  while (stack.length > 0) {
    const [x, y] = stack[stack.length - 1];
    const options = [];
    for (const dir of DIRS) {
      const nx = x + dir.dx;
      const ny = y + dir.dy;
      if (inBounds(grid, nx, ny) && !grid.seen[indexOf(grid, nx, ny)]) options.push(dir);
    }
    if (options.length === 0) {
      stack.pop();
      continue;
    }
    const dir = options[Math.floor(random() * options.length)];
    carve(grid, x, y, dir);
    const nx = x + dir.dx;
    const ny = y + dir.dy;
    grid.seen[indexOf(grid, nx, ny)] = 1;
    stack.push([nx, ny]);
  }
  return { name: 'recursive-backtracker', label: 'Recursive Backtracker' };
}
