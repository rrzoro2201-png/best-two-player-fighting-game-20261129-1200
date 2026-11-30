'use strict';
// Senja Clash — the Fighter: position, physics and the state machine.
// States: idle, walk, jump, block, attack, hit, blockstun, ko, win.
// An attack runs startup -> active (hitbox live) -> recovery, then back to idle.

class Fighter {
  constructor(def, x, facing) {
    this.def = def;
    this.x = x;
    this.y = GROUND_Y;
    this.vx = 0;
    this.vy = 0;
    this.facing = facing; // 1 = faces right, -1 = faces left
    this.hp = def.hp;
    this.maxHp = def.hp;
    this.chip = def.hp; // trailing white bar behind the live HP
    this.lastHitstun = 13;
    this.state = 'idle';
    this.stateT = 0;
    this.attack = null; // 'light' | 'heavy'
    this.attackT = 0;
    this.attackHit = false;
    this.roundsWon = 0;
    this.onGround = true;
    this.flash = 0; // white hit-flash frames left
    this.walkPhase = 0;
    this.ko = false;
    this.winPose = false;
  }

  reset(x, facing) {
    this.x = x;
    this.y = GROUND_Y;
    this.vx = 0;
    this.vy = 0;
    this.facing = facing;
    this.hp = this.maxHp;
    this.chip = this.maxHp;
    this.lastHitstun = 13;
    this.state = 'idle';
    this.stateT = 0;
    this.attack = null;
    this.attackT = 0;
    this.attackHit = false;
    this.onGround = true;
    this.flash = 0;
    this.ko = false;
    this.winPose = false;
  }

  get busy() {
    return this.state === 'attack' || this.state === 'hit' || this.state === 'blockstun' || this.state === 'ko' || this.state === 'win';
  }

  get blocking() {
    return this.state === 'block';
  }

  startAttack(kind) {
    if (this.busy || !this.onGround) return false;
    this.attack = kind;
    this.attackT = 0;
    this.attackHit = false;
    this.state = 'attack';
    this.stateT = 0;
    this.vx = 0;
    return true;
  }

  takeHit(atk, kind, fromX) {
    if (this.ko) return false;
    const blocked = this.blocking && ((fromX < this.x && this.facing === -1) || (fromX > this.x && this.facing === 1) || this.blocking);
    if (blocked) {
      this.hp = Math.max(0, this.hp - 1); // chip damage
      this.state = 'blockstun';
      this.stateT = 0;
      this.attack = null;
      this.vx = (this.x < fromX ? -1 : 1) * 1.2;
      this.flash = 3;
      sfx('block');
      return 'blocked';
    }
    const dmg = kind === 'heavy' ? this.def.heavyDmg : atk.dmg;
    this.hp = Math.max(0, this.hp - dmg);
    this.lastHitstun = atk.hitstun;
    this.state = 'hit';
    this.stateT = 0;
    this.attack = null;
    this.vx = (this.x < fromX ? -1 : 1) * atk.knock;
    this.flash = 6;
    sfx(atk.sound);
    return this.hp <= 0 ? 'ko' : 'hit';
  }

  // inp: {left, right, jump, block, light, heavy} as booleans/edges for this frame.
  // foe: the other fighter, used for facing and separation.
  update(inp, foe) {
    if (this.flash > 0) this.flash--;
    this.stateT++;

    if (this.state === 'ko' || this.state === 'win') {
      this.vx *= 0.8;
      this.x += this.vx;
      this.clampStage();
      return;
    }

    // Always face the foe while free to act.
    if (!this.busy) this.facing = foe.x >= this.x ? 1 : -1;

    if (this.state === 'hit' || this.state === 'blockstun') {
      const stun = this.state === 'hit' ? (this.lastHitstun || 13) : 8;
      this.x += this.vx;
      this.vx *= 0.86;
      if (this.stateT >= stun) { this.state = 'idle'; this.stateT = 0; this.vx = 0; }
      this.applyGravity();
      this.clampStage();
      return;
    }

    if (this.state === 'attack') {
      const atk = ATTACKS[this.attack];
      this.attackT++;
      const total = atk.startup + atk.active + atk.recovery;
      // Small forward lunge at the start of a heavy kick.
      if (this.attack === 'heavy' && this.attackT === atk.startup) this.vx = this.facing * 2.2;
      this.x += this.vx;
      this.vx *= 0.8;
      if (this.attackT >= total) {
        this.state = 'idle';
        this.stateT = 0;
        this.attack = null;
        this.vx = 0;
      }
      this.applyGravity();
      this.clampStage();
      return;
    }

    // Free states: idle / walk / jump / block.
    if (!this.onGround) {
      this.state = 'jump';
      if (inp.left) this.vx = -this.def.speed;
      else if (inp.right) this.vx = this.def.speed;
      else this.vx *= 0.9;
    } else if (inp.block) {
      if (this.state !== 'block') { this.state = 'block'; this.stateT = 0; }
      this.vx = 0;
    } else if (inp.left || inp.right) {
      this.state = 'walk';
      this.walkPhase += 0.35;
      this.vx = (inp.right ? 1 : -1) * this.def.speed;
    } else {
      this.state = 'idle';
      this.vx = 0;
    }

    if (this.onGround && inp.jump) {
      this.vy = this.def.jumpVel;
      this.onGround = false;
      this.state = 'jump';
      this.stateT = 0;
      sfx('jump');
    }

    if (this.onGround && !this.busy) {
      if (inp.light) this.startAttack('light');
      else if (inp.heavy) this.startAttack('heavy');
    }

    this.x += this.vx;
    this.applyGravity();
    this.clampStage();
  }

  applyGravity() {
    this.vy += GRAVITY;
    this.y += this.vy;
    if (this.y >= GROUND_Y) {
      if (!this.onGround && this.vy > 10) sfx('land');
      this.y = GROUND_Y;
      this.vy = 0;
      this.onGround = true;
    } else {
      this.onGround = false;
    }
  }

  clampStage() {
    if (this.x < STAGE_LEFT) this.x = STAGE_LEFT;
    if (this.x > STAGE_RIGHT) this.x = STAGE_RIGHT;
  }

  // Hurtbox: the body the opponent's hitbox must touch.
  hurtbox() {
    return { x: this.x - 30, y: this.y - 148, w: 60, h: 148 };
  }

  // Live hitbox while the current attack is in its active frames, else null.
  hitbox() {
    if (this.state !== 'attack' || !this.attack) return null;
    const atk = ATTACKS[this.attack];
    if (this.attackT < atk.startup || this.attackT >= atk.startup + atk.active) return null;
    const reach = this.attack === 'heavy' ? atk.range : atk.range;
    const front = this.x + this.facing * 30;
    return {
      x: this.facing === 1 ? front : front - reach,
      y: this.y - (this.attack === 'heavy' ? 108 : 128),
      w: reach,
      h: this.attack === 'heavy' ? 62 : 46,
    };
  }
}
