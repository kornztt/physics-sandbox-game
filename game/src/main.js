// main.js — the game itself: state, the fixed-timestep loop, level loading,
// win checks, storms, break/splash effects and the demo scenes the
// screenshots are taken from (?shot=1..4 builds a scene and freezes it).

import { World, spinWheel } from './physics.js';
import { LEVELS } from './levels.js';
import { buildCargoBall } from './parts.js';
import { drawScene } from './render.js';
import { attachInput, TOOLS } from './input.js';
import { buildUI, refreshUI, showWin, hideWin, toast } from './ui.js';
import { sfx } from './audio.js';
import { buildShot } from './shots.js';

const WIN_TITLES = {
  creek: 'DELIVERED!',
  hill: 'SUMMIT REACHED!',
  storm: 'STORM SURVIVED!',
};

export const game = {
  levels: LEVELS,
  levelIndex: 0,
  level: LEVELS[0],
  world: null,
  state: null,
  ui: null,
  time: 0,
  effects: [],
  ghost: null,
  dragLine: null,
  mouse: { x: 0, y: 0 },
  selectedPart: null,
  won: false,
  shotMode: false,

  loadLevel(i) {
    this.levelIndex = i;
    this.level = LEVELS[i];
    this.world = new World();
    this.state = {
      parts: [], ball: null, tool: 'grab', usedCost: 0,
      paused: false, winTimer: 0, stormOn: false, stormTime: 0,
    };
    this.effects = [];
    this.ghost = null; this.dragLine = null;
    this.selectedPart = null;
    this.won = false;
    for (const s of this.level.terrain) this.world.addSegment(s);
    this.world.waterY = this.level.waterY;
    this.world.waterX0 = this.level.waterX0;
    this.world.waterX1 = this.level.waterX1;
    if (this.level.ballSpawn) {
      const ball = buildCargoBall(this.world, this.level.ballSpawn.x, this.level.ballSpawn.y);
      this.state.ball = ball;
      this.state.parts.push(ball);
    }
    this.world.onBreak = (c) => this.onBreak(c);
    this.world.onSplash = (p) => this.onSplash(p);
    hideWin(this);
    this.refreshUI();
  },

  resetLevel() { this.loadLevel(this.levelIndex); },

  setTool(id) {
    this.state.tool = id;
    this.ghost = null;
    this.refreshUI();
  },

  togglePause() {
    this.state.paused = !this.state.paused;
    this.refreshUI();
  },

  startStorm() {
    if (this.level.id !== 'storm' || this.state.stormOn) return;
    this.state.stormOn = true;
    this.state.stormTime = 0;
    this.state.winTimer = 0;
    toast(this, 'The storm is coming — hold the line!');
    this.refreshUI();
  },

  refreshUI() { refreshUI(this); },
  toast(msg) { toast(this, msg); },

  onBreak(c) {
    const mx = (c.a.x + c.b.x) / 2, my = (c.a.y + c.b.y) / 2;
    const bits = [];
    for (let i = 0; i < 8; i++) {
      const a = Math.random() * Math.PI * 2;
      bits.push({ x: mx, y: my, dx: Math.cos(a) * (20 + Math.random() * 40), dy: Math.sin(a) * (20 + Math.random() * 40) });
    }
    this.effects.push({ kind: 'splinters', bits, life: 0.5 });
    sfx.snap();
  },

  onSplash(p) {
    const bits = [];
    for (let i = 0; i < 6; i++) {
      bits.push({ x: p.x + (Math.random() - 0.5) * 20, y: this.level.waterY, r: 3 + Math.random() * 5 });
    }
    this.effects.push({ kind: 'splash', bits, life: 0.6 });
    sfx.splash();
  },

  starsForLevel() {
    const used = this.state.usedCost;
    const budget = this.level.budget;
    if (used <= Math.ceil(budget * 0.55)) return 3;
    if (used <= Math.ceil(budget * 0.8)) return 2;
    return 1;
  },

  update(dt) {
    this.time += dt;
    const st = this.state;
    // Storm wind: gusts that rise and fall.
    if (this.level.id === 'storm' && st.stormOn) {
      st.stormTime += dt;
      this.world.wind = Math.sin(st.stormTime * 1.7) * 420 + Math.sin(st.stormTime * 3.1) * 160;
    } else {
      this.world.wind = 0;
    }
    // Spin motor wheels.
    for (const part of st.parts) {
      if (part.kind === 'wheel' && part.motor) {
        spinWheel(part.hub, part.rim, part.motorSpeed);
      }
    }
    this.world.step(dt);
    // Effects age.
    for (const fx of this.effects) fx.life -= dt;
    this.effects = this.effects.filter((fx) => fx.life > 0);
    // The cargo ball sank: respawn it.
    if (st.ball) {
      const p = st.ball.particles[0];
      if (p.y > 730 && this.level.waterY < 1000) {
        p.x = this.level.ballSpawn.x; p.y = this.level.ballSpawn.y;
        p.px = p.x; p.py = p.y;
        st.winTimer = 0;
        toast(this, 'The ball sank! Build a stronger crossing.');
      }
    }
    // Win?
    if (!this.won && this.level.checkWin(this.world, st)) {
      this.won = true;
      const stars = this.starsForLevel();
      sfx.win();
      showWin(this, stars, WIN_TITLES[this.level.id]);
    }
    if (this.level.id === 'storm') this.refreshUI();
  },

  render(ctx) {
    drawScene(ctx, this);
  },
};

function boot() {
  const canvas = buildUI(game);
  const ctx = canvas.getContext('2d');
  attachInput(game, canvas);
  game.loadLevel(0);
  game.setTool('beam');

  // Demo scenes for screenshots: ?shot=1..4 builds a fixed scene, steps the
  // physics a set number of times, then freezes it for the camera.
  const params = new URLSearchParams(location.search);
  const shot = Number(params.get('shot') || 0);
  if (shot >= 1 && shot <= 4) {
    game.shotMode = true;
    // Shot mode hides the "How to play" card: in a 1280-wide screenshot
    // its small text is unreadable grey noise, not information.
    document.getElementById('app').classList.add('shot-mode');
    buildShot(game, shot);
    game.state.paused = true;
    game.render(ctx);
  }

  let last = performance.now();
  let acc = 0;
  function frame(now) {
    const dt = Math.min(0.05, (now - last) / 1000);
    last = now;
    if (!game.state.paused) {
      acc += dt;
      let n = 0;
      while (acc >= 1 / 60 && n < 3) {
        game.update(1 / 60);
        acc -= 1 / 60;
        n++;
      }
      if (n === 3) acc = 0;
    }
    game.render(ctx);
    requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);
}

document.addEventListener('DOMContentLoaded', boot);
