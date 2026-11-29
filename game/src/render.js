// render.js — everything drawn: the dusk rooftop, two distinct fighters
// built from vector shapes (no borrowed art), the HUD, hit sparks, damage
// numbers, projectiles and every screen from title to winner.
import { ARENA, STAGE } from './config.js';

const TAU = Math.PI * 2;

function rr(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function drawSkyline(ctx, t) {
  const g = ctx.createLinearGradient(0, 0, 0, ARENA.floorY);
  g.addColorStop(0, STAGE.skyTop);
  g.addColorStop(0.55, STAGE.skyMid);
  g.addColorStop(1, STAGE.skyLow);
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, ARENA.width, ARENA.floorY + 2);
  // Low sun with a slow pulse.
  const sunX = 700, sunY = 205;
  const pulse = 1 + Math.sin(t * 0.02) * 0.03;
  ctx.fillStyle = STAGE.sun;
  ctx.globalAlpha = 0.25;
  ctx.beginPath(); ctx.arc(sunX, sunY, 74 * pulse, 0, TAU); ctx.fill();
  ctx.globalAlpha = 1;
  ctx.beginPath(); ctx.arc(sunX, sunY, 46 * pulse, 0, TAU); ctx.fill();
  // Far towers with lit windows.
  ctx.fillStyle = STAGE.buildingFar;
  const far = [[40, 250, 90, 200], [180, 210, 70, 240], [300, 270, 110, 180], [470, 230, 80, 220], [600, 260, 100, 190], [760, 220, 90, 230], [880, 270, 70, 180]];
  for (const [x, y, w, h] of far) ctx.fillRect(x, y, w, h);
  ctx.fillStyle = '#ffd23e';
  for (let i = 0; i < 46; i++) {
    const bx = far[i % far.length][0];
    const bw = far[i % far.length][2];
    const wx = bx + 8 + ((i * 37) % (bw - 16));
    const wy = far[i % far.length][1] + 14 + ((i * 53) % 150);
    if ((i * 7) % 3 !== 0) ctx.fillRect(wx, wy, 5, 7);
  }
  // Near towers, darker, framing the roof.
  ctx.fillStyle = STAGE.buildingNear;
  ctx.fillRect(0, 300, 60, 160);
  ctx.fillRect(900, 320, 60, 140);
  // Neon signs on the far towers: the stage's own signature, not a real brand.
  ctx.save();
  ctx.font = 'bold 20px monospace';
  ctx.textAlign = 'left';
  ctx.fillStyle = STAGE.neonA;
  ctx.shadowColor = STAGE.neonA; ctx.shadowBlur = 14;
  ctx.fillText('CINDER', 150, 340);
  ctx.fillStyle = STAGE.neonB;
  ctx.shadowColor = STAGE.neonB;
  ctx.fillText('GALE', 700, 356);
  ctx.restore();
}

function drawRoof(ctx) {
  ctx.fillStyle = STAGE.roof;
  ctx.fillRect(0, ARENA.floorY, ARENA.width, ARENA.height - ARENA.floorY);
  ctx.fillStyle = STAGE.roofEdge;
  ctx.fillRect(0, ARENA.floorY, ARENA.width, 8);
  ctx.fillStyle = 'rgba(255,255,255,0.08)';
  for (let x = 20; x < ARENA.width; x += 90) ctx.fillRect(x, ARENA.floorY + 22, 46, 4);
  // Wet-roof sheen: two soft reflections under the fighters.
  const g = ctx.createLinearGradient(0, ARENA.floorY, 0, ARENA.height);
  g.addColorStop(0, 'rgba(255,138,92,0.18)');
  g.addColorStop(1, 'rgba(255,138,92,0)');
  ctx.fillStyle = g;
  ctx.fillRect(0, ARENA.floorY, ARENA.width, ARENA.height - ARENA.floorY);
}

