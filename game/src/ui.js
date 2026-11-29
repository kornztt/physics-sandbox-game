// ui.js — the chrome around the canvas: title bar, level tabs, the timber
// tool rack, the goal card, budget bar, toasts and the win banner.
// Plain DOM, styled by style.css. No framework, no network.

import { TOOLS, toolCost } from './input.js';
import { setMuted, isMuted } from './audio.js';

export function buildUI(game) {
  const root = document.getElementById('app');

  root.innerHTML = `
    <header class="topbar">
      <div class="brand"><span class="brand-mark">⚒</span><span class="brand-name">RIVERWRIGHT</span><span class="brand-sub">a physics sandbox</span></div>
      <nav class="levels" id="levels"></nav>
      <div class="top-actions">
        <button id="btn-sound" title="Sound on/off">♪ Sound</button>
        <button id="btn-reset" title="Restart this level (R)">↺ Reset</button>
        <button id="btn-pause" title="Pause / resume (Space)">⏸ Pause</button>
      </div>
    </header>
    <main class="layout">
      <section class="stage">
        <canvas id="game" width="1280" height="800"></canvas>
        <div class="toolbar" id="toolbar"></div>
        <div class="win-banner" id="win-banner" hidden></div>
        <div class="toast" id="toast" hidden></div>
      </section>
      <aside class="rail">
        <div class="card goal-card">
          <h2 id="goal-title">Goal</h2>
          <p id="goal-text"></p>
          <p class="hint" id="goal-hint"></p>
        </div>
        <div class="card">
          <h2>Parts budget</h2>
          <div class="budget-bar"><div class="budget-fill" id="budget-fill"></div></div>
          <p class="budget-text" id="budget-text"></p>
          <p class="hint">Wheels cost 2. Pins are free.</p>
        </div>
        <div class="card">
          <h2>Selected tool</h2>
          <p class="tool-name" id="tool-name"></p>
          <p class="hint" id="tool-hint"></p>
        </div>
        <div class="card storm-card" id="storm-card" hidden>
          <h2>Storm test</h2>
          <p class="hint">Build first, then start the storm. Survive 10 seconds above the red line.</p>
          <button id="btn-storm" class="primary">▶ Start the storm</button>
          <p class="storm-time" id="storm-time"></p>
        </div>
        <div class="card howto-card">
          <h2>How to play</h2>
          <p class="hint">1–0 pick a tool · drag to place beams · Space pauses · R restarts · Del erases the selected part. Iron snaps, wood bends, rope sags — build, test, break, rebuild.</p>
        </div>
      </aside>
    </main>`;

  // Level tabs.
  const levelsEl = document.getElementById('levels');
  game.levels.forEach((lv, i) => {
    const b = document.createElement('button');
    b.className = 'level-tab';
    b.textContent = `${i + 1}. ${lv.name}`;
    b.addEventListener('click', () => game.loadLevel(i));
    levelsEl.appendChild(b);
  });

  // Tool rack.
  const toolbar = document.getElementById('toolbar');
  for (const t of TOOLS) {
    const b = document.createElement('button');
    b.className = 'tool';
    b.dataset.tool = t.id;
    b.innerHTML = `<span class="tool-key">${t.key}</span><span class="tool-label">${t.label}</span><span class="tool-cost">${toolCost(t.id) > 1 ? '×' + toolCost(t.id) : ''}</span>`;
    b.addEventListener('click', () => game.setTool(t.id));
    toolbar.appendChild(b);
  }

  document.getElementById('btn-sound').addEventListener('click', (e) => {
    setMuted(!isMuted());
    e.currentTarget.textContent = isMuted() ? '♪ Muted' : '♪ Sound';
  });
  document.getElementById('btn-reset').addEventListener('click', () => game.resetLevel());
  document.getElementById('btn-pause').addEventListener('click', () => game.togglePause());
  document.getElementById('btn-storm').addEventListener('click', () => game.startStorm());

  game.ui = {
    levelsEl, toolbar,
    goalTitle: document.getElementById('goal-title'),
    goalText: document.getElementById('goal-text'),
    goalHint: document.getElementById('goal-hint'),
    budgetFill: document.getElementById('budget-fill'),
    budgetText: document.getElementById('budget-text'),
    toolName: document.getElementById('tool-name'),
    toolHint: document.getElementById('tool-hint'),
    stormCard: document.getElementById('storm-card'),
    stormTime: document.getElementById('storm-time'),
    winBanner: document.getElementById('win-banner'),
    toast: document.getElementById('toast'),
    pauseBtn: document.getElementById('btn-pause'),
    canvas: document.getElementById('game'),
  };
  return game.ui.canvas;
}

