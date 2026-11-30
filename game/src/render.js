// render.js — drawing only: the backyard at dusk, the two fighters, the
// hit sparks, the HUD and the banners. Every sprite is drawn procedurally
// from canvas shapes — no image files, no network. The cat is a small
// orange tabby with pointed ears and a tail curled high; the dog is a big
// brown hound with floppy ears and a long snout: the two silhouettes read
// apart at a glance, even shrunk to 300 px.

import {
  ARENA, GROUND_Y, MAX_HEALTH, PLATFORMS, ROUNDS_TO_WIN, VIEW_H, VIEW_W,
} from './config.js';
import { activeHitbox, healthFraction } from './combat.js';
import { PHASE_ACTIVE, PHASE_HURT, PHASE_KO, PHASE_STARTUP, PHASE_WIN, fighterCenterX } from './fighters.js';

export const SCREEN_TITLE = 'title';
export const SCREEN_FIGHT = 'fight';
export const SCREEN_OVER = 'over';

const FONT = 'system-ui, -apple-system, "Segoe UI", sans-serif';
const SKY_TOP = '#2b1e4e';
const SKY_MID = '#b34a6e';
const SKY_LOW = '#ff9a52';
const SUN_COLOR = '#ffd166';

// ---- particles (hit sparks, fur tufts, dust) --------------------------------
const particles = [];
let particleSeed = 1;

function seededRandom() {
  particleSeed = (particleSeed * 1664525 + 1013904223) >>> 0;
  return particleSeed / 4294967296;
}

/** Burst of sparks + fur where a blow lands. Deterministic when seeded. */
export function spawnHitSparks(x, y, color, heavy, deterministic = false) {
  const rand = deterministic ? seededRandom : Math.random;
  const count = heavy ? 22 : 12;
  for (let i = 0; i < count; i += 1) {
    const angle = rand() * Math.PI * 2;
    const speed = 2 + rand() * (heavy ? 9 : 5);
    particles.push({
      x, y, vx: Math.cos(angle) * speed, vy: Math.sin(angle) * speed - 2,
      life: 18 + rand() * 14, maxLife: 32, size: 2 + rand() * 4,
      color: i % 3 === 0 ? '#ffffff' : color, gravity: 0.35, fur: i % 4 === 0,
    });
  }
}

export function spawnDust(x, y) {
  for (let i = 0; i < 6; i += 1) {
    particles.push({
      x: x + (Math.random() - 0.5) * 30, y, vx: (Math.random() - 0.5) * 2,
      vy: -0.5 - Math.random(), life: 20 + Math.random() * 10, maxLife: 30,
      size: 3 + Math.random() * 3, color: '#c9b18c', gravity: -0.02, fur: false,
    });
  }
}

export function clearParticles() {
  particles.length = 0;
  particleSeed = 1;
}

function updateParticles() {
  for (let i = particles.length - 1; i >= 0; i -= 1) {
    const p = particles[i];
    p.x += p.vx;
    p.y += p.vy;
    p.vy += p.gravity;
    p.vx *= 0.98;
    p.life -= 1;
    if (p.life <= 0 || p.y > GROUND_Y + 40) particles.splice(i, 1);
  }
}

