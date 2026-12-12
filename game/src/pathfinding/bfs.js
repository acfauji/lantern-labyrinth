// Breadth-first search over the maze's open passages. Distances come back as a flat
// array (-1 for unreachable) with a parent array, so callers can both measure and
// reconstruct a shortest path in cells.

import { indexOf, openDirs } from '../level-gen/grid.js';

export function bfsFrom(grid, startX, startY) {
  const size = grid.width * grid.height;
  const dist = new Int32Array(size).fill(-1);
  const parent = new Int32Array(size).fill(-1);
  const queue = new Int32Array(size);
  let head = 0;
  let tail = 0;
  const start = indexOf(grid, startX, startY);
  dist[start] = 0;
  queue[tail++] = start;
  while (head < tail) {
    const at = queue[head++];
    const x = at % grid.width;
    const y = (at - x) / grid.width;
    for (const dir of openDirs(grid, x, y)) {
      const next = indexOf(grid, x + dir.dx, y + dir.dy);
      if (dist[next] !== -1) continue;
      dist[next] = dist[at] + 1;
      parent[next] = at;
      queue[tail++] = next;
    }
  }
  return { dist, parent };
}

/** The shortest path from `from` to `to` as [x,y] pairs, or null when unreachable. */
export function shortestPath(grid, from, to) {
  const { parent, dist } = bfsFrom(grid, from.x, from.y);
  const target = indexOf(grid, to.x, to.y);
  if (dist[target] === -1) return null;
  const path = [];
  let at = target;
  while (at !== -1) {
    const x = at % grid.width;
    path.push({ x, y: (at - x) / grid.width });
    at = parent[at];
  }
  path.reverse();
  return path;
}

/** The reachable cell farthest from (x,y), used for the exit and spawns. */
export function farthestCell(grid, x, y) {
  const { dist } = bfsFrom(grid, x, y);
  let best = -1;
  let bestX = x;
  let bestY = y;
  for (let i = 0; i < dist.length; i += 1) {
    if (dist[i] > best) {
      best = dist[i];
      bestX = i % grid.width;
      bestY = (i - bestX) / grid.width;
    }
  }
  return { x: bestX, y: bestY, distance: best };
}
