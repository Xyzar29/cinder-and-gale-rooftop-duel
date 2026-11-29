// combat.js — the fight itself: melee hit tests, projectiles, meter,
// rounds, timer and the KO. Pure rules; rendering lives in render.js.
import { ARENA, SPECIAL } from './config.js';
import { STATES, frontX, moveIsActive, applyHit } from './fighter.js';

export function createMatch() {
  return {
    phase: 'title', // title | intro | fight | roundEnd | matchEnd
    phaseFrame: 0,
    round: 1,
    timer: ARENA.roundTime * 60,
    timerFrames: ARENA.roundTime * 60,
    winner: null,
    matchWinner: null,
    mode: '2p', // '2p' or 'cpu'
    projectiles: [],
    sparks: [],
    floats: [], // damage numbers
    shake: 0,
    hitStop: 0,
    slowmo: 0,
    introText: '',
    koText: '',
  };
}

export function startMatch(match, mode) {
  match.mode = mode;
  match.round = 1;
  match.phase = 'intro';
  match.phaseFrame = 0;
  match.winner = null;
  match.matchWinner = null;
  match.projectiles = [];
  match.sparks = [];
  match.floats = [];
  match.introText = 'ROUND 1';
}

export function startRound(match, a, b) {
  a.hp = 100; b.hp = 100;
  a.meter = Math.min(a.meter, 50); b.meter = Math.min(b.meter, 50);
  a.x = 300; b.x = 660;
  a.y = ARENA.floorY; b.y = ARENA.floorY;
  a.vx = 0; b.vx = 0; a.vy = 0; b.vy = 0;
  a.facing = 1; b.facing = -1;
  a.state = STATES.IDLE; b.state = STATES.IDLE;
  a.stateFrame = 0; b.stateFrame = 0;
  a.move = null; b.move = null;
  a.koFall = 0; b.koFall = 0;
  match.timerFrames = ARENA.roundTime * 60;
  match.projectiles = [];
  match.phase = 'intro';
  match.phaseFrame = 0;
  match.introText = `ROUND ${match.round}`;
  match.winner = null;
}

function spawnSpark(match, x, y, color, big) {
  match.sparks.push({ x, y, color, life: big ? 16 : 10, max: big ? 16 : 10, big });
  for (let i = 0; i < (big ? 10 : 5); i++) {
    const ang = Math.random() * Math.PI * 2;
    const sp = 2 + Math.random() * (big ? 6 : 3.5);
    match.sparks.push({
      x, y, color, life: 12, max: 12, big: false,
      vx: Math.cos(ang) * sp, vy: Math.sin(ang) * sp - 1,
    });
  }
}

function spawnFloat(match, x, y, text, color) {
  match.floats.push({ x, y, text, color, life: 40 });
}

// Melee: an attacker's active move reaches the defender's body box.
function meleeHit(attacker, defender) {
  if (!moveIsActive(attacker) || attacker.moveHasHit) return false;
  const reach = attacker.move.reach;
  const front = frontX(attacker);
  const hitX = front + attacker.facing * reach;
  const dFront = frontX(defender);
  const dBack = defender.x - (defender.facing * defender.def.width) / 2;
  const lo = Math.min(dFront, dBack), hi = Math.max(dFront, dBack);
  // Vertical overlap: uppercuts catch jumpers, ground moves miss high jumps.
  const aTop = attacker.y - attacker.def.height * (attacker.move.pose === 'upper' ? 1.15 : 0.8);
  const dTop = defender.y - defender.def.height;
  const vertical = attacker.move.pose === 'upper'
    ? (defender.y - defender.def.height < attacker.y - 20)
    : (defender.y - defender.def.height * 0.55 < attacker.y - 10 || defender.onGround);
  void aTop; void dTop;
  const inRange = attacker.facing > 0 ? (hitX >= lo && front <= hi) : (hitX <= hi && front >= lo);
  return inRange && vertical;
}

function resolveMeleeHit(match, attacker, defender) {
  const m = attacker.move;
  attacker.moveHasHit = true;
  const blocked = defender.blocking || defender.state === STATES.BLOCK;
  const dmg = blocked ? 1 : m.damage;
  const stun = blocked ? m.blockstun : m.hitstun;
  applyHit(defender, dmg, stun, m.knock, blocked);
  attacker.meter = Math.min(100, attacker.meter + m.meter);
  defender.meter = Math.min(100, defender.meter + (blocked ? 4 : 6));
  const hx = frontX(defender) - defender.facing * 6;
  const hy = defender.y - defender.def.height * 0.62;
  spawnSpark(match, hx, hy, blocked ? '#9fd8ff' : '#ffd23e', !blocked);
  spawnFloat(match, hx, hy - 26, blocked ? 'BLOCK' : `-${dmg}`, blocked ? '#9fd8ff' : '#ffffff');
  match.hitStop = blocked ? 2 : 4;
  match.shake = blocked ? 2 : 5;
  return { hit: true, blocked };
}

function fireSpecial(match, owner, foe) {
  const def = owner.def;
  match.projectiles.push({
    x: frontX(owner) + owner.facing * 24,
    y: owner.y - def.height * 0.6,
    vx: owner.facing * def.specialSpeed,
    radius: def.specialRadius,
    color: def.specialColor,
    owner, foe,
    damage: SPECIAL.damage,
    life: 110,
  });
}

