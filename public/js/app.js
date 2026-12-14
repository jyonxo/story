import { Sky } from './stars.js';
import { Music, STYLES as MSTYLES } from './audio.js';
import { Book, computeLayout } from './book.js';
import { openCover } from './cover.js';
import { tokenize, paginate, pageHtml } from './novel.js';
import { scene } from './scenes.js';
import { SAMPLE } from './sample.js';
import { SAMPLE_NIGHT } from './sample-night.js';
import { TRICKY, ALL_TRICKY, hintFor } from './tricky.js';
import { generate, loadShelf, saveToShelf, removeFromShelf, esc, mark, plain, speak } from './story.js';

const $ = (s, r = document) => r.querySelector(s);
const el = (html) => { const t = document.createElement('template'); t.innerHTML = html.trim(); return t.content.firstElementChild; };

const CHARS = [
  ['princess', '👸', 'Princess'], ['prince', '🤴', 'Prince'], ['fairy', '🧚', 'Fairy'], ['wizard', '🧙', 'Wizard'],
  ['mermaid', '🧜', 'Mermaid'], ['elf', '🧝', 'Elf'], ['dragon', '🐉', 'Dragon'], ['unicorn', '🦄', 'Unicorn'],
  ['fox', '🦊', 'Fox'], ['owl', '🦉', 'Owl'], ['cat', '🐱', 'Cat'], ['bunny', '🐰', 'Bunny'], ['bear', '🐻', 'Bear'], ['robot', '🤖', 'Robot'],
];
const emojiOf = (kind) => (CHARS.find((c) => c[0] === kind) || [0, '✨'])[1];
const THEMES = ['an enchanted forest', 'a moon castle', 'under the sea', 'a kingdom in the clouds', 'a dragon mountain', 'a crystal cave', 'a magic garden', 'a cozy village'];
const LEVELS = [['A1', 'Beginner'], ['A2', 'Elementary'], ['B1', 'Intermediate'], ['B2', 'Upper-int.'], ['C1', 'Advanced'], ['C2', 'Novel reader']];
const MODES = [['classic', '☀️ Fairy tale', 'Warm, magical and gentle'], ['night', '🌙 Night mystery', 'Clues, secrets and suspense. Gripping, never too dark']];
const STYLES = [['picture', '🖼 Picture book', 'Illustrated pages, each with a teaching note'], ['novel', '📖 Novel', 'Text only, flowing like a real book. Tap words for meanings']];
const LENGTHS = [['short', 'Short', '6 pages'], ['medium', 'Medium', '8 pages'], ['long', 'Long', '10 pages']];
const LANGS = [['English', 'English (no translation)'], ['Spanish', 'Español'], ['Portuguese', 'Português'], ['French', 'Français'], ['German', 'Deutsch'], ['Italian', 'Italiano'], ['Russian', 'Русский'], ['Ukrainian', 'Українська'], ['Polish', 'Polski'], ['Turkish', 'Türkçe'], ['Arabic', 'العربية'], ['Hindi', 'हिन्दी'], ['Chinese', '中文'], ['Japanese', '日本語'], ['Korean', '한국어'], ['Vietnamese', 'Tiếng Việt'], ['Thai', 'ภาษาไทย'], ['Indonesian', 'Bahasa Indonesia'], ['Filipino', 'Filipino']];
const LOAD_MSGS = ['The storyteller is waking up…', 'Sprinkling a little stardust…', 'Choosing the perfect words…', 'Asking the moon for ideas…', 'Dipping the quill in silver ink…', 'Painting the pictures…', 'Almost ready, turn the page soon…'];
const TONE_ICON = { warm: '☀️', cool: '❄️', neutral: '💬' };
const TONE_LABEL = { warm: 'Warm & friendly', cool: 'Cold or reluctant', neutral: 'Neutral' };

const sky = new Sky($('#sky'));
const music = new Music();
const prefs = (() => { try { return JSON.parse(localStorage.getItem('ouw.prefs')) || {}; } catch { return {}; } })();
const savePrefs = () => { try { localStorage.setItem('ouw.prefs', JSON.stringify(prefs)); } catch {} };
const sfx = { turn: () => music.swish(), tap: () => music.tap() };

// ---------------- screens ----------------
const screens = ['cover', 'home', 'setup', 'loading', 'reader'];
let book = null, current = null, cur = 'cover';
function show(name) {
  cur = name;
  for (const s of screens) $('#' + s).classList.toggle('hidden', s !== name);
  $('#topbtns').classList.toggle('hidden', name === 'cover');
  if (name !== 'reader') { $('#langtab').classList.add('hidden'); document.body.classList.remove('has-tab', 'night'); hidePop(); }
  $('#' + name).classList.add('enter'); setTimeout(() => $('#' + name).classList.remove('enter'), 700);
  if (name !== 'reader' && book) { book.destroy(); book = null; speechSynthesis?.cancel?.(); }
  if (name === 'home') { renderShelf(); document.querySelectorAll('#homebook .ob-page').forEach((e) => (e.scrollTop = 0)); }
  if (name === 'setup') { $('#ob-left').scrollTop = $('#ob-right').scrollTop = 0; setObPage(0, true); }
}

