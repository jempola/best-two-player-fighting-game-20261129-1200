// Ember Clash — the match. One clear job: run the fight. Rounds, timer,
// collisions, hitstop, KO slow-mo, the HUD, the menus, and the simple AI
// that plays the attract-mode demo behind the title screen.
import { FIGHTERS, FLOOR_Y, MAX_HEALTH, MAX_METER, MOVES, ROUND_TIME, ROUNDS_TO_WIN, VIEW_H, VIEW_W } from './config.js';
import { Fighter, Projectile } from './fighter.js';
import { drawFighter } from './render.js';
import { drawStage } from './stage.js';
import { Effects } from './effects.js';
import { sfx } from './audio.js';

const IDLE_INPUT = { left: false, right: false, tapLeft: false, tapRight: false, jump: false, block: false, punch: false, kick: false, special: false, sweep: false };

export class Match {
  constructor() {
    this.effects = new Effects();
    this.p1 = new Fighter(FIGHTERS.cinder, 'p1', 420);
    this.p2 = new Fighter(FIGHTERS.gale, 'p2', 860);
    this.projectiles = [];
    this.state = 'menu'; // menu | intro | fight | roundEnd | matchEnd
    this.stateFrame = 0;
    this.round = 1;
    this.timer = ROUND_TIME * 60;
    this.timerSeconds = ROUND_TIME;
    this.hitstop = 0;
    this.timescale = 1;
    this.slowmo = 0;
    this.roundWinner = null;
    this.matchWinner = null;
    this.endReason = '';
    this.frozen = false;
    this.ai = { p1: false, p2: false };
    this.aiTimer = 0;
    this.banner = '';
    this.bannerFrame = 0;
  }

  startMatch() {
    this.p1.roundsWon = 0;
    this.p2.roundsWon = 0;
    this.round = 1;
    this.startRound();
  }

  startRound() {
    this.p1.reset(420);
    this.p2.reset(860);
    this.projectiles = [];
    this.timer = ROUND_TIME * 60;
    this.timerSeconds = ROUND_TIME;
    this.hitstop = 0;
    this.slowmo = 0;
    this.timescale = 1;
    this.roundWinner = null;
    this.state = 'intro';
    this.stateFrame = 0;
    this.banner = `ROUND ${this.round}`;
    this.bannerFrame = 0;
    sfx.roundStart();
  }

  endRound(winner, reason) {
    this.roundWinner = winner;
    this.endReason = reason;
    winner.roundsWon++;
    this.state = 'roundEnd';
    this.stateFrame = 0;
    this.banner = reason === 'ko' ? 'K.O.!' : 'TIME UP';
    this.bannerFrame = 0;
    this.slowmo = 55;
    this.timescale = 0.25;
    const loser = winner === this.p1 ? this.p2 : this.p1;
    if (reason === 'ko') {
      this.effects.koBurst(loser.x, loser.y - 90);
      sfx.ko();
    } else {
      sfx.roundWin();
    }
    winner.winPose();
  }

  // ---- AI: a simple readable opponent for the attract-mode demo ----
  // Each fighter keeps its own choice, refreshed every 14 frames: a move
  // (walk toward/away, jump, hold block) plus at most one attack press.
  decideAi(me, foe) {
    const dist = Math.abs(foe.x - me.x);
    const toward = foe.x > me.x ? 1 : -1;
    const choice = { left: false, right: false, jump: false, block: false, attack: null };
    const roll = Math.random();
    if (dist > 300) {
      if (roll < 0.55) { if (toward === 1) choice.right = true; else choice.left = true; }
      else if (roll < 0.7 && me.meter >= MOVES.fireball.cost) choice.attack = 'special';
      else if (roll < 0.78) choice.jump = true;
      else if (toward === 1) choice.right = true; else choice.left = true;
    } else if (dist > 120) {
      if (roll < 0.5) { if (toward === 1) choice.right = true; else choice.left = true; }
      else if (roll < 0.68) choice.attack = 'kick';
      else if (roll < 0.8 && me.meter >= MOVES.fireball.cost) choice.attack = 'special';
      else choice.attack = 'punch';
    } else if (roll < 0.42) choice.attack = 'punch';
    else if (roll < 0.6) choice.attack = 'kick';
    else if (roll < 0.68) { choice.attack = 'sweep'; choice.block = true; }
    else if (roll < 0.76) choice.block = true;
    else if (roll < 0.84) choice.jump = true;
    else if (toward === 1) choice.left = true; else choice.right = true;
    // Sometimes hold block against an incoming attack.
    if (foe.isAttacking() && dist < 200 && Math.random() < 0.4) {
      choice.block = true;
      choice.attack = null;
    }
    return choice;
  }

