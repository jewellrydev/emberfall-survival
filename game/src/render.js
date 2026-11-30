// Emberfall Vale — everything the eye sees, drawn on one canvas.
// The valley is painted top-down: grass and pond, pines and rocks, fires
// and creatures, then the night falls over it all as a dark veil with
// warm holes of firelight cut into it. The HUD, title and game-over
// screens are drawn here too, so the game never needs a DOM overlay.

import { CONFIG } from './config.js';

const TAU = Math.PI * 2;

// How bright the world is, 0..1: full day, a dimming dusk, deep night,
// and a slow dawn that hands the valley back to the sun.
function daylight(game) {
  const t = game.dayTime;
  const D = CONFIG.dayLength;
  const N = CONFIG.nightLength;
  if (t < D - 12) return 1;
  if (t < D) return 1 - 0.55 * ((t - (D - 12)) / 12);
  const nt = t - D;
  if (nt < 6) return 0.45 - 0.25 * (nt / 6);
  if (nt > N - 6) return 0.2 + 0.8 * ((nt - (N - 6)) / 6);
  return 0.2;
}

function isNight(game) {
  return game.dayTime >= CONFIG.dayLength;
}

function inView(game, x, y, pad) {
  const c = game.camera;
  return x > c.x - pad && x < c.x + game.vw + pad && y > c.y - pad && y < c.y + game.vh + pad;
}

// --- the valley ----------------------------------------------------------

function drawGround(ctx, game) {
  const c = game.camera;
  const light = daylight(game);
  ctx.fillStyle = light > 0.6 ? '#4a7a3d' : '#3d6636';
  ctx.fillRect(c.x, c.y, game.vw, game.vh);
  for (const p of game.world.patches) {
    if (!inView(game, p.x, p.y, p.r)) continue;
    ctx.fillStyle = p.shade === 0 ? 'rgba(0,0,0,0.08)' : p.shade === 1 ? 'rgba(255,255,220,0.05)' : 'rgba(0,0,0,0.14)';
    ctx.beginPath();
    ctx.ellipse(p.x, p.y, p.r, p.r * 0.55, 0, 0, TAU);
    ctx.fill();
  }
  for (const cl of game.world.clearings) {
    if (!inView(game, cl.x, cl.y, cl.r)) continue;
    ctx.fillStyle = 'rgba(190,200,120,0.16)';
    ctx.beginPath();
    ctx.ellipse(cl.x, cl.y, cl.r, cl.r * 0.8, 0, 0, TAU);
    ctx.fill();
  }
  const pond = game.world.pond;
  if (inView(game, pond.x, pond.y, pond.rx + 20)) {
    ctx.fillStyle = '#7a8a5a';
    ctx.beginPath();
    ctx.ellipse(pond.x, pond.y, pond.rx + 14, pond.ry + 12, 0, 0, TAU);
    ctx.fill();
    ctx.fillStyle = '#3f6d8e';
    ctx.beginPath();
    ctx.ellipse(pond.x, pond.y, pond.rx, pond.ry, 0, 0, TAU);
    ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,0.10)';
    ctx.beginPath();
    ctx.ellipse(pond.x - 60, pond.y - 40, pond.rx * 0.45, pond.ry * 0.3, -0.4, 0, TAU);
    ctx.fill();
  }
}

function drawTree(ctx, game, t) {
  const sway = Math.sin(game.dayTime * 0.7 + t.sway) * 1.6;
  const x = t.x + sway;
  if (t.hp <= 0) {
    ctx.fillStyle = '#6b4a2f';
    ctx.fillRect(t.x - 6, t.y - 4, 12, 8);
    return;
  }
  ctx.fillStyle = '#5d3d24';
  ctx.fillRect(x - 3, t.y - 2, 6, 14);
  const greens = ['#2c5a2a', '#356b31', '#3f7d38'];
  for (let i = 0; i < 3; i++) {
    const w = t.r * (1.5 - i * 0.35);
    const yTop = t.y - 8 - i * 13;
    ctx.fillStyle = greens[i];
    ctx.beginPath();
    ctx.moveTo(x - w, yTop + 16);
    ctx.lineTo(x, yTop - 8);
    ctx.lineTo(x + w, yTop + 16);
    ctx.closePath();
    ctx.fill();
  }
  if (t.hp < t.maxHp) {
    ctx.fillStyle = 'rgba(255,220,120,0.9)';
    ctx.font = 'bold 12px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(`${t.hp}/${t.maxHp}`, x, t.y - 46);
  }
}

