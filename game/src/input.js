// input.js — one keyboard, two players. P1 is the cat (WASD + F/G),
// P2 is the dog (arrows + comma/period). Attacks are edge-triggered:
// holding a key does not repeat the move, the key must be pressed again.
// A press between two frames is queued and taken once, never lost, never
// counted twice. Also handles the title-screen choices and rematch keys.

export const ACTION_START_2P = 1; // Enter or click: 2-player match
export const ACTION_START_CPU = 2; // Digit2: solo vs the CPU dog
export const ACTION_REMATCH = 4; // KeyR on the match-over screen
export const ACTION_BACK_TITLE = 8; // Escape: back to the title screen

const CAT_KEYS = {
  left: 'KeyA', right: 'KeyD', jump: 'KeyW', block: 'KeyS',
  light: 'KeyF', medium: 'KeyG', heavy: null, // heavy = F+G together
};
const DOG_KEYS = {
  left: 'ArrowLeft', right: 'ArrowRight', jump: 'ArrowUp', block: 'ArrowDown',
  light: 'Comma', medium: 'Period', heavy: null, // heavy = ,+. together
};
const START_2P = new Set(['Enter', 'NumpadEnter']);
const START_CPU = new Set(['Digit2']);
const REMATCH = new Set(['KeyR']);
const TO_TITLE = new Set(['Escape']);

export function createInput() {
  const held = new Set();
  const pressed = new Set(); // edge presses, cleared when taken
  let actions = 0;

  window.addEventListener('keydown', (event) => {
    if (event.repeat) return;
    held.add(event.code);
    pressed.add(event.code);
    if (START_2P.has(event.code)) actions |= ACTION_START_2P;
    else if (START_CPU.has(event.code)) actions |= ACTION_START_CPU;
    else if (REMATCH.has(event.code)) actions |= ACTION_REMATCH;
    else if (TO_TITLE.has(event.code)) actions |= ACTION_BACK_TITLE;
    if (isGameKey(event.code)) event.preventDefault();
  });
  window.addEventListener('keyup', (event) => {
    held.delete(event.code);
  });
  // A key released while the tab is hidden never sends keyup.
  window.addEventListener('blur', () => {
    held.clear();
    pressed.clear();
  });

  function isGameKey(code) {
    return Object.values(CAT_KEYS).includes(code) || Object.values(DOG_KEYS).includes(code)
      || START_2P.has(code) || START_CPU.has(code) || REMATCH.has(code) || TO_TITLE.has(code)
      || code === 'Space';
  }

  /** Held-key controls for one fighter, from its key map. */
  function fighterControls(keys) {
    const light = pressed.has(keys.light);
    const medium = pressed.has(keys.medium);
    // The heavy move needs both attack keys pressed together.
    const heavy = pressed.has(keys.light) && pressed.has(keys.medium);
    return {
      left: held.has(keys.left),
      right: held.has(keys.right),
      jump: pressed.has(keys.jump),
      block: held.has(keys.block),
      light: light && !heavy,
      medium: medium && !heavy,
      heavy,
    };
  }

  return {
    /** Fresh controls for both fighters this frame; edge presses are consumed. */
    takeControls() {
      const controls = {
        cat: fighterControls(CAT_KEYS),
        dog: fighterControls(DOG_KEYS),
      };
      pressed.clear();
      return controls;
    },
    /** One-shot menu actions since the last call, as ACTION_* flags. */
    takeActions() {
      const taken = actions;
      actions = 0;
      return taken;
    },
    /** True while the key is held (for the title screen's "hold to skip"). */
    isHeld(code) {
      return held.has(code);
    },
  };
}
