// The run's rules and state, with no drawing in it: one level's maze, the lantern's
// fuel, the clock, the keys, the ghosts and the score. step() advances a fixed tick
// and returns what happened as bit flags, so the screen and the renderer react
// without the world knowing anything about them.

import { createRandom } from './random.js';
import { generateLevel } from './level-gen/generator.js';
import { createPlayer, updatePlayer, playerPosition, respawnPlayer } from './entities/player.js';
import { collectPickups, keysHeld, PICK_KEY, PICK_OIL, EXIT_LOCKED, EXIT_OPEN } from './entities/pickups.js';
import { stepFlares } from './entities/flare.js';
import { createGhosts, PERSONALITIES } from './ghost-ai/roster.js';
import { updateGhost, ghostPosition, scatterGhosts } from './ghost-ai/ghost.js';
import { LANTERN, PLAYER, RUN, GHOST , SPRINT } from './config.js';

export const EVENT_HIT = 1;
export const EVENT_KEY = 2;
export const EVENT_OIL = 4;
export const EVENT_LOCKED = 8;
export const EVENT_CLEAR = 16;
export const EVENT_DEAD = 32;

export function createWorld(levelNumber, runSeed) {
  const random = createRandom(runSeed);
  const level = generateLevel(levelNumber);
  const player = createPlayer(level.start);
  const ghosts = createGhosts(level, random);
  const revealed = new Uint8Array(level.grid.width * level.grid.height);
  const state = {
    level: levelNumber,
    levelData: level,
    grid: level.grid,
    player,
    ghosts,
    random,
    score: 0,
    lives: RUN.lives,
    fuel: 100,
    time: Math.max(RUN.timeMin, RUN.timeBase - (levelNumber - 1) * RUN.timePerLevel),
    keys: 0,
    elapsed: 0,
    status: 'play',
    message: '',
    messageTimer: 0,
    shake: 0,
    cleared: 0,
    revealed,
    samples: [],
    speedrun: null,
    speedrunIndex: 0,
    flash: 0,
    flares: [],
    chalk: [],
  };
  revealAround(state, player.x, player.y, true);
  return state;
}

/** Reveal a circle of the maze for good; the flare's reveal keeps what it touched. */
export function revealCells(state, x, y, radius) {
  const r = Math.ceil(radius);
  let gained = 0;
  for (let dy = -r; dy <= r; dy += 1) {
    for (let dx = -r; dx <= r; dx += 1) {
      const nx = x + dx;
      const ny = y + dy;
      if (nx < 0 || ny < 0 || nx >= state.grid.width || ny >= state.grid.height) continue;
      if (Math.hypot(dx, dy) > radius) continue;
      const at = ny * state.grid.width + nx;
      if (!state.revealed[at]) {
        state.revealed[at] = 1;
        gained += 1;
      }
    }
  }
  if (gained > 0) state.score += gained * RUN.scoreCell;
}

/** Radius in cells the lantern lights at the current fuel. */
export function lanternRadius(fuel) {
  return PLAYER.minRadius + (PLAYER.lanternRadius - PLAYER.minRadius) * Math.max(0, Math.min(1, fuel / 100));
}

function revealAround(state, x, y, force) {
  const radius = force ? 3 : lanternRadius(state.fuel);
  const r = Math.ceil(radius);
  let gained = 0;
  for (let dy = -r; dy <= r; dy += 1) {
    for (let dx = -r; dx <= r; dx += 1) {
      const nx = x + dx;
      const ny = y + dy;
      if (nx < 0 || ny < 0 || nx >= state.grid.width || ny >= state.grid.height) continue;
      if (Math.hypot(dx, dy) > radius) continue;
      const at = ny * state.grid.width + nx;
      if (!state.revealed[at]) {
        state.revealed[at] = 1;
        gained += 1;
      }
    }
  }
  if (gained > 0) state.score += gained * RUN.scoreCell;
}

function sameCell(a, b) {
  return Math.round(a.x) === Math.round(b.x) && Math.round(a.y) === Math.round(b.y);
}

/**
 * One fixed step. `wantedDir` is a direction index (see grid DIRS) or -1.
 * Returns a bit mask of EVENT_*.
 */