function drawRock(ctx, game, r) {
  if (r.hp <= 0) {
    ctx.fillStyle = '#8a8a86';
    ctx.beginPath();
    ctx.ellipse(r.x, r.y, r.r * 0.7, r.r * 0.45, 0, 0, TAU);
    ctx.fill();
    return;
  }
  ctx.fillStyle = '#8d8d89';
  ctx.beginPath();
  for (let i = 0; i < 6; i++) {
    const a = r.tilt + (i / 6) * TAU;
    const rr = r.r * (0.85 + 0.15 * Math.sin(i * 2.3 + r.tilt));
    const px = r.x + Math.cos(a) * rr;
    const py = r.y + Math.sin(a) * rr * 0.8;
    if (i === 0) ctx.moveTo(px, py);
    else ctx.lineTo(px, py);
  }
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = 'rgba(255,255,255,0.18)';
  ctx.beginPath();
  ctx.ellipse(r.x - r.r * 0.25, r.y - r.r * 0.3, r.r * 0.4, r.r * 0.25, -0.5, 0, TAU);
  ctx.fill();
}

function drawBush(ctx, game, b) {
  ctx.fillStyle = '#2f6b2a';
  ctx.beginPath();
  ctx.arc(b.x - 7, b.y + 2, b.r * 0.75, 0, TAU);
  ctx.arc(b.x + 7, b.y + 2, b.r * 0.75, 0, TAU);
  ctx.arc(b.x, b.y - 6, b.r * 0.8, 0, TAU);
  ctx.fill();
  if (b.hp > 0) {
    ctx.fillStyle = '#d23b4e';
    for (let i = 0; i < b.hp; i++) {
      const a = i * 2.1;
      ctx.beginPath();
      ctx.arc(b.x + Math.cos(a) * 8, b.y - 4 + Math.sin(a) * 5, 3, 0, TAU);
      ctx.fill();
    }
  }
}

function drawFire(ctx, game, f) {
  const flick = 1 + 0.14 * Math.sin(game.dayTime * 7 + f.x * 0.13);
  ctx.fillStyle = 'rgba(0,0,0,0.25)';
  ctx.beginPath();
  ctx.ellipse(f.x, f.y + 8, 30, 10, 0, 0, TAU);
  ctx.fill();
  ctx.fillStyle = '#7d7d7a';
  for (let i = 0; i < 5; i++) {
    const a = (i / 5) * TAU;
    ctx.beginPath();
    ctx.arc(f.x + Math.cos(a) * 22, f.y + Math.sin(a) * 14, 5, 0, TAU);
    ctx.fill();
  }
  ctx.strokeStyle = '#5d3d24';
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.moveTo(f.x - 12, f.y + 4);
  ctx.lineTo(f.x + 12, f.y - 2);
  ctx.moveTo(f.x - 12, f.y - 2);
  ctx.lineTo(f.x + 12, f.y + 4);
  ctx.stroke();
  ctx.fillStyle = '#e86a1c';
  ctx.beginPath();
  ctx.moveTo(f.x - 11 * flick, f.y + 6);
  ctx.lineTo(f.x, f.y - 26 * flick);
  ctx.lineTo(f.x + 11 * flick, f.y + 6);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#f7c948';
  ctx.beginPath();
  ctx.moveTo(f.x - 6 * flick, f.y + 6);
  ctx.lineTo(f.x, f.y - 15 * flick);
  ctx.lineTo(f.x + 6 * flick, f.y + 6);
  ctx.closePath();
  ctx.fill();
}

function drawDeer(ctx, d) {
  ctx.fillStyle = 'rgba(0,0,0,0.22)';
  ctx.beginPath();
  ctx.ellipse(d.x, d.y + 10, 16, 6, 0, 0, TAU);
  ctx.fill();
  ctx.fillStyle = '#8a6a42';
  ctx.beginPath();
  ctx.ellipse(d.x, d.y, 17, 10, d.dir, 0, TAU);
  ctx.fill();
  ctx.beginPath();
  ctx.arc(d.x + Math.cos(d.dir) * 16, d.y + Math.sin(d.dir) * 16, 6, 0, TAU);
  ctx.fill();
  ctx.strokeStyle = '#8a6a42';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(d.x + Math.cos(d.dir) * 16, d.y + Math.sin(d.dir) * 16 - 5);
  ctx.lineTo(d.x + Math.cos(d.dir) * 20, d.y + Math.sin(d.dir) * 20 - 13);
  ctx.moveTo(d.x + Math.cos(d.dir) * 16, d.y + Math.sin(d.dir) * 16 - 5);
  ctx.lineTo(d.x + Math.cos(d.dir) * 12, d.y + Math.sin(d.dir) * 20 - 13);
  ctx.stroke();
}

