// config.js — every tunable number for Cat vs Dog: Backyard Brawl.
// One place to tune the whole game: arena, physics, health, timer and the
// six moves (three per fighter). Each move has its own reach, damage,
// startup / active / recovery frames and a visible cooldown, so the two
// fighters play differently and the match-up can be learned.

export const VIEW_W = 1280;
export const VIEW_H = 800;
export const GROUND_Y = 640;
export const GRAVITY = 0.9;
export const WALK_SPEED = 4.6;
export const JUMP_VELOCITY = -16.5;
export const MAX_HEALTH = 100;
export const ROUND_TIME = 60; // seconds
export const ROUNDS_TO_WIN = 2; // best of 3
export const HIT_STOP_LIGHT = 3; // frozen frames on a light hit
export const HIT_STOP_HEAVY = 6; // frozen frames on a heavy hit
export const BLOCK_CHIP = 1; // damage that leaks through a block

// Platforms the fighters can jump onto: two trash cans in the yard.
export const PLATFORMS = [
  { x: 150, y: 540, w: 110, h: 100, label: 'TRASH CAN' },
  { x: 1020, y: 540, w: 110, h: 100, label: 'TRASH CAN' },
];

// Arena walls: fighters cannot leave the yard.
export const ARENA = { left: 40, right: VIEW_W - 40 };

// Moves: reach in pixels, damage in health points, frames at 60fps.
// recovery is the punish window after the active frames end; cooldown is
// the extra wait before the same move can be used again (shown on the HUD).
export const MOVES = {
  cat: {
    light: {
      name: 'SCRATCH', key: 'light', damage: 6, reach: 78, height: 46,
      startup: 6, active: 6, recovery: 12, cooldown: 21,
      lunge: 2.5, color: '#ffd166', label: 'F · fast · short',
    },
    medium: {
      name: 'POUNCE', key: 'medium', damage: 11, reach: 118, height: 52,
      startup: 12, active: 8, recovery: 30, cooldown: 48,
      lunge: 6.5, color: '#ff9f1c', label: 'G · mid · hop',
    },
    heavy: {
      name: 'CAT LEAP', key: 'heavy', damage: 18, reach: 200, height: 70,
      startup: 24, active: 10, recovery: 60, cooldown: 150,
      lunge: 11, jump: -9, color: '#ff5d3b', label: 'F+G · slow · far · BIG',
    },
  },
  dog: {
    light: {
      name: 'BITE', key: 'light', damage: 7, reach: 82, height: 48,
      startup: 6, active: 6, recovery: 12, cooldown: 21,
      lunge: 2.5, color: '#ffd166', label: ', · fast · short',
    },
    medium: {
      name: 'HEADBUTT', key: 'medium', damage: 12, reach: 122, height: 54,
      startup: 12, active: 8, recovery: 30, cooldown: 48,
      lunge: 6.5, color: '#ff9f1c', label: '. · mid · slam',
    },
    heavy: {
      name: 'CHARGE LUNGE', key: 'heavy', damage: 19, reach: 205, height: 72,
      startup: 26, active: 12, recovery: 60, cooldown: 150,
      lunge: 11.5, jump: -8, color: '#ff5d3b', label: ',+. · slow · far · BIG',
    },
  },
};

// Fighter bodies: the dog is bigger and heavier, the cat smaller and faster.
export const FIGHTER_STATS = {
  cat: { w: 72, h: 96, walk: 5.2, jump: -17.5, color: '#f08a1d', dark: '#c96a0e', name: 'CAT' },
  dog: { w: 92, h: 124, walk: 4.4, jump: -15.5, color: '#8a5a2b', dark: '#5f3c17', name: 'DOG' },
};
