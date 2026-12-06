// 3D page-turn storybook. Two-page spread on wide screens, single page on phones.
// Pages are persistent DOM elements that get re-parented on resize, so quiz state etc. survives rotation.
const ease = (t) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));

// the one place that decides page size, so callers can paginate text before the book exists
export function computeLayout(vw, vh) {
  const mode = vw >= 880 && vw / vh >= 1.3 ? 'spread' : 'single';
  let pw, H;
  if (mode === 'spread') { H = Math.min(vh, (vw * 0.97) / (2 * 0.76)); pw = H * 0.76; }
  else { H = vh; pw = Math.min(vw, H * 0.82); }
  return { mode, pw: Math.round(pw), H: Math.round(H) };
}

export class Book {
  constructor(host, pages, { onTurn, onFlip, onLayout } = {}) {
    this.onLayout = onLayout; this.host = host; this.pages = pages.slice(); this.onTurn = onTurn || (() => {}); this.onFlip = onFlip || (() => {});
    this.f = 0; this.mode = null; this.busy = 0; this.drag = null;
    this.el = document.createElement('div'); this.el.className = 'book'; host.appendChild(this.el);
    this.ro = new ResizeObserver(() => this.layout()); this.ro.observe(host);
    this.el.addEventListener('pointerdown', (e) => this.down(e));
    this.el.addEventListener('click', (e) => { if (this._swiped) { e.stopPropagation(); e.preventDefault(); } }, true);   // a swipe is not a tap
    addEventListener('pointermove', (this._mv = (e) => this.move(e)));
    addEventListener('pointerup', (this._up = (e) => this.up(e)));
    addEventListener('pointercancel', this._up);
    addEventListener('keydown', (this._kd = (e) => { if (e.target.matches('input,textarea,select')) return; if (e.key === 'ArrowRight' || e.key === 'PageDown') this.next(); else if (e.key === 'ArrowLeft' || e.key === 'PageUp') this.prev(); }));
    this.layout(true);
  }
  destroy() { this.ro.disconnect(); removeEventListener('pointermove', this._mv); removeEventListener('pointerup', this._up); removeEventListener('pointercancel', this._up); removeEventListener('keydown', this._kd); this.el.remove(); }

  get spread() { return this.mode === 'spread'; }
  get count() { return this.spread ? Math.ceil(this.pages.length / 2) : this.pages.length; }       // leaves
  // the page index to report: right-hand page of the spread, or the single page
  get current() { return this.spread ? Math.min(this.pages.length - 1, this.f * 2) : this.f; }

  layout(force) {
    const vw = this.host.clientWidth, vh = this.host.clientHeight; if (!vw || !vh) return;
    const { mode, pw, H } = computeLayout(vw, vh);
    this.pw = pw; this.H = H;
    if (mode !== this.mode || force) { const keep = this.mode ? this.current : 0; this.mode = mode; this.f = mode === 'spread' ? Math.ceil(keep / 2) : keep; this.build(); }
    const W = this.spread ? this.pw * 2 : this.pw;
    Object.assign(this.el.style, { width: W + 'px', height: this.H + 'px', '--pw': this.pw + 'px' });
    this.el.dataset.mode = mode;
    this.leaves.forEach((l) => { l.el.style.width = this.pw + 'px'; l.el.style.left = this.spread ? this.pw + 'px' : '0'; });
    this.settle();
    this.onLayout?.({ mode, pw, H });
  }

  build() {
    this.el.innerHTML = '';
    const blank = () => { const d = document.createElement('div'); d.className = 'page blank'; return d; };
    const pages = this.pages.slice();
    if (this.spread && pages.length % 2) pages.push(blank());
    this.leaves = [];
    const n = this.spread ? pages.length / 2 : pages.length;
    for (let j = 0; j < n; j++) {
      const el = document.createElement('div'); el.className = 'leaf';
      const front = document.createElement('div'), back = document.createElement('div');
      front.className = 'face front'; back.className = 'face back';
      front.append(pages[this.spread ? 2 * j : j]);
      back.append(this.spread ? pages[2 * j + 1] : blank());
      for (const face of [front, back]) { const sh = document.createElement('i'); sh.className = 'shade'; face.append(sh); }
      el.append(front, back); this.el.append(el);
      this.leaves.push({ el, front, back, a: 0 });
    }
    this.settle();
  }

