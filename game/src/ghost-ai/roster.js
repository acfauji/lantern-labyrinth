// Who haunts a level: one ghost per den the generator placed, cycling the three
// minds (chaser, ambusher, loiterer) so every level mixes pursuit, prediction and
// drift. The personalities are pure target pickers, handed to the ghost body.

import { createGhost } from './ghost.js';
import { chaserTarget } from './chaser.js';
import { ambusherTarget } from './ambusher.js';
import { loitererTarget } from './loiterer.js';

const ORDER = ['chaser', 'ambusher', 'loiterer'];

export const PERSONALITIES = {
  chaser: chaserTarget,
  ambusher: ambusherTarget,
  loiterer: loitererTarget,
};

export function createGhosts(level, random) {
  const ghosts = [];
  level.ghostSpawns.forEach((spawn, index) => {
    ghosts.push(createGhost(ORDER[index % ORDER.length], spawn, random));
  });
  return ghosts;
}
