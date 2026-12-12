// The loiterer: it drifts between random cells, minding its own business, until it
// sees the player down a straight corridor. Then it gives chase for a few seconds
// before losing interest and wandering off again.

import { hasLineOfSight } from '../pathfinding/line-of-sight.js';
import { openDirs } from '../level-gen/grid.js';

const SIGHT = 7;
const HUNT_SECONDS = 4;

export function loitererTarget(ctx) {
  const { ghost, player, grid, random } = ctx;
  const sees = hasLineOfSight(grid, ghost.x, ghost.y, player.x, player.y, SIGHT);
  if (sees) ghost.hunt = HUNT_SECONDS;
  if (ghost.hunt > 0) return { x: player.x, y: player.y };
  // Wander: a random open neighbour.
  const dirs = openDirs(grid, ghost.x, ghost.y);
  if (dirs.length === 0) return { x: ghost.x, y: ghost.y };
  const dir = dirs[Math.floor(random() * dirs.length)];
  return { x: ghost.x + dir.dx, y: ghost.y + dir.dy };
}