// One fighter, drawn procedurally. Cinder is broad-shouldered with a
// ember crest and heavy gloves; Gale is lean with a swept scarf and a
// thin blade-like arm guard. Poses: idle bob, walk, jump, crouch, block,
// jab / heavy / kick / upper, hit recoil, KO fall, win pose.
function drawFighter(ctx, f, t) {
  const d = f.def;
  const h = d.height;
  const w = d.width;
  const dir = f.facing;
  const bob = f.state === 'idle' ? Math.sin(t * 0.06 + f.x) * 2 : 0;
  const walkSwing = f.state === 'walk' ? Math.sin(f.walkCycle * 2) * 6 : 0;
  ctx.save();
  ctx.translate(f.x, f.y - bob);
  if (f.state === 'ko') {
    // Fallen flat, rotated toward the ground.
    ctx.rotate(dir * -1.45 * f.koFall);
    ctx.translate(0, -6);
  }
  ctx.scale(dir, 1);
  const flash = f.flash > 0;
  const body = flash ? '#ffffff' : d.body;
  const dark = flash ? '#ffffff' : d.dark;
  const light = flash ? '#ffffff' : d.light;

  // Shadow on the roof.
  ctx.save();
  ctx.scale(1, 1);
  ctx.restore();

  const crouch = f.state === 'crouch' || f.state === 'block' ? 0.82 : 1;
  const legH = 34 * crouch;
  const torsoH = (h - legH - 26) * crouch;
  const hipY = -legH;
  const shoulderY = hipY - torsoH;
  const headY = shoulderY - 20;

  // Legs.
  ctx.fillStyle = dark;
  const step = walkSwing;
  ctx.fillRect(-w / 2 + 2 + step * 0.4, -legH, 12, legH);
  ctx.fillRect(w / 2 - 14 - step * 0.4, -legH, 12, legH);
  ctx.fillStyle = '#241a3d';
  ctx.fillRect(-w / 2 + 2 + step * 0.4, -8, 16, 8);
  ctx.fillRect(w / 2 - 16 - step * 0.4, -8, 16, 8);

  // Torso: Cinder broad, Gale tapered.
  ctx.fillStyle = body;
  if (d.id === 'cinder') {
    rr(ctx, -w / 2 - 4, shoulderY, w + 8, torsoH + 8, 10); ctx.fill();
    // Ember crest on the chest.
    ctx.fillStyle = d.trim;
    ctx.beginPath();
    ctx.moveTo(0, shoulderY + 12); ctx.lineTo(9, shoulderY + 26); ctx.lineTo(0, shoulderY + 22);
    ctx.lineTo(-9, shoulderY + 26); ctx.closePath(); ctx.fill();
  } else {
    ctx.beginPath();
    ctx.moveTo(-w / 2 + 2, hipY);
    ctx.lineTo(-w / 2 + 8, shoulderY + 4);
    ctx.lineTo(w / 2 - 8, shoulderY + 4);
    ctx.lineTo(w / 2 - 2, hipY);
    ctx.closePath(); ctx.fill();
    // Scarf trailing behind.
    ctx.fillStyle = d.trim;
    ctx.beginPath();
    ctx.moveTo(-w / 2 + 4, shoulderY + 8);
    ctx.quadraticCurveTo(-w / 2 - 26, shoulderY + 2 + Math.sin(t * 0.1) * 4, -w / 2 - 30, shoulderY + 16);
    ctx.lineTo(-w / 2 - 8, shoulderY + 20);
    ctx.closePath(); ctx.fill();
  }

  // Head with distinct silhouette: Cinder's horned crest, Gale's swept hair.
  ctx.fillStyle = d.skin;
  ctx.beginPath(); ctx.arc(2, headY + 8, 13, 0, TAU); ctx.fill();
  if (d.id === 'cinder') {
    ctx.fillStyle = d.trim;
    ctx.beginPath();
    ctx.moveTo(-10, headY + 2); ctx.lineTo(-2, headY - 16); ctx.lineTo(4, headY - 2);
    ctx.lineTo(12, headY - 12); ctx.lineTo(14, headY + 2);
    ctx.closePath(); ctx.fill();
  } else {
    ctx.fillStyle = light;
    ctx.beginPath();
    ctx.moveTo(-12, headY + 4);
    ctx.quadraticCurveTo(-16, headY - 14, 2, headY - 12);
    ctx.quadraticCurveTo(16, headY - 10, 12, headY + 2);
    ctx.lineTo(4, headY - 4);
    ctx.closePath(); ctx.fill();
  }
  // Eye: white with a dark pupil, looking toward the foe.
  ctx.fillStyle = '#fff';
  ctx.fillRect(6, headY + 4, 6, 4);
  ctx.fillStyle = '#1a1030';
  ctx.fillRect(9, headY + 4, 3, 4);

  // Arms by pose.
  const armY = shoulderY + 8;
  ctx.fillStyle = body;
  const punch = f.state === 'attack' && f.move ? f.move.pose : null;
  const active = f.state === 'attack' && f.move
    && f.moveFrame >= f.move.startup && f.moveFrame < f.move.startup + f.move.active;
  const ext = active ? 1 : 0.55;
  if (punch === 'jab') {
    ctx.fillRect(4, armY, 26 + 30 * ext, 9);
    ctx.fillStyle = dark; ctx.fillRect(28 + 30 * ext, armY - 2, 12, 13);
    ctx.fillStyle = body; ctx.fillRect(-14, armY + 12, 18, 8);
  } else if (punch === 'heavy') {
    ctx.fillRect(2, armY - 4, 24 + 46 * ext, 12);
    ctx.fillStyle = d.trim; ctx.fillRect(24 + 46 * ext, armY - 7, 15, 18);
    ctx.fillStyle = body; ctx.fillRect(-14, armY + 12, 18, 8);
  } else if (punch === 'kick') {
    ctx.fillRect(-12, armY + 6, 20, 9);
    ctx.fillStyle = dark;
    ctx.save();
    ctx.translate(6, hipY + 2);
    ctx.rotate(-0.5 * ext - 0.1);
    ctx.fillRect(0, -6, 26 + 34 * ext, 12);
    ctx.restore();
  } else if (punch === 'upper') {
    ctx.save();
    ctx.translate(8, armY);
    ctx.rotate(-1.1 * ext);
    ctx.fillRect(0, -8, 30 + 18 * ext, 11);
    ctx.restore();
    ctx.fillStyle = body; ctx.fillRect(-14, armY + 12, 18, 8);
  } else if (f.state === 'special') {
    // Both arms thrust forward, charging the projectile.
    ctx.fillRect(2, armY - 2, 30, 9);
    ctx.fillRect(2, armY + 10, 30, 9);
    const glow = 0.5 + 0.5 * Math.sin(t * 0.5);
    ctx.fillStyle = d.specialColor;
    ctx.globalAlpha = 0.35 + glow * 0.5;
    ctx.beginPath(); ctx.arc(38, armY + 4, 12 + glow * 6, 0, TAU); ctx.fill();
    ctx.globalAlpha = 1;
  } else if (f.state === 'block') {
    ctx.fillRect(6, armY - 2, 10, 26);
    ctx.fillRect(10, armY + 2, 20, 9);
    ctx.fillStyle = 'rgba(159,216,255,0.35)';
    ctx.fillRect(28, armY - 14, 5, 52);
  } else if (f.state === 'hit' || f.state === 'blockstun') {
    // Recoil: arms flung back, head tilted.
    ctx.fillRect(-18, armY - 4, 18, 8);
    ctx.fillRect(-16, armY + 10, 16, 8);
  } else if (f.state === 'win') {
    // Victor's fist raised.
    ctx.fillRect(6, armY - 26, 10, 30);
    ctx.fillStyle = d.trim;
    ctx.fillRect(2, armY - 34, 18, 12);
  } else {
    // Idle / walk guard.
    const swing = f.state === 'walk' ? Math.sin(f.walkCycle * 2) * 4 : 0;
    ctx.fillRect(4, armY + swing * 0.3, 22, 9);
    ctx.fillRect(2, armY + 12 - swing * 0.3, 20, 8);
  }

  // Meter-full aura.
  if (f.meter >= 50 && f.state !== 'ko') {
    ctx.strokeStyle = d.specialColor;
    ctx.globalAlpha = 0.5 + 0.3 * Math.sin(t * 0.15);
    ctx.lineWidth = 2;
    ctx.beginPath(); ctx.arc(0, -h / 2, h * 0.62, 0, TAU); ctx.stroke();
    ctx.globalAlpha = 1;
  }
  ctx.restore();
}

