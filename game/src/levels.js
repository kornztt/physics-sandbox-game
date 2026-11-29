// levels.js — the three yards. Each level is terrain segments, a goal, a
// parts budget and the hint text the player sees. Original levels.

export const LEVELS = [
  {
    id: 'creek',
    name: 'Cross the Creek',
    goal: 'Roll the brass ball into the green target on the far bank.',
    hint: 'Beams are strong but snap under strain. Planks bend further. Pin beams to the banks.',
    budget: 20,
    waterY: 660, waterX0: 420, waterX1: 700,
    terrain: [
      { x1: 0, y1: 640, x2: 420, y2: 640 },
      { x1: 700, y1: 640, x2: 1280, y2: 640 },
      { x1: 420, y1: 640, x2: 420, y2: 800 },
      { x1: 700, y1: 640, x2: 700, y2: 800 },
    ],
    ballSpawn: { x: 150, y: 580 },
    target: { x: 980, y: 560, w: 150, h: 80 },
    flag: { x: 1055, y: 640 },
    // Win: ball inside the target zone, nearly still, for 2 seconds.
    checkWin(world, state) {
      const b = state.ball;
      if (!b) return false;
      const p = b.particles[0];
      const inside = p.x > 980 && p.x < 1130 && p.y > 540 && p.y < 640;
      const still = Math.hypot(p.x - p.px, p.y - p.py) < 1.2;
      if (inside && still) { state.winTimer += 1 / 60; } else { state.winTimer = 0; }
      return state.winTimer > 2;
    },
  },
  {
    id: 'hill',
    name: 'Hill Climb',
    goal: 'Build a car with wheels and drive it up the hill to the flag.',
    hint: 'Wheels with motors spin on their own — attach them to a chassis with beams. Two wheels beat one.',
    budget: 12,
    waterY: Infinity, waterX0: 0, waterX1: 0,
    terrain: [
      { x1: 0, y1: 660, x2: 520, y2: 660 },
      { x1: 520, y1: 660, x2: 900, y2: 440 },
      { x1: 900, y1: 440, x2: 1280, y2: 440 },
    ],
    ballSpawn: null,
    target: null,
    flag: { x: 1000, y: 440 },
    // Win: any wheel hub passes the flag line on the plateau.
    checkWin(world, state) {
      return state.parts.some((pt) => pt.kind === 'wheel' && pt.hub.x > 980 && pt.hub.y < 470);
    },
  },
  {
    id: 'storm',
    name: 'Storm Tower',
    goal: 'Build a tower past the red line, then survive 10 seconds of storm wind.',
    hint: 'Wide bases and diagonal braces hold. Start the storm when your tower is ready — the wind will find the weak joint.',
    budget: 16,
    waterY: Infinity, waterX0: 0, waterX1: 0,
    terrain: [
      { x1: 0, y1: 660, x2: 1280, y2: 660 },
    ],
    ballSpawn: null,
    target: null,
    flag: null,
    heightLine: 250,
    stormSeconds: 10,
    checkWin(world, state) {
      if (!state.stormOn) return false;
      const top = Math.min(...state.parts.flatMap((pt) => pt.particles.map((p) => p.y)));
      if (top < 250) { state.winTimer += 1 / 60; } else { state.winTimer = 0; }
      return state.stormTime > 10 && state.winTimer > 1.5;
    },
  },
];
