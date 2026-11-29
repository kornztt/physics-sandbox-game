// physics.js — hand-written Verlet point-mass physics engine.
// No library: beams, ropes and towers are particles joined by distance
// constraints, so they sag, flex and snap under load — the whole game.
// Particles collide with static ground segments; wheels roll on them.

export class Particle {
  constructor(x, y, opts = {}) {
    this.x = x; this.y = y;
    this.px = x; this.py = y;
    this.pinned = !!opts.pinned;
    this.r = opts.r ?? 4;
    this.mass = opts.mass ?? 1;
    this.lift = opts.lift ?? 0; // upward force per step (balloons)
    this.drag = opts.drag ?? 0; // extra air drag (balloons, balls)
    this.solid = !!opts.solid; // a solid disc: also collides with beams/planks
    this.id = Particle.nextId++;
    this.dead = false;
  }
}
Particle.nextId = 1;

export class Constraint {
  constructor(a, b, opts = {}) {
    this.a = a; this.b = b;
    this.rest = Math.hypot(b.x - a.x, b.y - a.y) || 1;
    this.stiff = opts.stiff ?? 1; // 0..1, fraction of correction applied
    this.breakStrain = opts.breakStrain ?? 0.35; // |stretch|/rest that snaps it
    this.kind = opts.kind ?? 'beam';
    this.broken = false;
    this.strain = 0; // last measured strain, for stress colouring
    this.id = Constraint.nextId++;
  }
}
Constraint.nextId = 1;

// A static ground segment: {x1,y1,x2,y2, kind}
export class World {
  constructor() {
    this.particles = [];
    this.constraints = [];
    this.segments = [];
    this.gravity = 1500; // px/s^2
    this.wind = 0; // px/s^2 horizontal, set by levels (storm)
    this.time = 0;
    this.onBreak = null; // (constraint) => void
    this.onSplash = null; // (particle) => void
    this.waterY = Infinity; // y of water surface, if any
    this.waterX0 = -Infinity; this.waterX1 = Infinity;
  }

  addParticle(p) { this.particles.push(p); return p; }
  addConstraint(c) { this.constraints.push(c); return c; }
  addSegment(s) { this.segments.push(s); return s; }

  removeParticles(list) {
    const set = new Set(list);
    this.particles = this.particles.filter((p) => !set.has(p));
    this.constraints = this.constraints.filter((c) => !set.has(c.a) && !set.has(c.b));
  }
  removeConstraints(list) {
    const set = new Set(list);
    this.constraints = this.constraints.filter((c) => !set.has(c));
  }

  step(dt) {
    // Three substeps: fast parts (a falling crate, a spinning wheel) move less
    // than a particle radius per substep, so nothing tunnels through the ground.
    const third = dt / 3;
    this.substep(third);
    this.substep(third);
    this.substep(third);
    this.time += dt;
    // Break overloaded constraints (checked once per step, after solving).
    for (const c of this.constraints) {
      if (!c.broken && c.strain > c.breakStrain) {
        c.broken = true;
        if (this.onBreak) this.onBreak(c);
      }
    }
    this.constraints = this.constraints.filter((c) => !c.broken);
  }