function bar(ctx, x, y, w, h, frac, color, flip) {
  ctx.fillStyle = '#160f2e';
  ctx.fillRect(x - 2, y - 2, w + 4, h + 4);
  ctx.fillStyle = '#3a2b5c';
  ctx.fillRect(x, y, w, h);
  const fw = Math.max(0, w * frac);
  const grad = ctx.createLinearGradient(x, y, x + w, y);
  if (flip) { grad.addColorStop(0, '#ff5c8a'); grad.addColorStop(1, color); }
  else { grad.addColorStop(0, color); grad.addColorStop(1, '#ff5c8a'); }
  ctx.fillStyle = grad;
  if (flip) ctx.fillRect(x + w - fw, y, fw, h);
  else ctx.fillRect(x, y, fw, h);
  // Low-health pulse.
  if (frac < 0.25 && frac > 0) {
    ctx.fillStyle = `rgba(255,255,255,${0.25 + 0.25 * Math.sin(Date.now() / 120)})`;
    ctx.fillRect(flip ? x + w - fw : x, y, fw, h);
  }
  ctx.strokeStyle = '#e8e4ff';
  ctx.lineWidth = 2;
  ctx.strokeRect(x - 2, y - 2, w + 4, h + 4);
}

function drawHUD(ctx, a, b, match, t) {
  // Health bars.
  bar(ctx, 28, 22, 380, 22, a.hp / 100, '#ffd23e', false);
  bar(ctx, 552, 22, 380, 22, b.hp / 100, '#37e0c8', true);
  ctx.font = 'bold 22px monospace';
  ctx.textAlign = 'left';
  ctx.fillStyle = '#fff';
  ctx.fillText(a.def.name, 28, 66);
  ctx.textAlign = 'right';
  ctx.fillText(b.def.name, 932, 66);
  ctx.font = '13px monospace';
  ctx.fillStyle = '#cfc6f2';
  ctx.textAlign = 'left';
  ctx.fillText(a.def.title, 28, 84);
  ctx.textAlign = 'right';
  ctx.fillText(b.def.title, 932, 84);
  // Timer in the middle.
  ctx.fillStyle = '#160f2e';
  ctx.beginPath(); ctx.arc(480, 40, 30, 0, TAU); ctx.fill();
  ctx.strokeStyle = '#e8e4ff'; ctx.lineWidth = 2; ctx.stroke();
  ctx.fillStyle = match.timerFrames <= 600 ? '#ff5c5c' : '#fff';
  ctx.font = 'bold 26px monospace';
  ctx.textAlign = 'center';
  ctx.fillText(String(Math.ceil(match.timerFrames / 60)), 480, 49);
  // Round pips.
  for (let i = 0; i < 2; i++) {
    ctx.fillStyle = i < a.roundsWon ? '#ffd23e' : '#3a2b5c';
    ctx.beginPath(); ctx.arc(48 + i * 22, 96, 7, 0, TAU); ctx.fill();
    ctx.fillStyle = i < b.roundsWon ? '#37e0c8' : '#3a2b5c';
    ctx.beginPath(); ctx.arc(912 - i * 22, 96, 7, 0, TAU); ctx.fill();
  }
  // Meter bars.
  ctx.font = 'bold 11px monospace';
  ctx.textAlign = 'left';
  ctx.fillStyle = a.meter >= 50 ? '#ffd23e' : '#cfc6f2';
  ctx.fillText(a.meter >= 50 ? 'SPECIAL READY — T' : 'METER', 28, 118);
  ctx.fillStyle = '#160f2e'; ctx.fillRect(28, 124, 180, 8);
  ctx.fillStyle = a.def.specialColor; ctx.fillRect(28, 124, 180 * (a.meter / 100), 8);
  ctx.textAlign = 'right';
  ctx.fillStyle = b.meter >= 50 ? '#37e0c8' : '#cfc6f2';
  ctx.fillText(b.meter >= 50 ? 'SPECIAL READY — SHIFT' : 'METER', 932, 118);
  ctx.fillStyle = '#160f2e'; ctx.fillRect(752, 124, 180, 8);
  ctx.fillStyle = b.def.specialColor; ctx.fillRect(752 + 180 * (1 - b.meter / 100), 124, 180 * (b.meter / 100), 8);
  void t;
}