// ---------------- the setup book: two pages, move between them ----------------
const obEl = () => $('#form');
let obPage = 0;
const wideBook = () => matchMedia('(min-width: 880px)').matches;
function setObPage(i, instant) {
  const f = obEl(); obPage = Math.max(0, Math.min(1, i));
  if (instant) f.classList.add('dragging');
  f.classList.toggle('on-right', obPage === 1);
  if (instant) requestAnimationFrame(() => requestAnimationFrame(() => f.classList.remove('dragging')));
  $('#ob-pg').textContent = `${obPage + 1} / 2`; $('#ob-prev').disabled = obPage === 0; $('#ob-next').disabled = obPage === 1;
}
$('#ob-prev').onclick = () => { sfx.turn(); setObPage(0); };
$('#ob-next').onclick = () => { sfx.turn(); setObPage(1); };
addEventListener('keydown', (e) => {
  if (cur !== 'setup' || wideBook() || e.target.matches('input,textarea,select')) return;
  if (e.key === 'ArrowRight') setObPage(1); else if (e.key === 'ArrowLeft') setObPage(0);
});
{ // swipe the pages like a book: the page follows your finger, then settles
  let sw = null, swiped = false;
  const f = obEl(), track = f.querySelector('.ob-track');
  f.addEventListener('pointerdown', (e) => { if (wideBook() || e.pointerType !== 'touch') return; sw = { id: e.pointerId, x: e.clientX, y: e.clientY, on: false, lx: e.clientX, lt: performance.now(), v: 0 }; });
  addEventListener('pointermove', (e) => {
    if (!sw || e.pointerId !== sw.id) return;
    const dx = e.clientX - sw.x, dy = e.clientY - sw.y;
    if (!sw.on) { if (Math.abs(dx) < 10 || Math.abs(dx) < Math.abs(dy) * 1.3) { if (Math.abs(dy) > 12) sw = null; return; } sw.on = true; f.classList.add('dragging'); }
    const w = f.clientWidth, now = performance.now();
    sw.v = ((e.clientX - sw.lx) / Math.max(1, now - sw.lt)) * 0.6 + sw.v * 0.4; sw.lx = e.clientX; sw.lt = now;
    let x = -obPage * w + dx; if (x > 0) x *= 0.3; if (x < -w) x = -w + (x + w) * 0.3;
    track.style.transform = `translateX(${x}px)`;
  }, { passive: true });
  const end = (e) => {
    if (!sw || e.pointerId !== sw.id) return; const s = sw; sw = null; if (!s.on) return;
    const dx = e.clientX - s.x, w = f.clientWidth; swiped = true; setTimeout(() => (swiped = false), 60);
    let to = obPage; if (dx < -w * 0.2 || s.v < -0.45) to = 1; else if (dx > w * 0.2 || s.v > 0.45) to = 0;
    f.classList.remove('dragging'); track.style.transform = ''; if (to !== obPage) sfx.turn(); setObPage(to);
  };
  addEventListener('pointerup', end); addEventListener('pointercancel', end);
  f.addEventListener('click', (e) => { if (swiped) { e.stopPropagation(); e.preventDefault(); } }, true);
  // tabbing or tapping into a field on the other page moves to that page; the clipped frame never scrolls on its own
  f.addEventListener('focusin', (e) => { const pg = e.target.closest?.('.ob-page'); if (pg && !wideBook()) setObPage(pg.id === 'ob-right' ? 1 : 0); });
  f.addEventListener('scroll', () => { f.scrollLeft = 0; f.scrollTop = 0; });
}

// ---------------- cover ----------------
$('#closed-book').addEventListener('click', async (e) => {
  const b = $('#closed-book'); if (b.classList.contains('opening') || b.dataset.busy) return; b.dataset.busy = '1';
  const r = b.getBoundingClientRect(); sky.burst(r.left + r.width / 2, r.top + r.height / 2, 60);
  await music.start(); music.magic();
  const hint = document.querySelector('.tap-hint'); if (hint) { hint.style.transition = 'opacity .3s'; hint.style.opacity = '0'; }
  const cover = $('#cover'), setup = $('#home');
  // build the setup book now, invisibly under the cover, so its layout cost is not paid in the middle of the animation
  show('home'); setup.classList.remove('enter'); setup.style.opacity = '0'; $('#topbtns').classList.add('hidden');
  cover.classList.remove('hidden'); Object.assign(cover.style, { zIndex: 5, pointerEvents: 'none' });
  await new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r)));
  const fr = $('#homebook').getBoundingClientRect();
  openCover(b, {
    frame: { cx: fr.left + fr.width / 2, cy: fr.top + fr.height / 2, w: fr.width, h: fr.height, wide: wideBook() },
    // the real book fades in over the one that has just opened, at exactly the same size
    onFade: (a) => { setup.style.opacity = String(a); if (a > 0.02) $('#topbtns').classList.remove('hidden'); },
    onDone: () => { cover.classList.add('hidden'); cover.style.zIndex = cover.style.pointerEvents = ''; if (hint) hint.style.opacity = ''; setup.style.opacity = ''; delete b.dataset.busy; },
  });
});