function drawWolf(ctx, w, night) {
  const bob = Math.sin(w.phase + w.x * 0.05) * 1.5;
  ctx.fillStyle = 'rgba(0,0,0,0.25)';
  ctx.beginPath();
  ctx.ellipse(w.x, w.y + 10, 16, 6, 0, 0, TAU);
  ctx.fill();
  ctx.fillStyle = '#5a5f66';
  ctx.beginPath();
  ctx.ellipse(w.x, w.y + bob, 17, 10, w.dir, 0, TAU);
  ctx.fill();
  const hx = w.x + Math.cos(w.dir) * 16;
  const hy = w.y + Math.sin(w.dir) * 16 + bob;
  ctx.beginPath();
  ctx.arc(hx, hy, 7, 0, TAU);
  ctx.fill();
  ctx.beginPath();
  ctx.moveTo(hx - 4, hy - 5);
  ctx.lineTo(hx - 6, hy - 12);
  ctx.lineTo(hx, hy - 6);
  ctx.moveTo(hx + 4, hy - 5);
  ctx.lineTo(hx + 6, hy - 12);
  ctx.lineTo(hx, hy - 6);
  ctx.fill();
  ctx.strokeStyle = '#5a5f66';
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.moveTo(w.x - Math.cos(w.dir) * 16, w.y - Math.sin(w.dir) * 16 + bob);
  ctx.lineTo(w.x - Math.cos(w.dir) * 26, w.y - Math.sin(w.dir) * 26 + bob - 4);
  ctx.stroke();
  ctx.fillStyle = night ? '#ff5a3c' : '#1c1c1c';
  ctx.beginPath();
  ctx.arc(hx + Math.cos(w.dir) * 4 - 2, hy - 2, 1.8, 0, TAU);
  ctx.arc(hx + Math.cos(w.dir) * 4 + 2, hy - 2, 1.8, 0, TAU);
  ctx.fill();
}

function drawPlayer(ctx, game) {
  const p = game.player;
  const blink = p.hurtCd > 0 && Math.floor(p.hurtCd * 12) % 2 === 0;
  ctx.fillStyle = 'rgba(0,0,0,0.28)';
  ctx.beginPath();
  ctx.ellipse(p.x, p.y + 12, 15, 6, 0, 0, TAU);
  ctx.fill();
  if (blink) return;
  const bob = p.moving ? Math.sin(p.stepT * 10) * 1.5 : 0;
  ctx.fillStyle = '#b5502e';
  ctx.beginPath();
  ctx.arc(p.x, p.y + bob, p.r, 0, TAU);
  ctx.fill();
  ctx.fillStyle = '#e8b98a';
  ctx.beginPath();
  ctx.arc(p.x + Math.cos(p.facing) * 4, p.y + Math.sin(p.facing) * 4 + bob, 7, 0, TAU);
  ctx.fill();
  ctx.fillStyle = '#7a3418';
  ctx.beginPath();
  ctx.arc(p.x - Math.cos(p.facing) * 2, p.y - Math.sin(p.facing) * 2 + bob - 2, 8, Math.PI * 0.6, Math.PI * 1.5);
  ctx.fill();
  if (p.spear) {
    const sx = p.x + Math.cos(p.facing) * 10;
    const sy = p.y + Math.sin(p.facing) * 10 + bob;
    ctx.strokeStyle = '#8a6a42';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(sx - Math.cos(p.facing) * 14, sy - Math.sin(p.facing) * 14);
    ctx.lineTo(sx + Math.cos(p.facing) * 24, sy + Math.sin(p.facing) * 24);
    ctx.stroke();
    ctx.fillStyle = '#c8c8c8';
    ctx.beginPath();
    ctx.moveTo(sx + Math.cos(p.facing) * 30, sy + Math.sin(p.facing) * 30);
    ctx.lineTo(sx + Math.cos(p.facing) * 22 - Math.sin(p.facing) * 3, sy + Math.sin(p.facing) * 22 + Math.cos(p.facing) * 3);
    ctx.lineTo(sx + Math.cos(p.facing) * 22 + Math.sin(p.facing) * 3, sy + Math.sin(p.facing) * 22 - Math.cos(p.facing) * 3);
    ctx.closePath();
    ctx.fill();
  }
  if (p.swing > 0) {
    ctx.strokeStyle = 'rgba(255,240,200,0.85)';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.arc(p.x, p.y, CONFIG.spearRange, p.facing - CONFIG.spearArc, p.facing + CONFIG.spearArc);
    ctx.stroke();
  }
}

