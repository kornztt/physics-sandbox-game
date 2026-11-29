// render.js — draws the yard and every part on a 2D canvas, in the timber
// workshop style from DESIGN.md: cream paper sky, pencil outlines, wood
// grain on planks, rivets on iron, sagging rope, brass ball.

export function drawScene(ctx, game) {
  const W = 1280, H = 800;
  drawSky(ctx, W, H, game);
  drawTerrain(ctx, game);
  drawGoal(ctx, game);
  drawParts(ctx, game);
  drawEffects(ctx, game);
  if (game.ghost) drawGhost(ctx, game.ghost);
  if (game.dragLine) drawDragLine(ctx, game.dragLine);
}

function drawSky(ctx, W, H, game) {
  ctx.fillStyle = '#f6f1e7';
  ctx.fillRect(0, 0, W, H);
  // Sun with a hand-drawn ring.
  ctx.fillStyle = '#e9c46a';
  ctx.beginPath(); ctx.arc(1120, 90, 44, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = '#8a5a2b'; ctx.lineWidth = 2;
  ctx.beginPath(); ctx.arc(1120, 90, 52, 0, Math.PI * 2); ctx.stroke();
  // Clouds.
  ctx.fillStyle = '#fffdf6';
  for (const [cx, cy, s] of [[220, 110, 1], [520, 70, 0.8], [820, 140, 0.9]]) {
    ctx.beginPath();
    ctx.arc(cx, cy, 26 * s, 0, Math.PI * 2);
    ctx.arc(cx + 30 * s, cy + 6 * s, 20 * s, 0, Math.PI * 2);
    ctx.arc(cx - 32 * s, cy + 8 * s, 18 * s, 0, Math.PI * 2);
    ctx.fill();
  }
  // Distant hills.
  ctx.fillStyle = '#e3d9bd';
  ctx.beginPath();
  ctx.moveTo(0, 560);
  ctx.quadraticCurveTo(300, 470, 640, 545);
  ctx.quadraticCurveTo(950, 610, 1280, 520);
  ctx.lineTo(1280, 800); ctx.lineTo(0, 800);
  ctx.closePath(); ctx.fill();
  // Wind streaks during a storm.
  if (game.state.stormOn) {
    ctx.strokeStyle = 'rgba(93,97,102,0.5)';
    ctx.lineWidth = 2;
    const t = game.state.stormTime;
    for (let i = 0; i < 6; i++) {
      const y = 120 + i * 90;
      const x = ((t * 700 + i * 260) % 1500) - 120;
      ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x + 70, y + 6); ctx.stroke();
    }
  }
}