// ---------------- setup form ----------------
const form = { chars: [], theme: THEMES[1], words: [], level: 'C1', length: 'medium', mode: 'classic', style: 'picture', styleTouched: false, helpLang: 'English', ...prefs.form };
form.chars = (form.chars || []).filter((c) => CHARS.some((x) => x[0] === c.kind)).slice(0, 3);

function renderChars() {
  $('#chars').replaceChildren(...CHARS.map(([kind, emo, label]) => {
    const on = form.chars.some((c) => c.kind === kind);
    const b = el(`<button type="button" class="card${on ? ' on' : ''}" aria-pressed="${on}"><span class="e">${emo}</span><span>${label}</span></button>`);
    b.onclick = () => {
      const i = form.chars.findIndex((c) => c.kind === kind);
      if (i >= 0) form.chars.splice(i, 1); else if (form.chars.length < 3) form.chars.push({ kind, name: '' }); else return toast('Three characters is plenty for one tale ✨');
      sfx.tap(); renderChars();
    };
    return b;
  }));
  $('#names').replaceChildren(...form.chars.map((c) => {
    const row = el(`<label class="nm"><span>${emojiOf(c.kind)}</span><input type="text" maxlength="24" placeholder="Name your ${esc(c.kind)} (optional)" value="${esc(c.name)}"></label>`);
    row.querySelector('input').oninput = (e) => { c.name = e.target.value; };
    return row;
  }));
}
function renderThemes() {
  $('#themes').replaceChildren(...THEMES.map((t) => {
    const b = el(`<button type="button" class="chip${form.theme === t && !$('#theme-custom').value ? ' on' : ''}">${t.replace(/^an? /, '')[0].toUpperCase() + t.replace(/^an? /, '').slice(1)}</button>`);
    b.onclick = () => { form.theme = t; $('#theme-custom').value = ''; sfx.tap(); renderThemes(); };
    return b;
  }));
}
function renderWords() {
  $('#wordchips').replaceChildren(...form.words.map((w, i) => {
    const c = el(`<span class="wchip">${esc(w)} <button type="button" aria-label="Remove ${esc(w)}">×</button></span>`);
    c.querySelector('button').onclick = () => { form.words.splice(i, 1); renderWords(); };
    return c;
  }));
  $('#wordinput').placeholder = form.words.length ? (form.words.length < 3 ? 'add another…' : '') : 'e.g. interesting';
  $('#wordinput').disabled = form.words.length >= 3;
  renderTricky();
}
function renderTricky() {
  const box = $('#tricky-list');
  box.replaceChildren(...TRICKY.map((c) => {
    const sec = el(`<div class="tcat"><h4>${c.cat}</h4><div class="tgrid"></div></div>`);
    sec.querySelector('.tgrid').append(...c.items.map((it) => {
      const on = form.words.some((w) => w.toLowerCase() === it.w.toLowerCase());
      const b = el(`<button type="button" class="tcard${on ? ' on' : ''}" aria-pressed="${on}"><b>${esc(it.w)}</b><span>${esc(it.g)}</span></button>`);
      b.onclick = () => toggleWord(it.w);
      return b;
    }));
    return sec;
  }));
}
function toggleWord(w) {
  const i = form.words.findIndex((x) => x.toLowerCase() === w.toLowerCase());
  if (i >= 0) form.words.splice(i, 1);
  else if (form.words.length >= 3) return toast('Three magic words is the maximum ✨');
  else { form.words.push(w); sfx.tap(); }
  renderWords();
}
$('#surprise').onclick = () => {
  const pool = ALL_TRICKY.filter((i) => !form.words.some((w) => w.toLowerCase() === i.w.toLowerCase()));
  if (form.words.length >= 3 || !pool.length) return toast('Three magic words is the maximum ✨');
  const it = pool[(Math.random() * pool.length) | 0]; toggleWord(it.w); toast(`✨ ${it.w}: ${it.g}`);
};
function addWord() {
  const inp = $('#wordinput'), w = inp.value.replace(/[,;]/g, ' ').trim();
  if (w && form.words.length < 3 && !form.words.some((x) => x.toLowerCase() === w.toLowerCase())) { form.words.push(w); sky.burst(inp.getBoundingClientRect().left + 20, inp.getBoundingClientRect().top, 10); sfx.tap(); }
  inp.value = ''; renderWords();
}
$('#wordinput').addEventListener('keydown', (e) => { if (e.key === 'Enter' || e.key === ',') { e.preventDefault(); addWord(); } else if (e.key === 'Backspace' && !e.target.value && form.words.length) { form.words.pop(); renderWords(); } });
$('#wordinput').addEventListener('blur', addWord);
$('#wordbox').addEventListener('click', () => $('#wordinput').focus());
$('#theme-custom').addEventListener('input', renderThemes);
$('#levels').replaceChildren(...LEVELS.map(([k, label]) => {
  const b = el(`<button type="button" data-k="${k}"><b>${k}</b><small>${label}</small></button>`);
  b.onclick = () => { form.level = k; if (!form.styleTouched) { form.style = k === 'C1' || k === 'C2' ? 'novel' : 'picture'; syncStyles(); } sfx.tap(); syncLevels(); };
  return b;
}));
const syncLevels = () => [...$('#levels').children].forEach((b) => b.classList.toggle('on', b.dataset.k === form.level));
$('#lengths').replaceChildren(...LENGTHS.map(([k, label, sub]) => {
  const b = el(`<button type="button" data-k="${k}"><b>${label}</b><small>${sub}</small></button>`);
  b.onclick = () => { form.length = k; sfx.tap(); syncLengths(); };
  return b;
}));
const duo = (box, list, key, onPick) => box.replaceChildren(...list.map(([k, title, sub]) => {
  const b = el(`<button type="button" data-k="${k}" class="${k === 'night' ? 'night' : ''}"><b>${title}</b><small>${sub}</small></button>`);
  b.onclick = () => { form[key] = k; onPick?.(); sfx.tap(); syncDuo(); };
  return b;
}));
const syncDuo = () => { for (const [id, key] of [['#modes', 'mode'], ['#styles', 'style']]) [...$(id).children].forEach((b) => b.classList.toggle('on', b.dataset.k === form[key])); if (typeof syncLengths === 'function') try { syncLengths(); } catch {} };
const syncStyles = syncDuo;
duo($('#modes'), MODES, 'mode');
duo($('#styles'), STYLES, 'style', () => { form.styleTouched = true; });
const LEN_SUB = { picture: { short: '6 pages', medium: '8 pages', long: '10 pages' }, novel: { short: '~700 words', medium: '~1,300 words', long: '~2,000 words' } };
const syncLengths = () => [...$('#lengths').children].forEach((b) => { b.classList.toggle('on', b.dataset.k === form.length); b.querySelector('small').textContent = LEN_SUB[form.style]?.[b.dataset.k] || ''; });
$('#helplang').replaceChildren(...LANGS.map(([v, l]) => el(`<option value="${v}">${l}</option>`)));
$('#helplang').onchange = (e) => { form.helpLang = e.target.value; };

