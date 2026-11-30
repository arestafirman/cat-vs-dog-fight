// shots.js — the four screenshot scenes behind ?shot=fight|special|ko|win.
// Each one stages a real match state by hand (positions, health, an attack
// frozen mid-swing, particles placed deterministically) and returns the
// screen to draw over it. Nothing here runs the loop: the frame is frozen,
// so the same URL always renders the same picture.

import { GROUND_Y, MOVES } from './config.js';
import { PHASE_ACTIVE, PHASE_KO, PHASE_STARTUP, PHASE_WIN } from './fighters.js';
import { MATCH_FIGHT, MATCH_OVER, MATCH_ROUND_END } from './combat.js';
import { SCREEN_FIGHT, SCREEN_OVER, clearParticles, spawnHitSparks } from './render.js';

/** Freeze a fighter mid-move: `phase` is startup or active, `frame` the frame inside it. */
function freezeAttack(fighter, moveKey, phase, frame = 0) {
  const move = MOVES[fighter.kind][moveKey];
  fighter.attack = { move, moveKey, frame, phase, hitDone: false };
  fighter.phase = phase;
  fighter.phaseTimer = phase === 'startup' ? move.startup : move.active;
}

function placeFighter(fighter, x, facing) {
  fighter.x = x;
  fighter.y = GROUND_Y - fighter.h;
  fighter.vx = 0;
  fighter.vy = 0;
  fighter.facing = facing;
  fighter.onGround = true;
  fighter.blocking = false;
  fighter.flash = 0;
  fighter.koFall = 0;
}

/**
 * Stage `match` for the named shot and return the screen to draw.
 * fight: mid-action, both fighters swinging, full HUD.
 * special: the dog's Charge Lunge in the air, impact sparks, cat blocking.
 * ko: the dog knocked out, K.O. banner, cat standing over it.
 * win: the match-over screen, cat wins 2–0.
 */
export function stageShot(name, match) {
  clearParticles();
  match.cat.roundsWon = 0;
  match.dog.roundsWon = 0;
  match.winner = null;
  match.roundWinner = null;
  match.hitStop = 0;
  match.shake = 0;

  if (name === 'special') {
    match.phase = MATCH_FIGHT;
    match.round = 2;
    match.timer = 27;
    match.cat.health = 58;
    match.dog.health = 81;
    placeFighter(match.cat, 560, 1);
    placeFighter(match.dog, 700, -1);
    match.cat.blocking = true;
    match.cat.phase = 'idle';
    // The dog is airborne, mid-lunge, right at the cat's guard.
    freezeAttack(match.dog, 'heavy', PHASE_ACTIVE, 4);
    match.dog.y = GROUND_Y - match.dog.h - 46;
    match.dog.onGround = false;
    spawnHitSparks(660, 560, '#ff5d3b', true, true);
    return { screen: SCREEN_FIGHT };
  }

  if (name === 'ko') {
    match.phase = MATCH_ROUND_END;
    match.phaseTimer = 120;
    match.round = 1;
    match.timer = 18;
    match.roundWinner = 'cat';
    match.cat.health = 64;
    match.dog.health = 0;
    match.cat.roundsWon = 1;
    placeFighter(match.cat, 560, 1);
    match.cat.phase = PHASE_WIN;
    placeFighter(match.dog, 700, -1);
    match.dog.phase = PHASE_KO;
    match.dog.koFall = 1;
    match.dog.y = GROUND_Y - match.dog.h;
    spawnHitSparks(700, 600, '#ffd166', true, true);
    return { screen: SCREEN_FIGHT };
  }

  if (name === 'win') {
    match.phase = MATCH_OVER;
    match.round = 3;
    match.timer = 9;
    match.winner = 'cat';
    match.cat.health = 71;
    match.dog.health = 0;
    match.cat.roundsWon = 2;
    match.dog.roundsWon = 0;
    placeFighter(match.cat, 480, 1);
    match.cat.phase = PHASE_WIN;
    placeFighter(match.dog, 780, -1);
    match.dog.phase = PHASE_KO;
    match.dog.koFall = 1;
    spawnHitSparks(640, 540, '#ffd166', true, true);
    return { screen: SCREEN_OVER };
  }

  // Default: fight — the cover. Both fighters mid-swing, health bars part
  // drained, the cat's pounce arc visible, the dog answering with a bite.
  match.phase = MATCH_FIGHT;
  match.round = 1;
  match.timer = 42;
  match.cat.health = 72;
  match.dog.health = 64;
  placeFighter(match.cat, 470, 1);
  placeFighter(match.dog, 640, -1);
  freezeAttack(match.cat, 'medium', PHASE_ACTIVE, 3);
  freezeAttack(match.dog, 'light', PHASE_STARTUP, 2);
  spawnHitSparks(600, 570, '#ff9f1c', false, true);
  return { screen: SCREEN_FIGHT };
}
