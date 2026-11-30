// combat.js — the fight itself: starting attacks, hitboxes, damage,
// blocking, knockback, hit-stop, and the round / match state machine.
// Pure rules: no drawing, no sound, no browser. The loop in main.js calls
// stepCombat once per fixed frame and reads the events it returns.

import {
  ARENA, BLOCK_CHIP, FIGHTER_STATS, GRAVITY, GROUND_Y, HIT_STOP_HEAVY, HIT_STOP_LIGHT,
  MAX_HEALTH, PLATFORMS, ROUND_TIME, ROUNDS_TO_WIN,
} from './config.js';
import {
  PHASE_ACTIVE, PHASE_HURT, PHASE_IDLE, PHASE_KO, PHASE_RECOVERY,
  PHASE_STARTUP, PHASE_WIN, clampToArena, createFighter, fighterCenterX,
  fighterGap, fighterMoves, resetFighterForRound,
} from './fighters.js';

export const EVENT_HIT = 1; // a blow landed (blocked or not)
export const EVENT_BLOCKED = 2; // the blow was blocked
export const EVENT_KO = 4; // a fighter's health hit zero
export const EVENT_ROUND_END = 8; // the round is decided
export const EVENT_MATCH_END = 16; // somebody won the match
export const EVENT_BELL = 32; // the round bell rang

export const MATCH_INTRO = 'intro';
export const MATCH_FIGHT = 'fight';
export const MATCH_ROUND_END = 'roundEnd';
export const MATCH_OVER = 'over';

/** A fresh match: best of 3, round 1, both fighters at full health. */
export function createMatch() {
  return {
    phase: MATCH_INTRO,
    phaseTimer: 90, // "ROUND 1" banner, 1.5 s
    round: 1,
    timer: ROUND_TIME,
    timerFrames: 0,
    cat: createFighter('cat', 380),
    dog: createFighter('dog', 1280 - 380),
    winner: null, // 'cat' | 'dog' once the match is over
    roundWinner: null,
    hitStop: 0,
    shake: 0, // frames of screen shake left
    koSlowmo: 0,
  };
}

/** Start a new round inside the same match (keeps rounds won). */
export function startRound(match) {
  resetFighterForRound(match.cat);
  resetFighterForRound(match.dog);
  match.phase = MATCH_INTRO;
  match.phaseTimer = 90;
  match.timer = ROUND_TIME;
  match.timerFrames = 0;
  match.roundWinner = null;
  match.hitStop = 0;
  match.shake = 0;
  match.koSlowmo = 0;
}

/** The attack hitbox while a move is in its active frames, or null. */
export function activeHitbox(fighter) {
  const attack = fighter.attack;
  if (!attack || attack.phase !== PHASE_ACTIVE) return null;
  const move = attack.move;
  const dir = fighter.facing;
  const front = dir === 1 ? fighter.x + fighter.w : fighter.x;
  const x = dir === 1 ? front : front - move.reach;
  const y = fighter.y + fighter.h - move.height - 6;
  return { x, y, w: move.reach, h: move.height, move, owner: fighter };
}

function boxesOverlap(a, b) {
  return a.x < b.x + b.w && a.x + a.w > b.x && a.y < b.y + b.h && a.y + a.h > b.y;
}

/** Try to start a move. Returns false when the fighter cannot act. */
export function tryAttack(fighter, moveKey) {
  if (fighter.phase === PHASE_KO || fighter.phase === PHASE_WIN) return false;
  if (fighter.attack !== null) return false;
  if (fighter.phaseTimer > 0 && fighter.phase === PHASE_HURT) return false;
  if (fighter.attackCooldowns[moveKey] > 0) return false;
  if (!fighter.onGround && moveKey !== 'heavy') return false; // only the leap works in the air
  const move = fighterMoves(fighter)[moveKey];
  fighter.attack = { move, moveKey, frame: 0, phase: PHASE_STARTUP, hitDone: false };
  fighter.phase = PHASE_STARTUP;
  fighter.phaseTimer = move.startup;
  fighter.vx = move.lunge * fighter.facing * 0.4;
  if (move.jump) fighter.vy = move.jump;
  return true;
}

/** The hurtbox of a fighter (slightly smaller than its body, fairer hits). */
export function hurtbox(fighter) {
  return { x: fighter.x + 4, y: fighter.y + 2, w: fighter.w - 8, h: fighter.h - 2 };
}