  substep(dt) {
    const g = this.gravity * dt * dt;
    const w = this.wind * dt * dt;
    for (const p of this.particles) {
      if (p.pinned || p.dead) continue;
      const vx = (p.x - p.px) * (1 - p.drag);
      const vy = (p.y - p.py) * (1 - p.drag);
      p.px = p.x; p.py = p.y;
      p.x += vx + w;
      p.y += vy + g - p.lift * dt * dt;
    }
    // Solve constraints several times for stiffness.
    for (let it = 0; it < 6; it++) {
      for (const c of this.constraints) {
        if (c.broken) continue;
        const dx = c.b.x - c.a.x, dy = c.b.y - c.a.y;
        const d = Math.hypot(dx, dy) || 0.0001;
        const diff = (d - c.rest) / d;
        c.strain = Math.abs(d - c.rest) / c.rest;
        const wa = c.a.pinned ? 0 : 1 / c.a.mass;
        const wb = c.b.pinned ? 0 : 1 / c.b.mass;
        const sum = wa + wb;
        if (sum === 0) continue;
        const k = c.stiff;
        const ox = dx * diff * k, oy = dy * diff * k;
        if (!c.a.pinned) { c.a.x += ox * (wa / sum); c.a.y += oy * (wa / sum); }
        if (!c.b.pinned) { c.b.x -= ox * (wb / sum); c.b.y -= oy * (wb / sum); }
      }
    }
    // Collide particles with ground segments.
    for (const p of this.particles) {
      if (p.pinned || p.dead) continue;
      for (const s of this.segments) {
        collideParticleSegment(p, s);
      }
      // Water: heavy splash + drag, parts sink slowly.
      if (p.y > this.waterY && p.x > this.waterX0 && p.x < this.waterX1) {
        if (this.onSplash && Math.abs(p.y - p.py) > 2) this.onSplash(p);
        p.py = p.y - (p.y - p.py) * 0.4; // water drag
        p.px = p.x - (p.x - p.px) * 0.4;
      }
      // World bounds.
      if (p.x < p.r) { p.x = p.r; }
      if (p.x > 1280 - p.r) { p.x = 1280 - p.r; }
      if (p.y > 800 - p.r) { p.y = 800 - p.r; p.py = p.y; }
    }
    // Solid discs (the cargo ball) also rest on beams and planks, not just on
    // their endpoint joints: collide them with every constraint as a capsule.
    for (const p of this.particles) {
      if (!p.solid || p.pinned || p.dead) continue;
      for (const c of this.constraints) {
        if (c.broken) continue;
        const dx = c.b.x - c.a.x, dy = c.b.y - c.a.y;
        const len2 = dx * dx + dy * dy || 1;
        let t = ((p.x - c.a.x) * dx + (p.y - c.a.y) * dy) / len2;
        t = Math.max(0, Math.min(1, t));
        const cx = c.a.x + dx * t, cy = c.a.y + dy * t;
        let nx = p.x - cx, ny = p.y - cy;
        const d = Math.hypot(nx, ny);
        const minD = p.r + 4;
        if (d >= minD) continue;
        if (d < 0.0001) { nx = 0; ny = -1; } else { nx /= d; ny /= d; }
        const push = minD - d;
        p.x += nx * push; p.y += ny * push;
        // The beam takes a little of the load, so bridges sag under the ball.
        const lp = push * 0.08;
        if (!c.a.pinned) { c.a.x -= nx * lp; c.a.y -= ny * lp; }
        if (!c.b.pinned) { c.b.x -= nx * lp; c.b.y -= ny * lp; }
        const vx = p.x - p.px, vy = p.y - p.py;
        const vn = vx * nx + vy * ny;
        if (vn < 0) {
          p.px = p.x - (vx - vn * nx) * 0.94;
          p.py = p.y - (vy - vn * ny) * 0.94;
        }
      }
    }
    // Particles push each other apart, so crates stack, the ball rests on a
    // chassis, and wheels cannot pass through planks.
    const ps = this.particles;
    for (let i = 0; i < ps.length; i++) {
      const a = ps[i];
      if (a.dead) continue;
      for (let j = i + 1; j < ps.length; j++) {
        const b = ps[j];
        if (b.dead) continue;
        const minD = a.r + b.r;
        const dx = b.x - a.x, dy = b.y - a.y;
        const d2 = dx * dx + dy * dy;
        if (d2 >= minD * minD || d2 < 0.0001) continue;
        const d = Math.sqrt(d2);
        const push = (minD - d) / d;
        const wa = a.pinned ? 0 : 1 / a.mass;
        const wb = b.pinned ? 0 : 1 / b.mass;
        const sum = wa + wb;
        if (sum === 0) continue;
        const ox = dx * push * 0.5, oy = dy * push * 0.5;
        if (!a.pinned) { a.x -= ox * (wa / sum) * 2; a.y -= oy * (wa / sum) * 2; }
        if (!b.pinned) { b.x += ox * (wb / sum) * 2; b.y += oy * (wb / sum) * 2; }
      }
    }
  }
}

function collideParticleSegment(p, s) {
  const dx = s.x2 - s.x1, dy = s.y2 - s.y1;
  const len2 = dx * dx + dy * dy || 1;
  let t = ((p.x - s.x1) * dx + (p.y - s.y1) * dy) / len2;
  t = Math.max(0, Math.min(1, t));
  const cx = s.x1 + dx * t, cy = s.y1 + dy * t;
  let nx = p.x - cx, ny = p.y - cy;
  const d = Math.hypot(nx, ny);
  const minD = p.r;
  if (d >= minD) return;
  if (d < 0.0001) { nx = 0; ny = -1; } else { nx /= d; ny /= d; }
  const push = minD - d;
  p.x += nx * push; p.y += ny * push;
  // Friction: damp the tangential velocity a little, kill bounce.
  const vx = p.x - p.px, vy = p.y - p.py;
  const vn = vx * nx + vy * ny;
  if (vn < 0) {
    p.px = p.x - (vx - vn * nx) * 0.92 - vn * nx * -0.15;
    p.py = p.y - (vy - vn * ny) * 0.92 - vn * ny * -0.15;
  }
}

// Spin a wheel: rotate its rim particles around the hub by `angle` radians,
// injecting matching velocity so the wheel genuinely rolls.
export function spinWheel(hub, rim, angle) {
  const cos = Math.cos(angle), sin = Math.sin(angle);
  for (const p of rim) {
    const rx = p.x - hub.x, ry = p.y - hub.y;
    const nx = rx * cos - ry * sin, ny = rx * sin + ry * cos;
    const rpx = p.px - hub.px, rpy = p.py - hub.py;
    const npx = rpx * cos - rpy * sin, npy = rpx * sin + rpy * cos;
    p.x = hub.x + nx; p.y = hub.y + ny;
    p.px = hub.px + npx; p.py = hub.py + npy;
  }
}
