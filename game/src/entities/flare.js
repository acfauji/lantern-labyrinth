// The flare: the player's tool for buying back the dark. Casting one burns a
// slice of the lantern's own fuel to light a wide ring for a few seconds and keep
// everything it touched on the map — a real trade, the kind that turns a stuck
// run into a route, and a careless press into a dimmer lantern.

import { lanternRadius } from '../world.js';

export const FLARE = {
  cost: 18,        // lantern fuel a cast burns
  radius: 8.5,     // cells the burst lights and keeps
  life: 3.2,       // seconds the burst glows
  minFuel: 24,     // refusing a cast the lantern could not survive
};

/** A cast needs fuel the run can still live on. */
export function canCastFlare(state) {
  return state.fuel >= FLARE.minFuel;
}

/**
 * Cast at the player's cell. Reveals the burst for good and lights it briefly.
 * Returns true when the cast happened, false when the lantern was too low.
 */
export function castFlare(state, revealAround) {
  if (!canCastFlare(state)) return false;
  state.fuel = Math.max(0, state.fuel - FLARE.cost);
  state.flares.push({ x: state.player.x, y: state.player.y, life: FLARE.life });
  revealAround(state, state.player.x, state.player.y, FLARE.radius);
  state.message = 'A flare burns the dark open';
  state.messageTimer = 1.6;
  return true;
}

/** Tick every burst; called once per fixed step. */
export function stepFlares(state, dt) {
  for (const flare of state.flares) flare.life = Math.max(0, flare.life - dt);
  state.flares = state.flares.filter((flare) => flare.life > 0);
}

/** Cells a second the flare keeps feeding light, for the fog layer. */
export function flareLight(state, x, y) {
  let best = 0;
  for (const flare of state.flares) {
    const d = Math.hypot(x - flare.x, y - flare.y);
    if (d <= FLARE.radius) {
      const value = 0.5 + 0.5 * (1 - d / FLARE.radius);
      if (value > best) best = value;
    }
  }
  return best;
}
