// Ember Clash — keyboard input. One clear job: turn raw key events into a
// per-player button state the fighters read, with edge detection (pressed
// this frame) so taps never get eaten by the 60fps loop.
import { CONTROLS } from './config.js';

const held = new Set();
const pressed = new Set();

const GAME_KEYS = new Set([
  ...Object.values(CONTROLS.p1),
  ...Object.values(CONTROLS.p2),
  'Enter', 'KeyM', 'KeyR', 'Escape',
]);

export function installInput(onAnyKey) {
  window.addEventListener('keydown', (e) => {
    if (GAME_KEYS.has(e.code)) e.preventDefault();
    if (!e.repeat) {
      held.add(e.code);
      pressed.add(e.code);
      if (onAnyKey) onAnyKey(e.code);
    }
  });
  window.addEventListener('keyup', (e) => held.delete(e.code));
  window.addEventListener('blur', () => { held.clear(); pressed.clear(); });
}

export function endFrame() {
  pressed.clear();
}

export function isHeld(code) {
  return held.has(code);
}

export function wasPressed(code) {
  return pressed.has(code);
}

// Read one player's directional + button state this frame.
export function readPlayer(side) {
  const c = CONTROLS[side];
  return {
    left: isHeld(c.left),
    right: isHeld(c.right),
    tapLeft: wasPressed(c.left),
    tapRight: wasPressed(c.right),
    jump: wasPressed(c.jump),
    block: isHeld(c.block),
    punch: wasPressed(c.punch),
    kick: wasPressed(c.kick),
    special: wasPressed(c.special),
  };
}

export function anyKeyPressed() {
  return pressed.size > 0;
}
