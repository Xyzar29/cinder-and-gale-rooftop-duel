// config.js — tuning constants and the two fighters of Cinder & Gale.
// One clear job: every number the combat and the stage agree on lives here.
export const ARENA = {
  width: 960,
  height: 540,
  floorY: 452,
  leftWall: 56,
  rightWall: 904,
  roundTime: 60,
  roundsToWin: 2,
};

export const PHYSICS = {
  gravity: 0.9,
  walkSpeed: 3.4,
  jumpSpeed: 14.5,
  dashSpeed: 9.5,
  dashFrames: 12,
  friction: 0.8,
};

// A move: reach in pixels from the fighter's front, damage, startup/active/
// recovery frames, hitstun, blockstun, knockback, meter gained, and the
// pose the renderer draws while the move is out.
export const MOVES = {
  jab:   { reach: 62,  damage: 5,  startup: 5,  active: 3,  recover: 9,  hitstun: 13, blockstun: 8,  knock: 2.5, meter: 8,  pose: 'jab' },
  heavy: { reach: 84,  damage: 10, startup: 12, active: 4,  recover: 18, hitstun: 20, blockstun: 12, knock: 6,   meter: 12, pose: 'heavy' },
  kick:  { reach: 78,  damage: 8,  startup: 9,  active: 4,  recover: 15, hitstun: 17, blockstun: 10, knock: 4.5, meter: 10, pose: 'kick' },
  upper: { reach: 58,  damage: 9,  startup: 8,  active: 5,  recover: 20, hitstun: 22, blockstun: 12, knock: 3,   meter: 12, pose: 'upper', antiAir: true },
};

export const SPECIAL = {
  cost: 50,
  damage: 13,
  speed: 8.5,
  radius: 14,
  startup: 14,
  recover: 22,
  hitstun: 24,
  blockstun: 14,
  knock: 7,
};

// The two fighters. Same skeleton, different silhouette, palette, reach
// bias and special: Cinder throws a slow rolling ember; Gale a fast gust.
export const FIGHTERS = {
  cinder: {
    id: 'cinder',
    name: 'CINDER',
    title: 'the Ember Brawler',
    body: '#ff7a2f',
    dark: '#b33c0e',
    light: '#ffc46b',
    trim: '#ffd23e',
    skin: '#8a4b2d',
    height: 132,
    width: 46,
    walk: 3.2,
    jump: 14,
    specialName: 'Ember Roll',
    specialColor: '#ff9a3d',
    specialSpeed: 6.5,
    specialRadius: 17,
    jabReach: 1.0,
    heavyReach: 1.12,
    taunt: 'Burn bright, fall fast.',
  },
  gale: {
    id: 'gale',
    name: 'GALE',
    title: 'the Storm Duelist',
    body: '#2fd4c4',
    dark: '#0e6e7a',
    light: '#a5f2e8',
    trim: '#e8fff9',
    skin: '#3d5a66',
    height: 118,
    width: 38,
    walk: 3.9,
    jump: 15.5,
    specialName: 'Gale Slice',
    specialColor: '#7ef0e2',
    specialSpeed: 10.5,
    specialRadius: 12,
    jabReach: 0.92,
    heavyReach: 1.0,
    taunt: 'You cannot hit the wind.',
  },
};

export const STAGE = {
  name: 'ROOFTOP AT DUSK',
  skyTop: '#2b1e4f',
  skyMid: '#7a3b6e',
  skyLow: '#ff8a5c',
  sun: '#ffd23e',
  buildingFar: '#3a2b5c',
  buildingNear: '#241a3d',
  roof: '#4a3560',
  roofEdge: '#6b4d8f',
  neonA: '#ff5c8a',
  neonB: '#37e0c8',
};
