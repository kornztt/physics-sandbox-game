// input.js — mouse + keyboard play: pick a tool, drag to place beams, planks
// and ropes, click to drop boxes, wheels, balloons and balls, pin joints to
// the world, grab any part and pull it, erase mistakes. Joints weld when you
// start or end a beam near an existing joint, so structures hold together.

import { Particle } from './physics.js';
import {
  buildBeam, buildBeamFrom, buildPlank, buildBox, buildWheel, buildRope,
  buildBalloon, buildCargoBall, buildPin, deletePart,
} from './parts.js';
import { sfx, ensureAudio } from './audio.js';

export const TOOLS = [
  { id: 'grab', label: 'Grab', key: '1', hint: 'Drag any part to pull it. Drag the ball too.' },
  { id: 'beam', label: 'Iron beam', key: '2', hint: 'Drag from one joint to another. Strong, but snaps under strain.' },
  { id: 'plank', label: 'Wood plank', key: '3', hint: 'Drag to lay a plank. Bends further than iron before it breaks.' },
  { id: 'box', label: 'Crate', key: '4', hint: 'Click to drop a wooden crate.' },
  { id: 'wheel', label: 'Wheel', key: '5', hint: 'Click to add a motor wheel. It spins on its own.' },
  { id: 'rope', label: 'Rope', key: '6', hint: 'Drag to string a rope between two points. It sags and swings.' },
  { id: 'balloon', label: 'Balloon', key: '7', hint: 'Click to add a lift balloon. It floats up — tie things to it with rope.' },
  { id: 'ball', label: 'Cargo ball', key: '8', hint: 'Click to drop another brass ball (costs 1 part).' },
  { id: 'pin', label: 'Pin', key: '9', hint: 'Click a joint to pin it to the world — or unpin it.' },
  { id: 'erase', label: 'Erase', key: '0', hint: 'Click a part to remove it and refund its cost.' },
];

const COST = { wheel: 2, box: 1, beam: 1, plank: 1, rope: 1, balloon: 1, ball: 1, pin: 0 };

export function toolCost(id) { return COST[id] ?? 1; }

