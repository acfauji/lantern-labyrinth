// The maze grid: a cell per square with four wall flags and a visited mark. The
// generators carve passages by removing shared walls; everything else reads walls.

export const NORTH = 1;
export const EAST = 2;
export const SOUTH = 4;
export const WEST = 8;

export const DIRS = [
  { bit: NORTH, dx: 0, dy: -1, opposite: SOUTH, key: 'n' },
  { bit: EAST, dx: 1, dy: 0, opposite: WEST, key: 'e' },
  { bit: SOUTH, dx: 0, dy: 1, opposite: NORTH, key: 's' },
  { bit: WEST, dx: -1, dy: 0, opposite: EAST, key: 'w' },
];

export function createGrid(width, height) {
  const cells = new Uint8Array(width * height).fill(NORTH | EAST | SOUTH | WEST);
  const seen = new Uint8Array(width * height);
  return { width, height, cells, seen };
}

export function indexOf(grid, x, y) {
  return y * grid.width + x;
}

export function inBounds(grid, x, y) {
  return x >= 0 && y >= 0 && x < grid.width && y < grid.height;
}

export function wallAt(grid, x, y, bit) {
  return (grid.cells[indexOf(grid, x, y)] & bit) !== 0;
}

/** Remove the wall between (x,y) and its neighbour in direction `dir`. */
export function carve(grid, x, y, dir) {
  const nx = x + dir.dx;
  const ny = y + dir.dy;
  if (!inBounds(grid, nx, ny)) return false;
  grid.cells[indexOf(grid, x, y)] &= ~dir.bit;
  grid.cells[indexOf(grid, nx, ny)] &= ~dir.opposite;
  return true;
}

/** The directions out of (x,y) that lead somewhere with the wall removed. */
export function openDirs(grid, x, y) {
  const out = [];
  for (const dir of DIRS) {
    if ((grid.cells[indexOf(grid, x, y)] & dir.bit) === 0 && inBounds(grid, x + dir.dx, y + dir.dy)) out.push(dir);
  }
  return out;
}

export function neighbours(grid, x, y) {
  const out = [];
  for (const dir of DIRS) {
    const nx = x + dir.dx;
    const ny = y + dir.dy;
    if (inBounds(grid, nx, ny)) out.push({ x: nx, y: ny, dir });
  }
  return out;
}