// --- weather and night ---------------------------------------------------

function drawNightVeil(ctx, game) {
  const light = daylight(game);
  const alpha = (1 - light) * 0.62;
  if (alpha <= 0.01) return;
  const c = game.camera;
  ctx.save();
  ctx.fillStyle = `rgba(6,8,32,${alpha.toFixed(3)})`;
  ctx.fillRect(c.x, c.y, game.vw, game.vh);
  ctx.globalCompositeOperation = 'lighter';
  const glow = (x, y, r, strength) => {
    const g = ctx.createRadialGradient(x, y, 4, x, y, r);
    g.addColorStop(0, `rgba(255,180,80,${strength})`);
    g.addColorStop(1, 'rgba(255,180,80,0)');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(x, y, r, 0, TAU);
    ctx.fill();
  };
  for (const f of game.fires) glow(f.x, f.y, CONFIG.fireLightRadius, 0.5);
  glow(game.player.x, game.player.y, 95, 0.16);
  ctx.restore();
  if (isNight(game)) {
    for (const fl of game.fireflies) {
      if (!inView(game, fl.x, fl.y, 4)) continue;
      const tw = 0.35 + 0.65 * Math.abs(Math.sin(game.dayTime * 1.3 + fl.ph));
      ctx.fillStyle = `rgba(220,255,130,${(tw * 0.9).toFixed(3)})`;
      ctx.beginPath();
      ctx.arc(fl.x, fl.y, 2.2, 0, TAU);
      ctx.fill();
    }
  }
}

function drawClouds(ctx, game) {
  ctx.fillStyle = 'rgba(255,255,255,0.16)';
  for (const cl of game.clouds) {
    if (!inView(game, cl.x, cl.y, 220)) continue;
    ctx.beginPath();
    ctx.ellipse(cl.x, cl.y, 110 * cl.s, 34 * cl.s, 0, 0, TAU);
    ctx.ellipse(cl.x + 60 * cl.s, cl.y + 8, 70 * cl.s, 26 * cl.s, 0, 0, TAU);
    ctx.fill();
  }
}

function drawRain(ctx, game) {
  if (!game.raining) return;
  const c = game.camera;
  ctx.strokeStyle = 'rgba(180,200,255,0.4)';
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  for (let i = 0; i < 70; i++) {
    const x = c.x + ((i * 173 + game.dayTime * 260) % (game.vw + 40)) - 20;
    const y = c.y + ((i * 97 + game.dayTime * 620) % (game.vh + 40)) - 20;
    ctx.moveTo(x, y);
    ctx.lineTo(x - 4, y + 16);
  }
  ctx.stroke();
}

// --- HUD and screens -----------------------------------------------------

function bar(ctx, x, y, w, h, frac, fill, label) {
  ctx.fillStyle = 'rgba(0,0,0,0.55)';
  ctx.fillRect(x - 2, y - 2, w + 4, h + 4);
  ctx.fillStyle = '#222';
  ctx.fillRect(x, y, w, h);
  ctx.fillStyle = fill;
  ctx.fillRect(x, y, Math.max(0, w * Math.min(1, frac)), h);
  ctx.fillStyle = '#fff';
  ctx.font = 'bold 12px system-ui, sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText(label, x + 6, y + h - 4);
}

