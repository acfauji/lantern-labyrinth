// Drawing only: the world in, pixels out. The maze is lit cell by cell from the
// lantern, remembered cells stay dim, and the HUD or a screen panel sits over it.
// The 1280x720 logical view is scaled to the window; nothing here changes the rules.

import { FONT, GRID, ORIGIN, PALETTE, RUN, VIEW } from '../config.js';
import { wallAt, NORTH, EAST, SOUTH, WEST } from '../level-gen/grid.js';
import { computeLight } from './fog.js';
import {
  drawPlayer,
  drawGhost,
  drawKey,
  drawOil,
  drawExit,
  drawTrail,
  drawSpeedrunGhost,
  drawEmbers,
} from './sprites.js';
import { drawHud, drawLegend } from '../hud/hud.js';
import { drawMinimap } from './minimap.js';
import { drawObjectives, parSeconds as parOf } from '../hud/objectives.js';
import { FLARE } from '../entities/flare.js';
import { ghostPosition } from '../ghost-ai/ghost.js';
import { playerPosition } from '../entities/player.js';
import { speedrunPosition } from '../world.js';

const CELL = GRID.cell;

export const SCREEN_TITLE = 'title';
export const SCREEN_PLAY = 'play';
export const SCREEN_PAUSED = 'paused';
export const SCREEN_CLEAR = 'clear';
export const SCREEN_OVER = 'over';
export const SCREEN_VICTORY = 'victory';
export const SCREEN_ALGORITHMS = 'algorithms';

function center(x, y) {
  return { x: ORIGIN.x + x * CELL + CELL / 2, y: ORIGIN.y + y * CELL + CELL / 2 };
}

function text(ctx, value, x, y, size, color, align = 'left', weight = '500') {
  ctx.font = `${weight} ${size}px ${FONT}`;
  ctx.fillStyle = color;
  ctx.textAlign = align;
  ctx.textBaseline = 'alphabetic';
  ctx.fillText(value, x, y);
}

function clockOf(seconds) {
  const s = Math.max(0, Math.ceil(seconds));
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
}

function mix(hexA, hexB, t) {
  const a = parseInt(hexA.slice(1), 16);
  const b = parseInt(hexB.slice(1), 16);
  const r = Math.round(((a >> 16) & 255) * (1 - t) + ((b >> 16) & 255) * t);
  const g = Math.round(((a >> 8) & 255) * (1 - t) + ((b >> 8) & 255) * t);
  const bl = Math.round((a & 255) * (1 - t) + (b & 255) * t);
  return `rgb(${r},${g},${bl})`;
}

