// The ambusher: it aims a few cells ahead of where the player is heading, so it is
// waiting at the corner rather than following behind. Turn around and it overshoots.

import { DIRS } from '../level-gen/grid.js';

const AHEAD = 4;

export function ambusherTarget(ctx) {
  const dir = DIRS[ctx.player.facing] ?? DIRS[0];
  const x = ctx.player.x + dir.dx * AHEAD;
  const y = ctx.player.y + dir.dy * AHEAD;
  if (x <= 0 || y <= 0 || x >= ctx.grid.width - 1 || y >= ctx.grid.height - 1) {
    return { x: ctx.player.x, y: ctx.player.y };
  }
  return { x, y };
}
