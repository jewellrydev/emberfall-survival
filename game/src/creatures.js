// Emberfall Vale — the valley's creatures.
// Wolves hunt at dusk and through the night, but firelight makes them
// wary: they circle a lit campfire instead of charging through it. Deer
// are only ambience — they wander, graze, and flee when Ash comes close.

import { CONFIG } from './config.js';
import { hurtPlayer } from './player.js';

const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));

// A wolf, lean and grey, with a phase offset so its gait never matches
// another wolf's exactly.
export function createWolf(x, y) {
  return {
    x, y,
    r: 15,
    hp: CONFIG.wolfHp,
    speed: CONFIG.wolfSpeed,
    dir: 0,
    attackCd: 0,
    phase: (x * 0.37 + y * 0.91) % 6.28,
  };
}

// A deer, brown and skittish, that wants nothing to do with anyone.
export function createDeer(x, y) {
  return {
    x, y,
    r: 14,
    dir: 0,
    wanderT: 0,
    speed: 42,
  };
}

// Bring `count` wolves in from the dark, in a ring around the player.
export function spawnWolfPack(game, count) {
  for (let i = 0; i < count; i++) {
    const a = game.rng.angle();
    const d = game.rng.range(CONFIG.wolfSpawnDistance - 80, CONFIG.wolfSpawnDistance + 80);
    const x = clamp(game.player.x + Math.cos(a) * d, 40, game.world.width - 40);
    const y = clamp(game.player.y + Math.sin(a) * d, 40, game.world.height - 40);
    game.wolves.push(createWolf(x, y));
  }
  game.audio.howl();
}

// One frame of the hunt. A wolf runs at the player, but if a lit campfire
// stands between them it circles the firelight instead of closing in —
// unless the player is already inside the fire's ring, in which case the
// wolves close in anyway and the fire is the only thing between them.
export function updateWolves(game, dt) {
  const { player, fires, wolves, world } = game;
  for (const w of wolves) {
    w.attackCd = Math.max(0, w.attackCd - dt);
    const dx = player.x - w.x;
    const dy = player.y - w.y;
    const dist = Math.hypot(dx, dy) || 1;

    let repel = null;
    for (const f of fires) {
      const fd = Math.hypot(f.x - w.x, f.y - w.y);
      if (fd < CONFIG.fireLightRadius) repel = { f, fd };
    }

    let mx;
    let my;
    const playerByFire = fires.some(
      (f) => Math.hypot(f.x - player.x, f.y - player.y) < CONFIG.fireRadius,
    );
    if (repel && !playerByFire) {
      // Circle the firelight warily: mostly tangential, a little outward.
      const fx = (w.x - repel.f.x) / repel.fd;
      const fy = (w.y - repel.f.y) / repel.fd;
      mx = -fy * 0.7 + fx * 0.5;
      my = fx * 0.7 + fy * 0.5;
    } else {
      mx = dx / dist;
      my = dy / dist;
    }
    // Wolves grow bolder as the days pass: a little faster every day,
    // so a long run keeps getting harder instead of settling into routine.
    const dayScale = 1 + Math.min(0.3, (game.day - 1) * 0.05);
    const sp = w.speed * dayScale * (dist > 240 ? 1.15 : 1);
    w.x += mx * sp * dt;
    w.y += my * sp * dt;
    w.dir = Math.atan2(my, mx);
    w.x = clamp(w.x, 20, world.width - 20);
    w.y = clamp(w.y, 20, world.height - 20);

    if (dist < player.r + w.r + 2) {
      hurtPlayer(player, CONFIG.wolfDamage, w.x, w.y, game);
    }
  }
  // Wolves keep a little personal space from each other.
  for (let i = 0; i < wolves.length; i++) {
    for (let j = i + 1; j < wolves.length; j++) {
      const a = wolves[i];
      const b = wolves[j];
      const dx = b.x - a.x;
      const dy = b.y - a.y;
      const d = Math.hypot(dx, dy);
      const min = a.r + b.r + 4;
      if (d > 0.01 && d < min) {
        const push = (min - d) / 2;
        const nx = dx / d;
        const ny = dy / d;
        a.x -= nx * push;
        a.y -= ny * push;
        b.x += nx * push;
        b.y += ny * push;
      }
    }
  }
}

// Deer drift and graze, and bolt when the player gets close.
export function updateDeer(game, dt) {
  const { player, deer, world } = game;
  for (const d of deer) {
    d.wanderT -= dt;
    const pdx = player.x - d.x;
    const pdy = player.y - d.y;
    const pd = Math.hypot(pdx, pdy);
    if (pd < 130) {
      d.dir = Math.atan2(-pdy, -pdx);
      d.x += Math.cos(d.dir) * d.speed * 1.9 * dt;
      d.y += Math.sin(d.dir) * d.speed * 1.9 * dt;
    } else {
      if (d.wanderT <= 0) {
        d.wanderT = game.rng.range(2, 5);
        d.dir = game.rng.angle();
      }
      d.x += Math.cos(d.dir) * d.speed * 0.4 * dt;
      d.y += Math.sin(d.dir) * d.speed * 0.4 * dt;
    }
    d.x = clamp(d.x, 20, world.width - 20);
    d.y = clamp(d.y, 20, world.height - 20);
  }
}
