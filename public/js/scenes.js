// Procedural storybook illustrations (SVG). The AI only picks {scene, time}; nothing is generated as an image, so it costs nothing.
let uid = 0;
const PAL = {
  night: { sky: ['#0a0e3d', '#2a1b72', '#6a3fa8'], far: '#3c3190', mid: '#2a2374', near: '#181550', leaf: '#1d4f6e', glow: '#ffe9a8', wall: '#6a5cc0', roof: '#a46bff' },
  dusk:  { sky: ['#2a1a5e', '#b04aa6', '#ffb36b'], far: '#7a3f94', mid: '#512b78', near: '#321a55', leaf: '#34506e', glow: '#ffd68a', wall: '#a76bc4', roof: '#ff7ab0' },
  dawn:  { sky: ['#4a3a8a', '#ff93b8', '#ffe3a8'], far: '#9b6cb4', mid: '#7a4f9c', near: '#573a7c', leaf: '#4a7a7a', glow: '#fff1c0', wall: '#c79ad8', roof: '#ff8fb5' },
  day:   { sky: ['#4f9cff', '#97d6ff', '#fff1cc'], far: '#8ccfa0', mid: '#55b27a', near: '#2f8a58', leaf: '#2f8a58', glow: '#fff6c8', wall: '#f3e6ff', roof: '#ff7fa8' },
};
function rng(seed) { let a = seed >>> 0 || 1; return () => { a = (a + 0x6d2b79f5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
const f = (n) => Math.round(n * 10) / 10;

function ridge(R, color, y, amp, op = 1) {
  let d = `M0 260 L0 ${f(y)}`;
  for (let x = 0; x <= 400; x += 50) d += ` Q${x + 25} ${f(y - R() * amp * 1.4)} ${x + 50} ${f(y + (R() - 0.5) * amp)}`;
  return `<path d="${d} L400 260Z" fill="${color}" opacity="${op}"/>`;
}
const pine = (x, y, h, c) => `<path d="M${x} ${y - h} l${h * 0.28} ${h * 0.4} h${-h * 0.14} l${h * 0.24} ${h * 0.34} h${-h * 0.14} l${h * 0.22} ${h * 0.26} h${-h * 1.16} l${h * 0.22} ${-h * 0.26} h${-h * 0.14} l${h * 0.24} ${-h * 0.34} h${-h * 0.14}Z" fill="${c}"/><rect x="${x - 1.5}" y="${y - h * 0.02}" width="3" height="${h * 0.12}" fill="#2a1a3a"/>`;
const rect = (x, y, w, h, c, extra = '') => `<rect x="${f(x)}" y="${f(y)}" width="${f(w)}" height="${f(h)}" fill="${c}" ${extra}/>`;
const circ = (x, y, r, c, extra = '') => `<circle cx="${f(x)}" cy="${f(y)}" r="${f(r)}" fill="${c}" ${extra}/>`;
const delay = (R, max = 4) => `style="animation-delay:-${f(R() * max)}s"`;

function fireflies(R, n, y0 = 120, y1 = 240, col = '#fff7a8') {
  let s = '';
  for (let i = 0; i < n; i++) s += `<circle class="ff" cx="${f(10 + R() * 380)}" cy="${f(y0 + R() * (y1 - y0))}" r="${f(1.2 + R() * 1.6)}" fill="${col}" ${delay(R, 6)}/>`;
  return s;
}
function clouds(R, n, P, y0 = 20, y1 = 120) {
  let s = '';
  for (let i = 0; i < n; i++) {
    const x = R() * 400, y = y0 + R() * (y1 - y0), k = 0.6 + R() * 0.9;
    s += `<g class="drift" ${delay(R, 40)} opacity=".85" transform="translate(${f(x)} ${f(y)}) scale(${f(k)})">${circ(0, 0, 14, '#fff')}${circ(16, -6, 17, '#fff')}${circ(34, 0, 13, '#fff')}${rect(-12, 0, 56, 12, '#fff', 'rx="6"')}</g>`;
  }
  return s;
}

const BODY = {
  forest(R, P, t) {
    let s = ridge(R, P.far, 150, 22) + ridge(R, P.mid, 175, 18);
    for (let i = 0; i < 16; i++) s += pine(15 + i * 25 + R() * 12, 178 + R() * 14, 38 + R() * 26, P.leaf);
    s += ridge(R, P.near, 218, 14);
    for (const x of [30, 110, 300, 375]) s += pine(x, 262, 78 + R() * 40, P.near);
    s += `<polygon points="170,0 205,0 250,260 150,260" fill="#fff" opacity=".07"/>`;
    for (let i = 0; i < 5; i++) { const x = 60 + R() * 280, y = 238 + R() * 14; s += `<g class="pulse" ${delay(R)}>${rect(x - 1, y, 2, 6, '#e8dcff')}<path d="M${f(x - 6)} ${f(y)} q6 -9 12 0Z" fill="${['#ff8fd0', '#8fe8ff', '#ffd27a'][i % 3]}"/></g>`; }
    return s + (t === 'day' ? '' : fireflies(R, 16));
  },
  castle(R, P, t) {
    let s = ridge(R, P.far, 160, 16);
    s += `<path d="M120 250 Q200 150 280 250Z" fill="${P.mid}"/>`;
    const w = P.wall, r = P.roof, win = (x, y) => `<rect class="pulse" x="${x}" y="${y}" width="5" height="8" rx="2.5" fill="${P.glow}" ${delay(R)}/>`;
    s += rect(176, 112, 48, 100, w) + `<path d="M170 114 L200 56 L230 114Z" fill="${r}"/>` + rect(199, 38, 1.6, 20, '#fff') + `<path d="M200.6 38 l16 5 l-16 5Z" fill="#ffd36a" class="flag"/>`;
    for (const [x, ox] of [[132, 0], [246, 0]]) s += rect(x, 138, 22, 74, w) + `<path d="M${x - 5} 140 L${x + 11} 100 L${x + 27} 140Z" fill="${r}"/>`;
    s += rect(154, 168, 24, 44, w) + rect(222, 168, 24, 44, w);
    s += win(195, 130) + win(205, 130) + win(198, 160) + win(139, 156) + win(253, 156) + win(160, 182) + win(231, 182);
    s += `<path d="M190 212 v-24 a10 10 0 0 1 20 0 v24Z" fill="#3a2670"/>`;
    s += ridge(R, P.near, 222, 10) + `<path d="M130 262 Q200 220 270 262Z" fill="${P.near}"/>`;
    for (let i = 0; i < 6; i++) s += `<g class="float" ${delay(R, 8)}>${circ(30 + R() * 340, 70 + R() * 90, 3.4, '#ffb347')}</g>`;
    return s + fireflies(R, 10, 90, 200, '#ffe9a8');
  },
  sea(R, P, t) {
    let s = rect(0, 118, 400, 150, P.far);
    s += `<ellipse cx="310" cy="136" rx="18" ry="3" fill="#fff" opacity=".35" class="pulse"/><ellipse cx="310" cy="146" rx="10" ry="2" fill="#fff" opacity=".25"/>`;
    const wave = (y, c, op, cls) => { let d = `M0 ${y}`; for (let x = 0; x < 800; x += 40) d += ` q10 -8 20 0 t20 0`; return `<path class="${cls}" d="${d} V270 H0Z" fill="${c}" opacity="${op}"/>`; };
    s += wave(138, P.mid, 0.9, 'wave w1') + `<g class="bob" ${delay(R)}><path d="M165 150 h54 l-8 12 h-38Z" fill="#8a4b2a"/>${rect(190, 106, 2, 44, '#3a2a1a')}<path d="M192 108 l26 38 h-26Z" fill="#fff6e6"/><path d="M189 114 l-20 32 h20Z" fill="#ffe0f0"/></g>`;
    s += wave(168, P.mid, 1, 'wave w2') + wave(196, P.near, 0.95, 'wave w3') + wave(226, P.near, 1, 'wave w4');
    for (let i = 0; i < 12; i++) s += `<circle class="bub" cx="${f(10 + R() * 380)}" cy="${f(190 + R() * 60)}" r="${f(1.5 + R() * 3)}" fill="none" stroke="#fff" stroke-opacity=".6" ${delay(R, 6)}/>`;
    return s;
  },
  mountain(R, P, t) {
    let s = '';
    const peak = (x, y, w, c) => `<path d="M${x - w} 262 L${x} ${y} L${x + w} 262Z" fill="${c}"/><path d="M${x} ${y} l${-w * 0.2} ${w * 0.32} l${w * 0.1} -${w * 0.06} l${w * 0.1} ${w * 0.12} l${w * 0.1} -${w * 0.12} l${w * 0.1} ${w * 0.06}Z" fill="#fff" opacity=".92"/>`;
    s += peak(90, 90, 110, P.far) + peak(300, 70, 120, P.far) + peak(200, 120, 130, P.mid) + clouds(R, 4, P, 60, 130);
    s += ridge(R, P.near, 215, 14) + `<path d="M150 262 q0 -48 46 -48 q46 0 46 48Z" fill="#150f35"/><path d="M168 262 q0 -30 28 -30 q28 0 28 30Z" fill="#ff9a3c" opacity=".85" class="pulse"/>`;
    for (let i = 0; i < 5; i++) s += pine(20 + i * 30, 262, 50 + R() * 20, P.near) + pine(300 + i * 24, 262, 50 + R() * 20, P.near);
    return s;
  },
  village(R, P, t) {
    let s = ridge(R, P.far, 165, 14) + ridge(R, P.mid, 190, 10);
    const house = (x, y, w, h, c) => rect(x, y, w, h, c) + `<path d="M${x - 5} ${y + 1} L${x + w / 2} ${y - h * 0.6} L${x + w + 5} ${y + 1}Z" fill="${P.roof}"/>` + rect(x + w * 0.2, y + h * 0.3, w * 0.22, h * 0.26, P.glow, 'class="pulse"') + rect(x + w * 0.58, y + h * 0.5, w * 0.22, h * 0.5, '#4a2d6e', 'rx="2"');
    s += house(40, 190, 50, 40, '#e8d4ff') + house(150, 178, 62, 52, '#ffe6d1') + house(270, 192, 46, 38, '#d8ecff');
    s += rect(182, 148, 8, 18, '#6d5a8a');
    for (let i = 0; i < 4; i++) s += `<circle class="smoke" cx="186" cy="146" r="${5 + i * 2}" fill="#fff" opacity=".4" ${delay(R, 4)}/>`;
    s += ridge(R, P.near, 232, 8) + `<path d="M170 262 Q200 232 260 224 L270 224 Q210 238 215 262Z" fill="#c8a56a" opacity=".8"/>`;
    for (const x of [120, 340]) s += rect(x, 206, 2, 30, '#2a1a3a') + circ(x + 1, 204, 4, '#ffd36a', 'class="pulse"') + pine(x - 32, 238, 44, P.near);
    return s + fireflies(R, 8, 150, 235);
  },
  sky(R, P, t) {
    let s = clouds(R, 7, P, 60, 220);
    ['#ff6b8b', '#ffb36b', '#ffe86b', '#7be08a', '#6bc8ff', '#a58bff'].forEach((c, i) => { s += `<path d="M${40 + i * 4} 250 A${160 - i * 4} ${130 - i * 4} 0 0 1 ${360 - i * 4} 250" fill="none" stroke="${c}" stroke-width="4" opacity=".4"/>`; });
    const isle = (x, y, k) => `<g class="float" ${delay(R, 8)} transform="translate(${x} ${y}) scale(${k})"><path d="M-40 0 Q0 -14 40 0 L24 30 Q0 52 -24 30Z" fill="#6d4a8c"/><path d="M-40 0 Q0 -14 40 0 Q0 8 -40 0Z" fill="#6fd08a"/>${rect(-8, -34, 16, 30, P.wall)}<path d="M-12 -32 L0 -52 L12 -32Z" fill="${P.roof}"/>${rect(-2, -22, 4, 6, P.glow)}</g>`;
    s += isle(110, 130, 1) + isle(300, 90, 0.7) + isle(240, 200, 0.55);
    return s;
  },
  cave(R, P, t) {
    let s = rect(0, 0, 400, 260, '#120a2e') + `<ellipse cx="200" cy="150" rx="150" ry="110" fill="#2a1860" opacity=".6"/>`;
    for (let i = 0; i < 14; i++) { const x = i * 30 + R() * 10, h = 24 + R() * 60; s += `<path d="M${x} 0 h${22 + R() * 10} L${x + 12} ${h}Z" fill="#241450"/>`; }
    s += `<path d="M0 260 V215 Q100 190 200 210 T400 205 V260Z" fill="#1a1040"/>`;
    s += `<ellipse cx="200" cy="232" rx="80" ry="12" fill="#6fe8ff" opacity=".35" class="pulse"/>`;
    const cr = (x, y, h, c) => `<g class="pulse" ${delay(R)}><path d="M${x - 8} ${y} L${x - 4} ${y - h} L${x + 2} ${y - h * 0.8} L${x + 8} ${y}Z" fill="${c}" opacity=".95"/><path d="M${x + 6} ${y} L${x + 10} ${y - h * 0.6} L${x + 16} ${y}Z" fill="${c}" opacity=".7"/></g>`;
    [[60, 225, 60, '#ff7ad9'], [90, 232, 36, '#7affd9'], [330, 224, 66, '#7ab8ff'], [300, 234, 34, '#ff7ad9'], [200, 218, 44, '#ffe27a'], [150, 236, 26, '#7ab8ff']].forEach(([x, y, h, c]) => { s += cr(x, y, h, c); });
    return s + fireflies(R, 14, 60, 220, '#b8f0ff');
  },
  garden(R, P, t) {
    let s = ridge(R, P.far, 170, 12) + ridge(R, P.mid, 196, 10);
    s += `<path d="M110 250 V120 Q200 40 290 120 V250" fill="none" stroke="#2f7a52" stroke-width="10"/>`;
    for (let i = 0; i < 18; i++) { const a = Math.PI * (i / 17), x = 200 - Math.cos(a) * 90, y = 130 - Math.sin(a) * 78; s += circ(x, y, 5 + R() * 3, ['#ff8fb8', '#ffd0e8', '#fff'][i % 3]); }
    s += `<ellipse cx="200" cy="232" rx="42" ry="10" fill="#9a8ad8"/><ellipse cx="200" cy="228" rx="34" ry="7" fill="#7be0ff" opacity=".8"/>${rect(197, 190, 6, 38, '#b7a8ee')}<path d="M200 190 q-22 -6 -26 22 M200 190 q22 -6 26 22" fill="none" stroke="#bff3ff" stroke-width="2" class="pulse"/>`;
    s += ridge(R, P.near, 240, 8);
    const cols = ['#ff8fb8', '#ffd36a', '#b69cff', '#7be0ff', '#ff9a6a'];
    for (let i = 0; i < 22; i++) { const x = 10 + R() * 380, y = 232 + R() * 26; s += rect(x - 0.7, y, 1.4, 14, '#2f7a52') + `<g class="${i % 3 ? 'sway' : 'pulse'}" ${delay(R)}>${circ(x, y, 3.6 + R() * 2.6, cols[i % 5])}${circ(x, y, 1.4, '#fff7c2')}</g>`; }
    for (let i = 0; i < 4; i++) s += `<g class="flutter" ${delay(R, 6)} transform="translate(${f(60 + R() * 280)} ${f(110 + R() * 90)})"><path d="M0 0 l-9 -7 l1 10Z M0 0 l9 -7 l-1 10Z" fill="${cols[i]}"/></g>`;
    return s;
  },
};

export function scene(name = 'forest', time = 'night', seed = 1) {
  const id = 'sc' + uid++;
  const P = PAL[time] || PAL.night, R = rng(seed * 7919 + name.length * 31 + time.length);
  const night = time === 'night' || time === 'dusk';
  let s = `<svg viewBox="0 0 400 260" preserveAspectRatio="xMidYMid slice" class="scene" role="img" aria-hidden="true"><defs><linearGradient id="${id}" x1="0" y1="0" x2="0" y2="1">${P.sky.map((c, i) => `<stop offset="${i / (P.sky.length - 1)}" stop-color="${c}"/>`).join('')}</linearGradient><radialGradient id="${id}m"><stop offset="0" stop-color="${P.glow}" stop-opacity=".9"/><stop offset="1" stop-color="${P.glow}" stop-opacity="0"/></radialGradient></defs><rect width="400" height="260" fill="url(#${id})"/>`;
  if (night) for (let i = 0; i < 30; i++) s += `<circle class="tw" cx="${f(R() * 400)}" cy="${f(R() * 140)}" r="${f(0.5 + R() * 1.3)}" fill="#fff" ${delay(R, 4)}/>`;
  if (time === 'night') s += `<circle cx="318" cy="52" r="46" fill="url(#${id}m)"/><circle cx="318" cy="52" r="19" fill="#fff6d6"/><circle cx="311" cy="46" r="19" fill="${P.sky[1]}" opacity=".0"/>`;
  else s += `<circle cx="${time === 'dusk' ? 90 : 300}" cy="${time === 'day' ? 50 : 100}" r="60" fill="url(#${id}m)"/><circle cx="${time === 'dusk' ? 90 : 300}" cy="${time === 'day' ? 50 : 100}" r="${time === 'day' ? 20 : 24}" fill="#fff4c4"/>`;
  s += (BODY[name] || BODY.forest)(R, P, time);
  return s + '</svg>';
}
