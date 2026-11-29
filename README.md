# RIVERWRIGHT — a physics sandbox

[![make.fun](https://make.fun/badge/best-physics-sandbox-game-20261129-0300.svg)](https://make.fun/bounty/best-physics-sandbox-game-20261129-0300)
[![Rank](https://make.fun/badge/best-physics-sandbox-game-20261129-0300/kornztt/physics-sandbox-game/rank.svg)](https://make.fun/bounty/best-physics-sandbox-game-20261129-0300)
[![Reward](https://make.fun/badge/best-physics-sandbox-game-20261129-0300/kornztt/physics-sandbox-game/reward.svg)](https://make.fun/bounty/best-physics-sandbox-game-20261129-0300)

Build bridges, cars and towers from beams, planks, crates, wheels, ropes and balloons in a 2D physics sandbox — then watch them hold, sag, or snap. Pure static files, zero network requests, plays offline in a desktop browser.

## The three yards

1. **Cross the Creek** — roll the brass ball into the green target on the far bank. Beams are strong but snap under strain; planks bend further; pin beams to the banks.
2. **Hill Climb** — build a car with motor wheels and drive it up the hill to the flag.
3. **Storm Tower** — build a tower past the red line, then survive 10 seconds of storm wind.

## How it plays

- **Tools (1–0):** Grab, Iron beam, Wood plank, Crate, Wheel, Rope, Balloon, Cargo ball, Pin, Erase. Drag to place beams, planks and ropes — joints weld when you start or end near an existing joint, so structures hold together.
- **Physics:** a hand-written Verlet point-mass engine — parts sag, flex and snap under load; crates stack; the ball rests on planks and bridge decks; wheels genuinely roll; balloons lift.
- **Breakage is the fun:** overloaded beams snap with a splinter burst and a snap sound; a tower in a storm will find its weak joint.
- **Goals, not just free play:** each level has a goal, a parts budget and a 3-star rating. Space pauses, R restarts, Del erases the selected part.

## Play it

Serve `game/` with any static server and open `index.html`, e.g. `python3 -m http.server` from `game/`. No build step, no network.

## Source layout

- `game/src/physics.js` — Verlet engine: particles, constraints, ground + part collisions
- `game/src/parts.js` — part builders (beam, plank, crate, wheel, rope, balloon, ball, pin)
- `game/src/levels.js` — the three yards, terrain, goals and win checks
- `game/src/render.js` — canvas drawing in the timber-workshop style
- `game/src/input.js` — mouse + keyboard building, welding, grabbing, erasing
- `game/src/ui.js` — toolbar, goal card, budget bar, win banner
- `game/src/audio.js` — tiny WebAudio synth (no audio files)
- `game/src/shots.js` — the four demo scenes the screenshots are taken from
- `game/src/main.js` — game state, fixed-timestep loop, storms, win flow
- `main.ts` — the entry program: copies `game/` + `screenshots/` to `/output` and writes `dossier.json`
- `DESIGN.md` — the design direction, references and mockup choice

Built for the [best physics sandbox game bounty](https://make.fun/bounty/best-physics-sandbox-game-20261129-0300) on make.fun.
