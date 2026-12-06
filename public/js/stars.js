// Twinkling night sky: layered stars with parallax, shooting stars and fairy dust.
const TINTS = ['255,255,255', '255,244,214', '214,230,255', '255,214,240', '255,230,150'];

export class Sky {
  constructor(canvas) {
    this.c = canvas; this.x = canvas.getContext('2d');
    this.reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
    this.dust = []; this.shoot = null; this.px = 0; this.py = 0; this.tx = 0; this.ty = 0; this.t = 0; this.last = 0;
    this.resize(); addEventListener('resize', () => this.resize());
    addEventListener('pointermove', (e) => { this.tx = e.clientX / innerWidth - 0.5; this.ty = e.clientY / innerHeight - 0.5; if (e.buttons || e.pointerType === 'touch') this.sprinkle(e.clientX, e.clientY, 1); });
    document.addEventListener('visibilitychange', () => { this.paused = document.hidden; if (!this.paused) { this.last = 0; requestAnimationFrame((t) => this.frame(t)); } });
    requestAnimationFrame((t) => this.frame(t));
  }
  resize() {
    const dpr = Math.min(devicePixelRatio || 1, 2);
    this.w = innerWidth; this.h = innerHeight; this.dpr = dpr;
    this.c.width = this.w * dpr; this.c.height = this.h * dpr;
    const n = Math.round(Math.min(420, (this.w * this.h) / 3800));
    this.stars = Array.from({ length: n }, () => {
      const z = Math.random();                                  // depth: 0 far, 1 near
      return { x: Math.random() * this.w, y: Math.random() * this.h, z, r: 0.35 + z * 1.5 + (Math.random() < 0.04 ? 1.4 : 0),
        a: 0.35 + Math.random() * 0.65, sp: 0.6 + Math.random() * 2.4, ph: Math.random() * 6.28, tint: TINTS[(Math.random() * TINTS.length) | 0] };
    });
    // static backdrop (gradient + soft nebulae) painted once
    const b = (this.bg = document.createElement('canvas')); b.width = this.c.width; b.height = this.c.height;
    const g = b.getContext('2d'); g.scale(dpr, dpr);
    const lg = g.createLinearGradient(0, 0, 0, this.h);
    lg.addColorStop(0, '#04061a'); lg.addColorStop(0.55, '#0e0b3a'); lg.addColorStop(1, '#2a1257');
    g.fillStyle = lg; g.fillRect(0, 0, this.w, this.h);
    [[0.2, 0.25, 0.5, '120,60,200', 0.28], [0.85, 0.2, 0.42, '60,120,220', 0.2], [0.65, 0.85, 0.55, '230,90,170', 0.2], [0.1, 0.9, 0.4, '70,200,200', 0.12]].forEach(([fx, fy, fr, col, al]) => {
      const R = Math.max(this.w, this.h) * fr, rg = g.createRadialGradient(fx * this.w, fy * this.h, 0, fx * this.w, fy * this.h, R);
      rg.addColorStop(0, `rgba(${col},${al})`); rg.addColorStop(1, `rgba(${col},0)`); g.fillStyle = rg; g.fillRect(0, 0, this.w, this.h);
    });
  }
  sprinkle(x, y, n = 1) {
    if (this.reduce) return;
    for (let i = 0; i < n; i++) this.dust.push({ x, y, vx: (Math.random() - 0.5) * 1.2, vy: Math.random() * -0.9 - 0.2, life: 1, s: 1.2 + Math.random() * 2.4, hue: Math.random() < 0.7 ? '255,226,140' : '255,190,240' });
    if (this.dust.length > 220) this.dust.splice(0, this.dust.length - 220);
  }
  burst(x, y, n = 36) {
    if (this.reduce) n = 8;
    for (let i = 0; i < n; i++) { const a = Math.random() * 6.28, s = 0.8 + Math.random() * 3.2; this.dust.push({ x, y, vx: Math.cos(a) * s, vy: Math.sin(a) * s - 0.6, life: 1, s: 1.5 + Math.random() * 3, hue: Math.random() < 0.6 ? '255,226,140' : Math.random() < 0.5 ? '255,200,245' : '200,230,255' }); }
  }
  sparkle(ctx, x, y, r, a, tint) {   // four-point star
    ctx.globalAlpha = a; ctx.strokeStyle = `rgb(${tint})`; ctx.lineWidth = 0.8;
    ctx.beginPath(); ctx.moveTo(x - r * 4, y); ctx.lineTo(x + r * 4, y); ctx.moveTo(x, y - r * 4); ctx.lineTo(x, y + r * 4); ctx.stroke();
  }
  frame(now) {
    if (this.paused) return;
    const dt = this.last ? Math.min(0.05, (now - this.last) / 1000) : 0.016; this.last = now; this.t += dt;
    const { x: ctx, w, h } = this;
    this.px += (this.tx - this.px) * 0.04; this.py += (this.ty - this.py) * 0.04;
    ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.globalAlpha = 1; ctx.drawImage(this.bg, 0, 0);
    ctx.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);
    for (const s of this.stars) {
      const tw = this.reduce ? 0.8 : 0.5 + 0.5 * Math.sin(this.t * s.sp + s.ph);          // twinkle
      const a = s.a * (0.25 + 0.75 * tw);
      const x = s.x - this.px * s.z * 26, y = s.y - this.py * s.z * 18;
      ctx.globalAlpha = a; ctx.fillStyle = `rgb(${s.tint})`;
      ctx.beginPath(); ctx.arc(x, y, s.r * (0.8 + 0.3 * tw), 0, 6.283); ctx.fill();
      if (s.r > 1.6) { ctx.globalAlpha = a * 0.25; ctx.beginPath(); ctx.arc(x, y, s.r * 3.2, 0, 6.283); ctx.fill(); this.sparkle(ctx, x, y, s.r * (0.6 + tw), a * 0.8, s.tint); }
    }
    // shooting star
    if (!this.reduce && !this.shoot && Math.random() < dt * 0.14) { const sx = Math.random() * w * 0.8, sy = Math.random() * h * 0.4; this.shoot = { x: sx, y: sy, vx: 520 + Math.random() * 260, vy: 220 + Math.random() * 160, life: 1 }; }
    if (this.shoot) {
      const s = this.shoot; s.x += s.vx * dt; s.y += s.vy * dt; s.life -= dt * 1.1;
      const g = ctx.createLinearGradient(s.x, s.y, s.x - s.vx * 0.18, s.y - s.vy * 0.18);
      g.addColorStop(0, `rgba(255,255,255,${Math.max(0, s.life)})`); g.addColorStop(1, 'rgba(255,255,255,0)');
      ctx.globalAlpha = 1; ctx.strokeStyle = g; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(s.x, s.y); ctx.lineTo(s.x - s.vx * 0.18, s.y - s.vy * 0.18); ctx.stroke();
      if (s.life <= 0) this.shoot = null;
    }
    // fairy dust
    for (let i = this.dust.length - 1; i >= 0; i--) {
      const d = this.dust[i]; d.x += d.vx; d.y += d.vy; d.vy += 0.03; d.life -= dt * 0.9;
      if (d.life <= 0) { this.dust.splice(i, 1); continue; }
      ctx.globalAlpha = d.life; ctx.fillStyle = `rgb(${d.hue})`; ctx.beginPath(); ctx.arc(d.x, d.y, d.s * d.life, 0, 6.283); ctx.fill();
      ctx.globalAlpha = d.life * 0.3; ctx.beginPath(); ctx.arc(d.x, d.y, d.s * 2.6 * d.life, 0, 6.283); ctx.fill();
    }
    ctx.globalAlpha = 1;
    requestAnimationFrame((t) => this.frame(t));
  }
}
