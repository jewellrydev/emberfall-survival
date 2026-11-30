// Emberfall Vale — hands and pockets: gathering, crafting, eating.
// Gathering is the first verb: chop, mine, pick. What you gather pays for
// the two crafts that answer the night — a campfire and a spear — and the
// berries you pick keep you fed, better still when cooked at a fire.

import { CONFIG } from './config.js';
import { nearestResource } from './world.js';

function note(game, text) {
  game.messages.push({ text, ttl: 3 });
  if (game.messages.length > 5) game.messages.shift();
}

function nearFire(game, range) {
  const p = game.player;
  return game.fires.find(
    (f) => Math.hypot(f.x - p.x, f.y - p.y) < range,
  ) ?? null;
}

// Gather from the nearest living resource in reach: wood from a pine,
// stone from a rock, berries from a bush.
export function gather(game) {
  const p = game.player;
  if (p.gatherCd > 0) return;
  const found = nearestResource(game.world, p.x, p.y, CONFIG.gatherRange);
  if (!found) {
    note(game, 'Nothing to gather nearby');
    return;
  }
  const o = found.obj;
  p.gatherCd = 0.45;
  o.hp -= 1;
  game.stats.gathered += 1;
  if (o.kind === 'tree') {
    p.wood += CONFIG.woodPerChop;
    game.stats.chopped += 1;
    note(game, `+${CONFIG.woodPerChop} wood`);
    game.audio.chop();
  } else if (o.kind === 'rock') {
    p.stone += CONFIG.stonePerMine;
    game.stats.mined += 1;
    note(game, `+${CONFIG.stonePerMine} stone`);
    game.audio.chop();
  } else {
    p.berries += CONFIG.berriesPerPick;
    game.stats.picked += 1;
    note(game, `+${CONFIG.berriesPerPick} berries`);
    game.audio.pickup();
  }
  if (o.hp <= 0) {
    o.respawn = CONFIG.resourceRespawn;
    note(game, o.kind === 'tree' ? 'Tree felled' : o.kind === 'rock' ? 'Rock mined out' : 'Bush stripped bare');
  }
}

// Build a campfire at Ash's feet — or, standing beside one that already
// burns, feed it wood to keep it alive longer.
export function craftFire(game) {
  const p = game.player;
  const existing = nearFire(game, 70);
  if (existing) {
    if (p.wood < CONFIG.fireRefuelWood) {
      note(game, `Need ${CONFIG.fireRefuelWood} wood to stoke the fire`);
      return;
    }
    p.wood -= CONFIG.fireRefuelWood;
    existing.fuel += CONFIG.fireRefuelAmount;
    note(game, 'Fire stoked');
    game.audio.craft();
    return;
  }
  if (p.wood < CONFIG.fireCost.wood || p.stone < CONFIG.fireCost.stone) {
    note(game, `Campfire needs ${CONFIG.fireCost.wood} wood + ${CONFIG.fireCost.stone} stone`);
    return;
  }
  p.wood -= CONFIG.fireCost.wood;
  p.stone -= CONFIG.fireCost.stone;
  game.fires.push({
    x: p.x + Math.cos(p.facing) * 44,
    y: p.y + Math.sin(p.facing) * 44,
    fuel: CONFIG.fireFuel,
  });
  game.stats.firesBuilt += 1;
  note(game, 'Campfire lit — wolves keep their distance');
  game.audio.craft();
}

// Whittle a wooden spear from wood and stone. One spear is enough; a
// second would only be firewood.
export function craftSpear(game) {
  const p = game.player;
  if (p.spear) {
    note(game, 'You already carry a spear');
    return;
  }
  if (p.wood < CONFIG.spearCost.wood || p.stone < CONFIG.spearCost.stone) {
    note(game, `Spear needs ${CONFIG.spearCost.wood} wood + ${CONFIG.spearCost.stone} stone`);
    return;
  }
  p.wood -= CONFIG.spearCost.wood;
  p.stone -= CONFIG.spearCost.stone;
  p.spear = true;
  note(game, 'Spear crafted — Space to swing');
  game.audio.craft();
}

// Eat a berry (or a cooked one if the raw are gone). A cooked berry
// restores far more hunger than a raw one.
export function eatBerry(game) {
  const p = game.player;
  if (p.berries > 0) {
    p.berries -= 1;
    p.hunger = Math.min(p.maxHunger, p.hunger + CONFIG.berryFood);
    note(game, `Ate a berry (+${CONFIG.berryFood} hunger)`);
    game.audio.eat();
  } else if (p.cooked > 0) {
    p.cooked -= 1;
    p.hunger = Math.min(p.maxHunger, p.hunger + CONFIG.cookedBerryFood);
    note(game, `Ate a cooked berry (+${CONFIG.cookedBerryFood} hunger)`);
    game.audio.eat();
  } else {
    note(game, 'No berries — pick some from a bush');
  }
}

// Cook raw berries at a nearby campfire: up to five at a time, each one
// worth much more food once roasted.
export function cookBerries(game) {
  const p = game.player;
  if (!nearFire(game, CONFIG.fireRadius + 40)) {
    note(game, 'Cooking needs a campfire nearby');
    return;
  }
  if (p.berries <= 0) {
    note(game, 'No berries to cook');
    return;
  }
  const n = Math.min(CONFIG.cookBatch, p.berries);
  p.berries -= n;
  p.cooked += n;
  note(game, `Cooked ${n} ${n === 1 ? 'berry' : 'berries'} by the fire`);
  game.audio.craft();
}

// Swing the spear in the direction Ash faces. Wolves caught in the arc
// take damage and are knocked back; a slain wolf is driven off for good.
export function swingSpear(game) {
  const p = game.player;
  if (!p.spear || p.swingCd > 0) return false;
  p.swing = 0.35;
  p.swingCd = 0.45;
  game.audio.swing();
  let hitAny = false;
  for (const w of game.wolves) {
    const d = Math.hypot(w.x - p.x, w.y - p.y);
    if (d > CONFIG.spearRange + w.r) continue;
    const ang = Math.atan2(w.y - p.y, w.x - p.x);
    let diff = Math.abs(ang - p.facing);
    if (diff > Math.PI) diff = 2 * Math.PI - diff;
    if (diff > CONFIG.spearArc) continue;
    w.hp -= CONFIG.spearDamage;
    w.x += Math.cos(ang) * CONFIG.spearKnockback;
    w.y += Math.sin(ang) * CONFIG.spearKnockback;
    hitAny = true;
  }
  if (hitAny) game.audio.chop();
  game.wolves = game.wolves.filter((w) => {
    if (w.hp <= 0) {
      game.stats.wolvesRepelled += 1;
      note(game, 'Wolf driven off!');
      return false;
    }
    return true;
  });
  return hitAny;
}