function drawHUD(ctx, game) {
  const p = game.player;
  const c = game.camera;
  const vw = game.vw;
  ctx.save();
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  bar(ctx, 16, 16, 220, 18, p.hp / p.maxHp, '#c0392b', `Health ${Math.ceil(p.hp)}`);
  bar(ctx, 16, 42, 220, 18, p.hunger / p.maxHunger, '#d68910', `Hunger ${Math.ceil(p.hunger)}`);

  // Day dial: a small clock with the sun/moon riding its rim.
  const cx = vw / 2;
  const cy = 34;
  ctx.fillStyle = 'rgba(0,0,0,0.55)';
  ctx.beginPath();
  ctx.arc(cx, cy, 28, 0, TAU);
  ctx.fill();
  ctx.strokeStyle = 'rgba(255,255,255,0.5)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(cx, cy, 28, 0, TAU);
  ctx.stroke();
  const cycle = CONFIG.dayLength + CONFIG.nightLength;
  const a = -Math.PI / 2 + (game.dayTime / cycle) * TAU;
  const sx = cx + Math.cos(a) * 20;
  const sy = cy + Math.sin(a) * 20;
  ctx.fillStyle = isNight(game) ? '#e8e8f0' : '#f7c948';
  ctx.beginPath();
  ctx.arc(sx, sy, 7, 0, TAU);
  ctx.fill();
  ctx.fillStyle = '#fff';
  ctx.font = 'bold 14px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText(`Day ${game.day} — ${isNight(game) ? 'Night' : 'Day'}`, cx, cy + 48);
  if (game.raining) ctx.fillText('Rain', cx, cy + 66);

  // Inventory counts, top right.
  ctx.textAlign = 'right';
  ctx.font = 'bold 14px system-ui, sans-serif';
  ctx.fillStyle = '#fff';
  const inv = [
    `Wood ${p.wood}`,
    `Stone ${p.stone}`,
    `Berries ${p.berries}`,
    `Cooked ${p.cooked}`,
    p.spear ? 'Spear ✓' : 'No spear (C)',
  ];
  inv.forEach((line, i) => ctx.fillText(line, vw - 16, 28 + i * 20));

  // Hotbar: five slots for what Ash carries.
  const slots = [
    ['Wood', `${p.wood}`, '#8a6a42'],
    ['Stone', `${p.stone}`, '#8d8d89'],
    ['Berry', `${p.berries}`, '#d23b4e'],
    ['Cooked', `${p.cooked}`, '#e8a13c'],
    ['Spear', p.spear ? '✓' : '—', '#c8c8c8'],
  ];
  const bw = 54;
  const bx = (vw - slots.length * (bw + 8)) / 2;
  const by = game.vh - 64;
  slots.forEach((s, i) => {
    const x = bx + i * (bw + 8);
    ctx.fillStyle = 'rgba(0,0,0,0.6)';
    ctx.fillRect(x, by, bw, 52);
    ctx.strokeStyle = 'rgba(255,255,255,0.35)';
    ctx.strokeRect(x, by, bw, 52);
    ctx.fillStyle = s[2];
    ctx.fillRect(x + 8, by + 6, 14, 14);
    ctx.fillStyle = '#fff';
    ctx.font = '11px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(s[0], x + bw / 2, by + 36);
    ctx.font = 'bold 13px system-ui, sans-serif';
    ctx.fillText(s[1], x + bw / 2, by + 48);
  });

  // Floating messages, bottom left.
  ctx.textAlign = 'left';
  ctx.font = '14px system-ui, sans-serif';
  game.messages.forEach((m, i) => {
    ctx.fillStyle = `rgba(255,255,255,${Math.min(1, m.ttl).toFixed(2)})`;
    ctx.fillText(m.text, 16, game.vh - 84 - (game.messages.length - 1 - i) * 20);
  });

  // Context prompt above the player, in world space.
  if (game.nearPrompt) {
    ctx.fillStyle = '#fff';
    ctx.font = 'bold 13px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(game.nearPrompt, p.x, p.y - 34);
  }
  // Low hunger warning, flashing.
  if (p.hunger < 25 && game.mode === 'playing') {
    const flash = 0.55 + 0.45 * Math.sin(game.dayTime * 6);
    ctx.fillStyle = `rgba(255,90,60,${flash.toFixed(2)})`;
    ctx.font = 'bold 16px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('LOW HUNGER — press Q to eat a berry', vw / 2, 96);
  }
  ctx.restore();
}

