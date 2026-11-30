// Emberfall Vale — deterministic screenshot scenes.
// ?shot=start shows the title over a dawn valley, ?shot=play shows a
// mid-day camp with a fire and a wolf at the screen's edge, and ?shot=end
// shows a night camp with a wolf close by and hunger running low. Every
// scene is built from the same fixed seed, so the renders are stable.
// The main loop freezes simulation while a shot is active, so the frame
// Chrome captures is exactly the frame described here.

import { CONFIG } from './config.js';
import { RNG } from './random.js';
import { generateWorld } from './world.js';
import { createPlayer } from './player.js';
import { createWolf, createDeer } from './creatures.js';

export const SHOT_SEED = 20261130;

function freshValley(game) {
  game.seed = SHOT_SEED;
  game.rng = new RNG(SHOT_SEED);
  game.world = generateWorld(game.rng);
  game.wolves = [];
  game.deer = [];
  game.fires = [];
  game.messages = [];
  game.raining = false;
  game.stats.gathered = 0;
  game.stats.firesBuilt = 0;
  game.stats.wolvesRepelled = 0;
}

function framePlayer(game, p) {
  game.player = p;
  game.camera.x = p.x - game.vw / 2;
  game.camera.y = p.y - game.vh / 2;
}

export function applyShot(game, shot) {
  game.shot = shot;
  freshValley(game);
  const w = game.world;

  if (shot === 'start') {
    // Dawn valley, title screen on top.
    game.mode = 'title';
    game.day = 1;
    game.dayTime = 6;
    const p = createPlayer(w.spawn.x, w.spawn.y);
    framePlayer(game, p);
    game.deer = [
      createDeer(w.spawn.x + 260, w.spawn.y - 140),
      createDeer(w.spawn.x - 320, w.spawn.y + 90),
    ];
  } else if (shot === 'play') {
    // Mid-day: a camp already built, pockets full, a wolf at the edge.
    game.mode = 'playing';
    game.day = 2;
    game.dayTime = 42;
    const p = createPlayer(w.spawn.x, w.spawn.y);
    p.wood = 12;
    p.stone = 8;
    p.berries = 5;
    p.cooked = 2;
    p.spear = true;
    p.hunger = 82;
    p.hp = 96;
    framePlayer(game, p);
    game.fires = [{ x: p.x + 90, y: p.y + 60, fuel: 120 }];
    game.wolves = [createWolf(p.x + 560, p.y - 180)];
    game.deer = [createDeer(p.x - 300, p.y + 200)];
    game.stats.gathered = 14;
    game.stats.firesBuilt = 1;
  } else if (shot === 'end') {
    // Night: firelight, a wolf close by, hunger nearly gone.
    game.mode = 'playing';
    game.day = 3;
    game.dayTime = CONFIG.dayLength + 20;
    const p = createPlayer(w.spawn.x, w.spawn.y);
    p.wood = 4;
    p.stone = 2;
    p.berries = 1;
    p.spear = true;
    p.hunger = 18;
    p.hp = 62;
    framePlayer(game, p);
    game.fires = [{ x: p.x + 70, y: p.y - 40, fuel: 90 }];
    game.wolves = [createWolf(p.x + 130, p.y + 60)];
    game.stats.gathered = 31;
    game.stats.firesBuilt = 1;
  }
}
