// Ember Clash — tuning and roster data. One clear job: every number the
// fight runs on lives here, so balance changes never touch the engine.
export const VIEW_W = 1280;
export const VIEW_H = 720;
export const FLOOR_Y = 612;
export const GRAVITY = 0.75;
export const WALK_SPEED = 3.4;
export const JUMP_VELOCITY = -14.5;
export const ROUND_TIME = 60;
export const ROUNDS_TO_WIN = 2;
export const MAX_HEALTH = 100;
export const MAX_METER = 100;
export const FIREBALL_COST = 25;

// Frame data is in 60fps frames: startup / active / recovery.
export const MOVES = {
  punch: { startup: 4, active: 3, recovery: 8, damage: 5, range: 78, reach: 46, knockback: 3.2, hitstop: 4, chip: 0, height: 'mid' },
  kick: { startup: 9, active: 4, recovery: 15, damage: 9, range: 112, reach: 62, knockback: 6.5, hitstop: 6, chip: 1, height: 'mid' },
  uppercut: { startup: 12, active: 5, recovery: 20, damage: 13, range: 70, reach: 40, knockback: 9, hitstop: 8, chip: 1, height: 'mid', launcher: true },
  fireball: { startup: 13, active: 1, recovery: 19, damage: 8, range: 0, reach: 0, knockback: 4, hitstop: 5, chip: 2, height: 'mid', projectile: true, cost: FIREBALL_COST },
  sweep: { startup: 11, active: 4, recovery: 18, damage: 7, range: 96, reach: 56, knockback: 4, hitstop: 5, chip: 1, height: 'low' },
};

// P1 (left, WASD + F/G/H) and P2 (right, arrows + , . /) bindings.
// A low sweep is punch while holding block (crouch + punch).
export const CONTROLS = {
  p1: { left: 'KeyA', right: 'KeyD', jump: 'KeyW', block: 'KeyS', punch: 'KeyF', kick: 'KeyG', special: 'KeyH' },
  p2: { left: 'ArrowLeft', right: 'ArrowRight', jump: 'ArrowUp', block: 'ArrowDown', punch: 'Comma', kick: 'Period', special: 'Slash' },
};

// Two original fighters. Cinder is a broad ember brawler; Gale is a lean
// wind duelist. Silhouettes and palettes are deliberately far apart.
export const FIGHTERS = {
  cinder: {
    name: 'CINDER',
    title: 'The Ember Brawler',
    skin: '#e8a06a', skinShade: '#b96f3e',
    cloth: '#d8432c', clothDark: '#8f1f14', clothLight: '#ff7a4d',
    accent: '#ffb347', hair: '#ff5a1f',
    width: 62, height: 168, crouchHeight: 112,
    speed: 3.3, jump: -14.5, weight: 1.0,
    walkBob: 3, crest: 'flame',
  },
  gale: {
    name: 'GALE',
    title: 'The Wind Duelist',
    skin: '#7fc4c9', skinShade: '#4d8a90',
    cloth: '#1f7a8c', clothDark: '#0f4a58', clothLight: '#4fc3d9',
    accent: '#b8f1ff', hair: '#e8f7ff',
    width: 54, height: 176, crouchHeight: 108,
    speed: 3.7, jump: -15.2, weight: 0.92,
    walkBob: 4, crest: 'scarf',
  },
};

export const STAGE = {
  name: 'EMBER DOCKS',
  skyTop: '#2b1a4d', skyMid: '#b33a4e', skyLow: '#ff8c42',
  sun: '#ffd9a0', sunGlow: 'rgba(255, 190, 110, 0.55)',
  far: '#4a2350', mid: '#33203f', pier: '#5a3a28', pierDark: '#3a2418',
  water: '#1d2f4d', waterLight: '#3d5a80',
};
