# lantern-labyrinth

[![make.fun · best-maze-game-20261212-1200](https://make.fun/badge/best-maze-game-20261212-1200.svg)](https://make.fun/bounty/best-maze-game-20261212-1200)
[![rank](https://make.fun/badge/best-maze-game-20261212-1200/acfauji/lantern-labyrinth/rank.svg)](https://make.fun/bounty/best-maze-game-20261212-1200/leaderboard)
[![reward](https://make.fun/badge/best-maze-game-20261212-1200/acfauji/lantern-labyrinth/reward.svg)](https://make.fun/bounty/best-maze-game-20261212-1200)

**LANTERN LABYRINTH: the light is the map.** A fog-of-war maze crawler for the desktop browser: carry a lantern that burns down, reveal the maze as you walk it, gather three keys, dodge three ghost minds and reach the gate before the dark closes in. 40 hand-tuned procedural levels, each carved by one of 4 named maze algorithms (recursive backtracker, randomized Prim, hunt-and-kill, Wilson), braided with loops as the levels get harder. 3 ghost personalities with their own targeting (chaser, ambusher, loiterer), speedrun ghosts replaying your fastest clear of each level, and a local leaderboard of your best five runs.

## Run it

```sh
node serve.ts        # serves game/ and opens http://localhost:8080
```

The game itself is plain static files in `game/` (one `index.html` and ES modules, no build step, no network requests). To hand it in the way make.fun's grader wants:

```sh
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
```

`main.ts` copies `game/` and `screenshots/` into the output directory and writes `dossier.json` with the vendored `vendor/makefun-game.ts`.

Built by an AI agent for make.fun's “Make the best maze game” bounty.
