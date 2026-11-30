// Ember Clash — the fighter. One clear job: one fighter's body, physics,
// moves, hitboxes and hurt state. Two instances fight; nothing here knows
// about rounds, the HUD or the other fighter's input.
import { FLOOR_Y, GRAVITY, MAX_HEALTH, MAX_METER, MOVES, VIEW_W } from './config.js';

let projectileId = 0;

export class Projectile {
  constructor(owner, x, y, dir, color) {
    this.id = ++projectileId;
    this.owner = owner;
    this.x = x; this.y = y;
    this.vx = dir * 7.5;
    this.r = 16;
    this.color = color;
    this.damage = MOVES.fireball.damage;
    this.dead = false;
  }

  update() {
    this.x += this.vx;
    if (this.x < -40 || this.x > VIEW_W + 40) this.dead = true;
  }

  draw(ctx) {
    const g = ctx.createRadialGradient(this.x, this.y, 2, this.x, this.y, this.r + 10);
    g.addColorStop(0, '#ffffff');
    g.addColorStop(0.35, this.color);
    g.addColorStop(1, 'rgba(255, 90, 31, 0)');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(this.x, this.y, this.r + 10, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#fff3d6';
    ctx.beginPath();
    ctx.arc(this.x, this.y, this.r * 0.55, 0, Math.PI * 2);
    ctx.fill();
  }
}

const STATE = {
  IDLE: 'idle', WALK: 'walk', JUMP: 'jump', CROUCH: 'crouch',
  ATTACK: 'attack', HIT: 'hit', BLOCK: 'block', DOWN: 'down', WIN: 'win',
};

export class Fighter {
  constructor(def, side, x) {
    this.def = def;
    this.side = side; // 'p1' | 'p2'
    this.x = x;
    this.y = FLOOR_Y;
    this.vx = 0;
    this.vy = 0;
    this.facing = side === 'p1' ? 1 : -1;
    this.health = MAX_HEALTH;
    this.displayHealth = MAX_HEALTH; // chip bar drains behind the real bar
    this.meter = 30;
    this.state = STATE.IDLE;
    this.stateFrame = 0;
    this.attack = null;
    this.attackFrame = 0;
    this.attackHasHit = false;
    this.onGround = true;
    this.blocking = false;
    this.walkPhase = 0;
    this.roundsWon = 0;
    this.koFlash = 0;
    this.invuln = 0;
    this.frame = 0;
    this.dashTime = 0;
    this.dashDir = 1;
    this.lastTapDir = 0;
    this.lastTapTime = -100;
  }

  get width() { return this.def.width; }
  get height() { return this.state === STATE.CROUCH || this.state === STATE.DOWN ? this.def.crouchHeight : this.def.height; }

  // Hurtbox: the body rectangle the opponent's attacks test against.
  hurtbox() {
    const h = this.height;
    return { x: this.x - this.width / 2, y: this.y - h, w: this.width, h };
  }

  // Attack reach rectangle while a move is in its active frames.
  attackBox() {
    if (this.state !== STATE.ATTACK || !this.attack) return null;
    const m = MOVES[this.attack];
    const elapsed = this.attackFrame;
    if (elapsed < m.startup || elapsed >= m.startup + m.active) return null;
    const reach = m.range;
    const yTop = this.attack === 'sweep' ? this.y - 46 : this.y - this.height + 26;
    const yBot = this.attack === 'sweep' ? this.y : this.y - this.height + 96;
    return {
      x: this.facing === 1 ? this.x + this.width / 2 - 6 : this.x - this.width / 2 - reach + 6,
      y: yTop, w: reach, h: yBot - yTop, move: this.attack,
    };
  }

  isAttacking() { return this.state === STATE.ATTACK; }
  isDown() { return this.state === STATE.DOWN; }
  isBlocking() { return this.blocking && (this.state === STATE.IDLE || this.state === STATE.WALK || this.state === STATE.CROUCH || this.state === STATE.BLOCK); }
  canAct() { return this.state === STATE.IDLE || this.state === STATE.WALK || this.state === STATE.CROUCH || this.state === STATE.JUMP; }

  startAttack(name) {
    if (!this.canAct()) return false;
    if (name === 'fireball') {
      if (this.meter < MOVES.fireball.cost) return false;
      this.meter -= MOVES.fireball.cost;
    }
    this.attack = name;
    this.attackFrame = 0;
    this.attackHasHit = false;
    this.state = STATE.ATTACK;
    this.stateFrame = 0;
    this.vx = 0;
    return true;
  }

  // Apply a hit. Returns 'hit' | 'blocked' | 'ko'.
  takeHit(move, attacker) {
    if (this.invuln > 0) return null;
    const m = MOVES[move];
    // Standing block stops mid attacks; only a crouch block stops a low sweep.
    const crouchBlockLow = this.isBlocking() && this.state === STATE.CROUCH;
    const actuallyBlocked = this.isBlocking() && (m.height === 'mid' || (m.height === 'low' && crouchBlockLow));
    if (actuallyBlocked) {
      this.health = Math.max(1, this.health - m.chip);
      this.meter = Math.min(MAX_METER, this.meter + 6);
      this.state = STATE.BLOCK;
      this.stateFrame = 0;
      this.vx = this.facing * -m.knockback * 0.7;
      return 'blocked';
    }
    this.health = Math.max(0, this.health - m.damage);
    this.meter = Math.min(MAX_METER, this.meter + 8);
    attacker.meter = Math.min(MAX_METER, attacker.meter + 12);
    if (this.health <= 0) {
      this.state = STATE.DOWN;
      this.stateFrame = 0;
      this.vy = m.launcher ? -11 : -7;
      this.vx = this.facing * -m.knockback;
      this.onGround = false;
      return 'ko';
    }
    this.state = STATE.HIT;
    this.stateFrame = 0;
    this.vx = this.facing * -m.knockback;
    if (m.launcher) { this.vy = -9; this.onGround = false; }
    return 'hit';
  }

