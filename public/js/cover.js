// Opening the closed book, as one continuous camera move:
//   1. the cover peels open with the same strip-curl as the pages, while the camera eases back to take in both pages
//   2. a short pause on the open spread
//   3. the camera glides in to the first page (or, on wide screens, to the whole spread) and the real setup book fades in over it
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const inOut = (t) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);
const smoother = (t) => t * t * t * (t * (t * 6 - 15) + 10);

export function openCover(book, { frame, onFade, onDone } = {}) {
  const face = book.querySelector('.cover-face');
  book.style.animation = 'none'; book.style.transform = 'none';
  const r0 = book.getBoundingClientRect(), pw = r0.width, H = r0.height;
  if (!face || !pw) { onFade?.(1); setTimeout(() => onDone?.(), 100); return; }
  const vw = innerWidth, cx = r0.left + pw / 2, cy = r0.top + H / 2, spineX = r0.left;
  const fr = frame || { cx, cy, w: vw, h: H, wide: false };

  // camera: Z = zoom, f = the point of the book (relative to the spine) that sits at screen point (sx, sy)
  const Zs = clamp((vw * 0.9) / (2 * pw), 0.5, 1.25);                       // both pages in view
  const Zf = fr.wide ? fr.w / (2 * pw) : fr.w / pw;                          // ends exactly the size of the real setup book
  const fFinal = fr.wide ? 0 : -pw / 2;                                      // wide: the spread; narrow: the first (left) page
  const cam = (u) => {
    const a = smoother(clamp((u - 0.02) / 0.5, 0, 1)), b = smoother(clamp((u - 0.58) / 0.42, 0, 1));
    const f1 = (pw / 2) * (1 - a);                                           // closed book centre -> spread centre
    const Z = (1 + (Zs - 1) * a) + (Zf - Zs) * b;
    const f = f1 + (fFinal - f1) * b;
    const sx = cx + (fr.cx - cx) * b, sy = cy + (fr.cy - cy) * b;
    return { Z, tx: sx - spineX - Z * f, ty: sy - cy, tilt: 9 * (1 - a) };
  };

  const N = clamp(Math.round(pw / 11), 20, 32), w = pw / N;
  const fold = (p) => ({ c: pw * (1 - p), R: Math.max(pw * 0.004, pw * 0.115 * Math.min(1, (1 - p) / 0.3)) });
  const phi = (i, p) => { const { c, R } = fold(p); return -180 * clamp(((i + 0.5) * w - c) / (R * Math.PI), 0, 1); };

  // the sheet: front = the cover, back = the paper inside the cover
  const place = (el, left) => { Object.assign(el.style, { position: 'absolute', inset: 'auto', top: '0', left: left + 'px', width: pw + 'px', height: H + 'px', transform: 'none', transition: 'none', pointerEvents: 'none', animation: 'none' }); return el; };
  const clone = (left) => {
    const c = face.cloneNode(true); c.querySelector('.cover-back')?.remove(); c.style.transformStyle = 'flat';
    // the copies only need to look right: no filters, glows or looping animations
    c.querySelectorAll('*').forEach((e) => { e.style.animation = 'none'; e.style.filter = 'none'; e.style.textShadow = 'none'; });
    return place(c, left);
  };
  const inner = (left) => {
    const d = document.createElement('div');
    d.style.cssText = 'border-radius:16px 6px 6px 16px;background:radial-gradient(130% 100% at 80% 0%,rgba(255,248,228,.85),transparent 60%),linear-gradient(135deg,#f6ebcf,#e8d5a6);box-shadow:inset 0 0 0 5px #f6ebcf,inset 0 0 0 7px #d8a85099,inset -22px 0 28px -16px rgba(70,40,10,.35)';
    return place(d, left);
  };
  const root = document.createElement('div'); root.className = 'curl'; Object.assign(root.style, { left: '0', width: pw + 'px', height: H + 'px' });
  const strips = [], fo = [], bo = [], side = new Array(N).fill(0);
  for (let i = 0; i < N; i++) {
    const s = document.createElement('div'); s.className = 'strip'; s.style.width = w + 'px';
    const sf = document.createElement('div'), sb = document.createElement('div'); sf.className = 'face front'; sb.className = 'face back'; sf.style.right = sb.style.right = '-1px';
    sf.style.borderRadius = sb.style.borderRadius = '0';
    sf.append(clone(-i * w)); sb.append(inner(-i * w));
    const mk = (f) => { const d = document.createElement('i'); d.className = 'cl'; f.append(d); return d; };
    fo.push(mk(sf)); bo.push(mk(sb)); s.append(sf, sb); root.append(s); strips.push(s);
  }
  const cast = document.createElement('i'); cast.className = 'cast'; cast.style.height = H + 'px'; cast.style.zIndex = 3;
  book.append(cast, root); face.style.visibility = 'hidden';
  book.classList.add('opening'); book.style.willChange = 'transform, opacity'; book.style.transformOrigin = '0 50%';

  const setCurl = (p) => {
    let x = 0, z = 0; const phis = Array.from({ length: N }, (_, i) => phi(i, p));
    const shade = (deg, back) => {
      const r = (deg * Math.PI) / 180, c = Math.cos(r), sn = Math.sin(r), rel = back ? (0.5 * sn - 0.8 * c) / 0.8 : (-0.5 * sn + 0.8 * c) / 0.8;
      const v = rel < 1 ? -Math.min(0.4, (1 - rel) * 0.5) : Math.min(0.16, (rel - 1) * 0.5);
      return v < 0 ? `rgba(24,10,44,${(-v).toFixed(3)})` : `rgba(255,248,230,${v.toFixed(3)})`;
    };
    const joint = (j) => (j <= 0 ? phis[0] : j >= N ? phis[N - 1] : (phis[j - 1] + phis[j]) / 2);
    for (let i = 0; i < N; i++) {
      const f = phis[i], r = (f * Math.PI) / 180, c = Math.cos(r), sn = Math.sin(r), back = c < 0, facing = back ? 2 : 1;
      strips[i].style.transform = `translateX(${x.toFixed(2)}px) scale(${(Math.abs(c) < 0.002 ? 0.002 : c).toFixed(4)}, ${(1 / (1 - Math.max(0, z) / 1800)).toFixed(4)})`;
      if (side[i] !== facing) { side[i] = facing; strips[i].children[0].style.visibility = facing === 1 ? 'visible' : 'hidden'; strips[i].children[1].style.visibility = facing === 2 ? 'visible' : 'hidden'; }
      (back ? bo[i] : fo[i]).style.background = `linear-gradient(90deg, ${shade(joint(i), back)}, ${shade(joint(i + 1), back)})`;
      x += w * c; z -= w * sn;
    }
    const { c } = fold(p), a = Math.min(1, p * 8) * Math.min(1, (1 - p) * 5);
    Object.assign(cast.style, { left: c + 'px', width: pw * 0.2 + 'px', opacity: String(a * 0.9) });
  };
  const frameAt = (u) => {
    const p = inOut(clamp((u - 0.04) / 0.46, 0, 1)), k = cam(u);
    setCurl(p);
    book.style.transform = `translate3d(${k.tx.toFixed(1)}px, ${k.ty.toFixed(1)}px, 0) rotateX(${k.tilt.toFixed(2)}deg) scale(${k.Z.toFixed(4)})`;
    const fade = smoother(clamp((u - 0.84) / 0.16, 0, 1));
    book.style.opacity = String(1 - fade); onFade?.(fade);
  };
  frameAt(0);

  const total = 3600, t0 = performance.now();
  const step = (now) => {
    const u = clamp((now - t0) / total, 0, 1);
    frameAt(u);
    if (u < 1) requestAnimationFrame(step);
    else { root.remove(); cast.remove(); face.style.visibility = ''; book.classList.remove('opening'); book.style.transform = book.style.opacity = book.style.willChange = book.style.animation = book.style.transformOrigin = ''; onFade?.(1); onDone?.(); }
  };
  requestAnimationFrame(step);
}
