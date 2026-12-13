// Boot and the one loop: input every frame, the world in fixed 1/60 s steps, the
// renderer paints what is there. Screens: title, play, paused, level clear, game
// over, victory. ?seed=N fixes the run's ghost rolls; ?shot=NAME stages a
// screenshot scene (see shots.js) and sets window.__shotReady when it is painted.

import { STEP } from './config.js';
import { createRandom } from './random.js';
import { createWorld, stepWorld, EVENT_HIT, EVENT_KEY, EVENT_OIL, EVENT_CLEAR, EVENT_DEAD, EVENT_LOCKED } from './world.js';
import { createInput, ACTION_CONFIRM, ACTION_PAUSE, ACTION_FLARE, ACTION_CHALK } from './input.js';
import { castFlare } from './entities/flare.js';
import { toggleChalk } from './entities/chalk.js';
import { revealCells } from './world.js';
import {
  createRenderer,
  SCREEN_TITLE,
  SCREEN_PLAY,
  SCREEN_PAUSED,
  SCREEN_CLEAR,
  SCREEN_OVER,
  SCREEN_VICTORY,
  SCREEN_ALGORITHMS,
} from './render/renderer.js';
import { topScores, recordScore, bestScore } from './hud/leaderboard.js';
import { loadSpeedrun, saveSpeedrun } from './replay/speedrun.js';
import { buildGallery, stageShot } from './shots.js';

const MAX_FRAME = 0.25;

const params = new URLSearchParams(window.location.search);
const shot = params.get('shot');
const seedParam = Number.parseInt(params.get('seed') ?? '', 10);
const seed = Number.isInteger(seedParam) ? seedParam : Math.floor(Math.random() * 4294967296);

const canvas = document.getElementById('game');
const statusLine = document.getElementById('status');
const renderer = createRenderer(canvas);

function leaderLines() {
  const list = topScores();
  if (list.length === 0) return ['No runs yet - be the first.'];
  return list.map((entry, index) => `${index + 1}.  ${entry.score}  ·  level ${entry.level}  ·  ${entry.at}`);
}

function announce(message) {
  statusLine.textContent = message;
}

// ---- screenshot scenes -------------------------------------------------------

function runShot(name) {
  let drawOnce;
  if (name === 'algorithms') {
    const gallery = buildGallery();
    const demo = createWorld(3, seed);
    drawOnce = () => renderer.draw(demo, SCREEN_ALGORITHMS, { gallery });
  } else {
    const level = name === 'hunt' ? 15 : name === 'victory' ? 9 : 7;
    const state = createWorld(level, seed);
    state.speedrun = loadSpeedrun(level);
    stageShot(name, state);
    const screen = name === 'victory' ? SCREEN_CLEAR : SCREEN_PLAY;
    const ui = {
      best: bestScore(),
      leaderLines: leaderLines(),
      speedrunBest: state.speedrun ? state.speedrun.seconds : null,
      speedrunLine: state.speedrun ? `Speedrun ghost ${state.speedrun.seconds.toFixed(1)}s` : 'No speedrun ghost yet',
      place: 0,
    };
    drawOnce = () => renderer.draw(state, screen, ui);
  }
  // Paint every frame: a canvas changed once during module evaluation may not
  // reach a composited frame before the screenshot, a running loop always does.
  function frame() {
    drawOnce();
    window.__shotReady = true;
    requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);
}

// ---- the game ----------------------------------------------------------------