  // place every leaf at rest for the current this.f
  settle() {
    if (!this.leaves) return;
    this.leaves.forEach((l, j) => this.setAngle(j, j < this.f ? -180 : 0));
    this.updateVis();
  }
  updateVis() {
    this.leaves.forEach((l, j) => {
      const near = j >= this.f - 2 && j <= this.f + 1;
      l.el.style.visibility = near && (l.busy || this.spread || l.a > -179.5) ? 'visible' : 'hidden';
      l.el.style.zIndex = l.busy ? 500 : l.a < -90 ? j + 1 : this.leaves.length - j + 1;
    });
    this.el.classList.toggle('at-start', this.f === 0 && this.spread);
  }
  setAngle(j, a) {
    const l = this.leaves[j]; l.a = a;
    l.el.style.transform = `rotateY(${a}deg)`;
    const t = Math.abs(a) / 180, backUp = a < -90;
    l.front.style.pointerEvents = backUp ? 'none' : 'auto'; l.back.style.pointerEvents = backUp ? 'auto' : 'none';
    l.front.style.setProperty('--sh', String(clamp(Math.sin(t * Math.PI) * (t < 0.5 ? 0.7 : 0), 0, 1)));
    l.back.style.setProperty('--sh', String(clamp(Math.sin(t * Math.PI) * (t > 0.5 ? 0.7 : 0), 0, 1)));
    l.el.style.setProperty('--lift', String(Math.sin(t * Math.PI)));
  }

  // ----- turning
  animate(j, to, ms) {
    return new Promise((res) => {
      const l = this.leaves[j], from = l.a, t0 = performance.now(); l.busy = 1; this.updateVis();
      const step = (now) => {
        const p = clamp((now - t0) / ms, 0, 1); this.setAngle(j, from + (to - from) * ease(p));
        if (p < 1) requestAnimationFrame(step); else { l.busy = 0; this.updateVis(); res(); }
      };
      requestAnimationFrame(step);
    });
  }
  async turn(dir, ms = 760) {
    const target = this.f + dir; if (target < 0 || target > (this.spread ? this.count : this.count - 1)) return false;
    const j = dir > 0 ? this.f : this.f - 1; if (j < 0 || j >= this.count) return false;
    this.onFlip(dir); this.f = target;
    await this.animate(j, dir > 0 ? -180 : 0, ms);
    this.onTurn(this.current); return true;
  }
  next() { if (this.f < this.count - (this.spread ? 0 : 1)) return this.turn(1); return false; }
  prev() { return this.turn(-1); }
  async goTo(page, instant) {
    const want = this.spread ? Math.ceil(page / 2) : page;
    const max = this.spread ? this.count : this.count - 1; const t = clamp(want, 0, max);
    if (instant) { this.f = t; this.settle(); this.onTurn(this.current); return; }
    let guard = 40;
    while (this.f !== t && guard--) { const dir = t > this.f ? 1 : -1; const p = this.turn(dir, Math.abs(t - this.f) > 1 ? 380 : 760); if (Math.abs(t - this.f) > 1) await new Promise((r) => setTimeout(r, 120)); else await p; }
  }

  // ----- dragging (flick to turn)
  down(e) {
    if (this.drag || (e.pointerType === 'mouse' && e.button !== 0)) return;
    if (e.target.closest('input,textarea,select')) return;
    const r = this.el.getBoundingClientRect();
    this.drag = { id: e.pointerId, x0: e.clientX, y0: e.clientY, lx: e.clientX, lt: performance.now(), v: 0, j: -1, dir: 0, started: false, left: e.clientX < r.left + r.width / 2 };
  }
  move(e) {
    const d = this.drag; if (!d || e.pointerId !== d.id) return;
    const dx = e.clientX - d.x0, dy = e.clientY - d.y0;
    if (!d.started) {
      if (Math.abs(dx) < 9 || Math.abs(dx) < Math.abs(dy) * 1.2) { if (Math.abs(dy) > 14) this.drag = null; return; }
      const dir = dx < 0 ? 1 : -1;
      if ((this.spread && ((dir > 0 && d.left) || (dir < 0 && !d.left))) || (dir > 0 ? this.f >= this.count - (this.spread ? 0 : 1) : this.f <= 0)) { this.drag = null; return; }
      d.dir = dir; d.j = dir > 0 ? this.f : this.f - 1; d.started = true; this._swiped = true; this.leaves[d.j].busy = 1; this.updateVis(); this.onFlip(dir);
      try { this.el.setPointerCapture(e.pointerId); } catch {}
    }
    const span = this.pw * (this.spread ? 1.1 : 0.95);
    const p = clamp(Math.abs(dx) / span, 0, 1);
    this.setAngle(d.j, d.dir > 0 ? -180 * p : -180 + 180 * p);
    const now = performance.now(); d.v = ((e.clientX - d.lx) / Math.max(1, now - d.lt)) * 0.6 + d.v * 0.4; d.lx = e.clientX; d.lt = now;
    e.preventDefault();
  }
  async up(e) {
    const d = this.drag; if (!d || e.pointerId !== d.id) return; this.drag = null; if (!d.started) return; setTimeout(() => (this._swiped = false), 60);
    const l = this.leaves[d.j], p = Math.abs(l.a) / 180, progress = d.dir > 0 ? p : 1 - p;
    const flick = d.dir > 0 ? -d.v > 0.45 : d.v > 0.45;
    const commit = (flick && progress > 0.07) || progress > 0.38;
    if (commit) { this.f += d.dir; await this.animate(d.j, d.dir > 0 ? -180 : 0, 380 * (1 - progress) + 220); this.onTurn(this.current); }
    else { await this.animate(d.j, d.dir > 0 ? 0 : -180, 300); }
  }
}
