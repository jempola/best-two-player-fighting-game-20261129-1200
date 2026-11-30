// Ember Clash — hit sparks, particles, floating text and screen shake.
// One clear job: everything that makes a hit *feel* like a hit lives here.
export class Effects {
  constructor() {
    this.particles = [];
    this.texts = [];
    this.shake = 0;
    this.flash = 0;
  }

  burst(x, y, color, count, speed, life) {
    for (let i = 0; i < count; i++) {
      const a = Math.random() * Math.PI * 2;
      const v = speed * (0.35 + Math.random() * 0.65);
      this.particles.push({
        x, y,
        vx: Math.cos(a) * v,
        vy: Math.sin(a) * v - 1.5,
        life: life * (0.6 + Math.random() * 0.6),
        maxLife: life,
        size: 2 + Math.random() * 4,
        color,
        gravity: 0.22,
      });
    }
  }

  hitSpark(x, y, heavy) {
    const colors = ['#ffd76a', '#ff9d2e', '#ffffff', '#ff5a1f'];
    this.burst(x, y, colors[0], heavy ? 22 : 12, heavy ? 7 : 5, heavy ? 26 : 18);
    this.burst(x, y, colors[2], heavy ? 8 : 4, heavy ? 4 : 3, 12);
    // A star-shaped spark core drawn as a particle with a special flag.
    this.particles.push({ x, y, vx: 0, vy: 0, life: 7, maxLife: 7, size: heavy ? 26 : 18, color: '#ffffff', star: true, gravity: 0 });
    this.shake = Math.max(this.shake, heavy ? 9 : 5);
  }

  blockSpark(x, y) {
    this.burst(x, y, '#b8f1ff', 8, 3.5, 14);
    this.particles.push({ x, y, vx: 0, vy: 0, life: 6, maxLife: 6, size: 14, color: '#dff6ff', star: true, gravity: 0 });
    this.shake = Math.max(this.shake, 2.5);
  }

  fireTrail(x, y, color) {
    this.particles.push({
      x: x + (Math.random() - 0.5) * 10, y: y + (Math.random() - 0.5) * 14,
      vx: (Math.random() - 0.5) * 1.2, vy: (Math.random() - 0.5) * 1.2,
      life: 14, maxLife: 14, size: 3 + Math.random() * 4, color, gravity: -0.05,
    });
  }

  koBurst(x, y) {
    this.burst(x, y, '#ffd76a', 46, 9, 40);
    this.burst(x, y, '#ff5a1f', 30, 6, 34);
    this.shake = 16;
    this.flash = 10;
  }

  floatText(x, y, text, color) {
    this.texts.push({ x, y, text, color, life: 40, maxLife: 40 });
  }

  update() {
    for (const p of this.particles) {
      p.x += p.vx; p.y += p.vy;
      p.vy += p.gravity;
      p.vx *= 0.96;
      p.life--;
    }
    this.particles = this.particles.filter((p) => p.life > 0);
    for (const t of this.texts) { t.y -= 0.9; t.life--; }
    this.texts = this.texts.filter((t) => t.life > 0);
    if (this.shake > 0) this.shake *= 0.86;
    if (this.shake < 0.3) this.shake = 0;
    if (this.flash > 0) this.flash--;
  }

  applyShake(ctx) {
    if (this.shake > 0) {
      const s = this.shake;
      ctx.translate((Math.random() - 0.5) * s, (Math.random() - 0.5) * s);
    }
  }

  draw(ctx) {
    for (const p of this.particles) {
      const a = Math.max(0, p.life / p.maxLife);
      ctx.globalAlpha = a;
      if (p.star) {
        ctx.fillStyle = p.color;
        ctx.save();
        ctx.translate(p.x, p.y);
        ctx.rotate(0.6);
        const r = p.size * a;
        ctx.fillRect(-r, -2.5, r * 2, 5);
        ctx.fillRect(-2.5, -r, 5, r * 2);
        ctx.restore();
      } else {
        ctx.fillStyle = p.color;
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.size * (0.5 + a * 0.5), 0, Math.PI * 2);
        ctx.fill();
      }
    }
    ctx.globalAlpha = 1;
    ctx.textAlign = 'center';
    for (const t of this.texts) {
      ctx.globalAlpha = Math.min(1, (t.life / t.maxLife) * 1.6);
      ctx.font = 'bold 26px "Trebuchet MS", sans-serif';
      ctx.fillStyle = t.color;
      ctx.strokeStyle = 'rgba(0,0,0,0.7)';
      ctx.lineWidth = 4;
      ctx.strokeText(t.text, t.x, t.y);
      ctx.fillText(t.text, t.x, t.y);
    }
    ctx.globalAlpha = 1;
    if (this.flash > 0) {
      ctx.fillStyle = `rgba(255, 240, 200, ${this.flash / 28})`;
      ctx.fillRect(0, 0, 1280, 720);
    }
  }
}