function runGame() {
  const input = createInput(canvas);
  let screen = SCREEN_TITLE;
  let runSeed = seed;
  let level = 1;
  let runScore = 0;
  let state = createWorld(level, runSeed);
  state.speedrun = loadSpeedrun(level);
  let best = bestScore();
  let accumulator = 0;
  let last = performance.now();
  let place = 0;
  let speedrunLine = '';

  function openLevel(next) {
    level = next;
    state = createWorld(level, runSeed);
    state.speedrun = loadSpeedrun(level);
    accumulator = 0;
    screen = SCREEN_PLAY;
    announce(`Level ${level}. ${state.ghosts.length} ghosts.`);
  }

  function finishRun() {
    runScore += state.score;
    const result = recordScore(runScore, state.level);
    place = result.place;
    best = bestScore();
    screen = SCREEN_OVER;
    announce(`Game over. Score ${runScore}.`);
  }

  function clearLevel() {
    runScore += state.score;
    const previous = saveSpeedrun(state.level, state.elapsed, state.samples);
    speedrunLine = previous === null
      ? `New speedrun ghost: ${state.elapsed.toFixed(1)}s`
      : state.elapsed < previous
        ? `Speedrun beaten: ${previous.toFixed(1)}s -> ${state.elapsed.toFixed(1)}s`
        : `Speedrun best stays ${previous.toFixed(1)}s`;
    screen = SCREEN_CLEAR;
    announce(`Level ${level} clear. Score ${runScore}.`);
  }

  function handleActions() {
    const actions = input.takeActions();
    if (screen === SCREEN_TITLE && actions & ACTION_CONFIRM) {
      runSeed = Math.floor(Math.random() * 4294967296);
      runScore = 0;
      openLevel(1);
    } else if (screen === SCREEN_CLEAR && actions & ACTION_CONFIRM) {
      if (level >= 40) {
        screen = SCREEN_VICTORY;
        announce(`Victory. Score ${runScore}.`);
      } else {
        openLevel(level + 1);
      }
    } else if ((screen === SCREEN_OVER || screen === SCREEN_VICTORY) && actions & ACTION_CONFIRM) {
      runScore = 0;
      screen = SCREEN_TITLE;
      state = createWorld(3, runSeed);
    } else if (screen === SCREEN_PLAY && actions & ACTION_FLARE) {
      castFlare(state, revealCells) || announce('The lantern is too low for a flare');
    } else if (screen === SCREEN_PLAY && actions & ACTION_CHALK) {
      toggleChalk(state);
    } else if (screen === SCREEN_PLAY && actions & ACTION_PAUSE) {
      screen = SCREEN_PAUSED;
      announce('Paused.');
    } else if (screen === SCREEN_PAUSED && actions & (ACTION_PAUSE | ACTION_CONFIRM)) {
      screen = SCREEN_PLAY;
      announce('Playing.');
    }
  }

  function step() {
    const events = stepWorld(state, STEP, input.direction(), input.sprinting());
    if (events & EVENT_KEY) announce(`Key ${state.keys}.`);
    if (events & EVENT_OIL) announce('Lantern refilled.');
    if (events & EVENT_LOCKED) announce('The gate is locked.');
    if (events & EVENT_HIT) announce(state.lives > 0 ? `Hit. ${state.lives} lives left.` : 'Hit.');
    if (events & EVENT_CLEAR) {
      clearLevel();
      return;
    }
    if (events & EVENT_DEAD) finishRun();
  }

  function frame(now) {
    requestAnimationFrame(frame);
    accumulator += Math.min((now - last) / 1000, MAX_FRAME);
    last = now;
    handleActions();
    if (screen === SCREEN_PLAY) {
      while (accumulator >= STEP && screen === SCREEN_PLAY) {
        step();
        accumulator -= STEP;
      }
    } else {
      accumulator = 0;
    }
    renderer.draw(state, screen, {
      best,
      leaderLines: leaderLines(),
      speedrunBest: state.speedrun ? state.speedrun.seconds : null,
      speedrunLine,
      place,
    });
  }

  document.addEventListener('visibilitychange', () => {
    if (document.hidden && screen === SCREEN_PLAY) {
      screen = SCREEN_PAUSED;
      announce('Paused.');
    }
  });

  announce('Lantern Labyrinth. Press Space to start.');
  requestAnimationFrame(frame);
}

if (shot) runShot(shot);
else runGame();
