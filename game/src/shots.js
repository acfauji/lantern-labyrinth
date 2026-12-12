// The screenshot scenes behind ?shot=cover|algorithms|hunt|victory. Each one plays
// the real rules forward with a small autopilot, so the frame is what a short run
// really looks like, and the same seed always gives the same frame. The gallery is
// the four generators drawn side by side.

import { DIRS, createGrid } from './level-gen/grid.js';
import { carveRecursiveBacktracker } from './level-gen/recursive-backtracker.js';
import { carvePrim } from './level-gen/prim.js';
import { carveHuntAndKill } from './level-gen/hunt-and-kill.js';
import { carveWilson } from './level-gen/wilson.js';
import { shortestPath } from './pathfinding/bfs.js';
import { stepWorld, EVENT_CLEAR, EVENT_DEAD } from './world.js';
import { keysHeld } from './entities/pickups.js';
import { ghostPosition } from './ghost-ai/ghost.js';
import { playerPosition } from './entities/player.js';
import { createRandom } from './random.js';
import { STEP } from './config.js';

/** The next direction for the autopilot: toward the nearest key, else the exit. */
function autopilot(state) {
  const player = state.player;
  if (player.moving) return player.facing;
  let target = state.levelData.exit;
  let best = Infinity;
  for (const key of state.levelData.keys) {
    if (key.got) continue;
    const path = shortestPath(state.grid, { x: player.x, y: player.y }, key);
    if (path && path.length < best) {
      best = path.length;
      target = key;
    }
  }
  const path = shortestPath(state.grid, { x: player.x, y: player.y }, target);
  if (!path || path.length < 2) return -1;
  const next = path[1];
  const dx = next.x - player.x;
  const dy = next.y - player.y;
  return DIRS.findIndex((dir) => dir.dx === dx && dir.dy === dy);
}

function nearestGhost(state) {
  const at = playerPosition(state.player);
  let best = Infinity;
  for (const ghost of state.ghosts) {
    const g = ghostPosition(ghost);
    best = Math.min(best, Math.hypot(g.x - at.x, g.y - at.y));
  }
  return best;
}

function advance(state, seconds, stop) {
  const steps = Math.round(seconds / STEP);
  for (let i = 0; i < steps; i += 1) {
    const events = stepWorld(state, STEP, autopilot(state));
    if (events & EVENT_CLEAR) return 'clear';
    if (events & EVENT_DEAD) return 'dead';
    if (stop && stop(state)) return 'stop';
  }
  return 'time';
}

/** Stand still until a ghost is close enough to read in the lantern light. */
function waitForGhost(state, seconds, near = 2.6) {
  const steps = Math.round(seconds / STEP);
  for (let i = 0; i < steps; i += 1) {
    if (nearestGhost(state) <= near) return;
    if (state.time < 5) state.time = 30; // keep the scene simulating for the still
    stepWorld(state, STEP, -1);
  }
}

export function buildGallery() {
  const entries = [
    { label: 'Recursive Backtracker', note: 'one long thread, few junctions', carve: carveRecursiveBacktracker },
    { label: 'Randomized Prim', note: 'bushy, many choices', carve: carvePrim },
    { label: 'Hunt and Kill', note: 'sweeping scan, short joins', carve: carveHuntAndKill },
    { label: 'Wilson', note: 'uniform spanning tree, unbiased', carve: carveWilson },
  ];
  return entries.map((entry, index) => {
    const grid = createGrid(25, 17);
    entry.carve(grid, createRandom(1000 + index * 77));
    return { label: entry.label, note: entry.note, grid };
  });
}

/** Stage the named scene on `state`; returns nothing, the state carries the frame. */
export function stageShot(name, state) {
  if (name === 'cover') {
    state.player.invulnerable = 9999;
    advance(state, 90, (s) => keysHeld(s.levelData) >= 3);
    advance(state, 90, (s) => Math.hypot(s.player.x - s.levelData.exit.x, s.player.y - s.levelData.exit.y) <= 4);
    // Keep the still alive: a screenshot scene wants the chase, not a death.
    state.status = 'play';
    state.lives = 3;
    state.time = 50;
    state.player.invulnerable = 999;
    waitForGhost(state, 45, 3.2);
    state.player.invulnerable = 0;
    state.lives = 3;
    state.fuel = 100;
    state.message = '';
    state.messageTimer = 0;
  } else if (name === 'hunt') {
    advance(state, 12, null);
    state.status = 'play';
    state.lives = 3;
    state.time = 50;
    state.player.invulnerable = 999;
    waitForGhost(state, 45);
    state.player.invulnerable = 0;
    state.fuel = 14;
    state.message = 'The lantern is low';
    state.messageTimer = 1.6;
  } else if (name === 'victory') {
    advance(state, 60, null);
    for (const key of state.levelData.keys) key.got = true;
    state.keys = 3;
    state.lives = 3;
    state.status = 'clear';
    state.cleared = 182;
    state.score += 182;
    state.message = '';
    state.messageTimer = 0;
  }
}
