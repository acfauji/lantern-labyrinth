// The player: a lantern-bearer moving cell to cell with a smooth tween. Input asks
// for a direction; a step starts only when the wall is open, and the last asked
// direction is buffered so a turn pressed mid-step happens the moment it can.

import { PLAYER } from '../config.js';
import { wallAt, DIRS } from '../level-gen/grid.js';

export function createPlayer(cell) {
  return {
    x: cell.x,
    y: cell.y,
    fromX: cell.x,
    fromY: cell.y,
    t: 0,
    moving: false,
    facing: 0, // index into DIRS
    invulnerable: 0,
    trail: [{ x: cell.x, y: cell.y }],
  };
}

function dirFor(dx, dy) {
  return DIRS.findIndex((dir) => dir.dx === dx && dir.dy === dy);
}

/** Advance the player `dt` seconds toward `wantedDir` (a DIRS index or -1). */
export function updatePlayer(player, grid, dt, wantedDir, speedScale = 1) {
  if (player.invulnerable > 0) player.invulnerable = Math.max(0, player.invulnerable - dt);
  if (!player.moving && wantedDir >= 0) {
    const dir = DIRS[wantedDir];
    if (!wallAt(grid, player.x, player.y, dir.bit)) {
      player.moving = true;
      player.t = 0;
      player.fromX = player.x;
      player.fromY = player.y;
      player.facing = wantedDir;
    }
  }
  if (!player.moving) return null;
  player.t += dt * PLAYER.speed * speedScale;
  if (player.t >= 1) {
    player.x = player.fromX + DIRS[player.facing].dx;
    player.y = player.fromY + DIRS[player.facing].dy;
    player.t = 0;
    player.moving = false;
    const last = player.trail[player.trail.length - 1];
    if (!last || last.x !== player.x || last.y !== player.y) {
      player.trail.push({ x: player.x, y: player.y });
      if (player.trail.length > 80) player.trail.shift();
    }
    return { x: player.x, y: player.y };
  }
  return null;
}

/** The player's position in cell units, tween included. */
export function playerPosition(player) {
  if (!player.moving) return { x: player.x, y: player.y };
  const dir = DIRS[player.facing];
  return { x: player.fromX + dir.dx * player.t, y: player.fromY + dir.dy * player.t };
}

export function respawnPlayer(player, cell) {
  player.x = cell.x;
  player.y = cell.y;
  player.fromX = cell.x;
  player.fromY = cell.y;
  player.t = 0;
  player.moving = false;
  player.invulnerable = PLAYER.invulnerable;
  player.trail = [{ x: cell.x, y: cell.y }];
}

export { dirFor };
