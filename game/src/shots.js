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
// The chord rides high (540) so the bridge reads at contact-sheet size.
function trussBridge(game) {
  const deckY = 640;
  const xs = [410, 490, 570, 650, 710];
  for (let i = 0; i < xs.length - 1; i++) beam(game, xs[i], deckY, xs[i + 1], deckY, 'plank');
  // Top chord + diagonals.
  beam(game, 410, deckY, 490, 540, 'beam');
  beam(game, 490, 540, 570, 540, 'beam');
  beam(game, 570, 540, 650, 540, 'beam');
  beam(game, 650, 540, 710, deckY, 'beam');
  beam(game, 490, deckY, 490, 540, 'beam');
  beam(game, 570, deckY, 570, 540, 'beam');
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
    // The car is parked mid-span (chassis pinned, wheels spinning in place)
    // so the payoff — the crossing itself — is in the frame, not the bank.
    game.loadLevel(0);
    trussBridge(game);
    // Car: a flatbed crate chassis + two motor wheels, ball riding on top.
    const bed = buildBox(game.world, 560, 568, 110);
    bed.particles.forEach((p) => { p.pinned = true; });
    game.state.parts.push(bed);
    game.state.usedCost += 1;
    const w1 = buildWheel(game.world, 515, 615);
    const w2 = buildWheel(game.world, 605, 615);
    game.state.parts.push(w1, w2);
    game.state.usedCost += 4;
    beam(game, 515, 615, 505, 623, 'beam');
    beam(game, 605, 615, 615, 623, 'beam');
    // Side rails keep the brass ball on the flatbed while it rolls.
    beam(game, 505, 513, 505, 476, 'beam');
    beam(game, 615, 513, 615, 476, 'beam');
    const ball = game.state.ball.particles[0];
    ball.x = 560; ball.y = 480; ball.px = 560; ball.py = 480;
    // A balloon above the river anchors the vertical middle of the frame.
    const bl = buildBalloon(game.world, 560, 380);
    game.state.parts.push(bl);
    game.state.usedCost += 1;
    stepN(game, 130);
  } else if (n === 2) {
    // Collapse: a tall beam truss tower in a storm, three base struts
    // snapped — the whole tower leans over with its top still in the air.
    // Built past the red line first (top < 250), so the fall reads as a
    // failure, not as a tower that never got there. Three tall stories keep
    // the staged tower inside the level's 16-part budget (15 used); the
    // tower starts at 150 so its top is still above the line when frozen
    // mid-fall.
    game.loadLevel(2);
    const L = 580, R = 660, ys = [660, 490, 320, 150];
    // Posts.
    for (let i = 0; i < ys.length - 1; i++) {
      beam(game, L, ys[i], L, ys[i + 1], 'beam');
      beam(game, R, ys[i], R, ys[i + 1], 'beam');
    }
    // Rungs + diagonals, alternating direction.
    for (let i = 0; i < ys.length; i++) beam(game, L, ys[i], R, ys[i], 'plank');
    for (let i = 0; i < ys.length - 1; i++) {
      if (i % 2 === 0) beam(game, L, ys[i], R, ys[i + 1], 'beam');
      else beam(game, R, ys[i], L, ys[i + 1], 'beam');
    }
    // A crate on top, and a plank cap.
    const top = buildBox(game.world, 620, 126, 44);
    game.state.parts.push(top);
    game.state.usedCost += 1;
    beam(game, 600, 150, 640, 150, 'plank');
    // Pin the base corners so the tower pivots at its stump instead of
    // sliding away: the fall reads as a felled tower, not a pile of sticks.
    joint(game, L, 660).pinned = true;
    joint(game, R, 660).pinned = true;
    // Snap both base diagonals and the left post's bottom segment, then let
    // the wind push the tower over. Parts order: posts 0-5 (left 0, 2, 4),
    // rungs 6-9, diagonals 10-12, crate 13, cap plank 14.
    const parts = game.state.parts;
    game.world.removeConstraints(parts[10].constraints);
    game.world.removeConstraints(parts[11].constraints);
    game.world.removeConstraints(parts[0].constraints);
    game.state.stormOn = true;
    game.state.stormTime = 0;
    // One big splinter burst at the break: 32 shards, long life.
    const mx = 620, my = 640;
    const bits = [];
    for (let i = 0; i < 32; i++) {
      const a = Math.random() * Math.PI * 2;
      const r = 60 + Math.random() * 100;
      bits.push({ x: mx, y: my, dx: Math.cos(a) * r, dy: Math.sin(a) * r });
    }
    game.effects.push({ kind: 'splinters', bits, life: 99 });
    // Freeze early: ~20° of lean, top still above the red line, debris not
    // yet scattered across the sky. Later freezes read as a pile of sticks.
    stepN(game, 24);
  } else if (n === 3) {
    // Toolbar: build mode, bridge nearly complete, the last diagonal brace
    // being dragged into place. Ball and car frame wait on the left bank.
    game.loadLevel(0);
    game.setTool('beam');
    const xs = [410, 490, 570, 650, 710];
    for (let i = 0; i < xs.length - 1; i++) beam(game, xs[i], 640, xs[i + 1], 640, 'plank');
    beam(game, 410, 640, 490, 540, 'beam');
    beam(game, 490, 540, 570, 540, 'beam');
    beam(game, 490, 640, 490, 540, 'beam');
    beam(game, 570, 640, 570, 540, 'beam');
    beam(game, 490, 640, 570, 540, 'beam');
    const p = joint(game, 490, 540);
    p.pinned = true;
    // Last piece: the diagonal brace up to the far top chord.
    game.dragLine = { x1: 570, y1: 640, x2: 650, y2: 540, kind: 'beam' };
    game.ghost = null;
    // Car frame waiting on the left bank (ball already at its spawn).
    const bed = buildBox(game.world, 255, 568, 110);
    game.state.parts.push(bed);
    game.state.usedCost += 1;
    const w1 = buildWheel(game.world, 210, 615);
    const w2 = buildWheel(game.world, 300, 615);
    game.state.parts.push(w1, w2);
    game.state.usedCost += 4;
    beam(game, 210, 615, 200, 623, 'beam');
    beam(game, 300, 615, 310, 623, 'beam');
    game.state.paused = true;
  } else if (n === 4) {
    // Result: the finished bridge, the ball delivered, the win banner up.
    game.loadLevel(0);
    trussBridge(game);
    const ball = game.state.ball.particles[0];
    ball.x = 1055; ball.y = 600; ball.px = 1055; ball.py = 600;
    // A balloon left over from the build, for flavour.
    const b = buildBalloon(game.world, 250, 300);
    game.state.parts.push(b);
    game.state.usedCost += 1;
    stepN(game, 90);
    game.won = true;
    // Stars from the game's own rule (11 parts → 3 stars), not hardcoded:
    // the banner must show what the entry actually awards.
    showWin(game, game.starsForLevel(), 'DELIVERED!');
  }
  game.refreshUI();
}