function applyHit(match, attacker, defender, move) {
  let events = EVENT_HIT;
  // A block only works when the defender is holding block, on the ground,
  // free, and facing the attacker.
  const facingAttacker = defender.facing === Math.sign(fighterCenterX(attacker) - fighterCenterX(defender));
  const isBlocked = defender.blocking && defender.onGround && defender.attack === null && facingAttacker;
  if (isBlocked) {
    defender.health = Math.max(0, defender.health - BLOCK_CHIP);
    defender.vx = 3.5 * Math.sign(fighterCenterX(defender) - fighterCenterX(attacker));
    events |= EVENT_BLOCKED;
    match.hitStop = HIT_STOP_LIGHT;
  } else {
    defender.health = Math.max(0, defender.health - move.damage);
    defender.vx = (move.damage >= 18 ? 8 : 5) * Math.sign(fighterCenterX(defender) - fighterCenterX(attacker));
    defender.vy = move.damage >= 18 ? -4 : 0;
    defender.onGround = defender.vy === 0 ? defender.onGround : false;
    defender.phase = PHASE_HURT;
    defender.phaseTimer = move.damage >= 18 ? 16 : 10;
    defender.attack = null;
    defender.flash = 6;
    match.hitStop = move.damage >= 18 ? HIT_STOP_HEAVY : HIT_STOP_LIGHT;
    match.shake = move.damage >= 18 ? 10 : 5;
  }
  return events;
}

function stepAttack(fighter) {
  const attack = fighter.attack;
  if (!attack) return;
  attack.frame += 1;
  const move = attack.move;
  if (attack.phase === PHASE_STARTUP && attack.frame >= move.startup) {
    attack.phase = PHASE_ACTIVE;
    attack.frame = 0;
    fighter.phase = PHASE_ACTIVE;
  } else if (attack.phase === PHASE_ACTIVE && attack.frame >= move.active) {
    attack.phase = PHASE_RECOVERY;
    attack.frame = 0;
    fighter.phase = PHASE_RECOVERY;
    fighter.phaseTimer = move.recovery;
  } else if (attack.phase === PHASE_RECOVERY && attack.frame >= move.recovery) {
    fighter.attackCooldowns[attack.moveKey] = move.cooldown;
    fighter.attack = null;
    fighter.phase = PHASE_IDLE;
  }
}

/** Advance one fighter's physics: gravity, ground, platforms, walls. */
export function stepFighterPhysics(fighter, other) {
  // Cooldowns tick down even while the fighter does other things.
  for (const key of ['light', 'medium', 'heavy']) {
    if (fighter.attackCooldowns[key] > 0) fighter.attackCooldowns[key] -= 1;
  }
  if (fighter.flash > 0) fighter.flash -= 1;
  if (fighter.phase === PHASE_HURT) {
    fighter.phaseTimer -= 1;
    if (fighter.phaseTimer <= 0) fighter.phase = PHASE_IDLE;
  }

  fighter.vy += GRAVITY;
  fighter.x += fighter.vx;
  fighter.y += fighter.vy;
  // Friction on the ground, none in the air.
  fighter.vx *= fighter.onGround ? 0.72 : 0.96;
  if (Math.abs(fighter.vx) < 0.05) fighter.vx = 0;

  // Land on the ground.
  if (fighter.y + fighter.h >= GROUND_Y) {
    fighter.y = GROUND_Y - fighter.h;
    fighter.vy = 0;
    fighter.onGround = true;
  } else {
    // Land on a trash can, but only when falling onto its top.
    fighter.onGround = false;
    for (const p of PLATFORMS) {
      const feet = fighter.y + fighter.h;
      const wasAbove = feet - fighter.vy <= p.y + 4;
      if (fighter.vy >= 0 && wasAbove && feet >= p.y && feet <= p.y + 14
        && fighter.x + fighter.w > p.x + 6 && fighter.x < p.x + p.w - 6) {
        fighter.y = p.y - fighter.h;
        fighter.vy = 0;
        fighter.onGround = true;
        break;
      }
    }
  }
  clampToArena(fighter);

  // The two bodies cannot pass through each other.
  const gap = fighterGap(fighter, other);
  if (gap <= 0) {
    const push = 2.2;
    if (fighterCenterX(fighter) < fighterCenterX(other)) fighter.x -= push;
    else fighter.x += push;
    clampToArena(fighter);
  }

  // Face the opponent while free.
  if (fighter.attack === null && fighter.phase !== PHASE_HURT && fighter.phase !== PHASE_KO) {
    fighter.facing = fighterCenterX(other) >= fighterCenterX(fighter) ? 1 : -1;
  }
  if (fighter.onGround && Math.abs(fighter.vx) > 0.5) fighter.walkCycle += 1;
}

/** Decide the round when time runs out: more health wins, equal health is a draw. */
export function timeoutWinner(match) {
  if (match.cat.health > match.dog.health) return 'cat';
  if (match.dog.health > match.cat.health) return 'dog';
  return null;
}

