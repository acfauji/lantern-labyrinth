// Every moving thing drawn as a shape: the lantern-bearer, the three ghost minds,
// keys, oil, the exit gate, the breadcrumb trail and the embers. Shapes carry the
// silhouette, colour carries the meaning, so each reads in a still frame.

import { PALETTE } from '../config.js';

export function drawPlayer(ctx, x, y, radius, time, invulnerable) {
  const flicker = 1 + Math.sin(time * 9) * 0.06;
  const glow = ctx.createRadialGradient(x, y, 2, x, y, radius * 26 * flicker);
  glow.addColorStop(0, 'rgba(255,196,107,0.42)');
  glow.addColorStop(0.45, 'rgba(255,170,80,0.16)');
  glow.addColorStop(1, 'rgba(255,150,60,0)');
  ctx.fillStyle = glow;
  ctx.beginPath();
  ctx.arc(x, y, radius * 26 * flicker, 0, Math.PI * 2);
  ctx.fill();

  if (invulnerable && Math.floor(time * 12) % 2 === 0) return;
  ctx.fillStyle = PALETTE.player;
  ctx.beginPath();
  ctx.arc(x, y, 7.5, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = 'rgba(255,240,200,0.8)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(x, y, 11, 0, Math.PI * 2);
  ctx.stroke();
  // The lantern's little hood above the bearer.
  ctx.fillStyle = PALETTE.lantern;
  ctx.fillRect(x - 4, y - 17, 8, 6);
}

export function drawGhost(ctx, ghost, x, y, time) {
  const bob = Math.sin(time * 4 + ghost.wobble) * 2;
  const halo = ctx.createRadialGradient(x, y, 3, x, y, 42);
  halo.addColorStop(0, `${ghost.color}99`);
  halo.addColorStop(1, `${ghost.color}00`);
  ctx.fillStyle = halo;
  ctx.beginPath();
  ctx.arc(x, y, 42, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = ghost.color;
  ctx.globalAlpha = ghost.scatter > 0 ? 0.45 : 0.92;
  if (ghost.type === 'chaser') {
    // A sharp arrowhead: always leaning toward you.
    ctx.beginPath();
    ctx.moveTo(x, y - 13 + bob);
    ctx.lineTo(x + 12, y + 10 + bob);
    ctx.lineTo(x, y + 5 + bob);
    ctx.lineTo(x - 12, y + 10 + bob);
    ctx.closePath();
    ctx.fill();
  } else if (ghost.type === 'ambusher') {
    // A diamond with a slit eye: patient, watching.
    ctx.beginPath();
    ctx.moveTo(x, y - 14 + bob);
    ctx.lineTo(x + 11, y + bob);
    ctx.lineTo(x, y + 14 + bob);
    ctx.lineTo(x - 11, y + bob);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#0b0f17';
    ctx.fillRect(x - 5, y - 1 + bob, 10, 3.5);
  } else {
    // A soft drifting blob with two sleepy eyes.
    ctx.beginPath();
    ctx.arc(x, y + bob, 13, Math.PI, 0);
    ctx.lineTo(x + 13, y + 10 + bob);
    ctx.lineTo(x + 5, y + 5 + bob);
    ctx.lineTo(x - 2, y + 10 + bob);
    ctx.lineTo(x - 13, y + 5 + bob);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#0b0f17';
    ctx.beginPath();
    ctx.arc(x - 4.5, y - 3 + bob, 2, 0, Math.PI * 2);
    ctx.arc(x + 4.5, y - 3 + bob, 2, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;
}

export function drawKey(ctx, x, y, time) {
  const spin = Math.abs(Math.cos(time * 2.2));
  ctx.fillStyle = PALETTE.key;
  ctx.beginPath();
  ctx.ellipse(x, y, 5 * spin + 1.5, 6, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillRect(x - 1.5, y + 4, 3, 7);
  ctx.fillRect(x - 1.5, y + 8, 6, 2.5);
}

export function drawOil(ctx, x, y, time) {
  const bob = Math.sin(time * 3) * 1.5;
  ctx.fillStyle = PALETTE.oil;
  ctx.beginPath();
  ctx.moveTo(x, y - 8 + bob);
  ctx.quadraticCurveTo(x + 6, y + 2 + bob, x, y + 7 + bob);
  ctx.quadraticCurveTo(x - 6, y + 2 + bob, x, y - 8 + bob);
  ctx.fill();
}

export function drawExit(ctx, x, y, open, time) {
  const pulse = 0.6 + Math.sin(time * 3) * 0.2;
  ctx.strokeStyle = open ? PALETTE.exit : '#4b6b78';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.arc(x, y, 11, Math.PI, 0);
  ctx.lineTo(x + 11, y + 10);
  ctx.lineTo(x - 11, y + 10);
  ctx.closePath();
  ctx.stroke();
  if (open) {
    ctx.fillStyle = `rgba(88,230,192,${pulse})`;
    ctx.beginPath();
    ctx.arc(x, y + 3, 5, 0, Math.PI * 2);
    ctx.fill();
  }
}

export function drawTrail(ctx, trail, cellCenter) {
  ctx.fillStyle = PALETTE.trail;
  for (let i = 0; i < trail.length; i += 1) {
    const point = trail[i];
    const alpha = 0.08 + (i / trail.length) * 0.3;
    ctx.globalAlpha = alpha;
    const p = cellCenter(point.x, point.y);
    ctx.beginPath();
    ctx.arc(p.x, p.y, 2.2, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;
}

export function drawSpeedrunGhost(ctx, x, y) {
  ctx.globalAlpha = 0.32;
  ctx.fillStyle = '#9fd8ff';
  ctx.beginPath();
  ctx.arc(x, y, 8, 0, Math.PI * 2);
  ctx.fill();
  ctx.globalAlpha = 1;
}

export function drawEmbers(ctx, x, y, time, count) {
  for (let i = 0; i < count; i += 1) {
    const phase = time * (1.4 + i * 0.13) + i * 2.1;
    const angle = phase * 1.7 + i;
    const distance = 8 + ((phase * 9 + i * 7) % 18);
    ctx.globalAlpha = 0.25 + 0.35 * Math.abs(Math.sin(phase));
    ctx.fillStyle = i % 2 === 0 ? '#ffc46b' : '#ff8a5c';
    ctx.beginPath();
    ctx.arc(x + Math.cos(angle) * distance, y + Math.sin(angle) * distance - 4, 1.4, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;
}
