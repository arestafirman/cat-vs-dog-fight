// main.js — boot and the one loop. The game moves between three screens:
// title (a living yard scene), fight (best-of-3 rounds) and match-over.
// Input is read every frame, the match advances in fixed 1/60 s steps
// (several in a slow frame, none in a fast one), and the renderer paints
// what is there. Sound effects fire on the events combat returns.
//
// ?shot=fight|special|ko|win (with &seed=N) stages that scene instead of
// running the loop, paints it twice and sets window.__shotReady so a
// screenshot tool knows the frame is settled.

import {
  EVENT_BELL, EVENT_BLOCKED, EVENT_HIT, EVENT_KO, EVENT_MATCH_END,
  EVENT_ROUND_END, MATCH_FIGHT, MATCH_OVER, createMatch, startRound, stepCombat,
} from './combat.js';
import {
  ACTION_BACK_TITLE, ACTION_REMATCH, ACTION_START_2P, ACTION_START_CPU,
  createInput,
} from './input.js';
import { createAI, stepAI } from './ai.js';
import { createSound } from './audio.js';
import {
  SCREEN_FIGHT, SCREEN_OVER, SCREEN_TITLE, createRenderer, spawnDust, spawnHitSparks,
} from './render.js';
import { stageShot } from './shots.js';

const STEP_SECONDS = 1 / 60;
const MAX_FRAME = 0.25;

const params = new URLSearchParams(window.location.search);
const shot = params.get('shot');

const canvas = document.getElementById('game');
const status = document.getElementById('status');
const match = createMatch();
const renderer = createRenderer(canvas);
const input = createInput();
const sound = createSound();
const ai = createAI();

let screen = SCREEN_TITLE;
let soloMode = false; // true when the dog is driven by the AI
let time = 0; // frames since boot: drives idle animation, clouds, tails

function announce(message) {
  status.textContent = message;
}

function startMatch(solo) {
  soloMode = solo;
  match.cat.roundsWon = 0;
  match.dog.roundsWon = 0;
  match.round = 1;
  match.winner = null;
  startRound(match);
  screen = SCREEN_FIGHT;
  announce(solo ? 'Cat vs CPU dog. Round 1. Fight!' : 'Cat vs dog. Round 1. Fight!');
}

function backToTitle() {
  screen = SCREEN_TITLE;
  match.cat.roundsWon = 0;
  match.dog.roundsWon = 0;
  match.round = 1;
  match.winner = null;
  match.phase = 'intro';
  match.phaseTimer = 90;
  match.timer = 60;
  match.cat.health = 100;
  match.dog.health = 100;
  match.cat.x = 380;
  match.dog.x = 1280 - 380;
  match.cat.phase = 'idle';
  match.dog.phase = 'idle';
  match.cat.attack = null;
  match.dog.attack = null;
  announce('Cat vs Dog: Backyard Brawl. Press Enter for two players, or 2 for solo.');
}

/** The screen the renderer should paint for the current match phase. */
function currentScreen() {
  if (screen === SCREEN_TITLE) return SCREEN_TITLE;
  if (match.phase === MATCH_OVER) return SCREEN_OVER;
  return SCREEN_FIGHT;
}

function playEventSounds(events) {
  if (events & EVENT_BELL) sound.bell();
  if (events & EVENT_BLOCKED) sound.block();
  if (events & EVENT_HIT) {
    const heavy = match.hitStop >= 6;
    sound.hit(heavy);
    if (match.dog.health < 100 && match.cat.health < 100) {
      // A landed blow gets a burst of fur at the point of contact.
      const loser = match.cat.health < match.dog.health ? match.cat : match.dog;
      spawnHitSparks(loser.x + loser.w / 2, loser.y + 40, '#ffd166', heavy);
    }
  }
  if (events & EVENT_KO) sound.ko();
  if (events & EVENT_ROUND_END) {
    if (match.roundWinner === 'cat') sound.meow();
    else if (match.roundWinner === 'dog') sound.bark();
  }
  if (events & EVENT_MATCH_END) sound.bell();
}

function handleMenuActions() {
  const actions = input.takeActions();
  if (actions & ACTION_START_2P && screen === SCREEN_TITLE) {
    sound.unlock();
    startMatch(false);
  } else if (actions & ACTION_START_CPU && screen === SCREEN_TITLE) {
    sound.unlock();
    startMatch(true);
  } else if (actions & ACTION_REMATCH && screen === SCREEN_OVER) {
    sound.unlock();
    startMatch(soloMode);
  } else if (actions & ACTION_BACK_TITLE && screen !== SCREEN_TITLE) {
    backToTitle();
  }
}

function step() {
  if (screen === SCREEN_TITLE) {
    // The title scene stays alive: the fighters idle, tails wag, clouds drift.
    time += 1;
    return;
  }
  const controls = input.takeControls();
  if (soloMode) controls.dog = stepAI(ai, match.dog, match.cat);
  const catWasAirborne = !match.cat.onGround;
  const dogWasAirborne = !match.dog.onGround;
  const events = stepCombat(match, controls);
  playEventSounds(events);
  // A dust puff exactly when a fighter lands from a jump.
  if (catWasAirborne && match.cat.onGround) spawnDust(match.cat.x + match.cat.w / 2, 640);
  if (dogWasAirborne && match.dog.onGround) spawnDust(match.dog.x + match.dog.w / 2, 640);
  if (match.phase === MATCH_FIGHT) time += 1;
  if (match.phase === MATCH_OVER) screen = SCREEN_OVER;
}

function frame(now) {
  requestAnimationFrame(frame);
  const dt = Math.min((now - last) / 1000, MAX_FRAME);
  last = now;
  handleMenuActions();
  accumulator += dt;
  while (accumulator >= STEP_SECONDS) {
    step();
    accumulator -= STEP_SECONDS;
  }
  renderer.draw(match, currentScreen(), time, match.shake);
}

function runShot(name) {
  const scene = stageShot(name, match);
  time = 120; // a fixed moment, so clouds and tails never move between shots
  sound.setMuted(true);
  let painted = 0;
  function paint() {
    renderer.draw(match, scene.screen, time, 0);
    painted += 1;
    if (painted < 2) requestAnimationFrame(paint);
    else window.__shotReady = true;
  }
  requestAnimationFrame(paint);
}

function runGame() {
  // A read-only handle for play-testing (keyboard drives the real game;
  // this only lets a test read the match state, it changes nothing).
  window.__match = match;
  window.__screen = () => screen;
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) input.takeActions();
  });
  announce('Cat vs Dog: Backyard Brawl. Press Enter for two players, or 2 for solo vs the CPU dog.');
  requestAnimationFrame(frame);
}

// The frame loop needs its timing variables before it first runs.
let accumulator = 0;
let last = performance.now();

if (shot) runShot(shot);
else runGame();