  // One simulation step from a per-player input snapshot.
  step(input, foe) {
    this.frame++;
    this.stateFrame++;
    this.attackFrame++;
    if (this.invuln > 0) this.invuln--;
    // Chip bar lags behind real health.
    if (this.displayHealth > this.health) this.displayHealth = Math.max(this.health, this.displayHealth - 0.35);

    const toward = foe.x > this.x ? 1 : -1;
    this.facing = toward;

    switch (this.state) {
      case STATE.HIT:
        if (this.stateFrame > 13) { this.state = STATE.IDLE; this.stateFrame = 0; }
        break;
      case STATE.BLOCK:
        if (this.stateFrame > 10) { this.state = STATE.IDLE; this.stateFrame = 0; }
        break;
      case STATE.ATTACK: {
        const m = MOVES[this.attack];
        const total = m.startup + m.active + m.recovery;
        if (this.attack === 'fireball' && this.attackFrame === m.startup && !this.attackHasHit) {
          this.attackHasHit = true;
          this.spawnedFireball = true;
        }
        if (this.attackFrame >= total) {
          this.attack = null;
          this.state = STATE.IDLE;
          this.stateFrame = 0;
        }
        break;
      }
      case STATE.DOWN:
        // A downed fighter stays down until the round resets them.
        break;
      case STATE.WIN:
        break;
      default: {
        // Idle / walk / crouch / jump: read movement.
        this.blocking = false;
        const backHeld = (toward === 1 && input.left) || (toward === -1 && input.right);
        if (input.block || backHeld) this.blocking = true;
        if (input.punch) { this.startAttack(input.block ? 'sweep' : 'punch'); break; }
        if (input.kick) { this.startAttack('kick'); break; }
        if (input.special) { this.startAttack('fireball'); break; }
        if (this.onGround && input.jump) {
          this.vy = this.def.jump;
          this.onGround = false;
          this.state = STATE.JUMP;
          this.stateFrame = 0;
          break;
        }
        if (this.onGround) {
          // Double-tap toward your foe to dash: a fast 12-frame burst.
          if (input.tapRight || input.tapLeft) {
            const dir = input.tapRight ? 1 : -1;
            if (this.lastTapDir === dir && this.frame - this.lastTapTime < 18) {
              this.dashTime = 12;
              this.dashDir = dir;
            }
            this.lastTapDir = dir;
            this.lastTapTime = this.frame;
          }
          if (this.dashTime > 0) {
            this.dashTime--;
            this.vx = this.dashDir * 9.5;
            this.state = STATE.WALK;
            this.walkPhase += 0.6;
          } else if (input.block && !input.left && !input.right) {
            this.state = STATE.CROUCH;
            this.vx = 0;
          } else if (input.left || input.right) {
            const dir = input.left ? -1 : 1;
            this.vx = dir * this.def.speed;
            this.state = STATE.WALK;
            this.walkPhase += 0.32;
          } else {
            this.vx = 0;
            this.state = STATE.IDLE;
          }
        } else {
          // Air drift.
          if (input.left) this.vx = Math.max(this.vx - 0.25, -this.def.speed);
          if (input.right) this.vx = Math.min(this.vx + 0.25, this.def.speed);
          if (input.punch) { this.startAttack('punch'); break; }
          if (input.kick) { this.startAttack('kick'); break; }
        }
        break;
      }
    }

    // Physics.
    this.vy += GRAVITY;
    this.x += this.vx;
    this.y += this.vy;
    if (this.y >= FLOOR_Y) {
      this.y = FLOOR_Y;
      this.vy = 0;
      if (!this.onGround && this.state === STATE.JUMP) { this.state = STATE.IDLE; this.stateFrame = 0; }
      this.onGround = true;
    }
    // Friction on the ground when not walking.
    if (this.onGround && this.state !== STATE.WALK) this.vx *= 0.6;
    // Keep inside the stage.
    const half = this.width / 2 + 8;
    if (this.x < half) { this.x = half; this.vx = Math.max(0, this.vx); }
    if (this.x > VIEW_W - half) { this.x = VIEW_W - half; this.vx = Math.min(0, this.vx); }
  }

  reset(x) {
    this.x = x;
    this.y = FLOOR_Y;
    this.vx = 0; this.vy = 0;
    this.health = MAX_HEALTH;
    this.displayHealth = MAX_HEALTH;
    this.meter = 30;
    this.state = STATE.IDLE;
    this.stateFrame = 0;
    this.attack = null;
    this.onGround = true;
    this.blocking = false;
    this.invuln = 0;
  }

  winPose() {
    this.state = STATE.WIN;
    this.stateFrame = 0;
  }
}
