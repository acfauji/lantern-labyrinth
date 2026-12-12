// Hunt and kill: walk at random until stuck, then scan rows for an unvisited cell
// touching the carved maze and resume from there. The scan gives it a slow, sweeping
// rhythm: long random walks joined by short connectors.

import { DIRS, carve, indexOf, inBounds } from './grid.js';

export function carveHuntAndKill(grid, random) {
  let x = 1;
  let y = 1;
  grid.seen[indexOf(grid, x, y)] = 1;

  for (;;) {
    const options = [];
    for (const dir of DIRS) {
      const nx = x + dir.dx;
      const ny = y + dir.dy;
      if (inBounds(grid, nx, ny) && !grid.seen[indexOf(grid, nx, ny)]) options.push(dir);
    }
    if (options.length > 0) {
      const dir = options[Math.floor(random() * options.length)];
      carve(grid, x, y, dir);
      x += dir.dx;
      y += dir.dy;
      grid.seen[indexOf(grid, x, y)] = 1;
      continue;
    }
    // Hunt: the first unvisited cell (in a shuffled row order) that touches the maze.
    let found = null;
    const rows = [];
    for (let row = 1; row < grid.height - 1; row += 1) rows.push(row);
    for (let i = rows.length - 1; i > 0; i -= 1) {
      const j = Math.floor(random() * (i + 1));
      [rows[i], rows[j]] = [rows[j], rows[i]];
    }
    for (const row of rows) {
      for (let col = 1; col < grid.width - 1; col += 1) {
        if (grid.seen[indexOf(grid, col, row)]) continue;
        const carved = [];
        for (const dir of DIRS) {
          const nx = col + dir.dx;
          const ny = row + dir.dy;
          if (inBounds(grid, nx, ny) && grid.seen[indexOf(grid, nx, ny)]) carved.push(dir);
        }
        if (carved.length > 0) {
          found = { x: col, y: row, dir: carved[Math.floor(random() * carved.length)] };
          break;
        }
      }
      if (found) break;
    }
    if (!found) break;
    carve(grid, found.x, found.y, found.dir);
    grid.seen[indexOf(grid, found.x, found.y)] = 1;
    x = found.x;
    y = found.y;
  }
  return { name: 'hunt-and-kill', label: 'Hunt and Kill' };
}