function endRound(match, winnerKind) {
  match.roundWinner = winnerKind;
  match.phase = MATCH_ROUND_END;
  match.phaseTimer = 150; // 2.5 s to show the KO / win banner
  if (winnerKind) {
    const winner = winnerKind === 'cat' ? match.cat : match.dog;
    const loser = winnerKind === 'cat' ? match.dog : match.cat;
    winner.roundsWon += 1;
    winner.phase = PHASE_WIN;
    winner.attack = null;
    loser.phase = PHASE_KO;
    loser.attack = null;
    loser.koFall = 0;
    match.koSlowmo = 30;
  }
  // Note: EVENT_MATCH_END is only raised later, when the round-end banner
  // expires and the match phase actually becomes MATCH_OVER.
  return EVENT_ROUND_END;
}

/**
 * One fixed frame of the match. `controls` is { cat: {...}, dog: {...} } with
 * move/left/right/jump/block for each fighter (see input.js). Returns events.
 */
export function stepCombat(match, controls) {
  let events = 0;

  if (match.phase === MATCH_INTRO) {
    match.phaseTimer -= 1;
    if (match.phaseTimer <= 0) {
      match.phase = MATCH_FIGHT;
      events |= EVENT_BELL;
    }
    return events;
  }

  if (match.phase === MATCH_ROUND_END) {
    match.phaseTimer -= 1;
    // The loser slowly topples over during the KO banner.
    const loser = match.roundWinner === 'cat' ? match.dog : match.roundWinner === 'dog' ? match.cat : null;
    if (loser && loser.koFall < 1) loser.koFall = Math.min(1, loser.koFall + 0.04);
    if (match.koSlowmo > 0) match.koSlowmo -= 1;
    if (match.phaseTimer <= 0) {
      const winner = match.roundWinner === 'cat' ? match.cat : match.dog;
      if (match.roundWinner && winner.roundsWon >= ROUNDS_TO_WIN) {
        match.winner = match.roundWinner;
        match.phase = MATCH_OVER;
        events |= EVENT_MATCH_END;
      } else {
        match.round += 1;
        startRound(match);
      }
    }
    return events;
  }

  if (match.phase !== MATCH_FIGHT) return events;

  // Hit-stop freezes both fighters for a few frames after a blow lands.
  if (match.hitStop > 0) {
    match.hitStop -= 1;
    if (match.shake > 0) match.shake -= 1;
    return events;
  }
  if (match.shake > 0) match.shake -= 1;

  // The round timer ticks once a second.
  match.timerFrames += 1;
  if (match.timerFrames >= 60) {
    match.timerFrames = 0;
    match.timer -= 1;
    if (match.timer <= 0) {
      match.timer = 0;
      const winner = timeoutWinner(match);
      events |= endRound(match, winner);
      if (winner) events |= EVENT_KO;
      return events;
    }
  }

  // Drive each fighter from its controls.
  for (const [kind, fighter, other] of [
    ['cat', match.cat, match.dog],
    ['dog', match.dog, match.cat],
  ]) {
    const c = controls[kind];
    fighter.blocking = c.block && fighter.attack === null && fighter.onGround;
    if (fighter.attack === null && fighter.phase !== PHASE_HURT && fighter.phase !== PHASE_KO) {
      if (!fighter.blocking) {
        if (c.left) fighter.vx = -fighterWalkSpeed(fighter);
        else if (c.right) fighter.vx = fighterWalkSpeed(fighter);
        else if (fighter.onGround) fighter.vx *= 0.6;
      }
      if (c.jump && fighter.onGround) {
        fighter.vy = fighterJumpSpeed(fighter);
        fighter.onGround = false;
      }
      if (c.light) tryAttack(fighter, 'light');
      else if (c.medium) tryAttack(fighter, 'medium');
      else if (c.heavy) tryAttack(fighter, 'heavy');
    }
    stepAttack(fighter);
    stepFighterPhysics(fighter, other);
  }

  // Resolve hits: each active hitbox against the other fighter's hurtbox.
  for (const [attacker, defender] of [[match.cat, match.dog], [match.dog, match.cat]]) {
    const box = activeHitbox(attacker);
    if (!box || attacker.attack.hitDone) continue;
    if (boxesOverlap(box, hurtbox(defender))) {
      attacker.attack.hitDone = true;
      events |= applyHit(match, attacker, defender, box.move);
      if (defender.health <= 0) {
        events |= EVENT_KO;
        events |= endRound(match, attacker.kind);
        return events;
      }
    }
  }
  return events;
}

function fighterWalkSpeed(fighter) {
  return FIGHTER_STATS[fighter.kind].walk;
}

function fighterJumpSpeed(fighter) {
  return FIGHTER_STATS[fighter.kind].jump;
}

/** Health as 0..1 for the HUD bars. */
export function healthFraction(fighter) {
  return Math.max(0, fighter.health) / MAX_HEALTH;
}

export { ARENA, GROUND_Y, MAX_HEALTH };
