// main.js — the game loop and the screens. Owns the canvas, the clock,
// the title / intro / fight / KO / winner flow, and the deterministic
// ?shot= poses the screenshots are taken from (same engine, staged state).
import { ARENA, FIGHTERS } from './config.js';
import { createInput, readFighterIntent, P1_KEYS, P2_KEYS } from './input.js';
import { createFighter, updateFighter } from './fighter.js';
import { createMatch, startMatch, startRound, updateMatch } from './combat.js';
import { createAI, aiIntent } from './ai.js';
import { createAudio } from './audio.js';
import { render } from './render.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const input = createInput();
const audio = createAudio();
const match = createMatch();

const cinder = createFighter(FIGHTERS.cinder, 140, 1);
const gale = createFighter(FIGHTERS.gale, 820, -1);
const ai = createAI(0.6);

let t = 0;
let last = performance.now();

// Deterministic screenshot poses, driven by the real engine state.
// ?shot=start  title screen with both fighters posed
// ?shot=fight  mid-fight: Gale's heavy lands on Cinder, sparks flying
// ?shot=special Cinder's Ember Roll crossing the roof at Gale
// ?shot=ko    the K.O. moment: Gale down, Cinder victorious, 2-0
function applyShot(shot) {
  if (!shot) return;
  if (shot === 'start') {
    match.phase = 'title';
    cinder.x = 140; gale.x = 820;
    cinder.state = 'idle'; gale.state = 'idle';
    return;
  }
  match.mode = '2p';
  startMatch(match, '2p');
  match.phase = 'fight';
  match.phaseFrame = 10;
  if (shot === 'fight') {
    cinder.x = 430; gale.x = 520;
    cinder.hp = 62; gale.hp = 78;
    cinder.meter = 34; gale.meter = 62;
    match.timerFrames = 42 * 60;
    // Gale's heavy is mid-swing into Cinder; Cinder recoils with a spark.
    gale.state = 'attack';
    gale.move = { name: 'heavy', reach: 84, damage: 10, startup: 12, active: 4, recover: 18, hitstun: 20, blockstun: 12, knock: 6, meter: 12, pose: 'heavy' };
    gale.moveFrame = 13;
    gale.stateFrame = 13;
    cinder.state = 'hit';
    cinder.stateFrame = 2;
    cinder.stunFrames = 20;
    cinder.flash = 5;
    match.sparks.push(
      { x: 452, y: 340, color: '#ffd23e', life: 12, max: 16, big: true },
      { x: 452, y: 340, color: '#ffd23e', life: 10, max: 12, big: false, vx: 3, vy: -3 },
      { x: 452, y: 340, color: '#ff9a3d', life: 10, max: 12, big: false, vx: -4, vy: -2 },
    );
    match.floats.push({ x: 452, y: 306, text: '-10', color: '#ffffff', life: 34 });
  } else if (shot === 'special') {
    cinder.x = 260; gale.x = 700;
    cinder.hp = 71; gale.hp = 84;
    cinder.meter = 12; gale.meter = 44;
    match.timerFrames = 51 * 60;
    cinder.state = 'special';
    cinder.stateFrame = 20;
    match.projectiles.push({
      x: 480, y: 452 - 132 * 0.6, vx: 6.5, radius: 17,
      color: '#ff9a3d', owner: cinder, foe: gale, damage: 13, life: 100,
    });
    gale.state = 'block';
    gale.blocking = true;
    gale.stateFrame = 4;
    match.sparks.push({ x: 480, y: 372, color: '#ff9a3d', life: 8, max: 12, big: false, vx: 2, vy: -1 });
  } else if (shot === 'ko') {
    cinder.x = 470; gale.x = 560;
    cinder.hp = 38; gale.hp = 0;
    cinder.meter = 88; gale.meter = 20;
    cinder.roundsWon = 2; gale.roundsWon = 0;
    match.round = 2;
    match.timerFrames = 18 * 60;
    gale.state = 'ko';
    gale.stateFrame = 30;
    gale.koFall = 1;
    cinder.state = 'win';
    cinder.stateFrame = 30;
    match.phase = 'matchEnd';
    match.phaseFrame = 40;
    match.matchWinner = cinder;
    match.koText = 'K.O.!';
    match.sparks.push({ x: 540, y: 360, color: '#ffd23e', life: 14, max: 16, big: true });
    match.floats.push({ x: 640, y: 392, text: 'K.O.!', color: '#ffffff', life: 40 });
  }
}

