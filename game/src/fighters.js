// fighters.js — the two fighters: who they are, where they stand, and the
// three moves each of them owns. A fighter is plain state; combat.js moves
// it and render.js draws it. Nothing here touches the DOM or the canvas.

import { ARENA, FIGHTER_STATS, GROUND_Y, MOVES } from './config.js';

export const FIGHTER_CAT = 'cat';
export const FIGHTER_DOG = 'dog';

// Attack phases a move walks through, in order.
export const PHASE_IDLE = 'idle';
export const PHASE_STARTUP = 'startup';
export const PHASE_ACTIVE = 'active';
export const PHASE_RECOVERY = 'recovery';
export const PHASE_HURT = 'hurt';
export const PHASE_KO = 'ko';
export const PHASE_WIN = 'win';

/** A fresh fighter standing on the ground, facing the middle of the yard. */
export function createFighter(kind, startX) {
  const stats = FIGHTER_STATS[kind];
  return {
    kind,
    name: stats.name,
    x: startX,
    y: GROUND_Y - stats.h,
    w: stats.w,
    h: stats.h,
    vx: 0,
    vy: 0,
    facing: kind === FIGHTER_CAT ? 1 : -1, // cat starts left, dog starts right
    onGround: true,
    health: 100,
    roundsWon: 0,
    // Current attack, or null when free.
    attack: null, // { move, moveKey, frame, hitDone }
    attackCooldowns: { light: 0, medium: 0, heavy: 0 },
    phase: PHASE_IDLE,
    phaseTimer: 0,
    blocking: false,
    walkCycle: 0,
    flash: 0, // frames left of white hit-flash
    koFall: 0, // 0..1, how far the loser has toppled over
  };
}

/** The three moves this fighter owns, from config. */
export function fighterMoves(fighter) {
  return MOVES[fighter.kind];
}

/** Where this fighter starts a round: cat left, dog right. */
export function roundStartX(kind) {
  return kind === FIGHTER_CAT ? 380 : 1280 - 380;
}

/** Put a fighter back on its feet for a new round, keeping rounds won. */
export function resetFighterForRound(fighter) {
  const stats = FIGHTER_STATS[fighter.kind];
  fighter.x = roundStartX(fighter.kind);
  fighter.y = GROUND_Y - stats.h;
  fighter.vx = 0;
  fighter.vy = 0;
  fighter.facing = fighter.kind === FIGHTER_CAT ? 1 : -1;
  fighter.onGround = true;
  fighter.health = 100;
  fighter.attack = null;
  fighter.attackCooldowns = { light: 0, medium: 0, heavy: 0 };
  fighter.phase = PHASE_IDLE;
  fighter.phaseTimer = 0;
  fighter.blocking = false;
  fighter.flash = 0;
  fighter.koFall = 0;
}

/** Centre x of a fighter, used for distance and hitbox math. */
export function fighterCenterX(fighter) {
  return fighter.x + fighter.w / 2;
}

/** Horizontal gap between the two fighters' nearest edges. */
export function fighterGap(a, b) {
  if (a.x + a.w <= b.x) return b.x - (a.x + a.w);
  if (b.x + b.w <= a.x) return a.x - (b.x + b.w);
  return 0; // overlapping
}

/** Keep a fighter inside the yard walls. */
export function clampToArena(fighter) {
  if (fighter.x < ARENA.left) fighter.x = ARENA.left;
  if (fighter.x + fighter.w > ARENA.right) fighter.x = ARENA.right - fighter.w;
}
