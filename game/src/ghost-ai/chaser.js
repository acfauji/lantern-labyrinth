// The chaser: it always wants the cell the player is standing in. Slow to shake,
// impossible to ignore, and it cuts every corner it can.

export function chaserTarget(ctx) {
  return { x: ctx.player.x, y: ctx.player.y };
}