const params = new URLSearchParams(location.search);
const shot = params.get('shot');
if (shot) {
  applyShot(shot);
} else {
  match.phase = 'title';
}

// Debug handle for automated play-testing: state only, no cheats in play.
window.__DUEL__ = {
  match, cinder, gale,
  state() {
    return {
      phase: match.phase, round: match.round,
      timer: Math.ceil(match.timerFrames / 60),
      p1: { hp: cinder.hp, meter: Math.round(cinder.meter), x: Math.round(cinder.x), state: cinder.state, rounds: cinder.roundsWon },
      p2: { hp: gale.hp, meter: Math.round(gale.meter), x: Math.round(gale.x), state: gale.state, rounds: gale.roundsWon },
      winner: match.matchWinner ? match.matchWinner.def.id : null,
    };
  },
};

function freshMatch(mode) {
  // A new match starts clean: no carried rounds, meter or winner.
  for (const f of [cinder, gale]) {
    f.roundsWon = 0;
    f.meter = 0;
    f.hp = 100;
    f.koFall = 0;
  }
  startMatch(match, mode);
  startRound(match, cinder, gale);
}

function frame(now) {
  const dt = Math.min(50, now - last);
  last = now;
  t += 1;
  void dt;

  // Global keys.
  if (input.wasPressed('KeyM')) audio.toggleMute();
  if (input.wasPressed('Digit1') && match.phase === 'title') {
    audio.unlock(); audio.play('select');
    freshMatch('2p');
  }
  if (input.wasPressed('Digit2') && match.phase === 'title') {
    audio.unlock(); audio.play('select');
    freshMatch('cpu');
  }
  if (input.wasPressed('KeyR') && match.phase === 'matchEnd') {
    freshMatch(match.mode);
  }
  if (input.wasPressed('Enter') && match.phase === 'matchEnd') {
    match.phase = 'title';
    match.phaseFrame = 0;
    cinder.roundsWon = 0; gale.roundsWon = 0;
    cinder.hp = 100; gale.hp = 100;
    cinder.x = 140; gale.x = 820;
    cinder.state = 'idle'; gale.state = 'idle';
    cinder.koFall = 0; gale.koFall = 0;
  }
  if (input.wasPressed('Enter') && match.phase === 'title') {
    audio.unlock();
  }

  const busy = match.phase !== 'fight';
  const facing1 = cinder.facing;
  const intent1 = readFighterIntent(input, P1_KEYS, facing1);
  let intent2;
  if (match.mode === 'cpu' && match.phase === 'fight') {
    intent2 = aiIntent(ai, gale, cinder, match.projectiles);
  } else {
    intent2 = readFighterIntent(input, P2_KEYS, gale.facing);
  }

  // In shot mode the scene is frozen: render the staged frame, advance
  // only particles so sparks stay alive in the still.
  if (shot) {
    for (const s of match.sparks) { s.life = Math.max(6, s.life - 0.05); }
    render(ctx, cinder, gale, match, t, { hint: '' });
    input.endFrame();
    requestAnimationFrame(frame);
    return;
  }

  if (match.phase === 'fight' || match.phase === 'intro' || match.phase === 'roundEnd' || match.phase === 'matchEnd') {
    // Hit-stop freezes the fighters for a beat so a landed hit reads;
    // the match step still runs so it can count the stop down.
    if (!(match.phase === 'fight' && match.hitStop > 0)) {
      updateFighter(cinder, intent1, busy);
      updateFighter(gale, intent2, busy);
    }
    const events = updateMatch(match, cinder, gale, (name) => audio.play(name));
    if (events.ko) audio.play('ko');
    if (match.phase === 'matchEnd' && match.phaseFrame === 2) audio.play('win');
  }

  const hint = match.phase === 'fight'
    ? (match.mode === 'cpu' ? 'VS CPU — P1: A/D move · W jump · S block · F/G/H strikes · T special' : 'P1: A/D · W · S · F/G/H · T      P2: ←/→ · ↑ · ↓ · , . / · SHIFT')
    : '';
  render(ctx, cinder, gale, match, t, { hint });
  input.endFrame();
  requestAnimationFrame(frame);
}

requestAnimationFrame(frame);
