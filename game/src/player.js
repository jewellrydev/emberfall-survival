// Emberfall Vale — the wanderer, Ash.
// Movement, the slow clocks of hunger and health, and taking a hit. The
// player carries everything they own: wood, stone, berries, cooked food,
// and whether they have managed to craft a spear yet.

import { CONFIG } from './config.js';
import { inputAxes } from './input.js';
import { resolveCollisions } from './world.js';

// A fresh wanderer at the spawn clearing, pockets empty.
export function createPlayer(x, y) {
  return {
    x, y,
    r: CONFIG.playerRadius,
    hp: CONFIG.maxHealth,
    maxHp: CONFIG.maxHealth,
    hunger: CONFIG.maxHunger,
    maxHunger: CONFIG.maxHunger,
    wood: 0,
    stone: 0,
    berries: 0,
    cooked: 0,
    spear: false,
    facing: -Math.PI / 2,
    moving: false,
    speed: CONFIG.playerSpeed,
    swing: 0,
    swingCd: 0,
    hurtCd: 0,
    gatherCd: 0,
    stepT: 0,
  };
}

// One frame of being Ash: walk where the keys point, then let hunger and
// health do their slow work. `game` carries the weather and the mode.
export function updatePlayer(p, input, world, dt, game) {
  const ax = inputAxes(input);
  p.moving = ax.x !== 0 || ax.y !== 0;
  if (p.moving) {
    const len = Math.hypot(ax.x, ax.y) || 1;
    p.x += (ax.x / len) * p.speed * dt;
    p.y += (ax.y / len) * p.speed * dt;
    p.facing = Math.atan2(ax.y, ax.x);
    p.stepT += dt;
  }
  resolveCollisions(world, p);

  p.swing = Math.max(0, p.swing - dt);
  p.swingCd = Math.max(0, p.swingCd - dt);
  p.hurtCd = Math.max(0, p.hurtCd - dt);
  p.gatherCd = Math.max(0, p.gatherCd - dt);

  // Hunger drains all the time, faster in the rain. A full belly slowly
  // knits health back; an empty one eats it instead.
  const drain = CONFIG.hungerDrain * (game.raining ? CONFIG.hungerRainMult : 1);
  p.hunger = Math.max(0, p.hunger - drain * dt);
  if (p.hunger > 50 && p.hp < p.maxHp) {
    p.hp = Math.min(p.maxHp, p.hp + CONFIG.regenRate * dt);
  }
  if (p.hunger <= 0) {
    p.hp -= CONFIG.starveRate * dt;
  }
  if (p.hp <= 0) {
    p.hp = 0;
    game.mode = 'gameover';
  }
}

// A wolf's bite (or any other hurt): lose health, get knocked back, and
// gain a brief moment of invulnerability so one wolf cannot shred a run
// in a single second. Returns true when the hit landed.
export function hurtPlayer(p, dmg, fromX, fromY, game) {
  if (p.hurtCd > 0 || game.mode !== 'playing') return false;
  p.hp -= dmg;
  p.hurtCd = 1.0;
  const a = Math.atan2(p.y - fromY, p.x - fromX);
  p.x += Math.cos(a) * 26;
  p.y += Math.sin(a) * 26;
  game.shake = 7;
  game.audio.hurt();
  game.messages.push({ text: `-${dmg} health!`, ttl: 2 });
  if (p.hp <= 0) {
    p.hp = 0;
    game.mode = 'gameover';
  }
  return true;
}