  aiInput(me, foe) {
    if (!this.aiChoices) this.aiChoices = { p1: null, p2: null };
    if (this.aiTimer % 14 === 0) this.aiChoices[me.side] = this.decideAi(me, foe);
    const c = this.aiChoices[me.side] || {};
    // A sweep is punch while holding block, so the block flag rides along.
    return { ...IDLE_INPUT, left: !!c.left, right: !!c.right, block: !!c.block };
  }

  aiPress(me, foe) {
    // One-frame attack presses, evaluated on decision ticks only.
    if (this.aiTimer % 14 !== 0) return { ...IDLE_INPUT };
    const c = (this.aiChoices && this.aiChoices[me.side]) || {};
    if (!c.attack) return { ...IDLE_INPUT };
    return {
      ...IDLE_INPUT,
      punch: c.attack === 'punch' || c.attack === 'sweep',
      kick: c.attack === 'kick',
      special: c.attack === 'special',
      jump: !!c.jump,
    };
  }

  step(inputP1, inputP2) {
    if (this.frozen) return;
    this.stateFrame++;
    this.bannerFrame++;
    this.aiTimer++;
    this.effects.update();

    if (this.state === 'menu') {
      // Attract mode: the two fighters spar behind the title.
      this.p1.step(this.mergeAi(this.p1, this.p2), this.p2);
      this.p2.step(this.mergeAi(this.p2, this.p1), this.p1);
      this.resolveCombat();
      if (this.p1.health <= 0 || this.p2.health <= 0) {
        this.p1.reset(420);
        this.p2.reset(860);
      }
      return;
    }

    if (this.state === 'intro') {
      if (this.stateFrame === 55) { this.banner = 'FIGHT!'; this.bannerFrame = 0; sfx.roundStart(); }
      if (this.stateFrame > 85) { this.state = 'fight'; this.stateFrame = 0; this.banner = ''; }
      return;
    }

    if (this.state === 'roundEnd') {
      if (this.slowmo > 0) { this.slowmo--; if (this.slowmo === 0) this.timescale = 1; }
      // Let the loser settle on the ground.
      this.p1.step({ ...IDLE_INPUT }, this.p2);
      this.p2.step({ ...IDLE_INPUT }, this.p1);
      if (this.stateFrame > 110) {
        if (this.matchWinner) { this.state = 'matchEnd'; this.stateFrame = 0; }
        else { this.round++; this.startRound(); }
      }
      return;
    }

    if (this.state === 'matchEnd') return;

    // --- fight ---
    if (this.hitstop > 0) { this.hitstop--; return; }
    this.timer--;
    this.timerSeconds = Math.max(0, Math.ceil(this.timer / 60));

    const in1 = this.ai.p1 ? this.mergeAi(this.p1, this.p2) : inputP1;
    const in2 = this.ai.p2 ? this.mergeAi(this.p2, this.p1) : inputP2;
    this.p1.step(in1, this.p2);
    this.p2.step(in2, this.p1);
    this.resolveCombat();
    this.separateBodies();

    if (this.timer <= 0) {
      if (this.p1.health === this.p2.health) {
        // A drawn round replays with no pip awarded.
        this.state = 'roundEnd';
        this.stateFrame = 0;
        this.banner = 'DRAW';
        this.bannerFrame = 0;
        this.roundWinner = null;
        this.endReason = 'draw';
      } else {
        this.endRound(this.p1.health > this.p2.health ? this.p1 : this.p2, 'time');
      }
      if (this.roundWinner && this.roundWinner.roundsWon >= ROUNDS_TO_WIN) this.matchWinner = this.roundWinner;
      return;
    }
    if (this.p1.health <= 0 || this.p2.health <= 0) {
      const winner = this.p1.health > 0 ? this.p1 : this.p2;
      this.endRound(winner, 'ko');
      if (winner.roundsWon >= ROUNDS_TO_WIN) this.matchWinner = winner;
    }
  }