function drawProjectiles(ctx, match) {
  for (const p of match.projectiles) {
    ctx.save();
    ctx.shadowColor = p.color; ctx.shadowBlur = 18;
    ctx.fillStyle = p.color;
    ctx.beginPath(); ctx.arc(p.x, p.y, p.radius, 0, TAU); ctx.fill();
    ctx.fillStyle = '#ffffff';
    ctx.beginPath(); ctx.arc(p.x, p.y, p.radius * 0.45, 0, TAU); ctx.fill();
    ctx.restore();
  }
}

function drawSparks(ctx, match) {
  for (const s of match.sparks) {
    const frac = s.life / s.max;
    ctx.save();
    ctx.globalAlpha = frac;
    ctx.fillStyle = s.color;
    if (s.big) {
      ctx.save();
      ctx.translate(s.x, s.y);
      ctx.rotate((1 - frac) * 1.2);
      ctx.fillRect(-14, -3, 28, 6);
      ctx.fillRect(-3, -14, 6, 28);
      ctx.restore();
    } else {
      ctx.beginPath(); ctx.arc(s.x, s.y, 3 + frac * 3, 0, TAU); ctx.fill();
    }
    ctx.restore();
  }
  ctx.textAlign = 'center';
  for (const f of match.floats) {
    ctx.save();
    ctx.globalAlpha = Math.min(1, f.life / 20);
    ctx.font = 'bold 18px monospace';
    ctx.fillStyle = f.color;
    ctx.strokeStyle = '#160f2e'; ctx.lineWidth = 3;
    ctx.strokeText(f.text, f.x, f.y);
    ctx.fillText(f.text, f.x, f.y);
    ctx.restore();
  }
}

