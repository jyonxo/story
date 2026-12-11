// 3D page-turn storybook. Two-page spread on wide screens, single page on phones.
// Pages are persistent DOM elements that get re-parented on resize, so quiz state etc. survives rotation.
const ease = (t) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);
const easeOut = (t) => 1 - Math.pow(1 - t, 3);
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
    this.layout(true); this.peek();
  }
  destroy() { this.dead = true; if (this.cv) this.endCurl(this.cv); this.ro.disconnect(); removeEventListener('pointermove', this._mv); removeEventListener('pointerup', this._up); removeEventListener('pointercancel', this._up); removeEventListener('keydown', this._kd); this.el.remove(); }

  get spread() { return this.mode === 'spread'; }
  get count() { return this.spread ? Math.ceil(this.pages.length / 2) : this.pages.length; }       // leaves
  // the page index to report: right-hand page of the spread, or the single page
  get current() { return this.spread ? Math.min(this.pages.length - 1, this.f * 2) : this.f; }

  layout(force) {
    if (this.cv) { this.drag = null; this.endCurl(this.cv); }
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
    this.stackL = document.createElement('i'); this.stackL.className = 'stack l';
    this.stackR = document.createElement('i'); this.stackR.className = 'stack r';
    this.el.append(this.stackL, this.stackR);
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
      // at rest only the visible page(s) are shown (the paper is translucent, so hidden leaves must not shine through);
      // while a page turns, the neighbours underneath are needed too
      const rest = j === this.f || (this.spread && j === this.f - 1), moving = this.cv || this.leaves.some((x) => x.busy);
      const near = moving ? j >= this.f - 2 && j <= this.f + 1 : rest;
      l.el.style.visibility = !(this.cv && this.cv.j === j) && near && (l.busy || this.spread || l.a > -179.5) ? 'visible' : 'hidden';
      l.el.style.zIndex = l.busy ? 500 : l.a < -90 ? j + 1 : this.leaves.length - j + 1;
    });
    this.el.classList.toggle('at-start', this.f === 0 && this.spread);
    if (this.stackL) {
      const n = Math.max(1, this.count), max = this.spread ? 10 : 5, read = this.f / n, left = (n - this.f) / n;
      this.stackL.style.width = (this.f > 0 ? 1.5 + read * max : 0) + 'px';
      this.stackR.style.width = (this.f < this.count - (this.spread ? 0 : 1) ? 1.5 + left * max : 0) + 'px';
    }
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

  // ----- turning: a sheet of paper cut into strips that bend progressively (a curl), text visible on both sides
  animate(j, to, ms) {     // rigid leaf swing, used for multi-page jumps
    return new Promise((res) => {
      const l = this.leaves[j], from = l.a, t0 = performance.now(); l.busy = 1; this.updateVis();
      const step = (now) => {
        const p = clamp((now - t0) / ms, 0, 1); this.setAngle(j, from + (to - from) * ease(p));
        if (p < 1) requestAnimationFrame(step); else { l.busy = 0; this.updateVis(); res(); }
      };
      requestAnimationFrame(step);
    });
  }
  // a real page curl: flat up to the fold, rolled round a cylinder (radius R), then lying back over the flat part
  fold(p) { const L = this.pw; return { c: L * (1 - p), R: Math.max(L * 0.004, L * 0.115 * Math.min(1, (1 - p) / 0.3)) }; }
  phi(cv, i, p) { const { c, R } = this.fold(p); return -180 * clamp(((i + 0.5) * cv.w - c) / (R * Math.PI), 0, 1); }
  // horizontal distance from the spine of the material point u along the sheet (positive = right of the spine)
  posOf(cv, u, p) {
    let x = 0, d = 0;
    for (let i = 0; i < cv.N && d < u; i++) { const len = Math.min(cv.w, u - d); x += len * Math.cos((this.phi(cv, i, p) * Math.PI) / 180); d += len; }
    return x;
  }
  startCurl(j, dir, p0) {
    const t0 = performance.now(), l = this.leaves[j], pw = this.pw, H = this.H;
    const nMax = Math.min(this.nMax || 52, this.spread ? 44 : 52), N = clamp(Math.round(pw / 9), Math.min(24, nMax), nMax), w = pw / N, spineX = this.spread ? pw : 0;
    const frontPage = l.front.querySelector(':scope > .page'), backPage = l.back.querySelector(':scope > .page');
    const clone = (src, left, ghost) => {
      const c = src.cloneNode(true); c.removeAttribute('id'); c.querySelectorAll('[id]').forEach((e) => e.removeAttribute('id'));
      Object.assign(c.style, { inset: 'auto', top: '0', left: left + 'px', width: pw + 'px', height: this.H + 'px', pointerEvents: 'none' });
      if (ghost === 'mirror') c.style.transform = 'scaleX(-1)';       // the strip itself is mirrored when it lies back, so pre-mirror to read correctly
      if (ghost === true) { c.style.opacity = '.3'; c.style.background = 'none'; }
      return c;
    };
    const root = document.createElement('div'); root.className = 'curl'; Object.assign(root.style, { left: spineX + 'px', width: pw + 'px', height: H + 'px' });
    const strips = [], fo = [], bo = []; 
    for (let i = 0; i < N; i++) {
      const s = document.createElement('div'); s.className = 'strip'; s.style.width = w + 'px';
      const sf = document.createElement('div'), sb = document.createElement('div'); sf.className = 'face front'; sb.className = 'face back';
      sf.style.right = sb.style.right = '-1px';
      sf.append(clone(frontPage, -i * w));
      sb.append(clone(backPage, -i * w, this.spread ? 'mirror' : false));
      if (!this.spread) sb.append(clone(frontPage, -i * w, true));
      const mk = (face) => { const d = document.createElement('i'); d.className = 'cl'; face.append(d); return d; };
      const a = mk(sf), b = mk(sb);
      s.append(sf, sb); root.append(s); strips.push(s); fo.push(a); bo.push(b);
    }
    const cast = document.createElement('i'); cast.className = 'cast'; cast.style.height = H + 'px';
    const cast2 = document.createElement('i'); cast2.className = 'cast lt'; cast2.style.height = H + 'px';
    this.el.append(cast, cast2, root);
    const side = new Array(N).fill(0), cv = { j, dir, N, w, strips, fo, bo, root, cast, cast2, spineX, p: p0, tilt: 0, side };
    this.cv = cv; l.busy = 1; this.updateVis(); this.setCurl(cv, p0);
    // a slow device (build over ~350ms) gets fewer, wider strips next time
    const ms = performance.now() - t0; this.lastBuild = ms; if (ms > 350) this.nMax = Math.max(24, Math.round((this.nMax || 52) * 0.7));
    return cv;
  }
  setCurl(cv, p, tilt = 0) {
    cv.p = p; const s = Math.sin(Math.PI * p); let x = 0, z = 0; const N = cv.N;
    // single page: the sheet leaves toward the left edge, so let it dissolve instead of leaving a sliver over the page
    if (cv.root && !this.spread) cv.root.style.opacity = p > 0.78 ? Math.max(0, 1 - (p - 0.78) / 0.2).toFixed(3) : 1;
    const phis = new Array(N); for (let i = 0; i < N; i++) phis[i] = this.phi(cv, i, p);
    // shade at the joints between strips and blend across each strip, so the bend reads as one smooth curve
    const shade = (deg, back) => {
      const r = (deg * Math.PI) / 180, c = Math.cos(r), sn = Math.sin(r), rel = back ? (0.5 * sn - 0.8 * c) / 0.8 : (-0.5 * sn + 0.8 * c) / 0.8;
      const v = rel < 1 ? -Math.min(0.4, (1 - rel) * 0.5) : Math.min(0.16, (rel - 1) * 0.5);
      return v < 0 ? `rgba(24,10,44,${(-v).toFixed(3)})` : `rgba(255,248,230,${v.toFixed(3)})`;
    };
    const joint = (j) => (j <= 0 ? phis[0] : j >= N ? phis[N - 1] : (phis[j - 1] + phis[j]) / 2);
    for (let i = 0; i < N; i++) {
      const phi = phis[i], r = (phi * Math.PI) / 180, c = Math.cos(r), sn = Math.sin(r);
      // flat 2D strips: squash by cos (negative = lying back, mirrored), a little taller as they lift toward the reader; DOM order stacks them
      cv.strips[i].style.transform = `translateX(${x.toFixed(2)}px) scale(${(Math.abs(c) < 0.002 ? 0.002 : c).toFixed(4)}, ${(1 / (1 - Math.max(0, z) / 1800)).toFixed(4)})`;
      const back = c < 0, facing = back ? 2 : 1;      // draw only the side that faces the reader: half the painting work
      if (cv.side[i] !== facing) { cv.side[i] = facing; cv.strips[i].children[0].style.visibility = facing === 1 ? 'visible' : 'hidden'; cv.strips[i].children[1].style.visibility = facing === 2 ? 'visible' : 'hidden'; }
      (back ? cv.bo[i] : cv.fo[i]).style.background = `linear-gradient(90deg, ${shade(joint(i), back)}, ${shade(joint(i + 1), back)})`;
      x += cv.w * c; z -= cv.w * sn;
    }
    cv.root.style.transform = tilt ? `rotateX(${(tilt * s).toFixed(2)}deg)` : '';
    // shadow the sheet casts on the page underneath
    // shadows: the roll shades the page it uncovers; the back lying over the page shades what is under its edge
    const { c, R } = this.fold(p), sw = this.pw * (0.12 + 0.14 * Math.min(1, R / (this.pw * 0.115))), on = Math.min(1, p * 8) * Math.min(1, (1 - p) * 6);
    cv.cast.style.display = ''; cv.cast.classList.remove('lt');
    cv.cast.style.left = (cv.spineX + c) + 'px'; cv.cast.style.width = sw + 'px'; cv.cast.style.opacity = String(on * 0.9);
    const back = this.phi(cv, cv.N - 1, p) < -90, tipOn = back && !(!this.spread && x < 0);
    cv.cast2.style.display = tipOn ? '' : 'none';
    if (tipOn) { const w2 = this.pw * 0.07; cv.cast2.style.left = (cv.spineX + x - w2) + 'px'; cv.cast2.style.width = w2 + 'px'; cv.cast2.style.opacity = String(on * 0.8); }
    cv.tip = x;
  }
  endCurl(cv) {
    if (this.cv !== cv) return;
    cv.aborted = true; cv.root.remove(); cv.cast.remove(); cv.cast2.remove(); this.cv = null;
    const l = this.leaves[cv.j]; if (l) { l.busy = 0; this.setAngle(cv.j, cv.p >= 0.5 ? -180 : 0); }
    this.updateVis();
  }
  animateCurl(cv, to, ms, fn = ease) {
    return new Promise((res) => {
      const from = cv.p, t0 = performance.now();
      const step = (now) => {
        if (this.cv !== cv) return res();
        const t = clamp((now - t0) / ms, 0, 1); this.setCurl(cv, from + (to - from) * fn(t));
        if (t < 1) requestAnimationFrame(step); else res();
      };
      requestAnimationFrame(step);
    });
  }
  async turn(dir, ms = 860, rigid = false) {
    if (this.cv && this.cv.peek) this.endCurl(this.cv);
    const target = this.f + dir; if (target < 0 || target > (this.spread ? this.count : this.count - 1)) return false;
    const j = dir > 0 ? this.f : this.f - 1; if (j < 0 || j >= this.count) return false;
    if (rigid) {
      this.onFlip(dir); this.f = target; await this.animate(j, dir > 0 ? -180 : 0, ms); this.onTurn(this.current); return true;
    }
    if (this.cv || this.drag?.started) return false;
    this.onFlip(dir); this.f = target;
    const cv = this.startCurl(j, dir, dir > 0 ? 0 : 1);
    await this.animateCurl(cv, dir > 0 ? 1 : 0, ms);
    if (this.cv === cv) this.endCurl(cv);
    this.onTurn(this.current); return true;
  }
  next() { if (this.f < this.count - (this.spread ? 0 : 1)) return this.turn(1); return false; }
  prev() { return this.turn(-1); }
  async goTo(page, instant) {
    if (this.cv) this.endCurl(this.cv);
    const want = this.spread ? Math.ceil(page / 2) : page;
    const max = this.spread ? this.count : this.count - 1; const t = clamp(want, 0, max);
    if (instant) { this.f = t; this.settle(); this.onTurn(this.current); return; }
    let guard = 40;
    while (this.f !== t && guard--) {
      const dir = t > this.f ? 1 : -1, far = Math.abs(t - this.f) > 1;
      const p = this.turn(dir, far ? 380 : 860, far);
      if (far) await new Promise((r) => setTimeout(r, 120)); else await p;
    }
  }
  // a tiny first-open hint: the corner lifts and settles back
  peek() {
    try { if (localStorage.getItem('ouw.peek1')) return; localStorage.setItem('ouw.peek1', '1'); } catch {}
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    setTimeout(async () => {
      if (this.cv || this.drag || this.f !== 0 || !this.leaves?.length || !this.pw) return;
      const cv = this.startCurl(0, 1, 0); cv.peek = true;
      await this.animateCurl(cv, 0.16, 650); await this.animateCurl(cv, 0, 700);
      if (this.cv === cv) this.endCurl(cv);
    }, 1400);
  }

  // ----- dragging: the grabbed point of the paper stays under the finger
  down(e) {
    if (this.drag || (e.pointerType === 'mouse' && e.button !== 0)) return;
    if (e.target.closest('input,textarea,select')) return;
    if (this.cv) { if (this.cv.peek) this.endCurl(this.cv); else return; }
    const r = this.el.getBoundingClientRect();
    this.drag = { id: e.pointerId, x0: e.clientX, y0: e.clientY, p: 0, v: 0, lt: performance.now(), j: -1, dir: 0, started: false, left: e.clientX < r.left + r.width / 2, r };
  }
  move(e) {
    const d = this.drag; if (!d || e.pointerId !== d.id) return;
    const dx = e.clientX - d.x0, dy = e.clientY - d.y0;
    if (!d.started) {
      if (Math.abs(dx) < 9 || Math.abs(dx) < Math.abs(dy) * 1.2) { if (Math.abs(dy) > 14) this.drag = null; return; }
      const dir = dx < 0 ? 1 : -1;
      if ((this.spread && ((dir > 0 && d.left) || (dir < 0 && !d.left))) || (dir > 0 ? this.f >= this.count - (this.spread ? 0 : 1) : this.f <= 0)) { this.drag = null; return; }
      d.dir = dir; d.j = dir > 0 ? this.f : this.f - 1; d.started = true; d.x0 = e.clientX - Math.sign(dx) * 2; this._swiped = true; this.onFlip(dir);
      d.cv = this.startCurl(d.j, dir, dir > 0 ? 0 : 1);
      // material point under the finger, measured from the spine; the finger's travel maps 1:1 where there is room
      const spineClient = d.r.left + d.cv.spineX, s0 = Math.abs(d.x0 - spineClient);
      d.u0 = !this.spread && dir < 0 ? this.pw : clamp(s0, this.pw * 0.4, this.pw);
      const avail = dir > 0 ? d.x0 - 8 : innerWidth - d.x0 - 8;
      d.T = clamp(this.spread ? avail : avail * 0.78, 140, 2 * d.u0); d.p = dir > 0 ? 0 : 1; d.lp = d.p; d.lt = performance.now();
      try { this.el.setPointerCapture(e.pointerId); } catch {}
    }
    const cv = d.cv; if (this.cv !== cv) return;
    // the sheet's angle follows the finger's travel directly (no tip-position solving, which made it leap on the first move);
    // starts gently, then turns more gradually as it nears the far side
    const q = clamp((d.dir > 0 ? d.x0 - e.clientX : e.clientX - d.x0) / d.T, 0, 1), now = performance.now();
    const t = 0.55 * q + 0.45 * q * q * (3 - 2 * q), goal = d.dir > 0 ? t : 1 - t;
    const p = d.seen ? d.p + (goal - d.p) * 0.55 : goal;     // light smoothing so coalesced events never jump
    d.v = d.seen ? ((q - d.lq) / Math.max(8, now - d.lt)) * 1000 * 0.5 + d.v * 0.5 : 0; d.seen = true; d.lq = q; d.q = q; d.lt = now; d.p = p;
    this.setCurl(cv, p, clamp(dy / this.H, -0.5, 0.5) * 8);
    e.preventDefault();
  }
  async up(e) {
    const d = this.drag; if (!d || e.pointerId !== d.id) return; this.drag = null; if (!d.started) return; setTimeout(() => (this._swiped = false), 60);
    const cv = d.cv; if (this.cv !== cv) return;
    const progress = d.q || 0, speed = d.v;      // both measured along the finger's travel, not the sheet's angle
    const commit = (speed > 1.5 && progress > 0.08) || progress > 0.45;
    const to = commit ? (d.dir > 0 ? 1 : 0) : (d.dir > 0 ? 0 : 1);
    if (commit) this.f += d.dir;
    await this.animateCurl(cv, to, 170 + 430 * Math.abs(to - cv.p), easeOut);
    if (this.cv === cv) this.endCurl(cv);
    if (commit) this.onTurn(this.current);
  }
}