export function refreshUI(game) {
  const ui = game.ui;
  const lv = game.level;
  [...ui.levelsEl.children].forEach((b, i) => b.classList.toggle('active', i === game.levelIndex));
  [...ui.toolbar.children].forEach((b) => b.classList.toggle('active', b.dataset.tool === game.state.tool));
  ui.goalTitle.textContent = `${game.levelIndex + 1}. ${lv.name}`;
  ui.goalText.textContent = lv.goal;
  ui.goalHint.textContent = lv.hint;
  const used = game.state.usedCost, budget = lv.budget;
  ui.budgetFill.style.width = `${Math.min(100, (used / budget) * 100)}%`;
  ui.budgetFill.classList.toggle('over', used >= budget);
  ui.budgetText.textContent = `${used} / ${budget} parts used`;
  const tool = TOOLS.find((t) => t.id === game.state.tool);
  ui.toolName.textContent = tool ? tool.label : '';
  ui.toolHint.textContent = tool ? tool.hint : '';
  ui.stormCard.hidden = lv.id !== 'storm';
  if (lv.id === 'storm') {
    ui.stormTime.textContent = game.state.stormOn
      ? `Storm: ${game.state.stormTime.toFixed(1)} / 10 s`
      : 'Storm not started.';
  }
  ui.pauseBtn.textContent = game.state.paused ? '▶ Play' : '⏸ Pause';
}

export function showWin(game, stars, title) {
  const ui = game.ui;
  ui.winBanner.hidden = false;
  const next = game.levelIndex + 1 < game.levels.length;
  // In shot mode the banner is a compact stamp, not a modal: it must not
  // cover the bridge or the delivered ball the screenshot is about.
  if (game.shotMode) {
    ui.winBanner.innerHTML = `
    <div class="win-inner">
      <div class="win-title">${title}</div>
      <div class="win-stars">${'★'.repeat(stars)}${'☆'.repeat(3 - stars)}</div>
    </div>`;
    return;
  }
  ui.winBanner.innerHTML = `
    <div class="win-inner">
      <div class="win-title">${title}</div>
      <div class="win-stars">${'★'.repeat(stars)}${'☆'.repeat(3 - stars)}</div>
      <div class="win-sub">${game.level.name} — ${game.state.usedCost} parts used</div>
      <div class="win-actions">
        ${next ? '<button id="btn-next" class="primary">Next level →</button>' : '<button id="btn-again" class="primary">Play again</button>'}
        <button id="btn-rebuild">Rebuild this level</button>
      </div>
    </div>`;
  const nb = document.getElementById('btn-next');
  if (nb) nb.addEventListener('click', () => game.loadLevel(game.levelIndex + 1));
  const ab = document.getElementById('btn-again');
  if (ab) ab.addEventListener('click', () => game.loadLevel(0));
  document.getElementById('btn-rebuild').addEventListener('click', () => game.resetLevel());
}

export function hideWin(game) { game.ui.winBanner.hidden = true; }

let toastTimer = null;
export function toast(game, msg) {
  const el = game.ui.toast;
  el.textContent = msg;
  el.hidden = false;
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => { el.hidden = true; }, 2600);
}
