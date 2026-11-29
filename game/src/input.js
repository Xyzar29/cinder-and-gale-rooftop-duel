// input.js — one keyboard, two fighters. P1 on the left hand, P2 on the
// right hand, plus menu keys. Tracks held keys and edge-triggered presses
// so a tap fires exactly one move even if the key is held.
const PREVENTED = new Set([
  'ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown', 'Space',
]);

export function createInput() {
  const held = new Set();
  const pressed = new Set();
  const anyListeners = new Set();

  function onKeyDown(e) {
    if (PREVENTED.has(e.code) || PREVENTED.has(e.key)) e.preventDefault();
    if (e.repeat) return;
    held.add(e.code);
    pressed.add(e.code);
    for (const fn of anyListeners) fn(e.code);
  }
  function onKeyUp(e) {
    held.delete(e.code);
  }
  window.addEventListener('keydown', onKeyDown);
  window.addEventListener('keyup', onKeyUp);

  return {
    held,
    pressed,
    onAnyKey(fn) { anyListeners.add(fn); },
    // Call once per frame after the game has read presses.
    endFrame() { pressed.clear(); },
    isDown(code) { return held.has(code); },
    wasPressed(code) { return pressed.has(code); },
  };
}

// Control maps. P1: A/D move, W jump, S block, F jab, G heavy, H sweep,
// T special, Left Shift dash. P2: arrows move/jump/block, , jab, . heavy,
// / sweep, Right Shift special, Numpad0 dash... arrows + punctuation keep
// both hands clear of each other.
export const P1_KEYS = {
  left: 'KeyA', right: 'KeyD', jump: 'KeyW', block: 'KeyS',
  jab: 'KeyF', heavy: 'KeyG', kick: 'KeyH', special: 'KeyT', dash: 'ShiftLeft',
};
export const P2_KEYS = {
  left: 'ArrowLeft', right: 'ArrowRight', jump: 'ArrowUp', block: 'ArrowDown',
  jab: 'Comma', heavy: 'Period', kick: 'Slash', special: 'ShiftRight', dash: 'Numpad0',
};

// Read a fighter's intent for this frame from the shared input state.
// facing is +1 when the fighter looks right, -1 when left: "toward" and
// "away" are relative so controls never flip when fighters cross over.
export function readFighterIntent(input, keys, facing) {
  const toward = facing > 0 ? keys.right : keys.left;
  const away = facing > 0 ? keys.left : keys.right;
  return {
    toward: input.isDown(toward),
    away: input.isDown(away),
    jump: input.wasPressed(keys.jump),
    block: input.isDown(keys.block),
    jab: input.wasPressed(keys.jab),
    heavy: input.wasPressed(keys.heavy),
    kick: input.wasPressed(keys.kick),
    special: input.wasPressed(keys.special),
    dash: input.wasPressed(keys.dash),
  };
}