  mergeAi(me, foe) {
    const move = this.aiInput(me, foe);
    const press = this.aiPress(me, foe);
    return { ...move, ...press };
  }

  separateBodies() {
    const a = this.p1, b = this.p2;
    if (a.isDown() || b.isDown()) return;
    const overlap = (a.width / 2 + b.width / 2) - Math.abs(a.x - b.x);
    if (overlap > 0 && Math.abs(a.y - b.y) < 120) {
      const push = overlap / 2;
      const dir = a.x < b.x ? -1 : 1;
      a.x += dir * push;
      b.x -= dir * push;
    }
  }

  resolveCombat() {
    // Spawn fireballs queued by the fighters.
    for (const f of [this.p1, this.p2]) {
      if (f.spawnedFireball) {
        f.spawnedFireball = false;
        const y = f.y - f.height + 62;
        this.projectiles.push(new Projectile(f, f.x + f.facing * 44, y, f.facing, f.def.accent));
        sfx.fireball();
      }
    }
    // Melee hits.
    for (const [att, def] of [[this.p1, this.p2], [this.p2, this.p1]]) {
      const box = att.attackBox();
      if (!box || att.attackHasHit || def.isDown()) continue;
      const hb = def.hurtbox();
      const overlap = box.x < hb.x + hb.w && box.x + box.w > hb.x && box.y < hb.y + hb.h && box.y + box.h > hb.y;
      if (!overlap) continue;
      att.attackHasHit = true;
      const m = MOVES[box.move];
      const result = def.takeHit(box.move, att);
      if (result === 'blocked') {
        this.effects.blockSpark(box.x + (att.facing === 1 ? box.w : 0), box.y + box.h / 2);
        sfx.block();
        this.hitstop = 3;
      } else if (result === 'hit' || result === 'ko') {
        const hx = box.x + (att.facing === 1 ? box.w : 0);
        const hy = box.y + box.h / 2;
        this.effects.hitSpark(hx, hy, m.damage >= 9);
        this.effects.floatText(hx, hy - 44, `-${m.damage}`, '#ffd76a');
        if (box.move === 'punch') sfx.punch();
        else if (box.move === 'kick' || box.move === 'sweep') sfx.kick();
        else sfx.uppercut();
        this.hitstop = m.hitstop;
      }
    }
    // Projectiles.
    for (const pr of this.projectiles) {
      pr.update();
      this.effects.fireTrail(pr.x, pr.y, pr.color);
      const foe = pr.owner === this.p1 ? this.p2 : this.p1;
      if (pr.dead || foe.isDown()) continue;
      const hb = foe.hurtbox();
      const hit = Math.abs(pr.x - (hb.x + hb.w / 2)) < hb.w / 2 + pr.r && pr.y > hb.y && pr.y < hb.y + hb.h;
      if (!hit) continue;
      pr.dead = true;
      const result = foe.takeHit('fireball', pr.owner);
      if (result === 'blocked') {
        this.effects.blockSpark(pr.x, pr.y);
        sfx.block();
      } else if (result) {
        this.effects.hitSpark(pr.x, pr.y, false);
        sfx.fireballHit();
        this.hitstop = MOVES.fireball.hitstop;
      }
    }
    this.projectiles = this.projectiles.filter((p) => !p.dead);
  }