export function createRenderer(canvas) {
  const ctx = canvas.getContext('2d');
  let light = new Float32Array(GRID.width * GRID.height);
  let time = 0;

  function resize() {
    const ratio = window.devicePixelRatio || 1;
    canvas.width = Math.round(window.innerWidth * ratio);
    canvas.height = Math.round(window.innerHeight * ratio);
    ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
    const scale = Math.min(canvas.width / ratio / VIEW.width, canvas.height / ratio / VIEW.height);
    ctx.translate((canvas.width / ratio - VIEW.width * scale) / 2, (canvas.height / ratio - VIEW.height * scale) / 2);
    ctx.scale(scale, scale);
  }

  function drawMaze(state) {
    const grid = state.grid;
    light = computeLight(state, light);
    ctx.fillStyle = PALETTE.backdrop;
    ctx.fillRect(ORIGIN.x, ORIGIN.y, grid.width * CELL, grid.height * CELL);
    for (let y = 0; y < grid.height; y += 1) {
      for (let x = 0; x < grid.width; x += 1) {
        const value = light[y * grid.width + x];
        if (value <= 0) continue;
        const px = ORIGIN.x + x * CELL;
        const py = ORIGIN.y + y * CELL;
        ctx.fillStyle = mix(PALETTE.floorSeen, PALETTE.floorLit, Math.max(0, (value - 0.13) / 0.87));
        ctx.fillRect(px, py, CELL, CELL);
        ctx.strokeStyle = mix(PALETTE.wallSeen, PALETTE.wallLit, Math.max(0, (value - 0.13) / 0.87));
        ctx.globalAlpha = Math.min(1, 0.25 + value * 1.4);
        ctx.lineWidth = 3;
        ctx.beginPath();
        if (wallAt(grid, x, y, NORTH)) {
          ctx.moveTo(px, py);
          ctx.lineTo(px + CELL, py);
        }
        if (wallAt(grid, x, y, EAST)) {
          ctx.moveTo(px + CELL, py);
          ctx.lineTo(px + CELL, py + CELL);
        }
        if (wallAt(grid, x, y, SOUTH)) {
          ctx.moveTo(px, py + CELL);
          ctx.lineTo(px + CELL, py + CELL);
        }
        if (wallAt(grid, x, y, WEST)) {
          ctx.moveTo(px, py);
          ctx.lineTo(px, py + CELL);
        }
        ctx.stroke();
        ctx.globalAlpha = 1;
      }
    }
  }

  /** The chalk Xs the run left at junctions, under everything that moves. */
  function drawChalk(state) {
    for (const mark of state.chalk ?? []) {
      const p = center(mark.x, mark.y);
      ctx.strokeStyle = 'rgba(226,236,248,0.85)';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(p.x - 7, p.y - 7);
      ctx.lineTo(p.x + 7, p.y + 7);
      ctx.moveTo(p.x + 7, p.y - 7);
      ctx.lineTo(p.x - 7, p.y + 7);
      ctx.stroke();
    }
  }

  /** The flare's burst: a bright ring that fades as it spends itself. */
  function drawFlares(state) {
    for (const flare of state.flares ?? []) {
      const p = center(flare.x, flare.y);
      const fade = Math.min(1, flare.life / FLARE.life);
      const r = FLARE.radius * CELL * (0.55 + 0.45 * fade);
      const glow = ctx.createRadialGradient(p.x, p.y, 0, p.x, p.y, r);
      glow.addColorStop(0, `rgba(255,214,140,${0.34 * fade})`);
      glow.addColorStop(0.7, `rgba(255,178,84,${0.16 * fade})`);
      glow.addColorStop(1, 'rgba(255,178,84,0)');
      ctx.fillStyle = glow;
      ctx.fillRect(p.x - r, p.y - r, r * 2, r * 2);
      ctx.strokeStyle = `rgba(255,206,128,${0.5 * fade})`;
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.arc(p.x, p.y, r * 0.98, 0, Math.PI * 2);
      ctx.stroke();
    }
  }

  function litAt(state, cellX, cellY) {
    const x = Math.round(cellX);
    const y = Math.round(cellY);
    if (x < 0 || y < 0 || x >= state.grid.width || y >= state.grid.height) return 0;
    return light[y * state.grid.width + x];
  }

  function drawItems(state) {
    const level = state.levelData;
    for (const can of level.oil) {
      if (can.got || litAt(state, can.x, can.y) <= 0) continue;
      const p = center(can.x, can.y);
      drawOil(ctx, p.x, p.y, time);
    }
    for (const key of level.keys) {
      if (key.got || litAt(state, key.x, key.y) <= 0) continue;
      const p = center(key.x, key.y);
      drawKey(ctx, p.x, p.y, time);
    }
    const exit = center(level.exit.x, level.exit.y);
    const lit = litAt(state, level.exit.x, level.exit.y);
    // The way out is marked, not hidden: a faint beacon through the dark so a run
    // always has a direction, bright and certain once the lantern finds it.
    const pulse = 0.5 + 0.5 * Math.sin(time * 2.1);
    const beacon = lit > 0 ? 1 : 0.16 + 0.1 * pulse;
    const glowR = lit > 0 ? 46 : 34;
    const glow = ctx.createRadialGradient(exit.x, exit.y, 0, exit.x, exit.y, glowR);
    glow.addColorStop(0, `rgba(88,230,192,${0.34 * beacon})`);
    glow.addColorStop(1, 'rgba(88,230,192,0)');
    ctx.fillStyle = glow;
    ctx.fillRect(exit.x - glowR, exit.y - glowR, glowR * 2, glowR * 2);
    ctx.globalAlpha = beacon;
    drawExit(ctx, exit.x, exit.y, state.keys >= RUN.keysPerLevel, time);
    ctx.globalAlpha = 1;
  }

  function drawActors(state) {
    drawTrail(ctx, state.player.trail, (x, y) => center(x, y));
    const speed = speedrunPosition(state);
    if (speed) {
      const p = center(speed.x, speed.y);
      drawSpeedrunGhost(ctx, p.x, p.y);
    }
    for (const ghost of state.ghosts) {
      const g = ghostPosition(ghost);
      if (litAt(state, g.x, g.y) <= 0.05) continue;
      const p = center(g.x, g.y);
      drawGhost(ctx, ghost, p.x, p.y, time);
    }
    const at = playerPosition(state.player);
    const p = center(at.x, at.y);
    drawEmbers(ctx, p.x, p.y, time, 6);
    drawPlayer(ctx, p.x, p.y, Math.min(6, 1 + state.fuel / 18), time, state.player.invulnerable);
  }

  function drawPanel(title, lines, prompt, accent = PALETTE.lantern) {
    const width = 720;
    const lineHeight = 30;
    const height = 150 + lines.length * lineHeight;
    const x = (VIEW.width - width) / 2;
    const y = (VIEW.height - height) / 2 + 20;
    ctx.fillStyle = 'rgba(6,10,17,0.92)';
    ctx.fillRect(x, y, width, height);
    ctx.strokeStyle = '#243a52';
    ctx.lineWidth = 2;
    ctx.strokeRect(x + 1, y + 1, width - 2, height - 2);
    ctx.fillStyle = accent;
    ctx.fillRect(x, y, width, 4);
    text(ctx, title, VIEW.width / 2, y + 62, 40, PALETTE.text, 'center', '700');
    lines.forEach((line, index) => {
      text(ctx, line, VIEW.width / 2, y + 108 + index * lineHeight, 19, PALETTE.muted, 'center', '500');
    });
    if (prompt) text(ctx, prompt, VIEW.width / 2, y + height - 28, 19, accent, 'center', '600');
  }

  function drawLeaderboard(lines, x, y, title) {
    text(ctx, title, x, y, 14, PALETTE.muted, 'left', '700');
    lines.forEach((line, index) => {
      text(ctx, line, x, y + 24 + index * 22, 16, index === 0 ? PALETTE.text : PALETTE.muted, 'left', index === 0 ? '600' : '400');
    });
  }

  function drawAlgorithms(gallery) {
    ctx.fillStyle = PALETTE.backdrop;
    ctx.fillRect(0, 0, VIEW.width, VIEW.height);
    text(ctx, 'FOUR WAYS TO GROW A MAZE', VIEW.width / 2, 86, 34, PALETTE.text, 'center', '700');
    text(ctx, 'each level is carved by one of these, then braided with loops', VIEW.width / 2, 118, 17, PALETTE.muted, 'center', '400');
    const cell = 9;
    gallery.forEach((entry, index) => {
      const ox = 80 + (index % 2) * 590;
      const oy = 170 + Math.floor(index / 2) * 260;
      ctx.fillStyle = '#0a111b';
      ctx.fillRect(ox - 14, oy - 40, 540, 230);
      ctx.strokeStyle = '#1c2f42';
      ctx.strokeRect(ox - 13.5, oy - 39.5, 539, 229);
      text(ctx, entry.label.toUpperCase(), ox, oy - 14, 18, PALETTE.text, 'left', '700');
      text(ctx, entry.note, ox + 300, oy - 14, 12, PALETTE.muted, 'left', '400');
      const grid = entry.grid;
      for (let y = 0; y < grid.height; y += 1) {
        for (let x = 0; x < grid.width; x += 1) {
          const px = ox + x * cell;
          const py = oy + y * cell;
          ctx.fillStyle = '#101a27';
          ctx.fillRect(px, py, cell, cell);
          ctx.strokeStyle = '#3a6a8c';
          ctx.lineWidth = 1;
          ctx.beginPath();
          if (wallAt(grid, x, y, NORTH)) {
            ctx.moveTo(px, py);
            ctx.lineTo(px + cell, py);
          }
          if (wallAt(grid, x, y, EAST)) {
            ctx.moveTo(px + cell, py);
            ctx.lineTo(px + cell, py + cell);
          }
          if (wallAt(grid, x, y, SOUTH)) {
            ctx.moveTo(px, py + cell);
            ctx.lineTo(px + cell, py + cell);
          }
          if (wallAt(grid, x, y, WEST)) {
            ctx.moveTo(px, py);
            ctx.lineTo(px, py + cell);
          }
          ctx.stroke();
        }
      }
    });
    text(ctx, 'Lantern Labyrinth  ·  40 levels  ·  3 ghost minds  ·  speedrun ghosts  ·  local leaderboard', VIEW.width / 2, VIEW.height - 42, 15, PALETTE.muted, 'center', '500');
  }

  function draw(state, screen, ui = {}) {
    time += 1 / 60;
    ctx.save();
    ctx.clearRect(0, 0, VIEW.width, VIEW.height);
    ctx.fillStyle = PALETTE.backdrop;
    ctx.fillRect(0, 0, VIEW.width, VIEW.height);

    if (screen === SCREEN_ALGORITHMS) {
      drawAlgorithms(ui.gallery ?? []);
      ctx.restore();
      return;
    }

    const shake = state.shake > 0 ? state.shake * 14 : 0;
    ctx.save();
    if (shake > 0) ctx.translate((Math.random() - 0.5) * shake, (Math.random() - 0.5) * shake);
    drawMaze(state);
    drawChalk(state);
    drawFlares(state);
    drawItems(state);
    drawActors(state);
    ctx.restore();

    if (screen === SCREEN_TITLE) {
      drawHud(ctx, state, { bestLabel: 'BEST', bestValue: String(ui.best ?? 0), ghostLabel: 'this browser' });
      drawPanel('LANTERN LABYRINTH', [
        'The light is the map. Carry it; the maze remembers.',
        'WASD / arrows to move  ·  Shift sprint  ·  F flare  ·  C chalk  ·  P pause',
      ], 'Press Space or click to enter the dark');
      drawLeaderboard(ui.leaderLines ?? [], 40, VIEW.height - 150, 'LOCAL LEADERBOARD');
      return;
    }

    drawHud(ctx, state, {
      bestLabel: 'BEST',
      bestValue: String(ui.best ?? 0),
      ghostLabel: ui.speedrunBest ? `speedrun ${ui.speedrunBest.toFixed(1)}s` : 'no speedrun yet',
    });
    drawMinimap(ctx, state);
    drawObjectives(ctx, state);
    drawLegend(ctx);

    if (screen === SCREEN_PAUSED) {
      drawPanel('PAUSED', ['The lantern waits.', `Score ${state.score}  ·  Level ${state.level}`], 'Press P to continue');
    } else if (screen === SCREEN_CLEAR) {
      drawPanel('LEVEL CLEAR', [
        `Par ${clockOf(parOf(state.level))}  ·  ${clockOf(state.time)} left on the clock`,
        `Lantern ${Math.round(state.fuel)}%  ·  clear bonus +${state.cleared}`,
        ui.speedrunLine ?? '',
      ], 'Press Space for the next level', PALETTE.exit);
    } else if (screen === SCREEN_OVER) {
      drawPanel('THE LANTERN GOES OUT', [
        `Score ${state.score}  ·  Reached level ${state.level} of ${RUN.maxLevels}`,
        ui.place ? `New local leaderboard place ${ui.place}` : '',
      ], 'Press Space to run again', PALETTE.danger);
      drawLeaderboard(ui.leaderLines ?? [], 40, VIEW.height - 150, 'LOCAL LEADERBOARD');
    } else if (screen === SCREEN_VICTORY) {
      drawPanel('YOU CARRIED THE LIGHT THROUGH', [
        `All ${RUN.maxLevels} levels cleared  ·  Final score ${state.score}`,
        'The labyrinth has no more dark left to give.',
      ], 'Press Space to run again', PALETTE.exit);
    }
  }

  resize();
  window.addEventListener('resize', resize);
  return { draw };
}
