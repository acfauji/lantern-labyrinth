# Lantern Labyrinth

**The light is the map.**

A fog-of-war maze crawler that runs in a desktop browser from static files. You carry a lantern that burns down as you walk; its light reveals the maze, and every corridor you have seen stays dimly remembered, so the map fills in as you go. Gather three keys, keep away from three ghosts with different minds, and reach the gate before the clock or the dark catches you.

## What is in it

- **40 levels**, each carved by one of four named maze algorithms in `game/src/level-gen/`: recursive backtracker, randomized Prim, hunt-and-kill and Wilson. Levels cycle the algorithms and braid more loops in as difficulty rises.
- **Three ghost minds** in `game/src/ghost-ai/`: the chaser wants your cell, the ambusher aims ahead of where you are heading, the loiterer wanders until it sees you down a corridor.
- **A lantern economy**: fuel drains with time, oil canisters refill it, and the light radius shrinks as it runs low. HUD shows the timer, keys, score, lantern gauge, level and lives.
- **Speedrun ghosts**: your fastest clear of each level is recorded and replayed beside you next time.
- **A local leaderboard** of your best five runs.
- **Four maze galleries** (`?shot=algorithms`) showing each generator's character side by side.

## Layout

- `game/index.html` - the page
- `game/src/main.js` - boot, loop and screens
- `game/src/world.js` - the run's rules and state
- `game/src/level-gen/` - grid, the four generators, level assembly
- `game/src/ghost-ai/` - ghost body and the three personalities
- `game/src/pathfinding/` - BFS and line of sight
- `game/src/entities/` - player and pickups
- `game/src/render/` - renderer, fog and sprites
- `game/src/hud/` - HUD and leaderboard
- `game/src/replay/` - speedrun recording
- `main.ts` - the entrypoint that writes `dossier.json`

## Play

Open `game/index.html` through any static server (or `node serve.ts`). Arrow keys or WASD move, P pauses, Space starts and confirms.