  // ---- deterministic scenes for the entry's screenshots ----
  stageShot(name) {
    this.frozen = false;
    this.ai.p1 = false;
    this.ai.p2 = false;
    if (name === 'menu') {
      this.state = 'menu';
      this.stateFrame = 0;
      this.p1.reset(430);
      this.p2.reset(850);
      this.ai.p1 = true;
      this.ai.p2 = true;
      for (let i = 0; i < 260; i++) this.step(IDLE_INPUT, IDLE_INPUT);
      this.frozen = true;
      return;
    }
    if (name === 'fight') {
      this.startMatch();
      this.state = 'fight';
      this.stateFrame = 0;
      this.banner = '';
      this.p1.reset(560);
      this.p2.reset(660);
      this.p1.health = 62; this.p1.displayHealth = 62;
      this.p2.health = 55; this.p2.displayHealth = 55;
      this.p2.meter = 70;
      this.timer = 42 * 60;
      this.timerSeconds = 42;
      this.p1.startAttack('punch');
      for (let i = 0; i < 8; i++) this.step(IDLE_INPUT, IDLE_INPUT);
      this.frozen = true;
      return;
    }
    if (name === 'special') {
      this.startMatch();
      this.state = 'fight';
      this.stateFrame = 0;
      this.banner = '';
      this.p1.reset(480);
      this.p2.reset(820);
      this.p1.health = 78; this.p1.displayHealth = 78;
      this.p2.health = 84; this.p2.displayHealth = 84;
      this.p1.meter = 37; // 37 - 25 fireball cost = 12 left after the throw
      this.timer = 35 * 60;
      this.timerSeconds = 35;
      this.p1.startAttack('fireball');
      for (let i = 0; i < 26; i++) this.step(IDLE_INPUT, IDLE_INPUT);
      // Gale holds a block as the ember shot closes in.
      this.p2.blocking = true;
      this.p2.state = 'block';
      this.p2.stateFrame = 2;
      this.frozen = true;
      return;
    }
    if (name === 'ko') {
      this.startMatch();
      this.state = 'roundEnd';
      this.stateFrame = 34;
      this.round = 2;
      this.p1.reset(600);
      this.p2.reset(760);
      this.p1.roundsWon = 1;
      this.p2.health = 0;
      this.p2.displayHealth = 0;
      this.p2.state = 'down';
      this.p2.stateFrame = 20;
      this.p2.y = FLOOR_Y;
      this.p2.vy = 0;
      this.p1.winPose();
      this.roundWinner = this.p1;
      this.endReason = 'ko';
      this.banner = 'K.O.!';
      this.bannerFrame = 34;
      this.timer = 18 * 60;
      this.timerSeconds = 18;
      this.effects.hitSpark(760, 520, true);
      for (let i = 0; i < 6; i++) this.effects.update();
      this.frozen = true;
    }
  }

  // ---- drawing ----
  draw(ctx, frame) {
    ctx.save();
    this.effects.applyShake(ctx);
    drawStage(ctx, frame);
    for (const pr of this.projectiles) pr.draw(ctx);
    // Draw the farther fighter first so the near one overlaps correctly.
    const [first, second] = this.p1.x < this.p2.x ? [this.p2, this.p1] : [this.p1, this.p2];
    drawFighter(ctx, first);
    drawFighter(ctx, second);
    this.effects.draw(ctx);
    ctx.restore();

    if (this.state === 'menu') this.drawMenu(ctx);
    else this.drawHud(ctx);
    if (this.banner) this.drawBanner(ctx);
    if (this.state === 'matchEnd') this.drawMatchEnd(ctx);
  }

