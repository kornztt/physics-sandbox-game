// parts.js — builders for every buildable part. Each part is a small set of
// Verlet particles + constraints in the world, plus the data render.js needs.
// Every part is original to this game; nothing is copied from another game.

import { Particle, Constraint } from './physics.js';

let partId = 1;

function mkPart(kind, particles, constraints, extra = {}) {
  return { id: partId++, kind, particles, constraints, ...extra };
}

function addBeam(world, ax, ay, bx, by, opts = {}) {
  const a = world.addParticle(new Particle(ax, ay, { r: 5 }));
  const b = world.addParticle(new Particle(bx, by, { r: 5 }));
  const c = world.addConstraint(new Constraint(a, b, {
    stiff: opts.stiff ?? 1,
    breakStrain: opts.breakStrain ?? 0.22,
    kind: opts.kind ?? 'beam',
  }));
  return mkPart(opts.kind ?? 'beam', [a, b], [c], { ax, ay, bx, by });
}

export function buildBeam(world, ax, ay, bx, by) {
  return addBeam(world, ax, ay, bx, by, { kind: 'beam', breakStrain: 0.16 });
}

// A beam between two existing particles (used when welding to a joint).
export function buildBeamFrom(world, a, b, kind = 'beam') {
  const c = world.addConstraint(new Constraint(a, b, {
    stiff: 1,
    breakStrain: kind === 'plank' ? 0.26 : 0.16,
    kind,
  }));
  return mkPart(kind, [a, b], [c], {});
}

export function buildPlank(world, ax, ay, bx, by) {
  return addBeam(world, ax, ay, bx, by, { kind: 'plank', breakStrain: 0.26 });
}

// A wooden box: 4 corners, edges + both diagonals so it holds its shape.
export function buildBox(world, cx, cy, s = 44) {
  const h = s / 2;
  const pts = [
    world.addParticle(new Particle(cx - h, cy - h, { r: 5 })),
    world.addParticle(new Particle(cx + h, cy - h, { r: 5 })),
    world.addParticle(new Particle(cx + h, cy + h, { r: 5 })),
    world.addParticle(new Particle(cx - h, cy + h, { r: 5 })),
  ];
  const cons = [];
  const link = (i, j, kind = 'plank') => {
    cons.push(world.addConstraint(new Constraint(pts[i], pts[j], { stiff: 1, breakStrain: 0.3, kind })));
  };
  link(0, 1); link(1, 2); link(2, 3); link(3, 0); link(0, 2); link(1, 3);
  return mkPart('box', pts, cons, { cx, cy, s });
}

// A wheel: hub + 8 rim particles, spokes + rim ring. Motor spins the rim.
export function buildWheel(world, cx, cy, r = 26) {
  const hub = world.addParticle(new Particle(cx, cy, { r: 6, mass: 1.4 }));
  const rim = [];
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2;
    rim.push(world.addParticle(new Particle(cx + Math.cos(a) * r, cy + Math.sin(a) * r, { r: 5 })));
  }
  const cons = [];
  for (let i = 0; i < 8; i++) {
    cons.push(world.addConstraint(new Constraint(hub, rim[i], { stiff: 1, breakStrain: 0.3, kind: 'spoke' })));
    cons.push(world.addConstraint(new Constraint(rim[i], rim[(i + 1) % 8], { stiff: 1, breakStrain: 0.3, kind: 'rim' })));
  }
  return mkPart('wheel', [hub, ...rim], cons, { hub, rim, r, cx, cy, motor: true, motorSpeed: -0.09 });
}

// A rope: a sagging chain of small particles between two points.
export function buildRope(world, ax, ay, bx, by) {
  const dist = Math.hypot(bx - ax, by - ay);
  const n = Math.max(3, Math.min(14, Math.round(dist / 18)));
  const pts = [];
  for (let i = 0; i <= n; i++) {
    const t = i / n;
    const sag = Math.sin(t * Math.PI) * Math.min(26, dist * 0.12);
    pts.push(world.addParticle(new Particle(ax + (bx - ax) * t, ay + (by - ay) * t + sag, { r: 3, mass: 0.6 })));
  }
  const cons = [];
  for (let i = 0; i < n; i++) {
    cons.push(world.addConstraint(new Constraint(pts[i], pts[i + 1], { stiff: 0.9, breakStrain: 0.35, kind: 'rope' })));
  }
  return mkPart('rope', pts, cons, { ax, ay, bx, by });
}

// A balloon: one lift particle with a little envelope drawn above it.
export function buildBalloon(world, x, y) {
  const p = world.addParticle(new Particle(x, y, { r: 5, lift: 2600, drag: 0.12, mass: 0.5 }));
  return mkPart('balloon', [p], [], { x, y });
}

// The brass cargo ball the player must deliver. One heavy particle.
export function buildCargoBall(world, x, y) {
  const p = world.addParticle(new Particle(x, y, { r: 16, mass: 2.2, drag: 0.01, solid: true }));
  return mkPart('ball', [p], [], { x, y });
}

// A static anchor pin the player can attach beams to.
export function buildPin(world, x, y) {
  const p = world.addParticle(new Particle(x, y, { r: 5, pinned: true }));
  return mkPart('pin', [p], [], { x, y });
}

export function deletePart(world, part) {
  world.removeConstraints(part.constraints);
  world.removeParticles(part.particles);
}
