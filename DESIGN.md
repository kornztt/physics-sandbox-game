# DESIGN.md — RIVERWRIGHT (physics sandbox)

## Direction (5 lines)
- Product: a 2D physics sandbox where you build bridges, cars and towers from beams, planks, wheels and rope, then watch them hold — or break.
- Character: timber workshop, brass, hand-drawn — sturdy, warm, a little scruffy.
- World: a carpenter's riverside yard: sawn timber, iron bolts, rope, a creek, a hill, a storm.
- Focus: the build itself gets the rich detail (wood grain, bolts, rope sag); the chrome stays quiet cream and ink.
- Signature: every part is drawn like sawn timber with a pencil-sketch outline, and broken beams snap with a visible splinter burst — the failure is the prettiest part.

## References (10 real sites/games — what each teaches)
1. **Poly Bridge (Dry Cactus)** — bridge-building with a parts budget and a stress view; teaches: budget meter + red stress colouring makes engineering readable at a glance.
2. **Besiege (Spiderling)** — chunky medieval machines from simple parts; teaches: wheels + motors + weak joints = emergent vehicles, keep part count low.
3. **World of Goo (2D Boy)** — goo balls + struts, wobble and sag; teaches: soft constraints that visibly flex read as "physics" better than rigid boxes.
4. **Fantastic Contraption (Colin Northway)** — build with rods/wheels/balloons to move a ball to a goal; teaches: one clear goal (ball to target) gives a sandbox purpose.
5. **Bridge Constructor (Headup)** — clean side view, grid snap, load test; teaches: side-view 2D is the most readable sandbox camera.
6. **Scrap Mechanic (Axolot)** — workshop bench, tool belt UI; teaches: a horizontal tool rack along the bottom reads instantly as "build here".
7. **Teardown (Tuxedo Labs)** — destruction is the fun; teaches: breakage must be visible, audible and a little spectacular.
8. **Kerbal Space Program (Squad)** — build, test, fail, iterate loop; teaches: the test button is the emotional core — build/test/fix in seconds.
9. **Line Rider (Boštjan Čadež)** — one canvas, draw and watch; teaches: the canvas IS the game, keep chrome minimal.
10. **brm.io/matter-js demos** — rigid-body stacks, constraints, pendulums; teaches: verlet-style soft bodies with visible flex beat stiff rectangles for collapse drama. (Scout note: matter-js is a rigid-body engine with SAT collisions; this game instead uses a hand-written verlet point-mass engine, because beams/ropes that stretch, sag and snap are the whole game, and a point-mass model gives that directly.)

## Mockups (3, pick one)
- **A — Neon arcade:** dark background, glowing cyan parts, neon toolbar. REJECTED: looks like every AI game, fails the AI-look ban, parts unreadable at small size.
- **B — Blueprint:** white lines on blue grid, technical labels everywhere. REJECTED: cold, text-heavy, screenshots shrink to unreadable lines.
- **C — Timber workshop (CHOSEN):** cream paper sky, timber-brown toolbar as a wooden rack, brass accents, pencil-outline parts, green target zones. Warm, original, readable when shrunk to a contact sheet.

## Tokens (max 5 colours + neutrals)
- Paper cream `#f6f1e7` (background), ink `#2e2a24` (text/lines)
- Timber brown `#8a5a2b`, timber dark `#6b4423` (wood parts, toolbar)
- Iron grey `#5d6166` (beams, bolts)
- Brass `#c9971c` (accent, cargo ball, stars, active tool)
- Leaf green `#4a7c59` (goal zones, success)
- Type: Georgia serif for the title and level names; system sans for UI. No Inter, no purple gradients, no glowing buttons, no four-stat-card row.

## Layout
- Top bar: game title left, level tabs centre, sound + reset right.
- Left: canvas (the yard), 1280×800 internal.
- Right rail: goal card (pinned-note style), parts budget bar, selected-tool hint, level objective checklist.
- Bottom: tool rack — one row of chunky labelled tools with keyboard numbers, always visible.
- Win state: a paper "DELIVERED" / "SUMMIT REACHED" / "STORM SURVIVED" banner across the canvas, with stars and a Next Level button.

## Stranger-judge notes (self-scored vs Poly Bridge, Besiege, Fantastic Contraption)
- Worst AI-looking risks: flat coloured rectangles for parts (fixed with wood grain + bolts + pencil outlines); toolbar as identical grey buttons (fixed with timber rack + distinct icons); empty sky (fixed with sun, clouds, hills, water).
- 3 changes that get it to 9: (1) breakage must be visible — splinter particles + snap sound + a red stress flash on overloaded beams; (2) the goal must be visible in every screenshot — target zone + flag + ball always on screen; (3) the toolbar must be in every screenshot — it is the proof this is a sandbox, not a video.
