'use strict';
// Senja Clash — game loop, rounds, combat resolution, simple AI and demo presets.
// Screens: menu, intro (ROUND n / FIGHT!), fight, roundEnd, matchEnd, paused.
// Demo presets (?demo=fight|ko|end, ?auto=1) jump to real game states so the
// maker can screenshot them; they change no rules, only the starting state.

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');

const game = {
  screen: 'menu',
  p1: new Fighter(FIGHTERS.bara, 420, 1),
  p2: new Fighter(FIGHTERS.tirta, 860, -1),
  round: 1,
  timer: ROUND_TIME,
  banner: null, // { text, sub, t, dur, color }
  bannerT: 0,
  hitStop: 0,
  shake: 0,
  time: 0,
  parts: [],
  roundEndT: 0,
  roundWinner: null,
  matchWinner: null,
  aiBoth: false,
  ai1: null,
  ai2: null,
  pausedFrom: 'fight',
};
window.__p2 = game.p2;

function spawnSparks(x, y, color, n) {
  for (let i = 0; i < (n || 10); i++) {
    const a = Math.random() * Math.PI * 2;
    const sp = 3 + Math.random() * 7;
    game.parts.push({
      kind: 'spark', x: x, y: y,
      vx: Math.cos(a) * sp, vy: Math.sin(a) * sp - 2,
      color: color || '#ffd23e', life: 14 + Math.random() * 8, max: 22,
    });
  }
}

function spawnDust(x, y) {
  for (let i = 0; i < 6; i++) {
    game.parts.push({
      kind: 'dust', x: x + (Math.random() * 40 - 20), y: y - 2,
      vx: Math.random() * 2 - 1, vy: -Math.random() * 1.5,
      size: 3 + Math.random() * 4, life: 18, max: 18,
    });
  }
}

function addDamageText(x, y, text, color) {
  game.parts.push({ kind: 'text', x: x, y: y, vx: 0, vy: -1.4, text: text, color: color || '#ffffff', life: 40, max: 40 });
}

function showBanner(text, sub, dur, color) {
  game.banner = { text: text, sub: sub || '', dur: dur || 60, color: color || '#ffd682' };
  game.bannerT = 0;
}

function startMatch() {
  game.p1.roundsWon = 0;
  game.p2.roundsWon = 0;
  game.round = 1;
  game.matchWinner = null;
  game.parts = [];
  game.ai1 = freshAI();
  game.ai2 = freshAI();
  startRound();
}

function startRound() {
  game.p1.reset(420, 1);
  game.p2.reset(860, -1);
  game.timer = ROUND_TIME;
  game.screen = 'intro';
  game.bannerT = 0;
  showBanner('ROUND ' + game.round, '', 46);
}

function endRound(winner, reason) {
  game.roundWinner = winner;
  game.screen = 'roundEnd';
  game.roundEndT = 120;
  if (reason === 'time') {
    showBanner('TIME UP', winner ? winner.def.name + ' TAKES THE ROUND' : 'DRAW — NO POINT', 90, '#ffffff');
    sfx('bell');
  } else {
    showBanner('K.O.!', winner.def.name + ' TAKES ROUND ' + game.round, 90, '#ff5a3c');
    sfx('ko');
    game.hitStop = 26;
    game.shake = 12;
  }
  if (winner) {
    winner.roundsWon++;
    winner.state = 'win';
    winner.winPose = true;
    winner.vx = 0;
  }
  const loser = winner === game.p1 ? game.p2 : game.p1;
  if (reason !== 'time') {
    loser.state = 'ko';
    loser.ko = true;
    loser.vx = 0;
  }
}

function endMatch() {
  game.matchWinner = game.p1.roundsWon > game.p2.roundsWon ? game.p1 : game.p2;
  game.screen = 'matchEnd';
  sfx('win');
}

function freshAI() {
  return { t: 0, move: 0, block: false, light: false, heavy: false, jump: false };
}

