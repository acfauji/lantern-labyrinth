// The map that fills as you go: a small panel in the right margin that draws only
// the cells the lantern has already seen and brightens the ones it sees now, with
// the explored share of the maze underneath. The maze is the game; this is the
// record of it, so a still frame shows how much of the level the run has opened.

import { PALETTE, RUN } from '../config.js';
import { wallAt, NORTH, EAST, SOUTH, WEST } from '../level-gen/grid.js';
import { keysHeld } from '../entities/pickups.js';
import { lanternRadius } from '../world.js';

const PANEL = { x: 1082, y: 112, width: 186 };
const CELL = 6;

/** Share of the maze's floor the lantern has touched, 0..100. */
export function exploredPercent(state) {
  const total = state.revealed.length;
  if (total === 0) return 0;
  let seen = 0;
  for (let i = 0; i < total; i += 1) if (state.revealed[i]) seen += 1;
  return Math.round((seen / total) * 100);
}

export function drawMinimap(ctx, state) {
  const grid = state.grid;
  const w = grid.width * CELL;
  const h = grid.height * CELL;
  const x = PANEL.x;
  const y = PANEL.y;
  const percent = exploredPercent(state);

  ctx.fillStyle = 'rgba(8,13,21,0.92)';
  ctx.fillRect(x, y, PANEL.width, h + 62);
  ctx.strokeStyle = '#1d3044';
  ctx.lineWidth = 1;
  ctx.strokeRect(x + 0.5, y + 0.5, PANEL.width - 1, h + 61);

  ctx.font = '600 10px "Inter", system-ui, sans-serif';
  ctx.fillStyle = PALETTE.muted;
  ctx.textAlign = 'left';
  ctx.textBaseline = 'alphabetic';
  ctx.fillText('MAP', x + 10, y + 16);
  ctx.textAlign = 'right';
  ctx.fillStyle = percent >= 100 ? PALETTE.exit : PALETTE.text;
  ctx.fillText(`${percent}% explored`, x + PANEL.width - 10, y + 16);

  const ox = x + (PANEL.width - w) / 2;
  const oy = y + 24;

  // Unseen floor stays dark: the panel shows the same map the lantern builds.
  ctx.fillStyle = '#070b12';
  ctx.fillRect(ox, oy, w, h);

  const radius = lanternRadius(state.fuel);
  const px = state.player.x;
  const py = state.player.y;
  for (let cy = 0; cy < grid.height; cy += 1) {
    for (let cx = 0; cx < grid.width; cx += 1) {
      if (!state.revealed[cy * grid.width + cx]) continue;
      const cx0 = ox + cx * CELL;
      const cy0 = oy + cy * CELL;
      const near = Math.hypot(cx - px, cy - py) <= radius;
      ctx.fillStyle = near ? '#22384d' : '#131f2c';
      ctx.fillRect(cx0, cy0, CELL, CELL);
      ctx.strokeStyle = near ? '#4d7fa4' : '#28455e';
      ctx.lineWidth = 1;
      ctx.beginPath();
      if (wallAt(grid, cx, cy, NORTH)) {
        ctx.moveTo(cx0, cy0 + 0.5);
        ctx.lineTo(cx0 + CELL, cy0 + 0.5);
      }
      if (wallAt(grid, cx, cy, EAST)) {
        ctx.moveTo(cx0 + CELL - 0.5, cy0);
        ctx.lineTo(cx0 + CELL - 0.5, cy0 + CELL);
      }
      if (wallAt(grid, cx, cy, SOUTH)) {
        ctx.moveTo(cx0, cy0 + CELL - 0.5);
        ctx.lineTo(cx0 + CELL, cy0 + CELL - 0.5);
      }
      if (wallAt(grid, cx, cy, WEST)) {
        ctx.moveTo(cx0 + 0.5, cy0);
        ctx.lineTo(cx0 + 0.5, cy0 + CELL);
      }
      ctx.stroke();
    }
  }

  // The way out is marked on the map only once the run has seen it.
  const exit = state.levelData.exit;
  if (state.revealed[exit.y * grid.width + exit.x]) {
    const ex = ox + exit.x * CELL;
    const ey = oy + exit.y * CELL;
    ctx.fillStyle = PALETTE.exit;
    ctx.fillRect(ex - 1, ey - 1, CELL + 2, CELL + 2);
  }

  for (const key of state.levelData.keys) {
    if (key.got) continue;
    if (!state.revealed[key.y * grid.width + key.x]) continue;
    ctx.fillStyle = PALETTE.key;
    ctx.fillRect(ox + key.x * CELL + 1.5, oy + key.y * CELL + 1.5, CELL - 3, CELL - 3);
  }

  for (const mark of state.chalk ?? []) {
    const mx = ox + mark.x * CELL;
    const my = oy + mark.y * CELL;
    ctx.strokeStyle = 'rgba(226,236,248,0.9)';
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.moveTo(mx + 1, my + 1);
    ctx.lineTo(mx + CELL - 1, my + CELL - 1);
    ctx.moveTo(mx + CELL - 1, my + 1);
    ctx.lineTo(mx + 1, my + CELL - 1);
    ctx.stroke();
  }

  const at = ox + px * CELL + CELL / 2;
  const bt = oy + py * CELL + CELL / 2;
  ctx.fillStyle = PALETTE.lantern;
  ctx.beginPath();
  ctx.arc(at, bt, 3.4, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = 'rgba(255,196,107,0.35)';
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.arc(at, bt, 6.5, 0, Math.PI * 2);
  ctx.stroke();

  ctx.font = '500 10px "Inter", system-ui, sans-serif';
  ctx.fillStyle = PALETTE.muted;
  ctx.textAlign = 'left';
  ctx.fillText(`${keysHeld(state.levelData)}/${RUN.keysPerLevel} keys  ·  level ${state.level}/${RUN.maxLevels}`, x + 10, y + h + 44);
  ctx.fillStyle = '#4d7fa4';
  ctx.fillText('fills as you walk', x + 10, y + h + 56);
}
