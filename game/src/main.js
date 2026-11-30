// Emberfall Vale — bootstrap, game loop and state machine.
// Title -> playing -> game over, with the day/night clock, weather,
// wolf spawns and camera all driven from here. The game owns one state
// object; the systems in the other modules each take the slice they need.

import { CONFIG } from './config.js';
import { RNG } from './random.js';
import { generateWorld, respawnResources, nearestResource } from './world.js';
import { createPlayer, updatePlayer } from './player.js';
import { createWolf, createDeer, spawnWolfPack, updateWolves, updateDeer } from './creatures.js';
import { gather, craftFire, craftSpear, eatBerry, cookBerries, swingSpear } from './items.js';
import { render } from './render.js';
import { createInput, wasPressed, endFrame } from './input.js';
import { AudioSys } from './audio.js';
import { applyShot, SHOT_SEED } from './shots.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const params = new URLSearchParams(window.location.search);
const shot = params.get('shot');

const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));

function resize() {
  canvas.width = window.innerWidth;
  canvas.height = window.innerHeight;
}
window.addEventListener('resize', resize);
resize();

const audio = new AudioSys();
const input = createInput(canvas);

// A brand-new run: fresh valley, fresh wanderer, fresh clocks.
function newGame(seed) {
  const rng = new RNG(seed);
  const world = generateWorld(rng);
  const game = {
    mode: 'title',
    seed,
    rng,
    world,
    player: createPlayer(world.spawn.x, world.spawn.y),
    wolves: [],
    deer: [],
    fires: [],
    clouds: [],
    fireflies: [],
    day: 1,
    dayTime: 0,
    camera: { x: world.spawn.x - 640, y: world.spawn.y - 360 },
    messages: [],
    stats: { gathered: 0, chopped: 0, mined: 0, picked: 0, wolvesRepelled: 0, firesBuilt: 0 },
    raining: false,
    rainT: 0,
    nextRain: CONFIG.rainFirstAfter,
    duskSpawned: false,
    nightSpawnT: 0,
    input,
    audio,
    shot,
    shake: 0,
    nearPrompt: null,
    vw: canvas.width,
    vh: canvas.height,
  };
  for (let i = 0; i < 8; i++) {
    game.clouds.push({
      x: rng.range(0, world.width),
      y: rng.range(0, world.height),
      s: rng.range(0.7, 1.6),
      v: rng.range(4, 9),
    });
  }
  for (let i = 0; i < 36; i++) {
    game.fireflies.push({
      x: rng.range(0, world.width),
      y: rng.range(0, world.height),
      ph: rng.range(0, 6.28),
    });
  }
  for (let i = 0; i < 3; i++) {
    game.deer.push(createDeer(
      world.spawn.x + rng.range(-400, 400),
      world.spawn.y + rng.range(-300, 300),
    ));
  }
  return game;
}

function randomSeed() {
  return Date.now() % 2147483647;
}

let game = newGame(shot ? SHOT_SEED : randomSeed());
if (shot === 'start' || shot === 'play' || shot === 'end') {
  applyShot(game, shot);
}

function startPlaying() {
  if (game.mode !== 'title') return;
  game.mode = 'playing';
  game.audio.ensure();
  game.audio.click();
  game.messages.push({ text: 'Survive! Gather wood, stone and berries.', ttl: 5 });
}

function restart() {
  game = newGame(game.shot ? SHOT_SEED : randomSeed());
  if (game.shot) applyShot(game, game.shot);
  game.mode = 'playing';
}

// What the E prompt says for the resource under the player's nose.
function promptFor(obj) {
  if (obj.kind === 'tree') return 'E — Chop pine';
  if (obj.kind === 'rock') return 'E — Mine rock';
  return 'E — Pick berries';
}

