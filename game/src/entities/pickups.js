// Keys, oil and the exit gate: what the player can pick up or open, and the small
// events the world reacts to. Each item is a cell with a `got` flag.

import { RUN } from '../config.js';

export const PICK_KEY = 1;
export const PICK_OIL = 2;
export const EXIT_LOCKED = 4;
export const EXIT_OPEN = 8;

export function collectPickups(level, x, y, keysHeld) {
  let events = 0;
  for (const key of level.keys) {
    if (!key.got && key.x === x && key.y === y) {
      key.got = true;
      events |= PICK_KEY;
    }
  }
  for (const can of level.oil) {
    if (!can.got && can.x === x && can.y === y) {
      can.got = true;
      events |= PICK_OIL;
    }
  }
  if (level.exit.x === x && level.exit.y === y) {
    events |= keysHeld >= RUN.keysPerLevel ? EXIT_OPEN : EXIT_LOCKED;
  }
  return events;
}

export function keysHeld(level) {
  return level.keys.filter((key) => key.got).length;
}
