// The run's objectives, in the margin under the map: what the level asks for, what
// is done, and how the clock stands against par. Everything here is read from the
// run's own state, so a still shows the same checklist the player is playing to.

import { FONT, PALETTE, RUN } from '../config.js';
import { keysHeld } from '../entities/pickups.js';
import { CHALK } from '../entities/chalk.js';
import { FLARE } from '../entities/flare.js';
import { SPRINT } from '../config.js';

/** The time a level asks for: the clock every level starts with is its par. */
export function parSeconds(level) {
  return Math.max(RUN.timeMin, RUN.timeBase - (level - 1) * RUN.timePerLevel);
}

function clock(seconds) {
  const s = Math.max(0, Math.ceil(seconds));
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
}

export function drawObjectives(ctx, state) {
  const x = 1082;
  const y = 300;
  const width = 186;
  const height = 150;
  const keys = keysHeld(state.levelData);
  const par = parSeconds(state.level);
  const rows = [
    [`keys ${keys}/${RUN.keysPerLevel}`, keys >= RUN.keysPerLevel],
    ['gate open', keys >= RUN.keysPerLevel],
    [`par ${clock(par)}`, state.time > 0],
    [`chalk ${state.chalk.length}/${CHALK.max}`, state.chalk.length > 0],
    [`flare ${state.fuel >= FLARE.minFuel ? 'ready' : 'too low'}`, state.fuel >= FLARE.minFuel],
    [`sprint ${state.fuel > SPRINT.minFuel ? 'shift' : 'too low'}`, state.fuel > SPRINT.minFuel],
  ];

  ctx.fillStyle = 'rgba(8,13,21,0.92)';
  ctx.fillRect(x, y, width, height);
  ctx.strokeStyle = '#1d3044';
  ctx.lineWidth = 1;
  ctx.strokeRect(x + 0.5, y + 0.5, width - 1, height - 1);

  ctx.font = `600 10px ${FONT}`;
  ctx.textAlign = 'left';
  ctx.textBaseline = 'alphabetic';
  ctx.fillStyle = PALETTE.muted;
  ctx.fillText('THIS RUN', x + 10, y + 16);
  ctx.textAlign = 'right';
  ctx.fillStyle = state.time < 10 ? PALETTE.danger : PALETTE.text;
  ctx.fillText(`${clock(state.time)} left`, x + width - 10, y + 16);

  ctx.font = `500 11px ${FONT}`;
  rows.forEach((row, index) => {
    const [label, done] = row;
    const rowY = y + 34 + index * 18;
    ctx.fillStyle = done ? PALETTE.exit : '#3a4b60';
    ctx.fillText(done ? '\u2713' : '\u00b7', x + 10, rowY);
    ctx.fillStyle = done ? PALETTE.text : PALETTE.muted;
    ctx.textAlign = 'left';
    ctx.fillText(label, x + 24, rowY);
  });
}