// Simple demo AI: approach, strike in range, block sometimes, jump sometimes.
function aiInput(ai, me, foe) {
  const out = { left: false, right: false, jump: false, block: false, light: false, heavy: false };
  if (ai.t > 0) {
    ai.t--;
    const dir = foe.x >= me.x ? 1 : -1;
    if (ai.move === 1) { if (dir > 0) out.right = true; else out.left = true; }
    if (ai.move === -1) { if (dir > 0) out.left = true; else out.right = true; }
    if (ai.block) out.block = true;
    if (ai.light) { out.light = true; ai.light = false; }
    if (ai.heavy) { out.heavy = true; ai.heavy = false; }
    if (ai.jump) { out.jump = true; ai.jump = false; }
    return out;
  }
  // New decision.
  const dist = Math.abs(foe.x - me.x);
  const r = Math.random();
  ai.move = 0; ai.block = false; ai.jump = false;
  if (foe.state === 'attack' && dist < 170 && r < 0.35) {
    ai.block = true;
    ai.t = 12 + Math.floor(Math.random() * 10);
  } else if (dist < 105) {
    if (r < 0.55) { ai.light = true; ai.t = 14; }
    else if (r < 0.78) { ai.heavy = true; ai.t = 26; }
    else if (r < 0.88) { ai.jump = true; ai.t = 16; }
    else { ai.block = true; ai.t = 12; }
  } else if (dist > 420 && r < 0.2) {
    ai.jump = true;
    ai.move = 1;
    ai.t = 18;
  } else {
    ai.move = 1;
    ai.t = 8 + Math.floor(Math.random() * 14);
  }
  return aiInput(ai, me, foe);
}

function humanInput(c) {
  return {
    left: keyDown(c.left), right: keyDown(c.right),
    jump: keyPressed(c.jump), block: keyDown(c.block),
    light: keyPressed(c.light), heavy: keyPressed(c.heavy),
  };
}

function rectsOverlap(a, b) {
  return a.x < b.x + b.w && a.x + a.w > b.x && a.y < b.y + b.h && a.y + a.h > b.y;
}

function resolveHits() {
  const pairs = [[game.p1, game.p2], [game.p2, game.p1]];
  for (const [atk, def] of pairs) {
    const hb = atk.hitbox();
    if (!hb || atk.attackHit) continue;
    if (!rectsOverlap(hb, def.hurtbox())) continue;
    atk.attackHit = true;
    const atkData = ATTACKS[atk.attack];
    const result = def.takeHit(atkData, atk.attack, atk.x);
    def.lastHitstun = atkData.hitstun;
    const cx = atk.facing === 1 ? hb.x + hb.w : hb.x;
    const cy = hb.y + hb.h / 2;
    if (result === 'blocked') {
      spawnSparks(cx, cy, '#9fd8ff', 6);
      game.hitStop = Math.max(game.hitStop, 2);
      game.shake = Math.max(game.shake, 2);
    } else {
      const dmg = atk.attack === 'heavy' ? def.def.heavyDmg : atkData.dmg;
      spawnSparks(cx, cy, '#ffd23e', atk.attack === 'heavy' ? 16 : 10);
      addDamageText(cx, cy - 30, '-' + dmg, atk.attack === 'heavy' ? '#ff9d2e' : '#ffffff');
      game.hitStop = Math.max(game.hitStop, atk.attack === 'heavy' ? 7 : 4);
      game.shake = Math.max(game.shake, atkData.shake);
      if (result === 'ko') {
        spawnSparks(def.x, def.y - 80, '#ff5a3c', 24);
        endRound(atk, 'ko');
        return;
      }
    }
  }
}

function separateFighters() {
  const a = game.p1, b = game.p2;
  if (a.ko || b.ko) return;
  const dx = b.x - a.x;
  const minDist = 64;
  if (Math.abs(dx) < minDist && Math.abs(a.y - b.y) < 120) {
    const push = (minDist - Math.abs(dx)) / 2;
    const s = dx >= 0 ? 1 : -1;
    a.x -= push * s;
    b.x += push * s;
    a.clampStage();
    b.clampStage();
  }
}