  drawHud(ctx) {
    // Health bars.
    this.healthBar(ctx, 40, 22, 480, 24, this.p1, false);
    this.healthBar(ctx, 760, 22, 480, 24, this.p2, true);
    // Names + round pips.
    ctx.textAlign = 'left';
    ctx.font = 'bold 22px "Trebuchet MS", sans-serif';
    ctx.fillStyle = '#ffffff';
    ctx.strokeStyle = 'rgba(0,0,0,0.6)';
    ctx.lineWidth = 4;
    ctx.strokeText(this.p1.def.name, 42, 80);
    ctx.fillText(this.p1.def.name, 42, 80);
    ctx.textAlign = 'right';
    ctx.strokeText(this.p2.def.name, 1238, 80);
    ctx.fillText(this.p2.def.name, 1238, 80);
    // Round pips.
    for (let i = 0; i < ROUNDS_TO_WIN; i++) {
      this.pip(ctx, 52 + i * 26, 94, i < this.p1.roundsWon);
      this.pip(ctx, 1228 - i * 26, 94, i < this.p2.roundsWon);
    }
    // Timer.
    ctx.fillStyle = '#1c1c22';
    ctx.beginPath();
    ctx.arc(640, 40, 32, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#ffd76a';
    ctx.lineWidth = 3;
    ctx.stroke();
    ctx.fillStyle = '#ffd76a';
    ctx.font = 'bold 32px "Trebuchet MS", sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(String(this.timerSeconds), 640, 52);
    // Meter bars.
    this.meterBar(ctx, 40, 50, 300, 8, this.p1);
    this.meterBar(ctx, 940, 50, 300, 8, this.p2);
    // Round label.
    ctx.fillStyle = 'rgba(255,255,255,0.85)';
    ctx.font = 'bold 15px "Trebuchet MS", sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(`ROUND ${this.round}`, 640, 100);
    // Controls hint during the fight.
    ctx.fillStyle = 'rgba(255,255,255,0.55)';
    ctx.font = '14px "Trebuchet MS", sans-serif';
    ctx.fillText('P1: A/D move · W jump · S block · F punch · G kick · H fireball  |  P2: ←/→ move · ↑ jump · ↓ block · , punch · . kick · / fireball', 640, 706);
  }

  healthBar(ctx, x, y, w, h, f, flip) {
    ctx.fillStyle = 'rgba(0,0,0,0.55)';
    ctx.fillRect(x - 3, y - 3, w + 6, h + 6);
    ctx.fillStyle = '#3d0d0d';
    ctx.fillRect(x, y, w, h);
    const chipW = (f.displayHealth / MAX_HEALTH) * w;
    const hpW = (f.health / MAX_HEALTH) * w;
    ctx.fillStyle = '#ffffff';
    if (flip) ctx.fillRect(x + w - chipW, y, chipW, h);
    else ctx.fillRect(x, y, chipW, h);
    const grad = ctx.createLinearGradient(x, y, x + w, y);
    grad.addColorStop(0, '#ffb347');
    grad.addColorStop(1, '#37d67a');
    ctx.fillStyle = grad;
    if (flip) ctx.fillRect(x + w - hpW, y, hpW, h);
    else ctx.fillRect(x, y, hpW, h);
    ctx.strokeStyle = 'rgba(255,255,255,0.5)';
    ctx.lineWidth = 1;
    ctx.strokeRect(x, y, w, h);
  }

  meterBar(ctx, x, y, w, h, f) {
    ctx.fillStyle = 'rgba(0,0,0,0.55)';
    ctx.fillRect(x - 2, y - 2, w + 4, h + 4);
    ctx.fillStyle = '#12303a';
    ctx.fillRect(x, y, w, h);
    const mw = (f.meter / MAX_METER) * w;
    const grad = ctx.createLinearGradient(x, y, x + w, y);
    grad.addColorStop(0, '#4fc3d9');
    grad.addColorStop(1, '#b8f1ff');
    ctx.fillStyle = grad;
    ctx.fillRect(x, y, mw, h);
  }

  pip(ctx, x, y, won) {
    ctx.beginPath();
    ctx.arc(x, y, 8, 0, Math.PI * 2);
    ctx.fillStyle = won ? '#ffd76a' : 'rgba(255,255,255,0.25)';
    ctx.fill();
    ctx.strokeStyle = 'rgba(0,0,0,0.6)';
    ctx.lineWidth = 2;
    ctx.stroke();
  }

  drawBanner(ctx) {
    const scale = this.bannerFrame < 10 ? 0.6 + (this.bannerFrame / 10) * 0.5 : 1.1 - Math.min(0.1, (this.bannerFrame - 10) * 0.004);
    const alpha = this.bannerFrame > 90 ? Math.max(0, 1 - (this.bannerFrame - 90) / 20) : 1;
    ctx.save();
    ctx.globalAlpha = alpha;
    ctx.translate(640, 300);
    ctx.scale(scale, scale);
    ctx.textAlign = 'center';
    ctx.font = 'bold 96px "Trebuchet MS", sans-serif';
    ctx.strokeStyle = 'rgba(0,0,0,0.75)';
    ctx.lineWidth = 12;
    ctx.strokeText(this.banner, 0, 0);
    ctx.fillStyle = this.banner === 'K.O.!' ? '#ff5a1f' : '#ffd76a';
    ctx.fillText(this.banner, 0, 0);
    ctx.restore();
  }

  drawMenu(ctx) {
    ctx.fillStyle = 'rgba(20, 8, 40, 0.55)';
    ctx.fillRect(0, 0, VIEW_W, VIEW_H);
    ctx.textAlign = 'center';
    ctx.font = 'bold 110px "Trebuchet MS", sans-serif';
    ctx.strokeStyle = 'rgba(0,0,0,0.8)';
    ctx.lineWidth = 14;
    ctx.strokeText('EMBER CLASH', 640, 220);
    const grad = ctx.createLinearGradient(0, 140, 0, 230);
    grad.addColorStop(0, '#ffd76a');
    grad.addColorStop(1, '#ff5a1f');
    ctx.fillStyle = grad;
    ctx.fillText('EMBER CLASH', 640, 220);
    ctx.font = 'bold 26px "Trebuchet MS", sans-serif';
    ctx.fillStyle = '#ffffff';
    ctx.fillText('CINDER  vs  GALE  —  a two-player duel on the Ember Docks', 640, 268);
    const blink = Math.floor(Date.now() / 500) % 2 === 0;
    if (blink || this.frozen) {
      ctx.font = 'bold 32px "Trebuchet MS", sans-serif';
      ctx.fillStyle = '#ffd76a';
      ctx.fillText('PRESS ENTER — 2 PLAYERS', 640, 350);
    }
    ctx.font = '19px "Trebuchet MS", sans-serif';
    ctx.fillStyle = 'rgba(255,255,255,0.9)';
    ctx.fillText('P1  CINDER — A/D move · W jump · S block · F punch · G kick · H fireball', 640, 420);
    ctx.fillText('P2  GALE — ←/→ move · ↑ jump · ↓ block · , punch · . kick · / fireball', 640, 452);
    ctx.fillStyle = 'rgba(255,255,255,0.65)';
    ctx.font = '16px "Trebuchet MS", sans-serif';
    ctx.fillText('Best of 3 rounds · 60 second timer · first to 2 round wins takes the match · M mutes sound', 640, 500);
    ctx.fillText('Double-tap toward your foe to dash · hold S / ↓ to crouch-block low sweeps · fireballs cost 25 meter', 640, 528);
  }

  drawMatchEnd(ctx) {
    ctx.fillStyle = 'rgba(10, 5, 25, 0.6)';
    ctx.fillRect(0, 0, VIEW_W, VIEW_H);
    ctx.textAlign = 'center';
    ctx.font = 'bold 72px "Trebuchet MS", sans-serif';
    ctx.strokeStyle = 'rgba(0,0,0,0.8)';
    ctx.lineWidth = 10;
    ctx.strokeText(`${this.matchWinner.def.name} WINS!`, 640, 320);
    ctx.fillStyle = '#ffd76a';
    ctx.fillText(`${this.matchWinner.def.name} WINS!`, 640, 320);
    ctx.font = 'bold 26px "Trebuchet MS", sans-serif';
    ctx.fillStyle = '#ffffff';
    ctx.fillText(`${this.matchWinner.def.title} takes the match ${this.matchWinner.roundsWon} – ${this.matchWinner === this.p1 ? this.p2.roundsWon : this.p1.roundsWon}`, 640, 372);
    const blink = Math.floor(Date.now() / 500) % 2 === 0;
    if (blink) {
      ctx.font = 'bold 24px "Trebuchet MS", sans-serif';
      ctx.fillStyle = '#ffd76a';
      ctx.fillText('PRESS ENTER FOR A REMATCH', 640, 440);
    }
  }
}
