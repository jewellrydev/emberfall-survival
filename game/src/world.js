// Emberfall Vale — the valley itself: terrain and resources.
// A world is a pond, a few open clearings, and a pine forest scattered with
// rocks and berry bushes. Everything is placed by the seeded RNG, with
// spacing rules so trees never crowd each other or block the spawn clearing.
// Resources are living things here: chop a tree down and it grows back
// after a while, so a long run never runs out of wood.

import { CONFIG } from './config.js';

// Grow a fresh valley from a seeded RNG.
export function generateWorld(rng) {
  const W = CONFIG.worldWidth;
  const H = CONFIG.worldHeight;
  const pond = { x: W * 0.66, y: H * 0.6, rx: 280, ry: 180 };
  const spawn = { x: W / 2, y: H / 2 };
  const clearings = [
    { x: spawn.x, y: spawn.y, r: 240 },
    { x: W * 0.25, y: H * 0.3, r: 180 },
    { x: W * 0.78, y: H * 0.25, r: 160 },
  ];

  const trees = [];
  const rocks = [];
  const bushes = [];
  const patches = [];

  const inPond = (x, y, pad) => {
    const dx = (x - pond.x) / (pond.rx + pad);
    const dy = (y - pond.y) / (pond.ry + pad);
    return dx * dx + dy * dy < 1;
  };
  const inClearing = (x, y, pad) =>
    clearings.some((c) => Math.hypot(x - c.x, y - c.y) < c.r + pad);
  const spaced = (list, x, y, min) =>
    list.every((o) => Math.hypot(o.x - x, o.y - y) > min);

  // Grass patches: darker and lighter tufts that break up the ground.
  for (let i = 0; i < 130; i++) {
    patches.push({
      x: rng.range(0, W),
      y: rng.range(0, H),
      r: rng.range(24, 70),
      shade: rng.pick([0, 1, 1, 2]),
    });
  }

  let guard = 0;
  while (trees.length < 150 && guard++ < 6000) {
    const x = rng.range(60, W - 60);
    const y = rng.range(60, H - 60);
    if (inPond(x, y, 30) || inClearing(x, y, 0)) continue;
    if (!spaced(trees, x, y, 48)) continue;
    trees.push({
      kind: 'tree', x, y,
      r: rng.range(13, 19),
      hp: CONFIG.treeHits, maxHp: CONFIG.treeHits,
      respawn: 0, sway: rng.range(0, 6.28),
    });
  }

  guard = 0;
  while (rocks.length < 55 && guard++ < 4000) {
    const x = rng.range(60, W - 60);
    const y = rng.range(60, H - 60);
    if (inPond(x, y, 10) || inClearing(x, y, -40)) continue;
    if (!spaced(rocks, x, y, 70) || !spaced(trees, x, y, 30)) continue;
    rocks.push({
      kind: 'rock', x, y,
      r: rng.range(12, 22),
      hp: CONFIG.rockHits, maxHp: CONFIG.rockHits,
      respawn: 0, tilt: rng.range(0, 6.28),
    });
  }

  guard = 0;
  while (bushes.length < 48 && guard++ < 4000) {
    const x = rng.range(60, W - 60);
    const y = rng.range(60, H - 60);
    if (inPond(x, y, 20)) continue;
    if (!spaced(bushes, x, y, 80) || !spaced(trees, x, y, 34)) continue;
    bushes.push({
      kind: 'bush', x, y,
      r: rng.range(13, 17),
      hp: CONFIG.bushHits, maxHp: CONFIG.bushHits,
      respawn: 0,
    });
  }

  return { width: W, height: H, pond, spawn, clearings, trees, rocks, bushes, patches };
}

// True when a point lies inside the pond ellipse.
export function insidePond(world, x, y) {
  const dx = (x - world.pond.x) / world.pond.rx;
  const dy = (y - world.pond.y) / world.pond.ry;
  return dx * dx + dy * dy < 1;
}

// The closest living resource to a point, within maxDist of its edge.
// Returns { obj, dist } or null when nothing is close enough.
export function nearestResource(world, x, y, maxDist) {
  let best = null;
  let bestD = maxDist;
  for (const list of [world.trees, world.rocks, world.bushes]) {
    for (const o of list) {
      if (o.hp <= 0) continue;
      const d = Math.hypot(o.x - x, o.y - y) - o.r;
      if (d < bestD) {
        bestD = d;
        best = o;
      }
    }
  }
  return best ? { obj: best, dist: bestD } : null;
}

// Felled trees, mined-out rocks and stripped bushes grow back over time.
export function respawnResources(world, dt) {
  for (const list of [world.trees, world.rocks, world.bushes]) {
    for (const o of list) {
      if (o.hp <= 0) {
        o.respawn -= dt;
        if (o.respawn <= 0) o.hp = o.maxHp;
      }
    }
  }
}

// Keep a circular body inside the valley, out of trunks and rocks, and
// out of the pond. Mutates the body's x/y in place.
export function resolveCollisions(world, body) {
  body.x = Math.max(body.r, Math.min(world.width - body.r, body.x));
  body.y = Math.max(body.r, Math.min(world.height - body.r, body.y));
  for (const list of [world.trees, world.rocks]) {
    for (const o of list) {
      if (o.hp <= 0) continue;
      const dx = body.x - o.x;
      const dy = body.y - o.y;
      const d = Math.hypot(dx, dy);
      const min = body.r + o.r * 0.7;
      if (d > 0.01 && d < min) {
        body.x = o.x + (dx / d) * min;
        body.y = o.y + (dy / d) * min;
      }
    }
  }
  // The pond is waded around, not through: push the body out along the
  // radial line from the pond's centre.
  if (insidePond(world, body.x, body.y)) {
    const a = Math.atan2(body.y - world.pond.y, body.x - world.pond.x);
    body.x = world.pond.x + Math.cos(a) * (world.pond.rx + body.r);
    body.y = world.pond.y + Math.sin(a) * (world.pond.ry + body.r);
  }
}
