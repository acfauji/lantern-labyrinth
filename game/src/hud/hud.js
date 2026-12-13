// The heads-up display: the clock, the keys, the score, the lantern gauge, the level
// and the lives, plus the toast line that answers a pickup or a locked gate. One
// band across the top; the maze gets the rest.

import { FONT, HUD_HEIGHT, LANTERN, PALETTE, RUN, VIEW } from '../config.js';

function text(ctx, value, x, y, size, color, align = 'left', weight = '500') {
  ctx.font = `${weight} ${size}px ${FONT}`;
  ctx.fillStyle = color;
  ctx.textAlign = align;
  ctx.textBaseline = 'alphabetic';
  ctx.fillText(value, x, y);
}

function clock(seconds) {
  const whole = Math.max(0, Math.ceil(seconds));
  const m = Math.floor(whole / 60);
  const s = whole % 60;
  return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
}

function label(ctx, value, x, y) {
  text(ctx, value, x, y, 11, PALETTE.muted, 'left', '600');
}

export function drawHud(ctx, state, extra) {
  const band = ctx.createLinearGradient(0, 0, 0, HUD_HEIGHT);
  band.addColorStop(0, '#0a111b');
  band.addColorStop(1, '#070c14');
  ctx.fillStyle = band;
  ctx.fillRect(0, 0, VIEW.width, HUD_HEIGHT);
  ctx.strokeStyle = '#16283a';
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.moveTo(0, HUD_HEIGHT - 0.5);
  ctx.lineTo(VIEW.width, HUD_HEIGHT - 0.5);
  ctx.stroke();

  // Level badge.
  ctx.fillStyle = '#101b29';
  ctx.fillRect(18, 18, 118, 64);
  ctx.strokeStyle = '#233a52';
  ctx.strokeRect(18.5, 18.5, 117, 63);
  label(ctx, 'LEVEL', 34, 38);
  text(ctx, `${String(state.level).padStart(2, '0')}`, 34, 70, 30, PALETTE.text, 'left', '700');
  text(ctx, `/ ${RUN.maxLevels}`, 78, 70, 15, PALETTE.muted, 'left', '500');

  // Clock.
  label(ctx, 'TIME', 170, 38);
  text(ctx, clock(state.time), 170, 70, 30, state.time < 10 ? PALETTE.danger : PALETTE.text, 'left', '700');

  // Keys.
  label(ctx, 'KEYS', 300, 38);
  for (let i = 0; i < RUN.keysPerLevel; i += 1) {
    const filled = i < state.keys;
    ctx.fillStyle = filled ? PALETTE.key : '#22303f';
    ctx.beginPath();
    ctx.arc(310 + i * 26, 58, 7, 0, Math.PI * 2);
    ctx.fill();
    if (filled) {
      ctx.fillRect(308 + i * 26, 62, 4, 7);
    }
  }
  text(ctx, `${state.keys}/${RUN.keysPerLevel}`, 300, 88, 13, PALETTE.muted, 'left', '500');

  // Score.
  label(ctx, 'SCORE', 420, 38);
  text(ctx, String(state.score), 420, 70, 30, PALETTE.text, 'left', '700');

  // Lantern gauge.
  const gaugeX = 610;
  const gaugeW = 250;
  label(ctx, 'LANTERN', gaugeX, 38);
  ctx.fillStyle = '#16202c';
  ctx.fillRect(gaugeX, 50, gaugeW, 14);
  const fuelColor = state.fuel < LANTERN.lowFuel ? PALETTE.danger : PALETTE.lantern;
  ctx.fillStyle = fuelColor;
  ctx.fillRect(gaugeX, 50, (gaugeW * state.fuel) / 100, 14);
  for (let i = 1; i < 10; i += 1) {
    ctx.fillStyle = 'rgba(5,8,15,0.6)';
    ctx.fillRect(gaugeX + (gaugeW * i) / 10, 50, 1, 14);
  }
  text(ctx, `${Math.round(state.fuel)}%`, gaugeX + gaugeW, 88, 13, PALETTE.muted, 'right', '500');

  // Lives.
  label(ctx, 'LIVES', 910, 38);
  for (let i = 0; i < RUN.lives; i += 1) {
    const alive = i < state.lives;
    ctx.fillStyle = alive ? PALETTE.player : '#22303f';
    ctx.beginPath();
    ctx.arc(920 + i * 26, 58, 8, 0, Math.PI * 2);
    ctx.fill();
    if (alive) {
      ctx.fillStyle = PALETTE.lantern;
      ctx.fillRect(918 + i * 26, 52, 4, 5);
    }
  }

  // Right side: the maze's maker and the run's best.
  text(ctx, 'MAZE', 1030, 38, 11, PALETTE.muted, 'left', '600');
  text(ctx, state.levelData.algorithmLabel.toUpperCase(), 1030, 58, 14, PALETTE.text, 'left', '600');
  text(ctx, `${state.grid.width}x${state.grid.height} cells`, 1030, 76, 11, PALETTE.muted, 'left', '400');
  text(ctx, extra?.bestLabel ?? '', 1258, 38, 11, PALETTE.muted, 'right', '600');
  text(ctx, extra?.bestValue ?? '', 1258, 60, 18, PALETTE.text, 'right', '700');
  text(ctx, extra?.ghostLabel ?? '', 1258, 82, 11, PALETTE.muted, 'right', '400');

  // Toast.
  if (state.messageTimer > 0 && state.message) {
    const alpha = Math.min(1, state.messageTimer * 2);
    ctx.globalAlpha = alpha;
    ctx.fillStyle = '#0e1a26';
    ctx.font = `600 17px ${FONT}`;
    const textWidth = ctx.measureText(state.message).width;
    ctx.fillRect(VIEW.width / 2 - textWidth / 2 - 18, HUD_HEIGHT + 14, textWidth + 36, 36);
    ctx.strokeStyle = '#2a4157';
    ctx.strokeRect(VIEW.width / 2 - textWidth / 2 - 18.5, HUD_HEIGHT + 13.5, textWidth + 37, 37);
    text(ctx, state.message, VIEW.width / 2, HUD_HEIGHT + 39, 17, PALETTE.text, 'center', '600');
    ctx.globalAlpha = 1;
  }
}