function drawParticles(ctx) {
  for (const p of particles) {
    ctx.globalAlpha = Math.max(0, p.life / p.maxLife);
    ctx.fillStyle = p.color;
    if (p.fur) {
      ctx.beginPath();
      ctx.ellipse(p.x, p.y, p.size, p.size * 0.6, p.vx * 0.2, 0, Math.PI * 2);
      ctx.fill();
    } else {
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  ctx.globalAlpha = 1;
}

// ---- the backyard -----------------------------------------------------------
function drawSky(ctx, time) {
  const grad = ctx.createLinearGradient(0, 0, 0, GROUND_Y);
  grad.addColorStop(0, SKY_TOP);
  grad.addColorStop(0.55, SKY_MID);
  grad.addColorStop(1, SKY_LOW);
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, VIEW_W, GROUND_Y + 2);
  // Low sun, half-sunk behind the fence.
  ctx.fillStyle = SUN_COLOR;
  ctx.beginPath();
  ctx.arc(1060, 560, 58, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = 'rgba(255, 209, 102, 0.25)';
  ctx.beginPath();
  ctx.arc(1060, 560, 86, 0, Math.PI * 2);
  ctx.fill();
  // Slow clouds.
  ctx.fillStyle = 'rgba(255, 190, 170, 0.35)';
  for (let i = 0; i < 3; i += 1) {
    const cx = ((i * 430 + time * 0.12) % 1500) - 120;
    const cy = 90 + i * 46;
    ctx.beginPath();
    ctx.ellipse(cx, cy, 90, 16, 0, 0, Math.PI * 2);
    ctx.ellipse(cx + 60, cy + 8, 60, 12, 0, 0, Math.PI * 2);
    ctx.fill();
  }
  // First stars up high.
  ctx.fillStyle = 'rgba(255,255,255,0.8)';
  for (let i = 0; i < 14; i += 1) {
    const sx = (i * 97 + 31) % VIEW_W;
    const sy = (i * 53 + 17) % 110;
    ctx.fillRect(sx, sy, 2, 2);
  }
}

function drawHouseAndTree(ctx) {
  // The house: a simple two-storey silhouette with lit windows.
  ctx.fillStyle = '#3a2b52';
  ctx.fillRect(60, 300, 300, 340);
  ctx.fillStyle = '#2c2040';
  ctx.beginPath();
  ctx.moveTo(40, 300);
  ctx.lineTo(210, 210);
  ctx.lineTo(380, 300);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#ffd166';
  ctx.fillRect(100, 360, 56, 64);
  ctx.fillRect(240, 360, 56, 64);
  ctx.fillRect(170, 470, 60, 90);
  ctx.fillStyle = '#2c2040';
  ctx.fillRect(100, 388, 56, 6);
  ctx.fillRect(240, 388, 56, 6);
  // The big tree on the right.
  ctx.fillStyle = '#241a12';
  ctx.fillRect(1150, 380, 34, 260);
  ctx.beginPath();
  ctx.moveTo(1167, 400);
  ctx.lineTo(1120, 330);
  ctx.lineTo(1214, 330);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#1d3a1e';
  ctx.beginPath();
  ctx.arc(1167, 300, 92, 0, Math.PI * 2);
  ctx.arc(1090, 340, 62, 0, Math.PI * 2);
  ctx.arc(1244, 340, 62, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#2c5a24';
  ctx.beginPath();
  ctx.arc(1167, 285, 70, 0, Math.PI * 2);
  ctx.fill();
}

function drawFence(ctx) {
  // Wooden fence across the whole yard, behind the fighters: planks nearly
  // touching, so only slivers of sunset show between them.
  ctx.fillStyle = '#6b4a2f';
  for (let x = 0; x < VIEW_W; x += 46) {
    ctx.fillRect(x, 470, 44, 170);
  }
  ctx.fillStyle = '#54371f';
  ctx.fillRect(0, 500, VIEW_W, 14);
  ctx.fillRect(0, 580, VIEW_W, 14);
  // A gap the fighters never cross: the fence is the back wall of the yard.
}

function drawGround(ctx) {
  ctx.fillStyle = '#4a7a3a';
  ctx.fillRect(0, GROUND_Y, VIEW_W, VIEW_H - GROUND_Y);
  ctx.fillStyle = '#3d6a30';
  for (let i = 0; i < 40; i += 1) {
    const gx = (i * 173 + 41) % VIEW_W;
    const gy = GROUND_Y + 18 + ((i * 61) % 120);
    ctx.fillRect(gx, gy, 14, 3);
  }
  // A worn dirt patch where the fight happens.
  ctx.fillStyle = '#8a6a42';
  ctx.beginPath();
  ctx.ellipse(640, GROUND_Y + 66, 420, 42, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#7a5a38';
  ctx.beginPath();
  ctx.ellipse(640, GROUND_Y + 66, 330, 30, 0, 0, Math.PI * 2);
  ctx.fill();
}

function drawTrashCan(ctx, p) {
  ctx.fillStyle = '#5b6670';
  ctx.fillRect(p.x, p.y, p.w, p.h);
  ctx.fillStyle = '#4a545e';
  ctx.fillRect(p.x, p.y, p.w, 12);
  ctx.fillStyle = '#6e7a85';
  ctx.fillRect(p.x - 6, p.y - 10, p.w + 12, 12);
  ctx.fillStyle = '#3d454d';
  for (let i = 0; i < 3; i += 1) ctx.fillRect(p.x + 16 + i * 30, p.y + 26, 12, 60);
  // A bone on top of the right can, a fish skeleton on the left.
  ctx.fillStyle = '#f5f0e1';
  if (p.x > 600) {
    ctx.fillRect(p.x + 38, p.y - 20, 34, 8);
    ctx.beginPath();
    ctx.arc(p.x + 38, p.y - 16, 7, 0, Math.PI * 2);
    ctx.arc(p.x + 72, p.y - 16, 7, 0, Math.PI * 2);
    ctx.fill();
  } else {
    ctx.beginPath();
    ctx.ellipse(p.x + 55, p.y - 16, 20, 5, 0.4, 0, Math.PI * 2);
    ctx.fill();
  }
}

function drawYard(ctx, time) {
  drawSky(ctx, time);
  drawHouseAndTree(ctx);
  drawFence(ctx);
  drawGround(ctx);
  for (const p of PLATFORMS) drawTrashCan(ctx, p);
}

// ---- the fighters ----------------------------------------------------------
function drawCat(ctx, f, time) {
  const bob = f.onGround && f.attack === null ? Math.sin(time / 9 + f.walkCycle * 0.2) * 2 : 0;
  const crouch = f.phase === PHASE_STARTUP ? 8 : 0;
  const stretch = f.phase === PHASE_ACTIVE && f.attack && f.attack.moveKey === 'heavy' ? 1.25 : 1;
  ctx.save();
  ctx.translate(fighterCenterX(f), f.y + f.h);
  if (f.phase === PHASE_KO) ctx.rotate((f.facing * f.koFall * Math.PI) / 2.4);
  else if (f.phase === PHASE_WIN) ctx.rotate(-0.08);
  ctx.scale(f.facing * stretch, 1);
  ctx.translate(0, -bob + crouch * 0.4);
  const orange = '#f08a1d';
  const dark = '#c96a0e';
  const cream = '#ffe3b3';
  // Tail, curled high (animated).
  const wag = Math.sin(time / 6) * 6;
  ctx.strokeStyle = orange;
  ctx.lineWidth = 9;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(-30, -52);
  ctx.quadraticCurveTo(-58, -70 + wag, -52, -104 + wag);
  ctx.stroke();
  // Back legs / haunches.
  ctx.fillStyle = dark;
  ctx.beginPath();
  ctx.ellipse(-14, -18, 20, 16, 0, 0, Math.PI * 2);
  ctx.fill();
  // Body.
  ctx.fillStyle = orange;
  ctx.beginPath();
  ctx.ellipse(0, -48, 34, 30, 0, 0, Math.PI * 2);
  ctx.fill();
  // Stripes on the back.
  ctx.strokeStyle = dark;
  ctx.lineWidth = 4;
  for (const sx of [-16, -4, 8]) {
    ctx.beginPath();
    ctx.moveTo(sx, -76);
    ctx.lineTo(sx - 4, -62);
    ctx.stroke();
  }
  // Front leg (extended when scratching).
  const reach = f.phase === PHASE_ACTIVE ? 26 : 6;
  ctx.strokeStyle = orange;
  ctx.lineWidth = 10;
  ctx.beginPath();
  ctx.moveTo(18, -40);
  ctx.lineTo(34 + reach, -52);
  ctx.stroke();
  // Claws out on a scratch.
  if (f.phase === PHASE_ACTIVE && f.attack && f.attack.moveKey === 'light') {
    ctx.strokeStyle = '#fff';
    ctx.lineWidth = 2;
    for (let i = 0; i < 3; i += 1) {
      ctx.beginPath();
      ctx.moveTo(60, -58 + i * 7);
      ctx.lineTo(72, -58 + i * 7);
      ctx.stroke();
    }
  }
  // Head.
  ctx.fillStyle = orange;
  ctx.beginPath();
  ctx.arc(30, -84, 22, 0, Math.PI * 2);
  ctx.fill();
  // Pointed ears.
  ctx.fillStyle = orange;
  ctx.beginPath();
  ctx.moveTo(14, -98);
  ctx.lineTo(18, -120);
  ctx.lineTo(30, -102);
  ctx.closePath();
  ctx.moveTo(34, -102);
  ctx.lineTo(44, -120);
  ctx.lineTo(48, -98);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#ffb3c1';
  ctx.beginPath();
  ctx.moveTo(19, -101);
  ctx.lineTo(21, -113);
  ctx.lineTo(28, -102);
  ctx.closePath();
  ctx.moveTo(37, -102);
  ctx.lineTo(42, -113);
  ctx.lineTo(44, -101);
  ctx.closePath();
  ctx.fill();
  // Muzzle + nose + eye.
  ctx.fillStyle = cream;
  ctx.beginPath();
  ctx.ellipse(42, -78, 10, 7, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#d94f6a';
  ctx.beginPath();
  ctx.moveTo(48, -82);
  ctx.lineTo(54, -82);
  ctx.lineTo(51, -77);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#1c1c1c';
  ctx.beginPath();
  ctx.arc(36, -88, 3.5, 0, Math.PI * 2);
  ctx.fill();
  // Whiskers.
  ctx.strokeStyle = 'rgba(255,255,255,0.85)';
  ctx.lineWidth = 1.5;
  for (const wy of [-80, -76]) {
    ctx.beginPath();
    ctx.moveTo(44, wy);
    ctx.lineTo(64, wy - 3);
    ctx.stroke();
  }
  ctx.restore();
}

function drawDog(ctx, f, time) {
  const bob = f.onGround && f.attack === null ? Math.sin(time / 10) * 2 : 0;
  const crouch = f.phase === PHASE_STARTUP ? 10 : 0;
  const stretch = f.phase === PHASE_ACTIVE && f.attack && f.attack.moveKey === 'heavy' ? 1.2 : 1;
  ctx.save();
  ctx.translate(fighterCenterX(f), f.y + f.h);
  if (f.phase === PHASE_KO) ctx.rotate((f.facing * f.koFall * Math.PI) / 2.4);
  else if (f.phase === PHASE_WIN) ctx.rotate(0.06);
  ctx.scale(f.facing * stretch, 1);
  ctx.translate(0, -bob + crouch * 0.4);
  const brown = '#8a5a2b';
  const dark = '#5f3c17';
  const cream = '#e8c89a';
  // Tail, wagging hard.
  const wag = Math.sin(time / 3) * 10;
  ctx.strokeStyle = brown;
  ctx.lineWidth = 10;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(-44, -78);
  ctx.quadraticCurveTo(-70, -96 + wag, -64, -122 + wag);
  ctx.stroke();
  // Back leg.
  ctx.fillStyle = dark;
  ctx.beginPath();
  ctx.ellipse(-22, -24, 24, 20, 0, 0, Math.PI * 2);
  ctx.fill();
  // Big body.
  ctx.fillStyle = brown;
  ctx.beginPath();
  ctx.ellipse(0, -62, 44, 40, 0, 0, Math.PI * 2);
  ctx.fill();
  // Chest patch.
  ctx.fillStyle = cream;
  ctx.beginPath();
  ctx.ellipse(28, -52, 18, 26, 0, 0, Math.PI * 2);
  ctx.fill();
  // Spots on the back.
  ctx.fillStyle = dark;
  ctx.beginPath();
  ctx.arc(-14, -88, 10, 0, Math.PI * 2);
  ctx.arc(2, -80, 7, 0, Math.PI * 2);
  ctx.fill();
  // Front leg (extended on a bite / headbutt).
  const reach = f.phase === PHASE_ACTIVE ? 24 : 6;
  ctx.strokeStyle = brown;
  ctx.lineWidth = 13;
  ctx.beginPath();
  ctx.moveTo(28, -48);
  ctx.lineTo(46 + reach, -62);
  ctx.stroke();
  // Head: big, with a long snout.
  ctx.fillStyle = brown;
  ctx.beginPath();
  ctx.arc(40, -104, 26, 0, Math.PI * 2);
  ctx.fill();
  // Snout.
  ctx.fillStyle = brown;
  ctx.beginPath();
  ctx.ellipse(60, -96, 20, 12, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#2b1a0c';
  ctx.beginPath();
  ctx.arc(78, -98, 6, 0, Math.PI * 2);
  ctx.fill();
  // Floppy ear.
  ctx.fillStyle = dark;
  ctx.beginPath();
  ctx.ellipse(30, -104, 10, 22, 0.35, 0, Math.PI * 2);
  ctx.fill();
  // Eye + brow.
  ctx.fillStyle = '#1c1c1c';
  ctx.beginPath();
  ctx.arc(48, -110, 4, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = cream;
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(42, -120);
  ctx.lineTo(54, -120);
  ctx.stroke();
  // Open jaw when biting.
  if (f.phase === PHASE_ACTIVE && f.attack && f.attack.moveKey === 'light') {
    ctx.fillStyle = '#fff';
    ctx.beginPath();
    ctx.moveTo(62, -88);
    ctx.lineTo(72, -80);
    ctx.lineTo(62, -82);
    ctx.closePath();
    ctx.fill();
  }
  ctx.restore();
}

/** The visible hitbox arc while a move is active, so the range reads. */
function drawAttackArc(ctx, fighter) {
  const box = activeHitbox(fighter);
  if (!box) return;
  const move = box.move;
  ctx.save();
  ctx.globalAlpha = 0.45;
  ctx.fillStyle = move.color;
  ctx.beginPath();
  ctx.roundRect(box.x - 6, box.y - 6, box.w + 12, box.h + 12, 12);
  ctx.fill();
  ctx.globalAlpha = 1;
  ctx.strokeStyle = move.color;
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.arc(
    fighter.facing === 1 ? fighter.x + fighter.w : fighter.x,
    fighter.y + fighter.h - move.height / 2 - 6,
    move.reach * 0.7, fighter.facing === 1 ? -0.9 : Math.PI - 0.9,
    fighter.facing === 1 ? 0.9 : Math.PI + 0.9,
  );
  ctx.stroke();
  ctx.restore();
}

/** A translucent guard shimmer in front of a blocking fighter. */
function drawBlockShield(ctx, fighter) {
  if (!fighter.blocking) return;
  const x = fighter.facing === 1 ? fighter.x + fighter.w - 8 : fighter.x - 18;
  ctx.save();
  ctx.globalAlpha = 0.55;
  ctx.fillStyle = '#7fd4ff';
  ctx.beginPath();
  ctx.roundRect(x, fighter.y + 4, 26, fighter.h - 8, 12);
  ctx.fill();
  ctx.globalAlpha = 1;
  ctx.restore();
}

function drawFighter(ctx, f, time) {
  // White flash for a few frames after being hit.
  if (f.flash > 0 && f.flash % 2 === 0) {
    ctx.save();
    ctx.globalAlpha = 0.7;
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(f.x - 4, f.y - 4, f.w + 8, f.h + 8);
    ctx.restore();
    return;
  }
  if (f.kind === 'cat') drawCat(ctx, f, time);
  else drawDog(ctx, f, time);
  drawAttackArc(ctx, f);
  drawBlockShield(ctx, f);
  // A small shadow keeps the fighter grounded in the scene.
  ctx.fillStyle = 'rgba(0,0,0,0.3)';
  ctx.beginPath();
  ctx.ellipse(fighterCenterX(f), GROUND_Y + 8, f.w * 0.55, 7, 0, 0, Math.PI * 2);
  ctx.fill();
}

// ---- HUD --------------------------------------------------------------------
function roundPips(ctx, cx, y, won, color) {
  for (let i = 0; i < ROUNDS_TO_WIN; i += 1) {
    ctx.beginPath();
    ctx.arc(cx + (i - (ROUNDS_TO_WIN - 1) / 2) * 26, y, 9, 0, Math.PI * 2);
    ctx.fillStyle = i < won ? color : 'rgba(255,255,255,0.25)';
    ctx.fill();
    ctx.strokeStyle = 'rgba(0,0,0,0.5)';
    ctx.lineWidth = 2;
    ctx.stroke();
  }
}

function healthBar(ctx, x, y, w, fraction, color, flip) {
  ctx.fillStyle = 'rgba(0,0,0,0.55)';
  ctx.beginPath();
  ctx.roundRect(x, y, w, 26, 6);
  ctx.fill();
  const fillW = Math.max(0, (w - 6) * fraction);
  const fx = flip ? x + 3 + (w - 6 - fillW) : x + 3;
  const grad = ctx.createLinearGradient(x, y, x, y + 26);
  grad.addColorStop(0, color);
  grad.addColorStop(1, '#ffffff33');
  ctx.fillStyle = grad;
  ctx.beginPath();
  ctx.roundRect(fx, y + 3, fillW, 20, 4);
  ctx.fill();
  // Low health flashes red.
  if (fraction < 0.25 && Math.floor(Date.now() / 300) % 2 === 0) {
    ctx.strokeStyle = '#ff3b30';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.roundRect(x, y, w, 26, 6);
    ctx.stroke();
  }
}

function moveChips(ctx, fighter, x, y, flip) {
  const moves = fighter.kind === 'cat'
    ? [['SCRATCH', 'light'], ['POUNCE', 'medium'], ['CAT LEAP', 'heavy']]
    : [['BITE', 'light'], ['HEADBUTT', 'medium'], ['CHARGE', 'heavy']];
  const chipW = 118;
  const gap = 8;
  const total = moves.length * chipW + (moves.length - 1) * gap;
  let cx = flip ? x + total - chipW : x;
  for (const [label, key] of moves) {
    const cooldown = fighter.attackCooldowns[key];
    const maxCooldown = key === 'heavy' ? 150 : key === 'medium' ? 48 : 21;
    const ready = cooldown <= 0;
    ctx.fillStyle = 'rgba(0,0,0,0.5)';
    ctx.beginPath();
    ctx.roundRect(cx, y, chipW, 22, 5);
    ctx.fill();
    if (!ready) {
      ctx.fillStyle = 'rgba(255,255,255,0.25)';
      ctx.beginPath();
      ctx.roundRect(cx, y, chipW * (1 - cooldown / maxCooldown), 22, 5);
      ctx.fill();
    }
    ctx.font = `bold 13px ${FONT}`;
    ctx.textAlign = 'center';
    ctx.fillStyle = ready ? '#ffd166' : '#bbbbbb';
    ctx.fillText(label, cx + chipW / 2, y + 16);
    cx += flip ? -(chipW + gap) : chipW + gap;
  }
}

function drawHud(ctx, match, time) {
  ctx.textBaseline = 'alphabetic';
  // Cat (left) and dog (right) health bars.
  healthBar(ctx, 40, 24, 480, healthFraction(match.cat), '#ff8c1a', false);
  healthBar(ctx, VIEW_W - 520, 24, 480, healthFraction(match.dog), '#a06a35', true);
  ctx.font = `bold 26px ${FONT}`;
  ctx.textAlign = 'left';
  ctx.fillStyle = '#ffffff';
  ctx.fillText('CAT', 44, 78);
  ctx.textAlign = 'right';
  ctx.fillText('DOG', VIEW_W - 44, 78);
  ctx.font = `bold 15px ${FONT}`;
  ctx.fillStyle = '#ffd166';
  ctx.textAlign = 'left';
  ctx.fillText('P1 · WASD + F/G', 44, 100);
  ctx.textAlign = 'right';
  ctx.fillText('P2 · ARROWS + ,/.', VIEW_W - 44, 100);
  roundPips(ctx, 200, 92, match.cat.roundsWon, '#ff8c1a');
  roundPips(ctx, VIEW_W - 200, 92, match.dog.roundsWon, '#a06a35');
  // Timer in the middle.
  ctx.fillStyle = 'rgba(0,0,0,0.55)';
  ctx.beginPath();
  ctx.arc(VIEW_W / 2, 52, 34, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#ffd166';
  ctx.lineWidth = 3;
  ctx.stroke();
  ctx.font = `bold 34px ${FONT}`;
  ctx.textAlign = 'center';
  ctx.fillStyle = match.timer <= 10 ? '#ff5d3b' : '#ffffff';
  ctx.fillText(String(match.timer), VIEW_W / 2, 64);
  ctx.font = `bold 14px ${FONT}`;
  ctx.fillStyle = '#ffd166';
  ctx.fillText(`ROUND ${match.round}`, VIEW_W / 2, 106);
  // Move cooldown chips under each bar.
  moveChips(ctx, match.cat, 40, 116, false);
  moveChips(ctx, match.dog, VIEW_W - 40 - (3 * 118 + 2 * 8), 116, true);
  // Controls reminder at the bottom, small but legible.
  ctx.font = `15px ${FONT}`;
  ctx.textAlign = 'center';
  ctx.fillStyle = 'rgba(255,255,255,0.75)';
  ctx.fillText('CAT: A/D move · W jump · S block · F scratch · G pounce · F+G cat leap      DOG: ←/→ move · ↑ jump · ↓ block · , bite · . headbutt · ,+. charge lunge', VIEW_W / 2, VIEW_H - 16);
}

function banner(ctx, text, sub, color, y = 330) {
  ctx.save();
  ctx.textAlign = 'center';
  ctx.shadowColor = 'rgba(0,0,0,0.7)';
  ctx.shadowBlur = 18;
  ctx.font = `900 110px ${FONT}`;
  ctx.fillStyle = color;
  ctx.fillText(text, VIEW_W / 2, y);
  ctx.shadowBlur = 0;
  if (sub) {
    ctx.font = `bold 30px ${FONT}`;
    ctx.fillStyle = '#ffffff';
    ctx.fillText(sub, VIEW_W / 2, y + 52);
  }
  ctx.restore();
}

// ---- screens -----------------------------------------------------------------
function drawTitle(ctx, match, time) {
  drawYard(ctx, time);
  // The two fighters face off in the yard behind the title: a living scene.
  drawFighter(ctx, match.cat, time);
  drawFighter(ctx, match.dog, time);
  drawParticles(ctx);
  // A soft dark veil so the title reads over the scene.
  ctx.fillStyle = 'rgba(20, 10, 40, 0.45)';
  ctx.fillRect(0, 0, VIEW_W, 300);
  ctx.textAlign = 'center';
  ctx.save();
  ctx.shadowColor = 'rgba(0,0,0,0.8)';
  ctx.shadowBlur = 16;
  ctx.font = `900 120px ${FONT}`;
  ctx.fillStyle = '#ffd166';
  ctx.fillText('CAT VS DOG', VIEW_W / 2, 150);
  ctx.font = `900 54px ${FONT}`;
  ctx.fillStyle = '#ffffff';
  ctx.fillText('— BACKYARD BRAWL —', VIEW_W / 2, 216);
  ctx.restore();
  ctx.font = `bold 24px ${FONT}`;
  ctx.fillStyle = '#ffffff';
  ctx.fillText('A complete 2-player fighting game · 3 moves each · best of 3 rounds', VIEW_W / 2, 258);
  // Mode panel at the bottom.
  ctx.fillStyle = 'rgba(0,0,0,0.6)';
  ctx.beginPath();
  ctx.roundRect(290, 690, 700, 86, 12);
  ctx.fill();
  ctx.font = `bold 26px ${FONT}`;
  ctx.fillStyle = '#ffd166';
  ctx.fillText('ENTER — 2 PLAYERS      2 — VS CPU DOG', VIEW_W / 2, 726);
  ctx.font = `20px ${FONT}`;
  ctx.fillStyle = '#ffffff';
  ctx.fillText('CAT: WASD + F/G      DOG: ARROWS + ,/.      S / ↓ to block', VIEW_W / 2, 758);
}

function drawFight(ctx, match, time) {
  drawYard(ctx, time);
  drawFighter(ctx, match.cat, time);
  drawFighter(ctx, match.dog, time);
  drawParticles(ctx);
  drawHud(ctx, match, time);
  if (match.phase === 'intro') {
    banner(ctx, `ROUND ${match.round}`, match.phaseTimer > 45 ? 'GET READY…' : 'FIGHT!', '#ffd166', 320);
  } else if (match.phase === 'roundEnd') {
    const winner = match.roundWinner;
    if (winner) {
      const name = winner === 'cat' ? 'CAT' : 'DOG';
      const color = winner === 'cat' ? '#ff8c1a' : '#a06a35';
      banner(ctx, 'K.O.!', `${name} TAKES ROUND ${match.round}`, color, 300);
    } else {
      banner(ctx, 'TIME UP!', 'DRAW ROUND — NO POINT', '#ffffff', 300);
    }
  }
}

function drawMatchOver(ctx, match, time) {
  drawYard(ctx, time);
  drawFighter(ctx, match.cat, time);
  drawFighter(ctx, match.dog, time);
  drawParticles(ctx);
  ctx.fillStyle = 'rgba(20, 10, 40, 0.55)';
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  const winner = match.winner;
  const name = winner === 'cat' ? 'CAT' : 'DOG';
  const color = winner === 'cat' ? '#ff8c1a' : '#a06a35';
  const score = `${match.cat.roundsWon} — ${match.dog.roundsWon}`;
  banner(ctx, `${name} WINS!`, `FINAL SCORE  ${score}   ·   FIRST TO 2 ROUNDS`, color, 300);
  ctx.textAlign = 'center';
  ctx.font = `bold 26px ${FONT}`;
  ctx.fillStyle = '#ffffff';
  ctx.fillText('R — REMATCH      ESC — TITLE', VIEW_W / 2, 420);
}

// ---- renderer -----------------------------------------------------------------
export function createRenderer(canvas) {
  const ctx = canvas.getContext('2d');
  const view = { scale: 1, x: 0, y: 0 };

  function resize() {
    const ratio = window.devicePixelRatio || 1;
    const width = Math.round(window.innerWidth * ratio);
    const height = Math.round(window.innerHeight * ratio);
    canvas.width = width;
    canvas.height = height;
    view.scale = Math.min(width / VIEW_W, height / VIEW_H);
    view.x = (width - VIEW_W * view.scale) / 2;
    view.y = (height - VIEW_H * view.scale) / 2;
  }

  /** Paint one frame. `match` holds the whole fight; `screen` picks the overlay. */
  function draw(match, screen, time, shakeFrames) {
    updateParticles();
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.fillStyle = '#1a1030';
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    const shakeX = shakeFrames > 0 ? (Math.random() - 0.5) * shakeFrames : 0;
    const shakeY = shakeFrames > 0 ? (Math.random() - 0.5) * shakeFrames : 0;
    ctx.setTransform(view.scale, 0, 0, view.scale, view.x + shakeX * view.scale, view.y + shakeY * view.scale);
    if (screen === SCREEN_TITLE) drawTitle(ctx, match, time);
    else if (screen === SCREEN_OVER) drawMatchOver(ctx, match, time);
    else drawFight(ctx, match, time);
  }

  resize();
  window.addEventListener('resize', resize);
  return { draw };
}
