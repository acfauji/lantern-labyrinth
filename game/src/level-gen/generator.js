// Builds one level: choose a generator, carve the maze, braid a few dead ends into
// loops, then place the start, the exit, the keys, the oil and the ghost dens by
// distance from the start. A level's maze depends only on its number, so a speedrun
// ghost recorded on level 7 runs the same level 7 every time.

import { createGrid, DIRS, indexOf, openDirs, carve, inBounds } from './grid.js';
import { carveRecursiveBacktracker } from './recursive-backtracker.js';
import { carvePrim } from './prim.js';
import { carveHuntAndKill } from './hunt-and-kill.js';
import { carveWilson } from './wilson.js';
import { bfsFrom, farthestCell } from '../pathfinding/bfs.js';
import { createRandom, shuffle, pick } from '../random.js';
import { ALGORITHMS, GRID, RUN } from '../config.js';

const GENERATORS = {
  'recursive-backtracker': carveRecursiveBacktracker,
  prim: carvePrim,
  'hunt-and-kill': carveHuntAndKill,
  wilson: carveWilson,
};

/** The seed a level's maze is built from: level number alone, never the run's seed. */
export function levelSeed(level) {
  return (Math.imul(level, 0x9e3779b9) ^ 0x5bd1e995) >>> 0;
}

/** Every reachable cell, grouped by distance from the start. */
function cellsByDistance(grid, start) {
  const { dist } = bfsFrom(grid, start.x, start.y);
  const buckets = [];
  let max = 0;
  for (let i = 0; i < dist.length; i += 1) {
    if (dist[i] < 0) continue;
    if (dist[i] > max) max = dist[i];
    (buckets[dist[i]] ??= []).push({ x: i % grid.width, y: Math.floor(i / grid.width) });
  }
  return { buckets, max };
}

function braid(grid, random, chance) {
  for (let y = 1; y < grid.height - 1; y += 1) {
    for (let x = 1; x < grid.width - 1; x += 1) {
      const open = openDirs(grid, x, y);
      if (open.length !== 1) continue;
      if (random() > chance) continue;
      const candidates = DIRS.filter((dir) => inBounds(grid, x + dir.dx, y + dir.dy) && !open.includes(dir));
      if (candidates.length > 0) carve(grid, x, y, pick(random, candidates));
    }
  }
}

export function generateLevel(level) {
  const random = createRandom(levelSeed(level));
  const grid = createGrid(GRID.width, GRID.height);
  const algorithm = ALGORITHMS[(level - 1) % ALGORITHMS.length];
  const info = GENERATORS[algorithm](grid, random);

  // Loops grow with the level: fewer dead ends, more ways to circle a ghost.
  braid(grid, random, Math.min(0.55, 0.1 + level * 0.02));

  const start = { x: 1, y: 1 };
  const exit = farthestCell(grid, start.x, start.y);
  const { buckets, max } = cellsByDistance(grid, start);
  const reachable = [];
  for (let d = 2; d < buckets.length; d += 1) {
    for (const cell of buckets[d] ?? []) reachable.push({ ...cell, distance: d });
  }
  shuffle(random, reachable);

  const taken = new Set([`${start.x},${start.y}`, `${exit.x},${exit.y}`]);
  const claim = (near, span) => {
    const target = Math.floor(max * near);
    let best = null;
    let bestGap = Infinity;
    for (const cell of reachable) {
      if (taken.has(`${cell.x},${cell.y}`)) continue;
      const gap = Math.abs(cell.distance - target);
      if (gap < bestGap) {
        bestGap = gap;
        best = cell;
      }
      if (gap <= span) break;
    }
    if (best) taken.add(`${best.x},${best.y}`);
    return best;
  };

  const keys = [];
  for (let i = 0; i < RUN.keysPerLevel; i += 1) {
    const cell = claim(0.35 + i * 0.22, 3);
    if (cell) keys.push({ x: cell.x, y: cell.y, got: false });
  }
  const oil = [];
  const cans = 3 + Math.min(3, Math.floor(level / 8));
  for (let i = 0; i < cans; i += 1) {
    const cell = claim(0.15 + random() * 0.8, 2);
    if (cell) oil.push({ x: cell.x, y: cell.y, got: false });
  }
  const ghostSpawns = [];
  const ghosts = 1 + Math.min(2, Math.floor((level - 1) / 6));
  for (let i = 0; i < ghosts; i += 1) {
    const cell = claim(0.55 + i * 0.15, 3);
    if (cell) ghostSpawns.push({ x: cell.x, y: cell.y });
  }

  return {
    level,
    grid,
    start,
    exit: { x: exit.x, y: exit.y },
    keys,
    oil,
    ghostSpawns,
    algorithm,
    algorithmLabel: info.label,
    maxDistance: max,
    seed: levelSeed(level),
  };
}

export { indexOf };
