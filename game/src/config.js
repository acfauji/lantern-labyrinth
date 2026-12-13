// Every number and colour the game uses, in one place. The playfield is a fixed
// 1280x720 logical area scaled to the window, so no rule depends on the screen size.
// The maze grid is 27x19 cells of 32px, drawn under a 100px HUD band.

export const VIEW = { width: 1280, height: 720 };
export const HUD_HEIGHT = 100;

export const GRID = { width: 27, height: 19, cell: 32 };
export const ORIGIN = {
  x: (VIEW.width - GRID.width * GRID.cell) / 2,
  y: HUD_HEIGHT + (VIEW.height - HUD_HEIGHT - GRID.height * GRID.cell) / 2,
};

/** The simulation's fixed step: the world advances 60 times a second whatever the display does. */
export const STEP = 1 / 60;

export const PLAYER = {
  speed: 4.8,          // cells a second
  lanternRadius: 6.2,  // cells at full fuel
  minRadius: 1.8,       // cells when the lantern is dry
  invulnerable: 1.6,   // seconds after a hit
};

export const SPRINT = {
  multiplier: 1.7,   // cells a second, relative to a walk
  extraDrain: 2.4,   // lantern percent a second while the sprint holds
  minFuel: 6,        // the lantern stops sprinting below this
};

export const GHOST = {
  speedNear: 2.35,     // cells a second, base
  speedPerLevel: 0.035,
  repath: 0.4,         // seconds between path decisions
  hitRadius: 0.55,     // cell units
  scatter: 2.6,        // seconds ghosts flee after a hit
};

export const LANTERN = {
  drainBase: 1.15,     // percent a second
  drainPerLevel: 0.06,
  oilRestore: 26,      // percent a canister gives
  lowFuel: 22,         // the gauge turns red below this
};

export const RUN = {
  lives: 3,
  keysPerLevel: 3,
  maxLevels: 40,
  timeBase: 78,        // seconds on level 1
  timePerLevel: 0.9,
  timeMin: 46,
  scoreCell: 2,        // for a cell revealed for the first time
  scoreKey: 60,
  scoreOil: 15,
  scoreClear: 120,
};

export const PALETTE = {
  backdrop: '#05080f',
  floor: '#0d1522',
  floorSeen: '#172335',
  floorLit: '#243449',
  wall: '#2e4a63',
  wallSeen: '#3f6182',
  wallLit: '#7fb2d2',
  lantern: '#ffc46b',
  player: '#ffd479',
  exit: '#58e6c0',
  key: '#ffe066',
  oil: '#8ad4ff',
  chaser: '#ff5e8a',
  ambusher: '#c77dff',
  loiterer: '#7ee787',
  trail: '#c99a4a',
  text: '#e8eef8',
  muted: '#8291a8',
  panel: '#0c1420',
  panelEdge: '#1e3145',
  danger: '#ff4d5e',
  good: '#58e6c0',
};

export const FONT = 'system-ui, -apple-system, "Segoe UI", sans-serif';

/** Where the run's best scores and speedrun ghosts live (this browser only). */
export const STORAGE = {
  leaderboard: 'lantern-labyrinth.leaderboard',
  speedruns: 'lantern-labyrinth.speedruns',
};

/** The four generators, in the order levels cycle through them. */
export const ALGORITHMS = ['recursive-backtracker', 'prim', 'hunt-and-kill', 'wilson'];