function drawTitle(ctx, game) {
  ctx.save();
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.fillStyle = 'rgba(10,16,10,0.55)';
  ctx.fillRect(0, 0, game.vw, game.vh);
  ctx.textAlign = 'center';
  ctx.fillStyle = '#f7c948';
  ctx.font = 'bold 64px Georgia, serif';
  ctx.fillText('EMBERFALL VALE', game.vw / 2, 190);
  ctx.fillStyle = '#fff';
  ctx.font = '20px Georgia, serif';
  ctx.fillText('A lone wanderer. A pine valley. How many days can you survive?', game.vw / 2, 232);
  ctx.font = '16px system-ui, sans-serif';
  const lines = [
    'WASD / Arrows — move        E — gather wood, stone, berries',
    'F — build a campfire (5 wood + 3 stone)        C — craft a spear',
    'Space / Click — swing the spear        Q — eat a berry        K — cook berries at a fire',
    'Wolves hunt at night. Firelight keeps them at bay. Stay fed, stay warm, survive.',
  ];
  lines.forEach((l, i) => ctx.fillText(l, game.vw / 2, 300 + i * 28));
  const pulse = 0.6 + 0.4 * Math.sin(game.dayTime * 3);
  ctx.fillStyle = `rgba(247,201,72,${pulse.toFixed(2)})`;
  ctx.font = 'bold 22px system-ui, sans-serif';
  ctx.fillText('Click or press Enter to begin', game.vw / 2, 470);
  ctx.restore();
}

function drawGameOver(ctx, game) {
  ctx.save();
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.fillStyle = 'rgba(8,4,4,0.72)';
  ctx.fillRect(0, 0, game.vw, game.vh);
  ctx.textAlign = 'center';
  ctx.fillStyle = '#e86a5a';
  ctx.font = 'bold 52px Georgia, serif';
  ctx.fillText('THE VALE CLAIMS ANOTHER', game.vw / 2, 240);
  ctx.fillStyle = '#fff';
  ctx.font = '20px system-ui, sans-serif';
  ctx.fillText(`You survived ${game.day - 1} ${game.day - 1 === 1 ? 'day' : 'days'} in Emberfall Vale.`, game.vw / 2, 300);
  ctx.fillText(
    `Gathered ${game.stats.gathered} resources · ${game.stats.firesBuilt} campfires built · ${game.stats.wolvesRepelled} wolves driven off`,
    game.vw / 2, 336,
  );
  ctx.fillStyle = '#f7c948';
  ctx.font = 'bold 20px system-ui, sans-serif';
  ctx.fillText('Press R to wander again', game.vw / 2, 400);
  ctx.restore();
}

// --- the frame -----------------------------------------------------------

export function render(ctx, game) {
  game.vw = ctx.canvas.width;
  game.vh = ctx.canvas.height;
  const shakeX = game.shake > 0 ? Math.sin(game.dayTime * 40) * game.shake * 0.4 : 0;
  const shakeY = game.shake > 0 ? Math.cos(game.dayTime * 34) * game.shake * 0.4 : 0;
  game.shake = Math.max(0, game.shake - 0.6);
  ctx.save();
  ctx.translate(-game.camera.x + shakeX, -game.camera.y + shakeY);
  drawGround(ctx, game);
  for (const b of game.world.bushes) if (inView(game, b.x, b.y, 40)) drawBush(ctx, game, b);
  for (const r of game.world.rocks) if (inView(game, r.x, r.y, 40)) drawRock(ctx, game, r);
  for (const d of game.deer) if (inView(game, d.x, d.y, 40)) drawDeer(ctx, d);
  for (const f of game.fires) if (inView(game, f.x, f.y, 60)) drawFire(ctx, game, f);
  for (const w of game.wolves) if (inView(game, w.x, w.y, 40)) drawWolf(ctx, w, isNight(game));
  for (const t of game.world.trees) if (inView(game, t.x, t.y, 60)) drawTree(ctx, game, t);
  drawPlayer(ctx, game);
  drawClouds(ctx, game);
  drawRain(ctx, game);
  drawNightVeil(ctx, game);
  ctx.restore();
  if (game.mode !== 'title' && game.mode !== 'gameover') drawHUD(ctx, game);
  if (game.mode === 'title') drawTitle(ctx, game);
  if (game.mode === 'gameover') {
    drawHUD(ctx, game);
    drawGameOver(ctx, game);
  }
}