export function attachInput(game, canvas) {
  const state = game.state;
  let dragStart = null; // {x,y,particle}
  let grabbed = null;

  function toGame(e) {
    const r = canvas.getBoundingClientRect();
    return {
      x: (e.clientX - r.left) * (1280 / r.width),
      y: (e.clientY - r.top) * (800 / r.height),
    };
  }

  function nearestParticle(x, y, maxD) {
    let best = null, bestD = maxD;
    for (const p of game.world.particles) {
      const d = Math.hypot(p.x - x, p.y - y);
      if (d < bestD) { best = p; bestD = d; }
    }
    return best;
  }

  function nearestPart(x, y, maxD) {
    let best = null, bestD = maxD;
    for (const part of state.parts) {
      for (const p of part.particles) {
        const d = Math.hypot(p.x - x, p.y - y);
        if (d < bestD) { best = part; bestD = d; }
      }
    }
    return best;
  }

  function canAfford(toolId) {
    return state.usedCost + toolCost(toolId) <= game.level.budget;
  }

  function placePart(kind, x, y) {
    if (!canAfford(kind)) { game.toast('Out of parts — erase something first.'); return; }
    let part = null;
    if (kind === 'box') part = buildBox(game.world, x, y);
    else if (kind === 'wheel') part = buildWheel(game.world, x, y);
    else if (kind === 'balloon') part = buildBalloon(game.world, x, y);
    else if (kind === 'ball') part = buildCargoBall(game.world, x, y);
    else if (kind === 'pin') {
      const p = nearestParticle(x, y, 24);
      if (p) { p.pinned = !p.pinned; sfx.pin(); game.refreshUI(); return; }
      part = buildPin(game.world, x, y);
    }
    if (part) {
      state.parts.push(part);
      state.usedCost += toolCost(kind);
      sfx.place();
      game.refreshUI();
    }
  }

  canvas.addEventListener('mousedown', (e) => {
    ensureAudio();
    const { x, y } = toGame(e);
    const tool = state.tool;
    if (tool === 'grab') {
      grabbed = nearestParticle(x, y, 34);
      return;
    }
    if (tool === 'erase') {
      const part = nearestPart(x, y, 30);
      if (part && part.kind !== 'ball') {
        deletePart(game.world, part);
        state.parts = state.parts.filter((p) => p !== part);
        state.usedCost = Math.max(0, state.usedCost - toolCost(part.kind));
        sfx.erase();
        game.refreshUI();
      } else if (part && part.kind === 'ball') {
        game.toast('The cargo ball cannot be erased — it is the goal.');
      }
      return;
    }
    if (tool === 'beam' || tool === 'plank' || tool === 'rope') {
      const snap = nearestParticle(x, y, 22);
      dragStart = { x: snap ? snap.x : x, y: snap ? snap.y : y, particle: snap };
      game.dragLine = { x1: dragStart.x, y1: dragStart.y, x2: x, y2: y, kind: tool };
      return;
    }
    placePart(tool, x, y);
  });

  canvas.addEventListener('mousemove', (e) => {
    const { x, y } = toGame(e);
    game.mouse = { x, y };
    if (grabbed) {
      grabbed.x = x; grabbed.y = y;
      grabbed.px = x; grabbed.py = y;
      return;
    }
    if (dragStart) {
      game.dragLine = { x1: dragStart.x, y1: dragStart.y, x2: x, y2: y, kind: state.tool };
      return;
    }
    // Ghost preview for click-to-place tools.
    const tool = state.tool;
    if (['box', 'wheel', 'ball', 'balloon', 'pin'].includes(tool)) {
      game.ghost = { kind: tool, x, y };
    } else {
      game.ghost = null;
    }
  });

  canvas.addEventListener('mouseup', (e) => {
    const { x, y } = toGame(e);
    if (grabbed) { grabbed = null; return; }
    if (dragStart) {
      const tool = state.tool;
      const len = Math.hypot(x - dragStart.x, y - dragStart.y);
      game.dragLine = null;
      if (len < 24) { dragStart = null; return; }
      if (!canAfford(tool)) { game.toast('Out of parts — erase something first.'); dragStart = null; return; }
      const endSnap = nearestParticle(x, y, 22);
      let part = null;
      if (tool === 'rope') {
        part = buildRope(game.world, dragStart.x, dragStart.y, endSnap ? endSnap.x : x, endSnap ? endSnap.y : y);
        // Weld rope ends to snapped joints.
        if (dragStart.particle) weldEnd(game.world, part, 0, dragStart.particle);
        if (endSnap) weldEnd(game.world, part, part.particles.length - 1, endSnap);
      } else {
        const a = dragStart.particle ?? game.world.addParticle(new Particle(dragStart.x, dragStart.y, { r: 5 }));
        const b = endSnap ?? game.world.addParticle(new Particle(x, y, { r: 5 }));
        part = buildBeamFrom(game.world, a, b, tool);
      }
      state.parts.push(part);
      state.usedCost += toolCost(tool);
      sfx.place();
      game.refreshUI();
      dragStart = null;
    }
  });

  canvas.addEventListener('mouseleave', () => {
    grabbed = null; dragStart = null; game.dragLine = null; game.ghost = null;
  });

  window.addEventListener('keydown', (e) => {
    if (e.target && (e.target.tagName === 'INPUT' || e.target.tagName === 'TEXTAREA')) return;
    const tool = TOOLS.find((t) => t.key === e.key);
    if (tool) { game.setTool(tool.id); return; }
    if (e.key === ' ') { e.preventDefault(); game.togglePause(); }
    if (e.key === 'r' || e.key === 'R') game.resetLevel();
    if (e.key === 'Delete' || e.key === 'Backspace') {
      if (game.selectedPart) {
        deletePart(game.world, game.selectedPart);
        state.parts = state.parts.filter((p) => p !== game.selectedPart);
        state.usedCost = Math.max(0, state.usedCost - toolCost(game.selectedPart.kind));
        game.selectedPart = null;
        sfx.erase(); game.refreshUI();
      }
    }
    if (e.key === 'Escape') { game.selectedPart = null; game.setTool('grab'); }
  });

  // Click (no drag) on a part selects it so Delete / the hint can name it.
  canvas.addEventListener('click', (e) => {
    if (state.tool !== 'grab') return;
    const { x, y } = toGame(e);
    game.selectedPart = nearestPart(x, y, 30);
  });
}

// Replace a rope end particle with an existing joint particle and rewire.
function weldEnd(world, part, idx, joint) {
  const old = part.particles[idx];
  for (const c of part.constraints) {
    if (c.a === old) c.a = joint;
    if (c.b === old) c.b = joint;
  }
  part.particles[idx] = joint;
  world.removeParticles([old]);
}
