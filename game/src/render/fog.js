// How much of each cell the lantern reaches: full light near the player, a dim
// memory where the player has been, and nothing beyond. Returns a Float32Array of
// 0..1 per cell, reused every frame.

import { lanternRadius } from '../world.js';
import { flareLight } from '../entities/flare.js';

export function computeLight(state, out) {
  const { grid, player, revealed } = state;
  const radius = lanternRadius(state.fuel);
  const px = player.x;
  const py = player.y;
  for (let y = 0; y < grid.height; y += 1) {
    for (let x = 0; x < grid.width; x += 1) {
      const at = y * grid.width + x;
      const d = Math.hypot(x - px, y - py);
      let value = 0;
      if (d <= radius) value = 0.55 + 0.45 * (1 - d / radius);
      else if (revealed[at]) value = 0.42;
      out[at] = value;
      if (state.flares) {
        const burst = flareLight(state, x, y);
        if (burst > value) out[at] = burst;
      }
    }
  }
  return out;
}