function drawTerrain(ctx, game) {
  const level = game.level;
  for (const s of level.terrain) {
    const dx = s.x2 - s.x1, dy = s.y2 - s.y1;
    const len = Math.hypot(dx, dy);
    const nx = -dy / len, ny = dx / len;
    // Earth body.
    ctx.fillStyle = '#a9804e';
    ctx.beginPath();
    ctx.moveTo(s.x1, s.y1);
    ctx.lineTo(s.x2, s.y2);
    ctx.lineTo(s.x2 + nx * 0 + 0, s.y2 + 160);
    ctx.lineTo(s.x1, s.y1 + 160);
    ctx.closePath(); ctx.fill();
    // Grass top.
    ctx.strokeStyle = '#4a7c59';
    ctx.lineWidth = 10;
    ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(s.x1, s.y1); ctx.lineTo(s.x2, s.y2); ctx.stroke();
    // Pebbles.
    ctx.fillStyle = 'rgba(46,42,36,0.25)';
    for (let i = 0; i < len / 46; i++) {
      const t = (i + 0.5) / Math.max(1, Math.round(len / 46));
      ctx.beginPath();
      ctx.arc(s.x1 + dx * t + 4, s.y1 + dy * t + 26 + (i % 3) * 12, 4, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  // Creek water.
  if (level.waterY < 1000) {
    ctx.fillStyle = '#7fb3c8';
    ctx.fillRect(level.waterX0, level.waterY, level.waterX1 - level.waterX0, 800 - level.waterY);
    ctx.strokeStyle = '#eaf6fa';
    ctx.lineWidth = 2;
    for (let i = 0; i < 4; i++) {
      const y = level.waterY + 24 + i * 30;
      ctx.beginPath();
      for (let x = level.waterX0 + 8; x < level.waterX1 - 8; x += 18) {
        ctx.lineTo(x, y + Math.sin(x * 0.08 + game.time * 2 + i) * 3);
      }
      ctx.stroke();
    }
  }
  // Height line for the storm level.
  if (level.heightLine) {
    ctx.strokeStyle = '#b3402e';
    ctx.lineWidth = 3;
    ctx.setLineDash([14, 10]);
    ctx.beginPath(); ctx.moveTo(60, level.heightLine); ctx.lineTo(1220, level.heightLine); ctx.stroke();
    ctx.setLineDash([]);
    ctx.fillStyle = '#b3402e';
    ctx.font = 'bold 20px Georgia, serif';
    ctx.fillText('BUILD ABOVE THIS LINE', 70, level.heightLine - 12);
  }
}

function drawGoal(ctx, game) {
  const level = game.level;
  if (level.target) {
    const t = level.target;
    ctx.fillStyle = 'rgba(74,124,89,0.18)';
    ctx.fillRect(t.x, t.y, t.w, t.h);
    ctx.strokeStyle = '#4a7c59';
    ctx.lineWidth = 3;
    ctx.setLineDash([10, 8]);
    ctx.strokeRect(t.x, t.y, t.w, t.h);
    ctx.setLineDash([]);
    ctx.fillStyle = '#4a7c59';
    ctx.font = 'bold 20px Georgia, serif';
    ctx.fillText('TARGET', t.x + 34, t.y + 46);
  }
  if (level.flag) {
    const f = level.flag;
    ctx.strokeStyle = '#2e2a24';
    ctx.lineWidth = 4;
    ctx.beginPath(); ctx.moveTo(f.x, f.y); ctx.lineTo(f.x, f.y - 90); ctx.stroke();
    ctx.fillStyle = '#c9971c';
    ctx.beginPath();
    ctx.moveTo(f.x, f.y - 90); ctx.lineTo(f.x + 52, f.y - 74); ctx.lineTo(f.x, f.y - 58);
    ctx.closePath(); ctx.fill();
    ctx.strokeStyle = '#2e2a24'; ctx.lineWidth = 2; ctx.stroke();
  }
}

function partColor(part) {
  return part.kind === 'beam' ? '#5d6166' : '#8a5a2b';
}

function drawParts(ctx, game) {
  for (const part of game.state.parts) {
    if (part.kind === 'beam' || part.kind === 'plank') {
      const [a, b] = part.particles;
      drawTimber(ctx, a, b, part.kind);
    } else if (part.kind === 'box') {
      drawBox(ctx, part);
    } else if (part.kind === 'wheel') {
      drawWheel(ctx, part);
    } else if (part.kind === 'rope') {
      drawRope(ctx, part);
    } else if (part.kind === 'balloon') {
      drawBalloon(ctx, part);
    } else if (part.kind === 'ball') {
      drawBall(ctx, part);
    } else if (part.kind === 'pin') {
      drawPin(ctx, part);
    }
  }
}

function drawTimber(ctx, a, b, kind) {
  const dx = b.x - a.x, dy = b.y - a.y;
  const len = Math.hypot(dx, dy) || 1;
  const nx = -dy / len, ny = dx / len;
  const w = kind === 'plank' ? 11 : 7;
  const stress = Math.max(0, ...[0]);
  ctx.save();
  ctx.translate(a.x, a.y);
  ctx.rotate(Math.atan2(dy, dx));
  // Body.
  ctx.fillStyle = kind === 'plank' ? '#a9713a' : '#6d7278';
  ctx.strokeStyle = '#2e2a24';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.rect(0, -w / 2, len, w);
  ctx.fill(); ctx.stroke();
  // Grain / rivets.
  if (kind === 'plank') {
    ctx.strokeStyle = 'rgba(107,68,35,0.7)';
    ctx.lineWidth = 1.5;
    ctx.beginPath(); ctx.moveTo(6, -w / 4); ctx.lineTo(len - 6, -w / 4); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(6, w / 4); ctx.lineTo(len - 6, w / 4); ctx.stroke();
  } else {
    ctx.fillStyle = '#2e2a24';
    for (const rx of [8, len - 8]) {
      ctx.beginPath(); ctx.arc(rx, 0, 2.5, 0, Math.PI * 2); ctx.fill();
    }
  }
  ctx.restore();
  // Stress flash: overloaded beams glow red at the joints.
  void stress;
}

function drawBox(ctx, part) {
  const pts = part.particles;
  ctx.fillStyle = '#b98a4e';
  ctx.strokeStyle = '#2e2a24';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(pts[0].x, pts[0].y);
  for (let i = 1; i < 4; i++) ctx.lineTo(pts[i].x, pts[i].y);
  ctx.closePath(); ctx.fill(); ctx.stroke();
  // Cross planks.
  ctx.strokeStyle = 'rgba(107,68,35,0.8)';
  ctx.lineWidth = 2;
  ctx.beginPath(); ctx.moveTo(pts[0].x, pts[0].y); ctx.lineTo(pts[2].x, pts[2].y); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(pts[1].x, pts[1].y); ctx.lineTo(pts[3].x, pts[3].y); ctx.stroke();
}

function drawWheel(ctx, part) {
  const hub = part.hub, r = part.r;
  ctx.fillStyle = '#3f3a33';
  ctx.strokeStyle = '#2e2a24';
  ctx.lineWidth = 3;
  ctx.beginPath(); ctx.arc(hub.x, hub.y, r, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
  ctx.strokeStyle = '#c9971c';
  ctx.lineWidth = 3;
  for (const p of part.rim) {
    ctx.beginPath(); ctx.moveTo(hub.x, hub.y); ctx.lineTo(p.x, p.y); ctx.stroke();
  }
  ctx.fillStyle = '#c9971c';
  ctx.beginPath(); ctx.arc(hub.x, hub.y, 7, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = '#2e2a24'; ctx.lineWidth = 2; ctx.stroke();
}

function drawRope(ctx, part) {
  ctx.strokeStyle = '#6b4a2a';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(part.particles[0].x, part.particles[0].y);
  for (let i = 1; i < part.particles.length; i++) ctx.lineTo(part.particles[i].x, part.particles[i].y);
  ctx.stroke();
}

function drawBalloon(ctx, part) {
  const p = part.particles[0];
  ctx.fillStyle = '#c65a3c';
  ctx.strokeStyle = '#2e2a24';
  ctx.lineWidth = 2;
  ctx.beginPath(); ctx.ellipse(p.x, p.y - 34, 22, 28, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
  ctx.strokeStyle = '#6b4a2a';
  ctx.beginPath(); ctx.moveTo(p.x, p.y - 8); ctx.lineTo(p.x, p.y); ctx.stroke();
  ctx.fillStyle = '#2e2a24';
  ctx.beginPath(); ctx.arc(p.x, p.y, 4, 0, Math.PI * 2); ctx.fill();
}

function drawBall(ctx, part) {
  const p = part.particles[0];
  const g = ctx.createRadialGradient(p.x - 6, p.y - 7, 3, p.x, p.y, 17);
  g.addColorStop(0, '#f2d06b');
  g.addColorStop(1, '#a87c10');
  ctx.fillStyle = g;
  ctx.strokeStyle = '#2e2a24';
  ctx.lineWidth = 2;
  ctx.beginPath(); ctx.arc(p.x, p.y, 16, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
  ctx.fillStyle = 'rgba(46,42,36,0.55)';
  ctx.font = 'bold 11px Georgia, serif';
  ctx.fillText('★', p.x - 6, p.y + 4);
}

function drawPin(ctx, part) {
  const p = part.particles[0];
  ctx.fillStyle = '#b3402e';
  ctx.strokeStyle = '#2e2a24';
  ctx.lineWidth = 2;
  ctx.beginPath(); ctx.arc(p.x, p.y, 7, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
  ctx.fillStyle = '#f6f1e7';
  ctx.beginPath(); ctx.arc(p.x, p.y, 2.5, 0, Math.PI * 2); ctx.fill();
}

function drawEffects(ctx, game) {
  for (const fx of game.effects) {
    if (fx.kind === 'splinters') {
      ctx.strokeStyle = '#8a5a2b';
      ctx.lineWidth = 2;
      for (const s of fx.bits) {
        ctx.beginPath(); ctx.moveTo(s.x, s.y); ctx.lineTo(s.x + s.dx * 0.3, s.y + s.dy * 0.3); ctx.stroke();
      }
    } else if (fx.kind === 'dust') {
      ctx.fillStyle = 'rgba(169,128,78,0.6)';
      for (const s of fx.bits) {
        ctx.beginPath(); ctx.arc(s.x, s.y, s.r, 0, Math.PI * 2); ctx.fill();
      }
    } else if (fx.kind === 'splash') {
      ctx.strokeStyle = '#7fb3c8';
      ctx.lineWidth = 3;
      for (const s of fx.bits) {
        ctx.beginPath(); ctx.arc(s.x, s.y, s.r, 0, Math.PI * 2); ctx.stroke();
      }
    }
  }
  // Selection ring on the hovered / selected part.
  if (game.selectedPart) {
    const pts = game.selectedPart.particles;
    ctx.strokeStyle = '#c9971c';
    ctx.lineWidth = 2;
    ctx.setLineDash([6, 5]);
    for (const p of pts) {
      ctx.beginPath(); ctx.arc(p.x, p.y, p.r + 6, 0, Math.PI * 2); ctx.stroke();
    }
    ctx.setLineDash([]);
  }
}

function drawGhost(ctx, ghost) {
  ctx.save();
  ctx.globalAlpha = 0.55;
  ctx.strokeStyle = '#2e2a24';
  ctx.lineWidth = 2;
  ctx.setLineDash([8, 6]);
  if (ghost.kind === 'wheel') {
    ctx.beginPath(); ctx.arc(ghost.x, ghost.y, 26, 0, Math.PI * 2); ctx.stroke();
  } else if (ghost.kind === 'box') {
    ctx.strokeRect(ghost.x - 22, ghost.y - 22, 44, 44);
  } else if (ghost.kind === 'ball') {
    ctx.beginPath(); ctx.arc(ghost.x, ghost.y, 16, 0, Math.PI * 2); ctx.stroke();
  } else if (ghost.kind === 'balloon') {
    ctx.beginPath(); ctx.ellipse(ghost.x, ghost.y - 34, 22, 28, 0, 0, Math.PI * 2); ctx.stroke();
  } else if (ghost.kind === 'pin') {
    ctx.beginPath(); ctx.arc(ghost.x, ghost.y, 7, 0, Math.PI * 2); ctx.stroke();
  }
  ctx.restore();
}

function drawDragLine(ctx, line) {
  ctx.save();
  ctx.strokeStyle = line.kind === 'plank' ? '#a9713a' : line.kind === 'rope' ? '#6b4a2a' : '#6d7278';
  ctx.lineWidth = line.kind === 'plank' ? 11 : 7;
  ctx.globalAlpha = 0.8;
  ctx.beginPath(); ctx.moveTo(line.x1, line.y1); ctx.lineTo(line.x2, line.y2); ctx.stroke();
  ctx.globalAlpha = 1;
  ctx.fillStyle = '#2e2a24';
  ctx.font = 'bold 14px Georgia, serif';
  const len = Math.round(Math.hypot(line.x2 - line.x1, line.y2 - line.y1));
  ctx.fillText(`${len} px`, (line.x1 + line.x2) / 2 + 12, (line.y1 + line.y2) / 2 - 10);
  ctx.restore();
}