function updateProjectiles(match) {
  for (const p of match.projectiles) {
    p.x += p.vx;
    p.life -= 1;
    // Projectile vs fighter body.
    const foe = p.foe;
    const dx = Math.abs(p.x - foe.x);
    const top = foe.y - foe.def.height;
    const inBody = dx < foe.def.width / 2 + p.radius && p.y > top - 6 && p.y < foe.y + 4;
    if (inBody && foe.state !== STATES.KO) {
      const blocked = foe.blocking || foe.state === STATES.BLOCK;
      const dmg = blocked ? 2 : p.damage;
      applyHit(foe, dmg, blocked ? SPECIAL.blockstun : SPECIAL.hitstun, SPECIAL.knock, blocked);
      p.owner.meter = Math.min(100, p.owner.meter + 10);
      spawnSpark(match, p.x, p.y, p.color, true);
      spawnFloat(match, p.x, p.y - 24, blocked ? 'BLOCK' : `-${dmg}`, '#ffffff');
      match.hitStop = 4;
      match.shake = 6;
      p.life = 0;
    }
    // Projectile vs projectile: they cancel in a burst.
    for (const q of match.projectiles) {
      if (q !== p && q.life > 0 && Math.abs(q.x - p.x) < p.radius + q.radius && Math.abs(q.y - p.y) < 24) {
        q.life = 0; p.life = 0;
        spawnSpark(match, (p.x + q.x) / 2, (p.y + q.y) / 2, '#ffffff', true);
      }
    }
  }
  match.projectiles = match.projectiles.filter((p) => p.life > 0 && p.x > 0 && p.x < ARENA.width);
}

// One frame of the match rules. Returns events the main loop turns into
// sound and banners: { ko, roundWon, matchWon, specialFired }.
export function updateMatch(match, a, b, sfx) {
  match.phaseFrame += 1;
  const events = {};

  // Particles and floats always animate, even during hit-stop.
  for (const s of match.sparks) {
    s.life -= 1;
    if (s.vx !== undefined) { s.x += s.vx; s.y += s.vy; s.vy += 0.25; }
  }
  match.sparks = match.sparks.filter((s) => s.life > 0);
  for (const f of match.floats) { f.life -= 1; f.y -= 0.8; }
  match.floats = match.floats.filter((f) => f.life > 0);
  if (match.shake > 0) match.shake -= 0.5;

  if (match.phase === 'intro') {
    if (match.phaseFrame === 1) sfx?.('round');
    if (match.phaseFrame > 95) {
      match.phase = 'fight';
      match.phaseFrame = 0;
      sfx?.('fight');
    }
    return events;
  }
  if (match.phase === 'roundEnd' || match.phase === 'matchEnd') {
    if (match.slowmo > 0) match.slowmo -= 1;
    if (match.phaseFrame > 150) {
      if (match.phase === 'matchEnd') return events;
      if (match.matchWinner) {
        match.phase = 'matchEnd';
        match.phaseFrame = 0;
      } else {
        match.round += 1;
        startRound(match, a, b);
      }
    }
    return events;
  }
  if (match.phase !== 'fight') return events;

  // Hit-stop freezes the fighters but not the particles.
  if (match.hitStop > 0) {
    match.hitStop -= 1;
    return events;
  }

  // Face each other (only while both standing).
  if (a.state !== STATES.KO && b.state !== STATES.KO) {
    a.facing = a.x < b.x ? 1 : -1;
    b.facing = b.x < a.x ? 1 : -1;
  }

  // Specials fire at the end of the startup.
  for (const [f, foe] of [[a, b], [b, a]]) {
    if (f.state === STATES.SPECIAL && f.stateFrame === 14 && !f.specialFired) {
      f.specialFired = true;
      fireSpecial(match, f, foe);
      events.specialFired = f.def.id;
      sfx?.('special');
    }
    if (f.state !== STATES.SPECIAL) f.specialFired = false;
  }

  if (meleeHit(a, b)) { const r = resolveMeleeHit(match, a, b); sfx?.(r.blocked ? 'block' : 'hit'); }
  if (meleeHit(b, a)) { const r = resolveMeleeHit(match, b, a); sfx?.(r.blocked ? 'block' : 'hit'); }
  updateProjectiles(match);

  // Keep bodies from overlapping.
  const minGap = (a.def.width + b.def.width) / 2 + 2;
  const gap = b.x - a.x;
  if (Math.abs(gap) < minGap && a.onGround && b.onGround) {
    const push = (minGap - Math.abs(gap)) / 2;
    const dir = gap >= 0 ? 1 : -1;
    a.x -= dir * push;
    b.x += dir * push;
  }

  // Timer.
  match.timerFrames -= 1;
  if (match.timerFrames <= 0) {
    match.timerFrames = 0;
    endRound(match, a, b, 'time');
    return events;
  }

  // KO.
  if (a.hp <= 0 || b.hp <= 0) {
    endRound(match, a, b, 'ko');
    events.ko = true;
    sfx?.('ko');
    match.slowmo = 40;
  }
  return events;
}

function endRound(match, a, b, how) {
  const winner = a.hp > b.hp ? a : b.hp > a.hp ? b : null;
  match.winner = winner;
  if (winner) winner.roundsWon += 1;
  match.koText = how === 'ko' ? 'K.O.!' : 'TIME UP!';
  if (winner && winner.roundsWon >= ARENA.roundsToWin) {
    match.matchWinner = winner;
    winner.state = STATES.WIN;
    winner.stateFrame = 0;
    match.phase = 'matchEnd';
  } else {
    match.phase = 'roundEnd';
  }
  match.phaseFrame = 0;
}

export function timerSeconds(match) {
  return Math.ceil(match.timerFrames / 60);
}
