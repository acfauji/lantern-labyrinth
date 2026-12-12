// Speedrun ghosts: the fastest clear of each level is kept, with the player's
// position sampled ten times a second, and replayed as a translucent runner beside
// you on your next attempt. Beating it overwrites it; it lives in this browser.

import { STORAGE } from '../config.js';

function readAll() {
  try {
    return JSON.parse(window.localStorage.getItem(STORAGE.speedruns) ?? '{}');
  } catch {
    return {};
  }
}

function writeAll(all) {
  try {
    window.localStorage.setItem(STORAGE.speedruns, JSON.stringify(all));
  } catch {
    // Storage can be off; the ghost then lasts this visit only.
  }
}

export function loadSpeedrun(level) {
  const all = readAll();
  const run = all[String(level)];
  return run && Array.isArray(run.samples) ? run : null;
}

/** Store a clear if it is faster than the level's best; returns the previous best time or null. */
export function saveSpeedrun(level, seconds, samples) {
  const all = readAll();
  const previous = all[String(level)];
  if (previous && previous.seconds <= seconds) return previous.seconds;
  all[String(level)] = { seconds: Math.round(seconds * 100) / 100, samples };
  writeAll(all);
  return previous ? previous.seconds : null;
}