function updateParticles() {
  for (const p of game.parts) {
    p.x += p.vx || 0;
    p.y += p.vy || 0;
    if (p.kind === 'spark') { p.vy += 0.35; }
    if (p.kind === 'ember') { p.vy -= 0.12; p.x += Math.sin(game.time * 0.05 + p.life) * 0.3; }
    p.life--;
  }
  game.parts = game.parts.filter(function (p) { return p.life > 0; });
  // Ambient embers rising from the torches.
  if (game.time % 24 === 0) {
    const tx = Math.random() < 0.5 ? 52 : 1228;
    game.parts.push({
      kind: 'ember', x: tx + (Math.random() * 20 - 10), y: GROUND_Y - 110,
      vx: 0, vy: 0, size: 2 + Math.random() * 2.5,
      color: Math.random() < 0.5 ? '#ff9d2e' : '#ffd682', life: 90, max: 90,
    });
  }
}

function update() {
  game.time++;

  if (keyPressed('KeyM')) muted = !muted;

  if (game.screen === 'menu') {
    if (keyPressed('Enter') || keyPressed('Space') || mouse.clicked) {
      sfx('select');
      startMatch();
    }
    updateParticles();
    return;
  }

  if (game.screen === 'matchEnd') {
    if (keyPressed('KeyR')) { sfx('select'); startMatch(); }
    else if (keyPressed('Enter')) { game.screen = 'menu'; }
    updateParticles();
    return;
  }

  if (game.screen === 'paused') {
    if (keyPressed('KeyP') || keyPressed('Enter')) game.screen = game.pausedFrom;
    return;
  }

  if (game.screen === 'intro') {
    game.bannerT++;
    if (game.bannerT === 46) { showBanner('FIGHT!', '', 26, '#ffffff'); sfx('bell'); }
    if (game.bannerT >= 72) { game.screen = 'fight'; game.banner = null; }
    updateParticles();
    return;
  }

  if (game.screen === 'roundEnd') {
    if (game.banner) game.bannerT++;
    game.roundEndT--;
    updateParticles();
    if (game.roundEndT <= 0) {
      if (game.roundWinner && game.roundWinner.roundsWon >= ROUNDS_TO_WIN) endMatch();
      else { game.round++; startRound(); }
    }
    return;
  }

  // Fight.
  if (keyPressed('KeyP')) { game.pausedFrom = 'fight'; game.screen = 'paused'; return; }
  if (game.banner) game.bannerT++;

  game.timer -= 1 / 60;
  if (game.timer <= 0) {
    game.timer = 0;
    if (game.p1.hp === game.p2.hp) {
      endRound(null, 'time');
    } else {
      endRound(game.p1.hp > game.p2.hp ? game.p1 : game.p2, 'time');
    }
    updateParticles();
    return;
  }

  if (game.hitStop > 0) {
    game.hitStop--;
    updateParticles();
    return;
  }

  const in1 = game.aiBoth ? aiInput(game.ai1, game.p1, game.p2) : humanInput(CONTROLS.p1);
  const in2 = game.aiBoth ? aiInput(game.ai2, game.p2, game.p1) : humanInput(CONTROLS.p2);
  game.p1.update(in1, game.p2);
  game.p2.update(in2, game.p1);
  separateFighters();
  resolveHits();

  // Chip damage trails the live HP.
  for (const f of [game.p1, game.p2]) {
    if (f.chip === undefined) f.chip = f.maxHp;
    if (f.chip > f.hp) f.chip = Math.max(f.hp, f.chip - 0.3);
    else f.chip = f.hp;
  }
  if (game.shake > 0) game.shake *= 0.88;
  updateParticles();
}