function initForm() {
  renderChars(); renderThemes(); renderWords(); syncLevels(); syncLengths(); syncDuo();
  $('#helplang').value = form.helpLang; $('#confusion').value = form.confusion || '';
}
initForm();

const showErr = (m) => { const e = $('#err'); e.textContent = m; e.classList.toggle('hidden', !m); };
$('#form').addEventListener('submit', async (e) => {
  e.preventDefault(); addWord(); showErr('');
  if (!form.chars.length) { const m = 'Choose at least one character to star in your story.'; setObPage(0); showErr(m); return toast(m); }
  if (!form.words.length) { setObPage(1); return showErr('Add at least one magic word, like “interesting”.'); }
  form.confusion = $('#confusion').value.trim();
  const theme = $('#theme-custom').value.trim() || form.theme;
  prefs.form = { ...form, words: [] }; savePrefs();
  await write({ characters: form.chars, theme, words: form.words, hints: form.words.map(hintFor).filter(Boolean), level: form.level, length: form.length, mode: form.mode, style: form.style, helpLang: form.helpLang, confusion: form.confusion, variant: 0 });
});
$('#btn-sample').onclick = () => openStory(SAMPLE);
$('#btn-sample2').onclick = () => openStory(SAMPLE_NIGHT);
$('#btn-new').onclick = () => { sfx.tap(); initForm(); show('setup'); };

async function write(params) {
  show('loading'); sky.burst(innerWidth / 2, innerHeight / 2, 40); music.setMood('mystery'); music.magic();
  const slow = params.style === 'novel' || params.length === 'long' || params.helpLang !== 'English';
  let i = 0; const msg = $('#load-msg'); msg.textContent = LOAD_MSGS[0];
  const t = setInterval(() => { msg.textContent = LOAD_MSGS[++i % LOAD_MSGS.length]; if (slow && i === 4) toast('Rich stories take up to a minute ✨'); }, 2600);
  try {
    const story = await generate(params); story.params = params;
    saveToShelf(story); initForm();
    openStory(story);
  } catch (err) {
    show('setup'); initForm(); setObPage(1, true);
    showErr(err.message + (err.code === 'no_key' || err.code === 'no_api' ? ' You can still read the sample story below.' : ''));
  } finally { clearInterval(t); }
}

function renderShelf() {
  const list = loadShelf(), box = $('#shelf-list');
  const bd = $('#shelf-badge'); bd.textContent = list.length; bd.classList.toggle('hidden', !list.length);
  if (!list.length) { box.innerHTML = '<p class="empty">No stories yet. The ones you make are saved here, so you can read them again for free.</p>'; return; }
  box.replaceChildren(...list.map((s) => {
    const row = el(`<div class="book-row"><button class="open"><span class="e">${s.mode === 'night' ? '🌙' : ''}${(s.cast || []).map((c) => emojiOf(c.kind)).join('')}</span><span><b>${esc(s.title)}</b><small>${esc((s.magicWords || []).join(', '))} · ${esc(s.level || '')} · ${new Date(s.saved || Date.now()).toLocaleDateString()}</small></span></button><button class="del" aria-label="Delete ${esc(s.title)}">🗑</button></div>`);
    row.querySelector('.open').onclick = () => openStory(s);
    row.querySelector('.del').onclick = () => { removeFromShelf(s.id); renderShelf(); initForm(); };
    return row;
  }));
}

