// Keyboard and pointer input. A held direction is the most recent one pressed;
// one-shot presses (confirm, pause) are queued as bit flags and taken once by the
// loop, so a press between two frames is never lost and never counted twice.

export const ACTION_CONFIRM = 1;
export const ACTION_PAUSE = 2;
export const ACTION_FLARE = 4;
export const ACTION_CHALK = 8;

const DIRECTION_KEYS = {
  ArrowUp: 0, KeyW: 0,
  ArrowRight: 1, KeyD: 1,
  ArrowDown: 2, KeyS: 2,
  ArrowLeft: 3, KeyA: 3,
};
const CONFIRM = new Set(['Space', 'Enter']);
const PAUSE = new Set(['KeyP', 'Escape']);
const FLARE = new Set(['KeyF']);
const CHALK = new Set(['KeyC']);
const SPRINT_MODIFIER = new Set(['ShiftLeft', 'ShiftRight']);

export function createInput(target) {
  const held = [];
  let actions = 0;
  let sprinting = false;

  window.addEventListener('keydown', (event) => {
    if (SPRINT_MODIFIER.has(event.code)) {
      sprinting = true;
      event.preventDefault();
      return;
    }
    if (event.code in DIRECTION_KEYS) {
      const dir = DIRECTION_KEYS[event.code];
      const at = held.indexOf(dir);
      if (at !== -1) held.splice(at, 1);
      held.push(dir);
    } else if (CONFIRM.has(event.code)) {
      if (!event.repeat) actions |= ACTION_CONFIRM;
    } else if (PAUSE.has(event.code)) {
      if (!event.repeat) actions |= ACTION_PAUSE;
    } else if (FLARE.has(event.code)) {
      if (!event.repeat) actions |= ACTION_FLARE;
    } else if (CHALK.has(event.code)) {
      if (!event.repeat) actions |= ACTION_CHALK;
    } else {
      return;
    }
    event.preventDefault();
  });
  window.addEventListener('keyup', (event) => {
    if (SPRINT_MODIFIER.has(event.code)) {
      sprinting = false;
      return;
    }
    if (event.code in DIRECTION_KEYS) {
      const at = held.indexOf(DIRECTION_KEYS[event.code]);
      if (at !== -1) held.splice(at, 1);
    }
  });
  window.addEventListener('blur', () => {
    held.length = 0;
    sprinting = false;
  });
  target.addEventListener('pointerdown', () => {
    actions |= ACTION_CONFIRM;
  });

  return {
    direction() {
      return held.length > 0 ? held[held.length - 1] : -1;
    },
    sprinting() {
      return sprinting;
    },
    takeActions() {
      const taken = actions;
      actions = 0;
      return taken;
    },
  };
}