function banner(ctx, main, sub, color) {
  ctx.save();
  ctx.textAlign = 'center';
  ctx.font = 'bold 64px monospace';
  ctx.shadowColor = color; ctx.shadowBlur = 24;
  ctx.fillStyle = color;
  ctx.strokeStyle = '#160f2e'; ctx.lineWidth = 8;
  ctx.strokeText(main, 480, 250);
  ctx.fillText(main, 480, 250);
  ctx.shadowBlur = 0;
  if (sub) {
    ctx.font = 'bold 20px monospace';
    ctx.fillStyle = '#fff';
    ctx.strokeText(sub, 480, 292);
    ctx.fillText(sub, 480, 292);
  }
  ctx.restore();
}

export function render(ctx, a, b, match, t, ui) {
  ctx.save();
  if (match.shake > 0) {
    ctx.translate((Math.random() - 0.5) * match.shake, (Math.random() - 0.5) * match.shake);
  }
  drawSkyline(ctx, t);
  drawRoof(ctx);
  // Fighters stay off the title screen so the controls read cleanly;
  // they pose in the fight screenshots instead.
  if (match.phase !== 'title') {
    // Fighter ground shadows.
    for (const f of [a, b]) {
      const hFrac = f.onGround ? 1 : Math.max(0.4, 1 - (ARENA.floorY - f.y) / 260);
      ctx.fillStyle = `rgba(10,6,24,${0.35 * hFrac})`;
      ctx.beginPath();
      ctx.ellipse(f.x, ARENA.floorY + 12, 34 * hFrac, 7 * hFrac, 0, 0, TAU);
      ctx.fill();
    }
    drawFighter(ctx, a, t);
    drawFighter(ctx, b, t);
  }
  drawProjectiles(ctx, match);
  drawSparks(ctx, match);
  ctx.restore();

  if (match.phase === 'title') {
    ctx.fillStyle = 'rgba(16,9,38,0.55)';
    ctx.fillRect(0, 0, ARENA.width, ARENA.height);
    ctx.save();
    ctx.textAlign = 'center';
    ctx.font = 'bold 62px monospace';
    ctx.fillStyle = '#ffd23e';
    ctx.shadowColor = '#ff7a2f'; ctx.shadowBlur = 26;
    ctx.fillText('CINDER & GALE', 480, 150);
    ctx.shadowBlur = 0;
    ctx.font = 'bold 22px monospace';
    ctx.fillStyle = '#fff';
    ctx.fillText('— ROOFTOP DUEL —', 480, 186);
    ctx.font = '16px monospace';
    ctx.fillStyle = '#cfc6f2';
    ctx.fillText('Two fighters. One roof. First to two rounds takes the night.', 480, 220);
    ctx.fillStyle = '#e8e4ff';
    ctx.font = 'bold 17px monospace';
    ctx.fillText('P1  A/D move · W jump · S block · F jab · G heavy · H kick · T special', 480, 300);
    ctx.fillText('P2  ←/→ move · ↑ jump · ↓ block · , jab · . heavy · / kick · SHIFT special', 480, 328);
    ctx.fillStyle = t % 60 < 40 ? '#ffd23e' : '#cfc6f2';
    ctx.font = 'bold 20px monospace';
    ctx.fillText('Press  1  for 2 PLAYERS      2  for VS CPU      (M mute)', 480, 392);
    ctx.font = '14px monospace';
    ctx.fillStyle = '#8f86b8';
    ctx.fillText('Block by holding back or S / ↓ — a blocked hit only chips 1 HP.', 480, 430);
    ctx.restore();
    // Title screen keeps the stage and the text clean; the fighters pose
    // in the fight screenshots instead.
    return;
  }

  drawHUD(ctx, a, b, match, t);

  if (match.phase === 'intro') {
    const showFight = match.phaseFrame > 62;
    banner(ctx, showFight ? 'FIGHT!' : match.introText, showFight ? '' : 'First to two rounds', showFight ? '#ffd23e' : '#fff');
  } else if (match.phase === 'roundEnd') {
    banner(ctx, match.koText, match.winner ? `${match.winner.def.name} takes the round` : 'A dead heat — replay the round', '#ff5c5c');
  } else if (match.phase === 'matchEnd') {
    ctx.fillStyle = 'rgba(16,9,38,0.6)';
    ctx.fillRect(0, 0, ARENA.width, ARENA.height);
    const w = match.matchWinner;
    ctx.save();
    ctx.textAlign = 'center';
    ctx.font = 'bold 56px monospace';
    ctx.fillStyle = w.def.body;
    ctx.shadowColor = w.def.body; ctx.shadowBlur = 26;
    ctx.fillText(`${w.def.name} WINS!`, 480, 210);
    ctx.shadowBlur = 0;
    ctx.font = '20px monospace';
    ctx.fillStyle = '#fff';
    ctx.fillText(`"${w.def.taunt}"`, 480, 252);
    ctx.font = '16px monospace';
    ctx.fillStyle = '#cfc6f2';
    ctx.fillText('Press R to run it back, or Enter for the title screen.', 480, 300);
    ctx.restore();
    drawFighter(ctx, w, t);
  }

  if (ui && ui.hint) {
    ctx.save();
    ctx.textAlign = 'center';
    ctx.font = '13px monospace';
    ctx.fillStyle = 'rgba(232,228,255,0.75)';
    ctx.fillText(ui.hint, 480, 528);
    ctx.restore();
  }
}