// ---------------- building the pages ----------------
function actors(story, idx) { return `<div class="actors n${idx.length}">${idx.map((i, k) => `<span class="actor" style="--d:${k * 0.7}s" title="${esc(story.cast[i]?.name || '')}">${emojiOf(story.cast[i]?.kind)}</span>`).join('')}</div>`; }
const pageNum = (n) => `<span class="pn">${n}</span>`;

// language view: 'en' or 'n' (the learner's own language, when the story is bilingual)
let view = 'en', refreshers = [];
const T = (en, n) => (view === 'n' && n ? n : en);
const reg = (node, fn) => { fn(); refreshers.push(fn); return node; };

const tm = (story, t) => (story.mode === 'night' && (t === 'day' || t === 'dawn') ? 'dusk' : t);
function titlePage(story) {
  const p0 = story.pages[0] || {};
  const novel = story.style === 'novel';
  const node = el(`<div class="page title-page${novel ? ' noart' : ''}">${novel ? '' : `<div class="art tall">${scene(p0.scene, tm(story, p0.time), 7)}${actors(story, (p0.chars?.length ? p0.chars : story.cast.map((_, i) => i)))}</div>`}
    <div class="body center">${novel ? (story.mode === 'night' ? '<div class="moon-orn"></div>' : '') : ''}<div class="orn-top">✦ ❦ ✦</div><h2 class="h-fancy big"></h2>${novel ? `<div class="cast-row">${story.cast.map((c) => emojiOf(c.kind)).join(' ')}</div>` : ''}
    <p class="by">A story to learn <b>${esc((story.magicWords || []).join(' · '))}</b></p>
    <p class="hint-turn">Swipe the page, or tap › to turn it</p></div></div>`);
  return reg(node, () => { node.querySelector('h2').textContent = T(story.title, story.titleN); });
}
function storyPage(story, p, n) {
  const tone = p.note?.tone || 'neutral';
  const node = el(`<div class="page story-page${(p.text || '').length > 420 ? ' dense' : ''}" data-mood="${p.mood}"><div class="art">${scene(p.scene, tm(story, p.time), n * 13 + 3)}${actors(story, p.chars?.length ? p.chars : [0])}</div>
    <div class="body"><p class="txt${n === 1 ? ' first' : ''}"></p><div class="slot"></div></div>
    <button class="say read" aria-label="Read the page aloud in English" title="Listen (English)">🔊</button>${pageNum(n + 1)}</div>`);
  const txt = node.querySelector('.txt'), slot = node.querySelector('.slot');
  node.querySelector('.read').onclick = () => { speak(p.text); music.tap(); };
  const ping = (k) => { const r = k.getBoundingClientRect(); sky.burst(r.left + r.width / 2, r.top, 18); music.tap(); const nt = node.querySelector('.note'); if (nt) { nt.classList.remove('ping'); void nt.offsetWidth; nt.classList.add('ping'); } if (view === 'en') speak(k.textContent); };
  txt.addEventListener('click', (e) => { const k = e.target.closest('.kw'); if (k) ping(k); });
  txt.addEventListener('keydown', (e) => { const k = e.target.closest('.kw'); if (k && e.key === 'Enter') ping(k); });
  return reg(node, () => {
    txt.innerHTML = mark(T(p.text, p.textN), tone);
    slot.innerHTML = p.note ? `<aside class="note tone-${tone}"><div class="nh"><span class="ni">${TONE_ICON[tone]}</span><b>${TONE_LABEL[tone]}</b></div><p>${esc(T(p.note.explain, p.note.explainN))}</p>${p.note.better ? `<p class="better">Try: <q>${esc(p.note.better)}</q> <button class="say sm" data-say="${esc(p.note.better)}" aria-label="Listen">🔊</button></p>` : ''}</aside>` : '';
    slot.querySelectorAll('[data-say]').forEach((b) => (b.onclick = () => speak(b.dataset.say)));
  });
}
function wordPage(w, n) {
  const node = el(`<div class="page words-page"><div class="body scroll"></div>${pageNum(n + 1)}</div>`);
  const body = node.querySelector('.body');
  return reg(node, () => {
    body.innerHTML = `<div class="orn-top">✦ Magic word ✦</div><h2 class="bigword">${esc(w.word)}</h2>
    <ul class="senses">${w.senses.map((s) => `<li class="tone-${s.tone}"><span class="ni">${TONE_ICON[s.tone]}</span><div><b>${esc(T(s.meaning, s.meaningN))}</b><em>${esc(s.example)}</em></div><button class="say sm" data-say="${esc(s.example)}" aria-label="Listen">🔊</button></li>`).join('')}</ul>
    ${w.tip ? `<p class="tip">💡 ${esc(T(w.tip, w.tipN))}</p>` : ''}`;
    body.querySelectorAll('[data-say]').forEach((b) => (b.onclick = () => speak(b.dataset.say)));
  });
}
function quizPage(q, qi, total, n, score) {
  const node = el(`<div class="page quiz-page"><div class="body scroll"><div class="orn-top">✦ Quiz ${qi + 1} of ${total} ✦</div><h3 class="q">${esc(q.q)}</h3>
    <div class="opts">${q.options.map((o, i) => `<button class="opt" data-i="${i}">${esc(o)}</button>`).join('')}</div><p class="why hidden"></p></div>${pageNum(n + 1)}</div>`);
  const why = node.querySelector('.why'); let verdict = '';
  node.querySelectorAll('.opt').forEach((b) => (b.onclick = () => {
    if (node.dataset.done) return; node.dataset.done = 1;
    const i = +b.dataset.i, ok = i === q.answer; score(ok);
    node.querySelectorAll('.opt').forEach((o) => { o.disabled = true; if (+o.dataset.i === q.answer) o.classList.add('right'); });
    if (!ok) b.classList.add('wrong');
    verdict = ok ? '✨ Yes! ' : 'Not quite. '; why.textContent = verdict + T(q.why, q.whyN); why.classList.remove('hidden');
    const r = b.getBoundingClientRect(); ok ? (sky.burst(r.left + r.width / 2, r.top, 40), music.good()) : music.oops();
  }));
  return reg(node, () => { if (verdict) why.textContent = verdict + T(q.why, q.whyN); });
}
function endPage(story, n, getScore) {
  const node = el(`<div class="page end-page${story.style === 'novel' ? ' noart' : ''}">${story.style === 'novel' ? '' : `<div class="art">${scene('sky', 'night', 21)}</div>`}<div class="body center"><div class="orn-top">✦ ❦ ✦</div><h2 class="h-fancy big">The End</h2>
    <p class="score"></p><div class="end-btns"><button class="btn-gold sm" data-a="again">📖 Read again</button>${story.params ? '<button class="btn-ghost" data-a="another">🔄 Another version</button>' : ''}<button class="btn-ghost" data-a="new">✨ New story</button></div></div>${pageNum(n + 1)}</div>`);
  node.addEventListener('click', (e) => {
    const a = e.target.closest('[data-a]')?.dataset.a; if (!a) return;
    if (a === 'again') book.goTo(0); else if (a === 'new') { show('setup'); initForm(); } else if (a === 'another') write({ ...story.params, variant: (story.params.variant || 0) + 1 });
  });
  node.refresh = () => { const [s, t] = getScore(); node.querySelector('.score').textContent = t ? (s === t ? `Perfect! ${s} of ${t} right. You really understand it now ✨` : `Quiz: ${s} of ${t} right. Read the magic-word pages again to master it!`) : ''; };
  return node;
}

