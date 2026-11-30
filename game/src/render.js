'use strict';
// Senja Clash — all drawing: sunset harbour stage, vector fighters, HUD, banners.
// Fighters are drawn as flat vector figures with thick outlines, each with its own
// silhouette and palette: BARA is bulky with a flame crest, TIRTA is slim with a
// flowing headband tail.

function rr(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function drawBackground(ctx, t) {
  // Sunset sky.
  const sky = ctx.createLinearGradient(0, 0, 0, GAME_H);
  sky.addColorStop(0, '#2b1055');
  sky.addColorStop(0.45, '#7b2d8b');
  sky.addColorStop(0.72, '#ff7e5f');
  sky.addColorStop(1, '#feb47b');
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, GAME_W, GAME_H);

  // Low sun with glow.
  const sunX = 640, sunY = 430;
  const glow = ctx.createRadialGradient(sunX, sunY, 10, sunX, sunY, 220);
  glow.addColorStop(0, 'rgba(255, 214, 130, 0.9)');
  glow.addColorStop(1, 'rgba(255, 214, 130, 0)');
  ctx.fillStyle = glow;
  ctx.fillRect(sunX - 220, sunY - 220, 440, 440);
  ctx.fillStyle = '#ffd682';
  ctx.beginPath();
  ctx.arc(sunX, sunY, 62, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = 'rgba(255, 126, 95, 0.55)';
  ctx.fillRect(sunX - 62, sunY + 18, 124, 7);
  ctx.fillRect(sunX - 62, sunY + 32, 124, 5);

  // Drifting clouds.
  ctx.fillStyle = 'rgba(255, 190, 160, 0.35)';
  for (let i = 0; i < 5; i++) {
    const cx = ((i * 317 + t * (0.12 + i * 0.03)) % 1500) - 110;
    const cy = 70 + i * 38;
    ctx.beginPath();
    ctx.ellipse(cx, cy, 90, 16, 0, 0, Math.PI * 2);
    ctx.ellipse(cx + 55, cy + 6, 60, 12, 0, 0, Math.PI * 2);
    ctx.fill();
  }

  // Far harbour silhouette: cranes and ship hulls.
  ctx.fillStyle = '#3a1c5e';
  ctx.fillRect(0, 470, GAME_W, 60);
  for (let i = 0; i < 4; i++) {
    const bx = 90 + i * 330;
    ctx.fillRect(bx, 400, 16, 90);
    ctx.fillRect(bx, 400, 120, 12);
    ctx.beginPath();
    ctx.moveTo(bx + 120, 400);
    ctx.lineTo(bx + 150, 440);
    ctx.lineTo(bx + 120, 440);
    ctx.closePath();
    ctx.fill();
  }
  ctx.fillStyle = '#2c1448';
  ctx.beginPath();
  ctx.moveTo(480, 530); ctx.lineTo(800, 530); ctx.lineTo(770, 480); ctx.lineTo(510, 480);
  ctx.closePath(); ctx.fill();
  ctx.fillRect(600, 440, 10, 42);
  ctx.fillRect(660, 440, 10, 42);

  // Sea with shimmer.
  ctx.fillStyle = '#274b73';
  ctx.fillRect(0, 530, GAME_W, 74);
  ctx.fillStyle = 'rgba(255, 214, 130, 0.35)';
  for (let i = 0; i < 14; i++) {
    const sx = ((i * 197 + t * 0.6) % 1400) - 60;
    ctx.fillRect(sx, 545 + (i % 4) * 13, 60 + (i % 3) * 22, 3);
  }

  // Wooden dock.
  ctx.fillStyle = '#5d3a24';
  ctx.fillRect(0, GROUND_Y, GAME_W, GAME_H - GROUND_Y);
  ctx.fillStyle = '#6e452b';
  for (let x = 0; x < GAME_W; x += 86) ctx.fillRect(x, GROUND_Y, 4, GAME_H - GROUND_Y);
  ctx.fillStyle = '#4a2c1b';
  ctx.fillRect(0, GROUND_Y, GAME_W, 6);
  ctx.fillStyle = 'rgba(0,0,0,0.25)';
  ctx.fillRect(0, GROUND_Y + 46, GAME_W, 70);

  // Dock posts + torches at both ends.
  for (const tx of [52, 1228]) {
    ctx.fillStyle = '#3d2412';
    ctx.fillRect(tx - 8, GROUND_Y - 96, 16, 96);
    ctx.fillStyle = '#2c1a0c';
    ctx.fillRect(tx - 14, GROUND_Y - 104, 28, 12);
    const fl = 12 + Math.sin(t * 0.35 + tx) * 4;
    ctx.fillStyle = '#ff9d2e';
    ctx.beginPath();
    ctx.moveTo(tx, GROUND_Y - 104 - fl * 2);
    ctx.quadraticCurveTo(tx + 12, GROUND_Y - 104 - fl, tx, GROUND_Y - 104);
    ctx.quadraticCurveTo(tx - 12, GROUND_Y - 104 - fl, tx, GROUND_Y - 104 - fl * 2);
    ctx.fill();
    ctx.fillStyle = '#ffe27a';
    ctx.beginPath();
    ctx.arc(tx, GROUND_Y - 112, 5, 0, Math.PI * 2);
    ctx.fill();
  }
}

// Draw one fighter, anchored at the feet (f.x, f.y), facing f.facing.
function drawFighter(ctx, f, t) {
  const d = f.def;
  ctx.save();
  ctx.translate(f.x, f.y);

  if (f.state === 'ko') {
    ctx.rotate(f.facing * -Math.PI / 2 * 0.94);
    ctx.translate(0, -6);
  } else if (f.state === 'hit') {
    ctx.rotate(f.facing * -0.12);
  } else if (f.state === 'win') {
    ctx.translate(0, -Math.abs(Math.sin(t * 0.12)) * 10);
  }
  ctx.scale(f.facing, 1);

  // Shadow.
  ctx.fillStyle = 'rgba(0,0,0,0.35)';
  ctx.beginPath();
  ctx.ellipse(0, 2, 46, 9, 0, 0, Math.PI * 2);
  ctx.fill();

  const bob = f.state === 'idle' ? Math.sin(t * 0.08 + (f === window.__p2 ? 2 : 0)) * 2 : 0;
  const walkSwing = f.state === 'walk' ? Math.sin(f.walkPhase) * 14 : 0;
  const crouch = f.state === 'block' ? 12 : 0;

  // Legs.
  ctx.fillStyle = d.pants;
  ctx.strokeStyle = '#1c1030';
  ctx.lineWidth = 3;
  if (f.state === 'jump') {
    rr(ctx, -24, -52 + bob, 18, 52, 7); ctx.fill(); ctx.stroke();
    rr(ctx, 8, -46 + bob, 18, 46, 7); ctx.fill(); ctx.stroke();
  } else if (f.state === 'attack' && f.attack === 'heavy') {
    // Extended kick.
    rr(ctx, -22, -58 + crouch, 20, 58, 8); ctx.fill(); ctx.stroke();
    ctx.save();
    ctx.translate(6, -72 + crouch);
    ctx.rotate(-0.12);
    rr(ctx, 0, -9, 74, 18, 9); ctx.fill(); ctx.stroke();
    ctx.restore();
  } else {
    rr(ctx, -24 + walkSwing * 0.4, -58 + crouch + bob, 18, 58, 7); ctx.fill(); ctx.stroke();
    rr(ctx, 6 - walkSwing * 0.4, -58 + crouch + bob, 18, 58, 7); ctx.fill(); ctx.stroke();
  }

  // Torso.
  ctx.fillStyle = d.body;
  rr(ctx, -26, -118 + crouch + bob, 52, 66, 12); ctx.fill(); ctx.stroke();
  ctx.fillStyle = d.dark;
  ctx.fillRect(-26, -66 + crouch + bob, 52, 10); // belt
  ctx.fillStyle = d.light;
  ctx.fillRect(-6, -66 + crouch + bob, 12, 10); // belt buckle

  // Back arm.
  ctx.fillStyle = d.body;
  ctx.strokeStyle = '#1c1030';
  if (f.state === 'attack' && f.attack === 'light') {
    // Extended punch.
    rr(ctx, 14, -108 + bob, 66, 16, 8); ctx.fill(); ctx.stroke();
    ctx.fillStyle = d.skin;
    ctx.beginPath(); ctx.arc(84, -100 + bob, 11, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
  } else if (f.state === 'block' || f.state === 'blockstun') {
    // Guard up.
    rr(ctx, 8, -122 + crouch, 16, 46, 8); ctx.fill(); ctx.stroke();
    rr(ctx, 16, -112 + crouch, 16, 40, 8); ctx.fill(); ctx.stroke();
  } else {
    const sw = f.state === 'walk' ? walkSwing * 0.5 : 0;
    rr(ctx, 16, -112 + bob + sw * 0.3, 16, 44, 8); ctx.fill(); ctx.stroke();
  }

  // Front arm (skin fist visible in idle).
  if (!(f.state === 'attack' && f.attack === 'light')) {
    ctx.fillStyle = d.skin;
    ctx.beginPath(); ctx.arc(26, -72 + bob, 9, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
  }

  // Head.
  ctx.fillStyle = d.skin;
  ctx.beginPath(); ctx.arc(4, -136 + bob, 20, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
  // Eyes (angry, forward).
  ctx.fillStyle = '#1c1030';
  ctx.fillRect(10, -142 + bob, 7, 4);
  // Hair / crest: BARA gets a flame crest, TIRTA a headband with a flowing tail.
  if (d.id === 'bara') {
    ctx.fillStyle = '#ffb347';
    ctx.beginPath();
    ctx.moveTo(-14, -146 + bob);
    ctx.quadraticCurveTo(-6, -176 + bob, 4, -158 + bob);
    ctx.quadraticCurveTo(14, -176 + bob, 18, -148 + bob);
    ctx.quadraticCurveTo(8, -156 + bob, -2, -152 + bob);
    ctx.closePath(); ctx.fill(); ctx.stroke();
  } else {
    ctx.fillStyle = d.light;
    ctx.fillRect(-16, -152 + bob, 42, 7);
    const wave = Math.sin(t * 0.15) * 6;
    ctx.beginPath();
    ctx.moveTo(-14, -149 + bob);
    ctx.quadraticCurveTo(-34, -146 + bob + wave, -48, -138 + bob + wave * 1.4);
    ctx.quadraticCurveTo(-32, -140 + bob, -14, -142 + bob);
    ctx.closePath(); ctx.fill();
  }

  // Hit flash overlay.
  if (f.flash > 0) {
    ctx.globalAlpha = Math.min(0.85, f.flash / 6);
    ctx.fillStyle = '#ffffff';
    rr(ctx, -28, -158 + bob, 64, 160, 14); ctx.fill();
    ctx.globalAlpha = 1;
  }
  ctx.restore();
}

function drawParticles(ctx, parts) {
  for (const p of parts) {
    ctx.globalAlpha = Math.max(0, p.life / p.max);
    if (p.kind === 'spark') {
      ctx.strokeStyle = p.color;
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(p.x - p.vx * 2, p.y - p.vy * 2);
      ctx.lineTo(p.x, p.y);
      ctx.stroke();
      ctx.fillStyle = '#fff7cc';
      ctx.beginPath(); ctx.arc(p.x, p.y, 3, 0, Math.PI * 2); ctx.fill();
    } else if (p.kind === 'ember') {
      ctx.fillStyle = p.color;
      ctx.beginPath(); ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2); ctx.fill();
    } else if (p.kind === 'dust') {
      ctx.fillStyle = 'rgba(190,160,120,0.7)';
      ctx.beginPath(); ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2); ctx.fill();
    } else if (p.kind === 'text') {
      ctx.font = 'bold 26px "Trebuchet MS", sans-serif';
      ctx.textAlign = 'center';
      ctx.fillStyle = p.color;
      ctx.fillText(p.text, p.x, p.y);
    }
    ctx.globalAlpha = 1;
  }
}

function healthBar(ctx, x, y, w, h, frac, chipFrac, flip, color) {
  ctx.fillStyle = 'rgba(0,0,0,0.55)';
  rr(ctx, x - 3, y - 3, w + 6, h + 6, 6); ctx.fill();
  ctx.fillStyle = '#2a1430';
  rr(ctx, x, y, w, h, 4); ctx.fill();
  // Chip (recent damage, white, trailing).
  const chipW = Math.max(0, chipFrac * w);
  const hpW = Math.max(0, frac * w);
  ctx.fillStyle = '#ffffff';
  if (flip) { rr(ctx, x + w - chipW, y, chipW, h, 4); ctx.fill(); }
  else { rr(ctx, x, y, chipW, h, 4); ctx.fill(); }
  // Live HP.
  const grad = ctx.createLinearGradient(x, y, x + w, y);
  grad.addColorStop(0, color);
  grad.addColorStop(1, '#ffe27a');
  ctx.fillStyle = grad;
  if (flip) { rr(ctx, x + w - hpW, y, hpW, h, 4); ctx.fill(); }
  else { rr(ctx, x, y, hpW, h, 4); ctx.fill(); }
}

function drawHUD(ctx, g) {
  const p1 = g.p1, p2 = g.p2;
  // Names.
  ctx.textAlign = 'left';
  ctx.font = 'bold 26px "Trebuchet MS", sans-serif';
  ctx.fillStyle = '#fff';
  ctx.fillText(p1.def.name, 40, 44);
  ctx.textAlign = 'right';
  ctx.fillText(p2.def.name, 1240, 44);
  ctx.textAlign = 'left';
  ctx.font = 'bold 15px "Trebuchet MS", sans-serif';
  ctx.fillStyle = '#ffd682';
  ctx.fillText(p1.def.title.toUpperCase(), 40, 66);
  ctx.textAlign = 'right';
  ctx.fillText(p2.def.title.toUpperCase(), 1240, 66);

  // Health bars.
  healthBar(ctx, 40, 76, 480, 26, p1.hp / p1.maxHp, p1.chip / p1.maxHp, false, '#ff5a3c');
  healthBar(ctx, 760, 76, 480, 26, p2.hp / p2.maxHp, p2.chip / p2.maxHp, true, '#2fa8ff');

  // Round pips.
  for (let i = 0; i < ROUNDS_TO_WIN; i++) {
    ctx.fillStyle = i < p1.roundsWon ? '#ffd682' : 'rgba(255,255,255,0.25)';
    ctx.beginPath(); ctx.arc(56 + i * 26, 120, 8, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = i < p2.roundsWon ? '#ffd682' : 'rgba(255,255,255,0.25)';
    ctx.beginPath(); ctx.arc(1224 - i * 26, 120, 8, 0, Math.PI * 2); ctx.fill();
  }

  // Timer.
  ctx.fillStyle = '#1c1030';
  ctx.beginPath(); ctx.arc(640, 66, 40, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = '#ffd682';
  ctx.lineWidth = 4;
  ctx.beginPath(); ctx.arc(640, 66, 40, 0, Math.PI * 2); ctx.stroke();
  ctx.fillStyle = '#fff';
  ctx.font = 'bold 34px "Trebuchet MS", sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText(String(Math.max(0, Math.ceil(g.timer))), 640, 78);

  // Controls reminder during the fight.
  ctx.font = '15px "Trebuchet MS", sans-serif';
  ctx.fillStyle = 'rgba(255,255,255,0.6)';
  ctx.textAlign = 'left';
  ctx.fillText('P1: A/D move · W jump · S block · F jab · G kick', 40, 700);
  ctx.textAlign = 'right';
  ctx.fillText('P2: ←/→ move · ↑ jump · ↓ block · K jab · L kick', 1240, 700);
}

function drawBanner(ctx, text, sub, scale, color) {
  ctx.save();
  ctx.translate(640, 300);
  ctx.scale(scale, scale);
  ctx.textAlign = 'center';
  ctx.font = 'bold 92px "Trebuchet MS", sans-serif';
  ctx.lineWidth = 12;
  ctx.strokeStyle = '#1c1030';
  ctx.strokeText(text, 0, 0);
  ctx.fillStyle = color || '#ffd682';
  ctx.fillText(text, 0, 0);
  if (sub) {
    ctx.font = 'bold 30px "Trebuchet MS", sans-serif';
    ctx.lineWidth = 8;
    ctx.strokeText(sub, 0, 52);
    ctx.fillStyle = '#ffffff';
    ctx.fillText(sub, 0, 52);
  }
  ctx.restore();
}

function drawMenu(ctx, g, t) {
  ctx.fillStyle = 'rgba(20,8,32,0.55)';
  ctx.fillRect(0, 0, GAME_W, GAME_H);
  ctx.textAlign = 'center';
  ctx.fillStyle = '#ffd682';
  ctx.font = 'bold 96px "Trebuchet MS", sans-serif';
  ctx.lineWidth = 10;
  ctx.strokeStyle = '#1c1030';
  ctx.strokeText('SENJA CLASH', 640, 190);
  ctx.fillText('SENJA CLASH', 640, 190);
  ctx.fillStyle = '#fff';
  ctx.font = 'bold 28px "Trebuchet MS", sans-serif';
  ctx.fillText('A TWO-PLAYER SUNSET DUEL', 640, 238);

  // Fighter cards.
  for (const [i, f] of [[0, g.p1], [1, g.p2]]) {
    const cx = 400 + i * 480;
    ctx.fillStyle = 'rgba(0,0,0,0.5)';
    rr(ctx, cx - 190, 300, 380, 220, 16); ctx.fill();
    ctx.strokeStyle = f.def.light;
    ctx.lineWidth = 3;
    rr(ctx, cx - 190, 300, 380, 220, 16); ctx.stroke();
    ctx.fillStyle = f.def.body;
    ctx.beginPath(); ctx.arc(cx, 380, 46, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#fff';
    ctx.font = 'bold 40px "Trebuchet MS", sans-serif';
    ctx.fillText(f.def.name, cx, 462);
    ctx.font = '20px "Trebuchet MS", sans-serif';
    ctx.fillStyle = '#ffd682';
    ctx.fillText(f.def.title, cx, 490);
    ctx.fillStyle = 'rgba(255,255,255,0.85)';
    ctx.font = '17px "Trebuchet MS", sans-serif';
    ctx.fillText(f.def.desc, cx, 514);
  }

  // Controls.
  ctx.fillStyle = '#fff';
  ctx.font = 'bold 22px "Trebuchet MS", sans-serif';
  ctx.fillText('PLAYER 1 — A/D move · W jump · S block · F jab · G heavy kick', 640, 570);
  ctx.fillText('PLAYER 2 — ←/→ move · ↑ jump · ↓ block · K jab · L heavy kick', 640, 602);
  ctx.font = '18px "Trebuchet MS", sans-serif';
  ctx.fillStyle = 'rgba(255,255,255,0.75)';
  ctx.fillText('Best of 3 rounds · 60 seconds a round · P pause · M mute', 640, 634);

  const pulse = 0.7 + Math.sin(t * 0.12) * 0.3;
  ctx.globalAlpha = pulse;
  ctx.fillStyle = '#ffd682';
  ctx.font = 'bold 30px "Trebuchet MS", sans-serif';
  ctx.fillText('PRESS ENTER OR CLICK TO FIGHT', 640, 690);
  ctx.globalAlpha = 1;
}

function drawMatchEnd(ctx, g) {
  ctx.fillStyle = 'rgba(20,8,32,0.6)';
  ctx.fillRect(0, 0, GAME_W, GAME_H);
  const w = g.matchWinner;
  ctx.textAlign = 'center';
  ctx.fillStyle = w.def.light;
  ctx.font = 'bold 88px "Trebuchet MS", sans-serif';
  ctx.lineWidth = 10;
  ctx.strokeStyle = '#1c1030';
  ctx.strokeText(w.def.name + ' WINS!', 640, 300);
  ctx.fillText(w.def.name + ' WINS!', 640, 300);
  ctx.fillStyle = '#fff';
  ctx.font = 'bold 30px "Trebuchet MS", sans-serif';
  ctx.fillText('THE DUEL GOES TO ' + w.def.title.toUpperCase(), 640, 352);
  ctx.font = '24px "Trebuchet MS", sans-serif';
  ctx.fillStyle = '#ffd682';
  ctx.fillText('Rounds  ' + g.p1.roundsWon + '  —  ' + g.p2.roundsWon, 640, 400);
  ctx.fillStyle = '#fff';
  ctx.font = 'bold 26px "Trebuchet MS", sans-serif';
  ctx.fillText('Press R for a rematch  ·  Enter for the menu', 640, 470);
}
