// A ghost's body: it follows a shortest path toward whatever cell its personality
// chooses, re-deciding on a timer, and flees home for a moment after the player is
// hit. The personalities only pick the target; the walking lives here.

import { GHOST, PALETTE } from '../config.js';
import { shortestPath } from '../pathfinding/bfs.js';

export const TYPES = {
  chaser: { color: PALETTE.chaser, label: 'Chaser', speed: 1.0 },
  ambusher: { color: PALETTE.ambusher, label: 'Ambusher', speed: 0.94 },
  loiterer: { color: PALETTE.loiterer, label: 'Loiterer', speed: 0.86 },
};

export function createGhost(type, spawn, random) {
  return {
    type,
    spawn: { x: spawn.x, y: spawn.y },
    x: spawn.x,
    y: spawn.y,
    fromX: spawn.x,
    fromY: spawn.y,
    t: 0,
    path: [{ x: spawn.x, y: spawn.y }],
    step: 0,
    repath: random() * 0.4,
    scatter: 0,
    hunt: 0,
    speed: GHOST.speedNear * TYPES[type].speed,
    color: TYPES[type].color,
    wobble: random() * Math.PI * 2,
  };
}

export function ghostPosition(ghost) {
  if (ghost.step >= ghost.path.length - 1) return { x: ghost.x, y: ghost.y };
  const a = ghost.path[ghost.step];
  const b = ghost.path[ghost.step + 1];
  return { x: a.x + (b.x - a.x) * ghost.t, y: a.y + (b.y - a.y) * ghost.t };
}

/** Recompute the path from the ghost's current cell to `target`. */
function retarget(ghost, grid, target) {
  const from = { x: ghost.x, y: ghost.y };
  const path = shortestPath(grid, from, target);
  if (path && path.length > 0) {
    ghost.path = path;
    ghost.step = 0;
    ghost.t = 0;
  }
}

/**
 * Advance the ghost. `ctx` is { grid, player, level, random, dt, personalities }.
 * Personalities are the pure target pickers keyed by type.
 */
export function updateGhost(ghost, ctx) {
  const { dt } = ctx;
  if (ghost.scatter > 0) ghost.scatter = Math.max(0, ghost.scatter - dt);
  if (ghost.hunt > 0) ghost.hunt = Math.max(0, ghost.hunt - dt);
  ghost.repath -= dt;
  if (ghost.repath <= 0) {
    ghost.repath = GHOST.repath;
    const picker = ctx.personalities[ghost.type];
    ctx.ghost = ghost;
    const target = ghost.scatter > 0 ? ghost.spawn : picker(ctx, ghost);
    retarget(ghost, ctx.grid, target);
  }
  // Walk the path.
  if (ghost.step < ghost.path.length - 1) {
    ghost.t += dt * ghost.speed * (1 + ctx.level * GHOST.speedPerLevel);
    while (ghost.t >= 1 && ghost.step < ghost.path.length - 1) {
      ghost.t -= 1;
      ghost.step += 1;
      ghost.x = ghost.path[ghost.step].x;
      ghost.y = ghost.path[ghost.step].y;
    }
    if (ghost.step >= ghost.path.length - 1) {
      ghost.t = 0;
    }
  }
}

export function scatterGhosts(ghosts) {
  for (const ghost of ghosts) {
    ghost.scatter = GHOST.scatter;
    ghost.repath = 0;
    ghost.path = [{ x: ghost.x, y: ghost.y }];
    ghost.step = 0;
    ghost.t = 0;
  }
}