// ---------------- reader ----------------
function setView(v) {
  view = v; refreshers.forEach((f) => f());
  [...$('#langtab').children].forEach((b) => { const on = b.dataset.l === v; b.classList.toggle('on', on); b.setAttribute('aria-selected', on); });
  sfx.tap();
}
function openStory(story) {
  current = story; refreshers = []; view = 'en';
  show('reader');
  document.body.classList.toggle('night', story.mode === 'night');
  if (story.style === 'novel') return openNovel(story);
  let right = 0, answered = 0; const total = story.quiz?.length || 0;
  const score = (ok) => { answered++; if (ok) right++; end.refresh(); };
  const end = endPage(story, 0, () => [right, answered]);
  const pages = [titlePage(story)];
  story.pages.forEach((p, i) => pages.push(storyPage(story, p, i + 1)));
  (story.words || []).forEach((w) => pages.push(wordPage(w, pages.length)));
  (story.quiz || []).forEach((q, i) => pages.push(quizPage(q, i, total, pages.length, score)));
  pages.push(end); end.querySelector('.pn').textContent = pages.length;
  // language tab (only for bilingual stories)
  const lt = $('#langtab'), bi = !!story.bilingual;
  lt.classList.toggle('hidden', !bi);
  if (bi) {
    const nativeName = (LANGS.find((l) => l[0] === story.helpLang) || [0, story.helpLang])[1];
    lt.replaceChildren(...[['en', 'English'], ['n', nativeName]].map(([l, label]) => { const b = el(`<button type="button" role="tab" data-l="${l}">${esc(label)}</button>`); b.onclick = () => setView(l); return b; }));
    [...lt.children][0].classList.add('on');
  }
  document.body.classList.toggle('has-tab', bi);
  // map page index -> mood for the music
  const moods = pages.map((_, i) => (i >= 1 && i <= story.pages.length ? story.pages[i - 1].mood : i === 0 ? 'wonder' : 'tender'));
  const upd = (i) => {
    const total = pages.length, spread = book.spread;
    $('#pg').textContent = spread && i > 0 ? `${i} – ${Math.min(total, i + 1)} / ${total}` : `${i + 1} / ${total}`;
    $('#prev').disabled = book.f === 0; $('#next').disabled = spread ? book.f >= book.count : book.f >= book.count - 1;
    music.setMood(moods[i] || 'wonder');
  };
  book = new Book($('#bookwrap'), pages, { onTurn: upd, onFlip: () => { sfx.turn(); const r = $('#bookwrap').getBoundingClientRect(); sky.burst(r.left + r.width / 2, r.top + r.height / 2, 14); } });
  upd(0); music.setMood('wonder');
  if (!localStorage.getItem('ouw.tipped')) { toast('Swipe the page to turn it ✨'); localStorage.setItem('ouw.tipped', '1'); }
}
$('#prev').onclick = () => book?.prev();
$('#next').onclick = () => book?.next();

