// Opening the closed book: the cover peels open with the same strip-curl as the pages, while the book zooms into view.
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const ease = (t) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);

export function openCover(book, { onReveal, onDone } = {}) {
  const face = book.querySelector('.cover-face'), pw = book.offsetWidth, H = book.offsetHeight;
  if (!face || !pw) { onReveal?.(); setTimeout(() => onDone?.(), 350); return; }
  const N = clamp(Math.round(pw / 30), 8, 12), w = pw / N;
  const fold = (p) => ({ c: pw * (1 - p), R: Math.max(pw * 0.004, pw * 0.15 * Math.min(1, (1 - p) / 0.3)) });
  const phi = (i, p) => { const { c, R } = fold(p); return -180 * clamp(((i + 0.5) * w - c) / (R * Math.PI), 0, 1); };

  // the sheet: front = the cover, back = the inside of the cover
  const place = (el, left) => { Object.assign(el.style, { position: 'absolute', inset: 'auto', top: '0', left: left + 'px', width: pw + 'px', height: H + 'px', transform: 'none', transition: 'none', pointerEvents: 'none', animation: 'none' }); return el; };
  const clone = (left) => {
    const c = face.cloneNode(true); c.querySelector('.cover-back')?.remove(); c.style.transformStyle = 'flat';
    // the copies only need to look right: no filters, glows or looping animations (17 of them repainting is what tanks the frame rate)
    c.querySelectorAll('*').forEach((e) => { e.style.animation = 'none'; e.style.filter = 'none'; e.style.textShadow = 'none'; });
    return place(c, left);
  };
  const inner = (left) => { const d = document.createElement('div'); d.style.cssText = 'border-radius:16px 6px 6px 16px;background:radial-gradient(100% 80% at 70% 20%,#5a2f98,#2a1258);box-shadow:inset 0 0 0 4px #e9b24a55,inset 0 0 0 9px #3a1c6e,inset -12px 0 18px rgba(0,0,0,.35)'; return place(d, left); };
  const root = document.createElement('div'); root.className = 'curl'; Object.assign(root.style, { left: '0', width: pw + 'px', height: H + 'px' });
  const strips = [], fo = [], bo = [];
  for (let i = 0; i < N; i++) {
    const s = document.createElement('div'); s.className = 'strip'; s.style.width = w + 'px';
    const sf = document.createElement('div'), sb = document.createElement('div'); sf.className = 'face front'; sb.className = 'face back'; sf.style.right = sb.style.right = '-1px';
    sf.style.borderRadius = sb.style.borderRadius = '0';
    sf.append(clone(-i * w)); sb.append(inner(-(pw - (i + 1) * w)));
    const mk = (f) => { const d = document.createElement('i'), e = document.createElement('i'); d.className = 'cl'; e.className = 'cs'; f.append(d, e); return [d, e]; };
    fo.push(mk(sf)); bo.push(mk(sb)); s.append(sf, sb); root.append(s); strips.push(s);
  }
  const cast = document.createElement('i'); cast.className = 'cast'; cast.style.height = H + 'px'; cast.style.zIndex = 3;
  book.append(cast, root); face.style.visibility = 'hidden';
  book.classList.add('opening'); book.style.willChange = 'transform, opacity';

  const set = (p) => {
    let x = 0, z = 0;
    for (let i = 0; i < N; i++) {
      const f = phi(i, p), r = (f * Math.PI) / 180, c = Math.cos(r), sn = Math.sin(r);
      strips[i].style.transform = `translate3d(${x.toFixed(2)}px,0,${z.toFixed(2)}px) rotateY(${f.toFixed(2)}deg)`;
      const rel = c >= 0 ? (-0.5 * sn + 0.8 * c) / 0.8 : (0.5 * sn - 0.8 * c) / 0.8, on = c >= 0 ? fo[i] : bo[i], off = c >= 0 ? bo[i] : fo[i];
      on[0].style.opacity = rel < 1 ? clamp((1 - rel) * 0.5, 0, 0.45).toFixed(2) : '0'; on[1].style.opacity = rel > 1 ? clamp((rel - 1) * 0.5, 0, 0.2).toFixed(2) : '0';
      off[0].style.opacity = off[1].style.opacity = '0';
      x += w * c; z -= w * sn;
    }
    const { c } = fold(p), a = Math.min(1, p * 8) * Math.min(1, (1 - p) * 5);
    Object.assign(cast.style, { left: c + 'px', width: pw * 0.2 + 'px', opacity: String(a * 0.9) });
  };
  set(0);

  const total = 1500, t0 = performance.now(); let revealed = false;
  const step = (now) => {
    const t = clamp((now - t0) / total, 0, 1), p = ease(clamp(t / 0.72, 0, 1));      // the turn takes most of the time
    set(p);
    // the open book recentres on its spine, then the whole thing zooms toward the reader
    const z = ease(clamp((t - 0.05) / 0.95, 0, 1));
    book.style.transform = `translateX(${(-pw * 0.5 * p).toFixed(1)}px) scale(${(1 + 0.6 * z).toFixed(3)})`;
    book.style.opacity = String(1 - clamp((t - 0.78) / 0.22, 0, 1));
    if (t > 0.6 && !revealed) { revealed = true; onReveal?.(); }
    if (t < 1) requestAnimationFrame(step);
    else { root.remove(); cast.remove(); face.style.visibility = ''; book.classList.remove('opening'); book.style.transform = book.style.opacity = book.style.willChange = ''; onDone?.(); }
  };
  requestAnimationFrame(step);
}
