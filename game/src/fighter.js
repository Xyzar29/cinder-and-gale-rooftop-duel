// fighter.js — one fighter's body: position, velocity, state machine and
// the move list. Knows nothing about the opponent except the facing it is
// given and the hit the combat step hands back.
import { ARENA, MOVES, PHYSICS } from './config.js';

export const STATES = {
  IDLE: 'idle', WALK: 'walk', JUMP: 'jump', CROUCH: 'crouch', BLOCK: 'block',
  ATTACK: 'attack', SPECIAL: 'special', HIT: 'hit', BLOCKSTUN: 'blockstun',
  DOWN: 'down', KO: 'ko', WIN: 'win', DASH: 'dash',
};

export function createFighter(def, x, facing) {
  return {
    def,
    x, y: ARENA.floorY,
    vx: 0, vy: 0,
    facing, // +1 looks right, -1 looks left
    state: STATES.IDLE,
    stateFrame: 0,
    hp: 100,
    meter: 0,
    roundsWon: 0,
    move: null,       // active MOVES entry
    moveFrame: 0,
    moveHasHit: false,
    attackId: 0,      // increments per attack so one swing hits once
    blocking: false,
    crouching: false,
    onGround: true,
    walkCycle: 0,
    flash: 0,         // white hit-flash frames
    koFall: 0,
  };
}

export function fighterWidth(f) { return f.def.width; }
export function fighterHeight(f) { return f.def.height; }
// Front edge of the body in the direction the fighter faces.
export function frontX(f) { return f.x + (f.facing * f.def.width) / 2; }

function startMove(f, name) {
  const base = MOVES[name];
  const move = { ...base, name };
  if (name === 'jab') move.reach = Math.round(base.reach * f.def.jabReach);
  if (name === 'heavy') move.reach = Math.round(base.reach * f.def.heavyReach);
  f.move = move;
  f.moveFrame = 0;
  f.moveHasHit = false;
  f.attackId += 1;
  f.state = STATES.ATTACK;
  f.stateFrame = 0;
  f.vx = 0;
  return move;
}

export function startSpecial(f) {
  if (f.meter < 50 || f.state === STATES.SPECIAL) return false;
  f.meter -= 50;
  f.move = null;
  f.state = STATES.SPECIAL;
  f.stateFrame = 0;
  f.attackId += 1;
  f.vx = 0;
  return true;
}

// One frame of the fighter's own physics and state. `intent` comes from
// input.js (or ai.js); `busy` means the round is not live (intro, KO).
export function updateFighter(f, intent, busy) {
  f.stateFrame += 1;
  if (f.flash > 0) f.flash -= 1;

  if (f.state === STATES.KO) {
    f.koFall = Math.min(1, f.koFall + 0.06);
    return;
  }
  if (f.state === STATES.WIN) {
    f.walkCycle += 0.05;
    return;
  }
  if (busy) {
    // Intro / round end: stand still, face the opponent.
    if (f.state !== STATES.IDLE) { f.state = STATES.IDLE; f.stateFrame = 0; }
    f.vx = 0;
    return;
  }

  // Stun states count down on their own; the fighter cannot act.
  if (f.state === STATES.HIT || f.state === STATES.BLOCKSTUN || f.state === STATES.DOWN) {
    const stun = f.state === STATES.DOWN ? 34 : f.stunFrames || 0;
    if (f.stateFrame >= stun) {
      f.state = f.onGround ? STATES.IDLE : STATES.JUMP;
      f.stateFrame = 0;
    }
    applyMotion(f);
    return;
  }

  if (f.state === STATES.ATTACK || f.state === STATES.SPECIAL) {
    f.moveFrame += 1;
    const total = f.state === STATES.ATTACK
      ? f.move.startup + f.move.active + f.move.recover
      : 14 + 22; // SPECIAL startup + recover
    if (f.moveFrame >= total) {
      f.move = null;
      f.state = f.onGround ? STATES.IDLE : STATES.JUMP;
      f.stateFrame = 0;
    }
    applyMotion(f);
    return;
  }

  if (f.state === STATES.DASH) {
    f.vx = f.facing * PHYSICS.dashSpeed * (intent.toward ? 1 : 1);
    if (f.stateFrame >= PHYSICS.dashFrames) {
      f.state = STATES.IDLE; f.stateFrame = 0; f.vx = 0;
    }
    applyMotion(f);
    return;
  }

  // Free state: walk, jump, crouch, block, dash, or start a move.
  f.blocking = false;
  f.crouching = false;
  if (!f.onGround) {
    f.state = STATES.JUMP;
  } else if (intent.block && !intent.toward) {
    f.state = STATES.BLOCK;
    f.blocking = true;
    f.vx = 0;
  } else if (intent.block && intent.away) {
    // Holding away blocks too (classic fighting-game hold-back block).
    f.state = STATES.BLOCK;
    f.blocking = true;
    f.vx = 0;
  } else if (intent.toward || intent.away) {
    const dir = intent.toward ? f.facing : -f.facing;
    f.state = STATES.WALK;
    f.vx = dir * f.def.walk;
    f.walkCycle += 0.12;
  } else {
    f.state = STATES.IDLE;
    f.vx = 0;
  }

  if (intent.jump && f.onGround) {
    f.vy = -f.def.jump;
    f.onGround = false;
    f.state = STATES.JUMP;
    f.stateFrame = 0;
  }
  if (intent.dash && f.onGround && f.state !== STATES.DASH) {
    f.state = STATES.DASH;
    f.stateFrame = 0;
    f.vx = f.facing * PHYSICS.dashSpeed;
  }
  if (intent.jab && f.onGround) startMove(f, 'jab');
  else if (intent.heavy && f.onGround) startMove(f, 'heavy');
  else if (intent.kick && f.onGround) startMove(f, 'kick');
  else if (intent.special && f.onGround) startSpecial(f);

  applyMotion(f);
}

function applyMotion(f) {
  f.vy += PHYSICS.gravity;
  f.x += f.vx;
  f.y += f.vy;
  if (f.y >= ARENA.floorY) {
    f.y = ARENA.floorY;
    f.vy = 0;
    f.onGround = true;
  } else {
    f.onGround = false;
  }
  const half = f.def.width / 2;
  f.x = Math.max(ARENA.leftWall + half, Math.min(ARENA.rightWall - half, f.x));
  // Fighters never pass through each other: bodies push apart.
  f.vx *= PHYSICS.friction;
}

// Is this move in its active window right now?
export function moveIsActive(f) {
  if (f.state !== STATES.ATTACK || !f.move) return false;
  return f.moveFrame >= f.move.startup && f.moveFrame < f.move.startup + f.move.active;
}

export function applyHit(f, damage, stunFrames, knock, blocked) {
  f.hp = Math.max(0, f.hp - damage);
  f.flash = 5;
  if (f.hp <= 0) {
    f.state = STATES.KO;
    f.stateFrame = 0;
    f.move = null;
    return;
  }
  f.stunFrames = stunFrames;
  f.state = blocked ? STATES.BLOCKSTUN : STATES.HIT;
  f.stateFrame = 0;
  f.move = null;
  f.vx = -f.facing * knock;
  f.vy = blocked ? 0 : -1.5;
}