/** A legible legend under the maze: what each colour means, for a first-time player. */
export function drawLegend(ctx) {
  const items = [
    ['#ffd479', 'you'],
    ['#ff5e8a', 'chaser'],
    ['#c77dff', 'ambusher'],
    ['#7ee787', 'loiterer'],
    ['#ffe066', 'key'],
    ['#8ad4ff', 'oil'],
    ['#58e6c0', 'exit'],
  ];
  const tools = [
    ['F', 'flare'],
    ['C', 'chalk'],
    ['⇧', 'sprint'],
  ];
  ctx.font = `600 14px ${FONT}`;
  const gap = 30;
  let width = 24;
  for (const [, name] of items) width += ctx.measureText(name).width + gap;
  width += 26;
  for (const [key, name] of tools) width += ctx.measureText(key + ' ' + name).width + gap;
  const x0 = (VIEW.width - width + gap) / 2;
  const y = VIEW.height - 30;
  ctx.fillStyle = 'rgba(8,13,21,0.88)';
  ctx.fillRect(x0 - 16, y - 19, width + 16, 38);
  ctx.strokeStyle = '#1d3044';
  ctx.lineWidth = 1;
  ctx.strokeRect(x0 - 15.5, y - 18.5, width + 15, 37);
  let x = x0;
  ctx.textBaseline = 'middle';
  for (const [color, name] of items) {
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.arc(x + 5, y, 5, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = PALETTE.text;
    ctx.fillText(name, x + 15, y + 1);
    x += 15 + ctx.measureText(name).width + gap;
  }
  for (const [key, name] of tools) {
    ctx.fillStyle = PALETTE.lantern;
    ctx.fillText(key, x, y + 1);
    ctx.fillStyle = PALETTE.muted;
    ctx.fillText(name, x + ctx.measureText(key).width + 6, y + 1);
    x += ctx.measureText(key).width + 6 + ctx.measureText(name).width + gap;
  }
}
