// ai.js — the CPU opponent. A small readable brain: close distance, poke
// when in range, block sometimes after being hit, jump over projectiles,
// throw its special when the meter is full. Difficulty is one number.
import { MOVES } from './config.js';

export function createAI(difficulty = 0.55) {
  return {
    difficulty,
    cooldown: 0,
    plan: null, // { kind: 'approach'|'retreat'|'attack'|'block'|'jump', until }
    reaction: 0,
  };
}

function pickPlan(ai, me, foe, dist) {
  const r = Math.random();
  const d = ai.difficulty;
  if (foe.state === 'special' || foe.projectileNear) {
    return { kind: 'jump', until: 20 };
  }
  if (dist > 240) return { kind: 'approach', until: 30 + r * 30 };
  if (dist > 110) {
    if (r < 0.35 * d) return { kind: 'approach', until: 12 };
    if (r < 0.45 * d && me.meter >= 50) return { kind: 'special', until: 6 };
    return { kind: 'approach', until: 20 };
  }
  // In range: strike, sometimes block to bait, sometimes hop back.
  if (r < 0.55 * d) {
    const pick = Math.random();
    const move = pick < 0.45 ? 'jab' : pick < 0.75 ? 'heavy' : 'kick';
    return { kind: move, until: 8 };
  }
  if (r < 0.68 * d) return { kind: 'block', until: 18 + r * 20 };
  if (r < 0.76 * d) return { kind: 'retreat', until: 16 };
  if (r < 0.82 * d && me.meter >= 50) return { kind: 'special', until: 6 };
  return { kind: 'approach', until: 10 };
}

// Returns an intent shaped like input.js's readFighterIntent.
export function aiIntent(ai, me, foe, projectiles) {
  const dist = Math.abs(foe.x - me.x);
  const intent = {
    toward: false, away: false, jump: false, block: false,
    jab: false, heavy: false, kick: false, special: false, dash: false,
  };
  if (me.state === 'hit' || me.state === 'blockstun' || me.state === 'ko') return intent;
  if (ai.cooldown > 0) { ai.cooldown -= 1; return intent; }

  const incoming = projectiles.find((p) => p.foe === me && Math.abs(p.x - me.x) < 150);
  if (incoming && me.onGround && Math.random() < 0.5) {
    intent.jump = true;
    ai.cooldown = 14;
    return intent;
  }

  if (!ai.plan || ai.plan.until <= 0) {
    ai.plan = pickPlan(ai, me, foe, dist);
  }
  ai.plan.until -= 1;
  const kind = ai.plan.kind;

  if (kind === 'approach') intent.toward = true;
  else if (kind === 'retreat') intent.away = true;
  else if (kind === 'block') intent.block = true;
  else if (kind === 'jump') { intent.toward = true; intent.jump = ai.plan.until === 19; }
  else if (kind === 'jab' || kind === 'heavy' || kind === 'kick') {
    if (dist < MOVES[kind].reach + 40 && me.onGround) {
      intent[kind] = ai.plan.until === 7;
      if (intent[kind]) { ai.cooldown = 18 + Math.random() * 22; ai.plan = null; }
    } else {
      intent.toward = true;
    }
  } else if (kind === 'special') {
    if (me.meter >= 50 && me.onGround) {
      intent.special = ai.plan.until === 5;
      if (intent.special) { ai.cooldown = 40; ai.plan = null; }
    } else intent.toward = true;
  }
  return intent;
}
