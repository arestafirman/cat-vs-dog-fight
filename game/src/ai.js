// ai.js — the solo opponent: a simple dog brain for the "VS CPU" bonus
// mode. It is deliberately readable, not optimal: it walks into range,
// picks a move by distance, sometimes jumps the trash cans, sometimes
// blocks, and sometimes just stands there — enough to spar against, never
// a replacement for the two-player match.

import { fighterCenterX, fighterGap } from './fighters.js';

const REACT_FRAMES = 14; // the dog reconsiders its plan this often
const LIGHT_RANGE = 90;
const MEDIUM_RANGE = 130;
const HEAVY_RANGE = 210;

/** A fresh AI brain for one match. */
export function createAI() {
  return {
    timer: 0,
    plan: { left: false, right: false, jump: false, block: false, light: false, medium: false, heavy: false },
    aggression: 0.55, // 0..1, how often it attacks instead of waiting
  };
}

function emptyPlan() {
  return { left: false, right: false, jump: false, block: false, light: false, medium: false, heavy: false };
}

/**
 * One frame of thinking. `me` is the AI fighter, `foe` the human cat.
 * Returns fresh controls in the same shape input.js produces.
 */
export function stepAI(brain, me, foe) {
  brain.timer -= 1;
  if (brain.timer > 0) return { ...brain.plan };
  brain.timer = REACT_FRAMES;

  const plan = emptyPlan();
  const gap = fighterGap(me, foe);
  const meCentre = fighterCenterX(me);
  const foeCentre = fighterCenterX(foe);
  const toward = foeCentre > meCentre ? 'right' : 'left';
  const roll = Math.random();

  // The human just started a heavy move: block it if we are close.
  if (foe.attack && foe.attack.moveKey === 'heavy' && gap < HEAVY_RANGE && roll < 0.6) {
    plan.block = true;
    return plan;
  }

  // In range: pick the biggest move that can reach, or a quick jab.
  if (gap < LIGHT_RANGE) {
    if (roll < 0.12) plan.heavy = true;
    else if (roll < 0.45) plan.medium = true;
    else if (roll < 0.8) plan.light = true;
    else plan.block = true; // sometimes it just waits and reads you
    return plan;
  }
  if (gap < MEDIUM_RANGE) {
    if (roll < 0.5) plan.medium = true;
    else plan[toward] = true;
    return plan;
  }
  if (gap < HEAVY_RANGE) {
    if (roll < brain.aggression * 0.5) plan.heavy = true;
    else plan[toward] = true;
    return plan;
  }

  // Out of range: close the distance, sometimes with a hop over a can.
  plan[toward] = true;
  if (roll < 0.08) plan.jump = true;
  if (roll > 0.92) plan.block = true; // a cautious dog
  brain.plan = plan;
  return { ...plan };
}