function render() {
  ctx.save();
  if (game.shake > 0.5) {
    ctx.translate((Math.random() - 0.5) * game.shake, (Math.random() - 0.5) * game.shake);
  }
  drawBackground(ctx, game.time);
  // Fighters, then particles above them. The menu hides the fighters so its
  // cards stay clean; every other screen shows the duel.
  if (game.screen !== 'menu') {
    drawFighter(ctx, game.p1, game.time);
    drawFighter(ctx, game.p2, game.time);
  }
  drawParticles(ctx, game.parts);

  if (game.screen === 'menu') {
    drawMenu(ctx, game, game.time);
  } else {
    drawHUD(ctx, game);
    if (game.banner && game.bannerT < game.banner.dur) {
      const pop = game.bannerT < 8 ? 0.6 + (game.bannerT / 8) * 0.4 : 1;
      drawBanner(ctx, game.banner.text, game.banner.sub, pop, game.banner.color);
    }
    if (game.screen === 'matchEnd') drawMatchEnd(ctx, game);
    if (game.screen === 'paused') {
      ctx.fillStyle = 'rgba(20,8,32,0.6)';
      ctx.fillRect(0, 0, GAME_W, GAME_H);
      ctx.textAlign = 'center';
      ctx.fillStyle = '#fff';
      ctx.font = 'bold 64px "Trebuchet MS", sans-serif';
      ctx.fillText('PAUSED', 640, 350);
      ctx.font = '24px "Trebuchet MS", sans-serif';
      ctx.fillText('Press P to resume', 640, 400);
    }
  }
  ctx.restore();
}

let last = 0;
let acc = 0;
function frame(ts) {
  requestAnimationFrame(frame);
  if (!last) last = ts;
  let dt = ts - last;
  last = ts;
  if (dt > 100) dt = 100;
  acc += dt;
  let steps = 0;
  while (acc >= 1000 / 60 && steps < 4) {
    update();
    endFrameInput();
    acc -= 1000 / 60;
    steps++;
  }
  if (steps === 4) acc = 0;
  render();
}

// Demo presets for screenshots: real game states, entered directly.
(function applyDemo() {
  const q = new URLSearchParams(window.location.search);
  const demo = q.get('demo');
  game.aiBoth = q.get('auto') === '1';
  if (demo === 'fight') {
    game.aiBoth = true;
    startMatch();
    game.screen = 'fight';
    game.banner = null;
    game.p1.hp = 68; game.p1.chip = 68;
    game.p2.hp = 82; game.p2.chip = 82;
    game.timer = 47;
    game.p1.x = 560; game.p2.x = 720;
    game.p1.startAttack('light');
    spawnSparks(640, 500, '#ffd23e', 14);
  } else if (demo === 'ko') {
    game.aiBoth = true;
    startMatch();
    game.round = 2;
    game.p1.roundsWon = 0;
    game.p2.roundsWon = 1;
    game.p1.hp = 0; game.p1.chip = 0;
    game.p1.state = 'ko'; game.p1.ko = true;
    game.p2.hp = 34; game.p2.chip = 34;
    game.p2.state = 'win'; game.p2.winPose = true;
    game.roundWinner = game.p2;
    game.timer = 23;
    game.screen = 'roundEnd';
    game.roundEndT = 400;
    showBanner('K.O.!', 'TIRTA TAKES ROUND 2', 400, '#ff5a3c');
    spawnSparks(500, 520, '#ff5a3c', 18);
  } else if (demo === 'end') {
    game.aiBoth = true;
    startMatch();
    game.p1.roundsWon = 1;
    game.p2.roundsWon = 2;
    game.matchWinner = game.p2;
    game.p1.hp = 12; game.p1.chip = 12;
    game.p2.hp = 45; game.p2.chip = 45;
    game.banner = null;
    game.screen = 'matchEnd';
  } else if (game.aiBoth) {
    startMatch();
  }
})();

requestAnimationFrame(frame);