// A mouse click: swing at a wolf near the cursor, or gather what is near.
function handleClick(g) {
  g.audio.ensure();
  const wx = g.camera.x + g.input.mouse.cx;
  const wy = g.camera.y + g.input.mouse.cy;
  const p = g.player;
  if (p.spear) {
    const target = g.wolves.find(
      (w) => Math.hypot(w.x - wx, w.y - wy) < 90 && Math.hypot(w.x - p.x, w.y - p.y) < CONFIG.spearRange + 40,
    );
    if (target) {
      p.facing = Math.atan2(target.y - p.y, target.x - p.x);
      swingSpear(g);
      return;
    }
  }
  const found = nearestResource(g.world, p.x, p.y, CONFIG.gatherRange);
  if (found) {
    p.facing = Math.atan2(found.obj.y - p.y, found.obj.x - p.x);
    gather(g);
  }
}

// One simulation step. Shot scenes are frozen: the frame Chrome captures
// is exactly the scene the preset describes.
function tick(dt) {
  const g = game;
  if (g.shot) return;

  if (g.mode === 'title') {
    g.camera.x = clamp(g.camera.x + 12 * dt, 0, g.world.width - g.vw);
    if (wasPressed(input, 'Enter') || input.mouse.clicked) startPlaying();
    return;
  }
  if (g.mode === 'gameover') {
    if (wasPressed(input, 'r')) restart();
    return;
  }

  // --- playing ---
  if (input.keys.size > 0) g.audio.ensure();

  g.dayTime += dt;
  const cycle = CONFIG.dayLength + CONFIG.nightLength;
  if (g.dayTime >= cycle) {
    g.dayTime -= cycle;
    g.day += 1;
    g.duskSpawned = false;
    g.messages.push({ text: `Day ${g.day} — the vale grows colder.`, ttl: 4 });
  }

  // Dusk brings the pack; the night keeps sending stragglers.
  if (!g.duskSpawned && g.dayTime >= CONFIG.dayLength - 6) {
    g.duskSpawned = true;
    spawnWolfPack(g, 1 + Math.floor(g.day / 2));
    g.messages.push({ text: 'Howls in the dark… wolves approach!', ttl: 4 });
  }
  if (g.dayTime >= CONFIG.dayLength) {
    g.nightSpawnT += dt;
    if (g.nightSpawnT > 22 && g.wolves.length < 2 + g.day) {
      g.nightSpawnT = 0;
      spawnWolfPack(g, 1);
    }
  }

  // Weather: dry spells broken by short, hungry rain.
  g.nextRain -= dt;
  if (g.nextRain <= 0) {
    g.raining = !g.raining;
    g.nextRain = g.raining
      ? CONFIG.rainLength
      : CONFIG.rainGapMin + g.rng.range(0, CONFIG.rainGapMax - CONFIG.rainGapMin);
  }

  if (wasPressed(input, 'e')) gather(g);
  if (wasPressed(input, 'f')) craftFire(g);
  if (wasPressed(input, 'c')) craftSpear(g);
  if (wasPressed(input, 'q')) eatBerry(g);
  if (wasPressed(input, 'k')) cookBerries(g);
  if (wasPressed(input, ' ')) swingSpear(g);
  if (input.mouse.clicked) handleClick(g);

  updatePlayer(g.player, input, g.world, dt, g);
  updateWolves(g, dt);
  updateDeer(g, dt);
  respawnResources(g.world, dt);

  for (const f of g.fires) f.fuel -= dt;
  g.fires = g.fires.filter((f) => f.fuel > 0);

  for (const c of g.clouds) {
    c.x += c.v * dt;
    if (c.x > g.world.width + 220) c.x = -220;
  }

  for (const m of g.messages) m.ttl -= dt;
  g.messages = g.messages.filter((m) => m.ttl > 0);

  g.camera.x = clamp(g.player.x - g.vw / 2, 0, Math.max(0, g.world.width - g.vw));
  g.camera.y = clamp(g.player.y - g.vh / 2, 0, Math.max(0, g.world.height - g.vh));

  const found = nearestResource(g.world, g.player.x, g.player.y, CONFIG.gatherRange);
  g.nearPrompt = found ? promptFor(found.obj) : null;
}

let last = performance.now();
function frame(now) {
  const dt = Math.min(0.05, Math.max(0, (now - last) / 1000));
  last = now;
  tick(dt);
  render(ctx, game);
  endFrame(input);
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
