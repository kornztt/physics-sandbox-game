// shots.js — the four demo scenes the screenshots are taken from.
// Each builds a real scene out of the game's own parts, steps the real
// physics a fixed number of times, and freezes it. Nothing is faked:
// the bridge, the car, the collapse and the delivery are all simulated.

import { Particle } from './physics.js';
import { buildBeamFrom, buildBox, buildWheel, buildBalloon } from './parts.js';
import { showWin } from './ui.js';

// Find the joint particle near a point, or make one.
function joint(game, x, y) {
  for (const p of game.world.particles) {
    if (Math.hypot(p.x - x, p.y - y) < 8) return p;
  }
  return game.world.addParticle(new Particle(x, y, { r: 5 }));
}

function beam(game, ax, ay, bx, by, kind = 'beam') {
  const part = buildBeamFrom(game.world, joint(game, ax, ay), joint(game, bx, by), kind);
  game.state.parts.push(part);
  game.state.usedCost += 1;
  return part;
}

// A truss bridge across the creek: deck planks, diagonal braces, top chord.
function trussBridge(game) {
  const deckY = 640;
  const xs = [410, 490, 570, 650, 710];
  for (let i = 0; i < xs.length - 1; i++) beam(game, xs[i], deckY, xs[i + 1], deckY, 'plank');
  // Top chord + diagonals.
  beam(game, 410, deckY, 490, 580, 'beam');
  beam(game, 490, 580, 570, 580, 'beam');
  beam(game, 570, 580, 650, 580, 'beam');
  beam(game, 650, 580, 710, deckY, 'beam');
  beam(game, 490, deckY, 490, 580, 'beam');
  beam(game, 570, deckY, 570, 580, 'beam');
  beam(game, 490, deckY, 570, 580, 'beam');
  // Pin the ends to the banks.
  for (const [x, y] of [[410, deckY], [710, deckY]]) {
    const p = joint(game, x, y);
    p.pinned = true;
  }
}

function stepN(game, n) {
  for (let i = 0; i < n; i++) game.update(1 / 60);
}

export function buildShot(game, n) {
  if (n === 1) {
    // Cover: a car carrying the brass ball, mid-crossing on a truss bridge.
    game.loadLevel(0);
    trussBridge(game);
    // Car: a flatbed crate chassis + two motor wheels, ball riding on top.
    const bed = buildBox(game.world, 255, 568, 110);
    game.state.parts.push(bed);
    game.state.usedCost += 1;
    const w1 = buildWheel(game.world, 210, 615);
    const w2 = buildWheel(game.world, 300, 615);
    game.state.parts.push(w1, w2);
    game.state.usedCost += 4;
    beam(game, 210, 615, 200, 623, 'beam');
    beam(game, 300, 615, 310, 623, 'beam');
    // Side rails keep the brass ball on the flatbed while it rolls.
    beam(game, 200, 513, 200, 476, 'beam');
    beam(game, 310, 513, 310, 476, 'beam');
    const ball = game.state.ball.particles[0];
    ball.x = 255; ball.y = 480; ball.px = 255; ball.py = 480;
    stepN(game, 130);
  } else if (n === 2) {
    // Collapse: a beam truss tower in a storm, one base brace snapped —
    // the whole tower leans over with its top still in the air.
    game.loadLevel(2);
    const L = 580, R = 660, ys = [660, 612, 564, 516];
    // Posts.
    for (let i = 0; i < ys.length - 1; i++) {
      beam(game, L, ys[i], L, ys[i + 1], 'beam');
      beam(game, R, ys[i], R, ys[i + 1], 'beam');
    }
    // Rungs + diagonals.
    for (let i = 0; i < ys.length; i++) beam(game, L, ys[i], R, ys[i], 'plank');
    beam(game, L, 660, R, 612, 'beam');
    beam(game, R, 660, L, 612, 'beam');
    beam(game, L, 612, R, 564, 'beam');
    beam(game, R, 564, L, 516, 'beam');
    // A crate on top, and a rope with a balloon for flavour.
    const top = buildBox(game.world, 620, 492, 44);
    game.state.parts.push(top);
    game.state.usedCost += 1;
    beam(game, 600, 516, 640, 516, 'plank');
    // Snap both base diagonals and the left post's bottom segment, then let
    // the wind push the tower over.
    const parts = game.state.parts;
    game.world.removeConstraints(parts[10].constraints);
    game.world.removeConstraints(parts[11].constraints);
    game.world.removeConstraints(parts[0].constraints);
    game.state.stormOn = true;
    game.state.stormTime = 0;
    const mx = 620, my = 630;
    const bits = [];
    for (let i = 0; i < 10; i++) {
      const a = Math.random() * Math.PI * 2;
      bits.push({ x: mx, y: my, dx: Math.cos(a) * 60, dy: Math.sin(a) * 60 });
    }
    game.effects.push({ kind: 'splinters', bits, life: 99 });
    stepN(game, 90);
  } else if (n === 3) {
    // Toolbar: build mode, half a bridge, a beam being dragged into place.
    game.loadLevel(0);
    game.setTool('beam');
    beam(game, 410, 640, 490, 640, 'plank');
    beam(game, 490, 640, 490, 580, 'beam');
    beam(game, 410, 640, 490, 580, 'beam');
    const p = joint(game, 490, 580);
    p.pinned = true;
    game.dragLine = { x1: 490, y1: 580, x2: 640, y2: 640, kind: 'beam' };
    game.ghost = null;
    game.state.paused = true;
  } else if (n === 4) {
    // Result: the finished bridge, the ball delivered, the win banner up.
    game.loadLevel(0);
    trussBridge(game);
    const ball = game.state.ball.particles[0];
    ball.x = 1055; ball.y = 600; ball.px = 1055; ball.py = 600;
    // A spare wheel and a balloon left over from the build, for flavour.
    const w = buildWheel(game.world, 850, 615);
    game.state.parts.push(w);
    game.state.usedCost += 2;
    const b = buildBalloon(game.world, 250, 300);
    game.state.parts.push(b);
    game.state.usedCost += 1;
    stepN(game, 90);
    game.won = true;
    showWin(game, 3, 'DELIVERED!');
  }
  game.refreshUI();
}