// ---------------- novel reader (text only, tappable words) ----------------
const pop = $('#pop');
let popFor = null;
function hidePop() { pop.classList.add('hidden'); popFor?.classList?.remove('active'); popFor = null; }
function showPop(target, html) {
  popFor?.classList?.remove('active'); popFor = target; target.classList.add('active');
  pop.innerHTML = html + '<button class="x" aria-label="Close">×</button>';
  pop.classList.remove('hidden');
  const r = target.getBoundingClientRect(), pw = pop.offsetWidth, ph = pop.offsetHeight, m = 10;
  let x = Math.min(Math.max(m, r.left + r.width / 2 - pw / 2), innerWidth - pw - m);
  let y = r.bottom + 10; if (y + ph > innerHeight - m) y = Math.max(m, r.top - ph - 10);
  pop.style.left = x + 'px'; pop.style.top = y + 'px';
  pop.querySelector('.x').onclick = hidePop;
  pop.querySelectorAll('[data-say]').forEach((b) => (b.onclick = () => speak(b.dataset.say)));
}
addEventListener('pointerdown', (e) => { if (!pop.classList.contains('hidden') && !e.target.closest('#pop,.kw,.gl')) hidePop(); });
addEventListener('keydown', (e) => { if (e.key === 'Escape') hidePop(); });
const sayBtn = (t) => `<button class="say sm" data-say="${esc(t)}" aria-label="Listen">🔊</button>`;

function markPop(story, el) {
  const m = story.marks?.[+el.dataset.m], tone = m?.tone || 'neutral';
  const phrase = (el.closest('.flow') && collectPhrase(el)) || el.textContent.trim();
  showPop(el, `<div class="ph tone-${tone}"><span class="ni">${TONE_ICON[tone]}</span>${TONE_LABEL[tone]}</div>
    <p class="pw">${esc(phrase)} ${view === 'en' ? sayBtn(phrase) : ''}</p>
    ${m?.explain ? `<p>${esc(T(m.explain, m.explainN))}</p>${m.better ? `<p class="better">Try: <q>${esc(m.better)}</q> ${sayBtn(m.better)}</p>` : ''}` : ''}`);
}
// the whole marked phrase = all adjacent <mark>s with the same data-m
function collectPhrase(el) {
  const id = el.dataset.m, flow = el.closest('.flow');
  return [...flow.querySelectorAll(`mark[data-m="${id}"]`)].map((x) => x.textContent.trim()).join(' ');
}
function glossPop(story, el) {
  const g = story.glossary?.[+el.dataset.g]; if (!g) return;
  showPop(el, `<p class="pw">${esc(g.term)} ${sayBtn(g.term)}</p><p>${esc(g.def)}</p>${g.defN ? `<p class="nat">${esc(g.defN)}</p>` : ''}`);
}

