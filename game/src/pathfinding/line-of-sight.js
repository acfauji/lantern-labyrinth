// Line of sight through the maze: walk the straight line between two cell centres and
// fail as soon as it crosses a wall. Ghosts use it to notice the player through a
// corridor; the renderer uses it to fade a remembered cell it can still see.

import { wallAt, DIRS } from '../level-gen/grid.js';

export function hasLineOfSight(grid, ax, ay, bx, by, maxCells) {
  const dx = bx - ax;
  const dy = by - ay;
  const steps = Math.max(Math.abs(dx), Math.abs(dy)) * 6;
  if (maxCells !== undefined && Math.hypot(dx, dy) > maxCells) return false;
  let cx = ax;
  let cy = ay;
  for (let i = 1; i <= steps; i += 1) {
    const t = i / steps;
    const x = Math.round(ax + dx * t);
    const y = Math.round(ay + dy * t);
    if (x === cx && y === cy) continue;
    const mx = x - cx;
    const my = y - cy;
    // Crossing more than one cell at a time is a diagonal; test both walls.
    const dirs = [];
    if (mx !== 0) dirs.push(mx > 0 ? DIRS[1] : DIRS[3]);
    if (my !== 0) dirs.push(my > 0 ? DIRS[2] : DIRS[0]);
    for (const dir of dirs) {
      if (wallAt(grid, cx, cy, dir.bit)) return false;
    }
    cx = x;
    cy = y;
  }
  return true;
}
