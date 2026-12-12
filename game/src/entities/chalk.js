// Chalk marks: the runner's trail of intent. A press of C scratches an X on the
// floor the player stands on and pins it to the map, so a junction visited once
// with the wrong plan can be re-read at a glance — the route you meant, kept where
// the dark hides it.

export const CHALK = {
  max: 12,        // marks a level keeps; the oldest falls off
};

/** Toggle a mark on the cell the player stands on. */
export function toggleChalk(state) {
  const x = Math.round(state.player.x);
  const y = Math.round(state.player.y);
  const at = state.chalk.findIndex((mark) => mark.x === x && mark.y === y);
  if (at !== -1) {
    state.chalk.splice(at, 1);
    return true;
  }
  state.chalk.push({ x, y });
  if (state.chalk.length > CHALK.max) state.chalk.shift();
  state.message = 'Chalk on the floor';
  state.messageTimer = 1.2;
  return true;
}
