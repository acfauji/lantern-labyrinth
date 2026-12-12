// The local leaderboard: the five best runs this browser has seen, each a score, the
// level it ended on and the date. Shown on the title and game-over screens.

import { STORAGE } from '../config.js';

const KEEP = 5;

function read() {
  try {
    const list = JSON.parse(window.localStorage.getItem(STORAGE.leaderboard) ?? '[]');
    return Array.isArray(list) ? list : [];
  } catch {
    return [];
  }
}

function write(list) {
  try {
    window.localStorage.setItem(STORAGE.leaderboard, JSON.stringify(list));
  } catch {
    // Storage can be off; the board then lasts this visit only.
  }
}

export function topScores() {
  return read();
}

/** Add a finished run, keeping the best five. Returns the new list and the place it took (1-based) or 0. */
export function recordScore(score, level) {
  const list = read();
  const entry = { score, level, at: new Date().toISOString().slice(0, 10) };
  list.push(entry);
  list.sort((a, b) => b.score - a.score);
  const kept = list.slice(0, KEEP);
  write(kept);
  const place = kept.indexOf(entry) + 1;
  return { list: kept, place };
}

export function bestScore() {
  const list = read();
  return list.length > 0 ? list[0].score : 0;
}