function openNovel(story) {
  const bi = !!story.bilingual, host = $('#bookwrap');
  const lt = $('#langtab'); lt.classList.toggle('hidden', !bi); document.body.classList.toggle('has-tab', bi);
  let right = 0, answered = 0; const total = story.quiz?.length || 0;
  const score = (ok) => { answered++; if (ok) right++; end.refresh(); };
  const end = endPage(story, 0, () => [right, answered]);
  const title = titlePage(story);
  const words = (story.words || []).map((w) => wordPage(w, 0));
  const quizzes = (story.quiz || []).map((q, i) => quizPage(q, i, total, 0, score));
  let tokens = [], ranges = [], pages = [], sig = '', nStory = 0, building = false, popTimer;

  const moodAt = (i) => {
    if (i === 0) return story.mode === 'night' ? 'mystery' : 'wonder';
    if (i > nStory) return 'tender';
    const f = (i - 1) / Math.max(1, nStory);
    return story.mode === 'night' ? (f < 0.55 ? 'mystery' : f < 0.8 ? 'adventure' : 'tender') : (f < 0.25 ? 'wonder' : f < 0.75 ? 'adventure' : 'tender');
  };
  const upd = (i) => {
    const n = pages.length, spread = book.spread;
    $('#pg').textContent = spread && i > 0 ? `${i} – ${Math.min(n, i + 1)} / ${n}` : `${i + 1} / ${n}`;
    $('#prev').disabled = book.f === 0; $('#next').disabled = spread ? book.f >= book.count : book.f >= book.count - 1;
    music.setMood(moodAt(i));
  };
  const flowPage = (a, b, num) => {
    const node = el(`<div class="page novel"><div class="flow">${pageHtml(tokens, a, b, a === 0)}</div><span class="pn">${num}</span></div>`);
    const click = (e) => { const k = e.target.closest('.kw,.gl'); if (!k) return; sky.burst(...(([r]) => [r.left + r.width / 2, r.top, 10])([k.getBoundingClientRect()])); music.tap(); k.classList.contains('kw') ? markPop(story, k) : glossPop(story, k); };
    node.addEventListener('click', click);
    node.addEventListener('keydown', (e) => { if (e.key === 'Enter') click(e); });
    return node;
  };
  // paginate for the current page size + language, then (re)create the book at an anchor
  const build = (anchor) => {
    building = true; hidePop();
    const { pw, H, mode } = computeLayout(host.clientWidth, host.clientHeight);
    sig = `${mode}-${pw}-${H}`;
    tokens = tokenize(story, view); ranges = paginate(tokens, pw, H, host);
    const storyNodes = ranges.map(([a, b], i) => flowPage(a, b, 0));
    nStory = storyNodes.length;
    pages = [title, ...storyNodes, ...words, ...quizzes, end];
    pages.forEach((n, i) => { const pn = n.querySelector('.pn'); if (pn) pn.textContent = i + 1; });
    book?.destroy();
    book = new Book(host, pages, { onTurn: upd, onFlip: () => { hidePop(); sfx.turn(); const r = host.getBoundingClientRect(); sky.burst(r.left + r.width / 2, r.top + r.height / 2, 14); }, onLayout: (l) => { if (!building && `${l.mode}-${l.pw}-${l.H}` !== sig) { clearTimeout(popTimer); popTimer = setTimeout(() => build(anchorNow()), 220); } } });
    building = false;
    let idx = 0;
    if (anchor?.frac != null) { const t = Math.floor(anchor.frac * tokens.length); idx = 1 + Math.max(0, ranges.findIndex(([a, b]) => t >= a && t < b)); }
    else if (anchor?.fromEnd != null) idx = Math.max(0, pages.length - anchor.fromEnd);
    else if (anchor?.idx != null) idx = anchor.idx;
    book.goTo(idx, true); upd(book.current);
  };
  // where is the reader now? (position in the story as a fraction, so it survives re-flowing)
  const anchorNow = () => {
    if (!book) return null; const i = book.current, nOld = ranges.length;
    if (i >= 1 && i <= nOld) return { frac: ranges[i - 1][0] / Math.max(1, tokens.length) };
    return i === 0 ? { idx: 0 } : { fromEnd: pages.length - i };
  };
  refreshers.push(() => { const a = anchorNow(); build(a); });          // the language tab re-flows the text
  if (bi) {
    const nativeName = (LANGS.find((l) => l[0] === story.helpLang) || [0, story.helpLang])[1];
    lt.replaceChildren(...[['en', 'English'], ['n', nativeName]].map(([l, label]) => { const b = el(`<button type="button" role="tab" data-l="${l}">${esc(label)}</button>`); b.onclick = () => { if (view !== l) setView(l); }; return b; }));
    [...lt.children][0].classList.add('on');
  }
  const start = () => { build({ idx: 0 }); music.setMood(story.mode === 'night' ? 'mystery' : 'wonder'); if (!localStorage.getItem('ouw.tipped')) { toast('Swipe to turn the page. Tap a highlighted word ✨'); localStorage.setItem('ouw.tipped', '1'); } };
  const fonts = document.fonts?.ready ? Promise.race([document.fonts.ready, new Promise((r) => setTimeout(r, 1500))]) : Promise.resolve();
  book?.destroy(); book = null;
  fonts.then(start);
}

// ---------------- chrome ----------------
$('#btn-shelf-top').onclick = () => { if (cur === 'home' || cur === 'loading') return; sfx.tap(); show('home'); };
$('#btn-home').onclick = () => { if (cur === 'setup' || cur === 'loading') return; sfx.tap(); initForm(); show('setup'); };
const syncMusicBtn = () => { $('#btn-music').setAttribute('aria-pressed', music.on); $('#btn-music').classList.toggle('off', !music.on); };
$('#btn-music').onclick = async () => { if (!music.ready) await music.start(); music.setOn(!music.on); prefs.mute = !music.on; savePrefs(); syncMusicBtn(); };
if (prefs.mute) { music.on = false; syncMusicBtn(); }
music.setStyle(prefs.mstyle || 'musicbox');
const msBox = $('#mstyles');
const renderStyles = () => {
  msBox.innerHTML = '<h4>Choose the music</h4>' + Object.entries(MSTYLES).map(([k, v]) => `<button role="menuitemradio" data-k="${k}" aria-checked="${music.style === k}">${v.name}<small>${v.desc}</small></button>`).join('');
};
$('#btn-style').onclick = (e) => { e.stopPropagation(); renderStyles(); msBox.classList.toggle('hidden'); };
msBox.onclick = async (e) => {
  const b = e.target.closest('button[data-k]'); if (!b) return;
  if (!music.ready) await music.start();
  if (!music.on) { music.setOn(true); prefs.mute = false; syncMusicBtn(); }
  music.setStyle(b.dataset.k); music.preview(); prefs.mstyle = b.dataset.k; savePrefs(); renderStyles();
};
document.addEventListener('pointerdown', (e) => { if (!msBox.classList.contains('hidden') && !e.target.closest('#mstyles, #btn-style')) msBox.classList.add('hidden'); });
let toastT; function toast(m) { const t = $('#toast'); t.textContent = m; t.classList.add('show'); clearTimeout(toastT); toastT = setTimeout(() => t.classList.remove('show'), 2600); }
// a little fairy dust on every button press
addEventListener('pointerdown', (e) => { if (e.target.closest('button,.card,.chip')) sky.burst(e.clientX, e.clientY, 8); });
if ('serviceWorker' in navigator && 0) navigator.serviceWorker.register('sw.js');
if (location.hash === '#sample') { $('#closed-book').click(); setTimeout(() => openStory(SAMPLE), 1800); }
window.__ouw = { openStory, SAMPLE, SAMPLE_NIGHT, get book() { return book; }, show };