export function stepWorld(state, dt, wantedDir, sprint = false) {
  if (state.status !== 'play') return 0;
  stepFlares(state, dt);
  const sprinting = Boolean(sprint) && state.fuel > SPRINT.minFuel && (state.player.moving || wantedDir >= 0);
  state.sprinting = sprinting;
  let events = 0;
  state.elapsed += dt;
  state.time = Math.max(0, state.time - dt);
  state.fuel = Math.max(0, state.fuel - (LANTERN.drainBase + state.level * LANTERN.drainPerLevel) * dt - (sprinting ? SPRINT.extraDrain * dt : 0));
  if (state.messageTimer > 0) state.messageTimer = Math.max(0, state.messageTimer - dt);
  if (state.shake > 0) state.shake = Math.max(0, state.shake - dt);

  const arrived = updatePlayer(state.player, state.grid, dt, wantedDir, sprinting ? SPRINT.multiplier : 1);
  revealAround(state, state.player.x, state.player.y, false);

  if (arrived) {
    const picked = collectPickups(state.levelData, arrived.x, arrived.y, keysHeld(state.levelData));
    if (picked & PICK_KEY) {
      state.keys = keysHeld(state.levelData);
      state.score += RUN.scoreKey;
      events |= EVENT_KEY;
      state.message = state.keys >= RUN.keysPerLevel ? 'All keys! The gate is open.' : `Key ${state.keys}/${RUN.keysPerLevel}`;
      state.messageTimer = 2.2;
    }
    if (picked & PICK_OIL) {
      state.fuel = Math.min(100, state.fuel + LANTERN.oilRestore);
      state.score += RUN.scoreOil;
      events |= EVENT_OIL;
      state.message = 'Lantern refilled';
      state.messageTimer = 1.8;
    }
    if (picked & EXIT_OPEN) {
      state.status = 'clear';
      state.cleared = Math.round(state.time * 2 + state.fuel + RUN.scoreClear);
      state.score += state.cleared;
      events |= EVENT_CLEAR;
      return events;
    }
    if (picked & EXIT_LOCKED) {
      events |= EVENT_LOCKED;
      state.message = `The gate holds ${RUN.keysPerLevel - state.keys} more key${RUN.keysPerLevel - state.keys === 1 ? '' : 's'}`;
      state.messageTimer = 2;
    }
  }

  for (const ghost of state.ghosts) {
    updateGhost(ghost, {
      grid: state.grid,
      player: state.player,
      level: state.level,
      random: state.random,
      dt,
      personalities: PERSONALITIES,
    });
  }

  if (state.player.invulnerable === 0) {
    const at = playerPosition(state.player);
    for (const ghost of state.ghosts) {
      const g = ghostPosition(ghost);
      if (Math.hypot(g.x - at.x, g.y - at.y) < GHOST.hitRadius) {
        state.lives -= 1;
        state.shake = 0.35;
        state.fuel = Math.max(0, state.fuel - 12);
        events |= EVENT_HIT;
        if (state.lives <= 0) {
          state.status = 'over';
          events |= EVENT_DEAD;
        } else {
          respawnPlayer(state.player, state.levelData.start);
          scatterGhosts(state.ghosts);
          state.message = 'The dark took a life';
          state.messageTimer = 2.2;
        }
        break;
      }
    }
  }

  if (state.time <= 0 && state.status === 'play') {
    state.status = 'over';
    events |= EVENT_DEAD;
  }

  if (Math.floor(state.elapsed * 10) > state.samples.length) {
    const at = playerPosition(state.player);
    state.samples.push({ t: state.elapsed, x: at.x, y: at.y });
  }
  return events;
}

/** Where the recorded speedrun ghost is at the current elapsed time, or null. */
export function speedrunPosition(state) {
  const run = state.speedrun;
  if (!run || !run.samples || run.samples.length === 0) return null;
  const samples = run.samples;
  while (state.speedrunIndex < samples.length - 1 && samples[state.speedrunIndex + 1].t <= state.elapsed) {
    state.speedrunIndex += 1;
  }
  const a = samples[state.speedrunIndex];
  const b = samples[Math.min(samples.length - 1, state.speedrunIndex + 1)] ?? a;
  if (state.elapsed > b.t + 2) return null;
  const span = Math.max(0.001, b.t - a.t);
  const t = Math.max(0, Math.min(1, (state.elapsed - a.t) / span));
  return { x: a.x + (b.x - a.x) * t, y: a.y + (b.y - a.y) * t };
}

export { sameCell };
