// Novel style: one continuous text, flowed across book pages. Magic words (marks) and glossary terms are tappable.
import { esc } from './story.js';

const escRe = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
const LEAD = /^[“"‘'(\[—-]+/, TRAIL = /[.,;:!?…”"’')\]—-]+$/;

// text -> array of word tokens: { h: html, para: paragraph index, pf: first word of its paragraph }
export function tokenize(story, lang) {
  const useN = lang === 'n' && story.textN;
  const text = useN ? story.textN : story.text;
  const marks = story.marks || [];
  const glossary = useN ? [] : (story.glossary || []).slice().sort((a, b) => b.term.length - a.term.length);
  const used = new Set();
  const tokens = []; let mi = 0;
  String(text).split(/\n+/).map((s) => s.trim()).filter(Boolean).forEach((para, pi) => {
    let first = true;
    const parts = para.split(/(\*\*[^*]+?\*\*)/).filter(Boolean);
    parts.forEach((part, pIdx) => {
      const isMark = part.startsWith('**') && part.endsWith('**') && part.length > 4;
      const inner = isMark ? part.slice(2, -2) : part;
      const lastPart = pIdx === parts.length - 1;
      const nextPlain = !lastPart && !parts[pIdx + 1].startsWith('**');
      const ws = [...inner.matchAll(/\S+/g)].map((m) => ({ t: m[0], s: m.index, e: m.index + m[0].length, g: -1 }));
      if (!isMark) {
        glossary.forEach((g, idx) => {
          if (used.has(idx)) return;
          const m = new RegExp(`(?<![\\p{L}\\p{N}])${escRe(g.term)}(?![\\p{L}\\p{N}])`, 'iu').exec(inner); if (!m) return;
          const hit = ws.filter((w) => w.e > m.index && w.s < m.index + m[0].length);
          if (!hit.length || hit.some((w) => w.g >= 0)) return;
          used.add(idx); hit.forEach((w) => { w.g = story.glossary.indexOf(g); });
        });
      }
      const m = isMark ? mi++ : -1, tone = isMark ? marks[m]?.tone || 'neutral' : '';
      ws.forEach((w, k) => {
        const last = k === ws.length - 1;
        // a space follows this word only if the original text had one (so quotes and commas stay glued to their words)
        const sp = !last ? ' ' : lastPart ? ' ' : isMark ? (nextPlain && /^\s/.test(parts[pIdx + 1]) ? ' ' : '') : /\s$/.test(inner) ? ' ' : '';
        let core = w.t, pre = '', post = '', h;
        if (isMark) {
          if (k === 0) { const l = LEAD.exec(core); if (l) { pre = l[0]; core = core.slice(pre.length); } }
          if (last) { const t = TRAIL.exec(core); if (t) { post = t[0]; core = core.slice(0, -post.length); } }
          h = `${esc(pre)}<mark class="kw ${tone}" data-m="${m}" tabindex="0">${esc(core)}${last ? '' : ' '}</mark>${esc(post)}${sp}`;
        } else if (w.g >= 0) h = `<span class="gl" data-g="${w.g}" tabindex="0">${esc(w.t)}</span>${sp}`;
        else h = esc(w.t) + sp;
        tokens.push({ h, para: pi, pf: first }); first = false;
      });
    });
  });
  return tokens;
}

// html for tokens[a..b): grouped into <p>; a paragraph that began on the previous page gets class "cont"
export function pageHtml(tokens, a, b, isFirstPage) {
  let out = '', cur = -1;
  for (let i = a; i < b; i++) {
    const t = tokens[i];
    if (t.para !== cur) {
      if (cur !== -1) out += '</p>';
      out += `<p class="${i === a && !t.pf ? 'cont' : ''}${isFirstPage && i === 0 ? ' drop' : ''}">`;
      cur = t.para;
    }
    out += t.h;
  }
  return out + (cur !== -1 ? '</p>' : '');
}

// split tokens into pages that exactly fill a page of size pw x H (measured in the real CSS, so fonts match)
export function paginate(tokens, pw, H, host) {
  const m = document.createElement('div');
  m.className = 'page novel measure'; m.style.cssText = `width:${pw}px;height:${H}px`;
  m.innerHTML = '<div class="flow"></div>';
  host.append(m);
  const flow = m.firstChild, ranges = [];
  const fits = (a, b) => { flow.innerHTML = pageHtml(tokens, a, b, a === 0); return flow.scrollHeight <= flow.clientHeight; };
  let a = 0;
  while (a < tokens.length) {
    let lo = 1, hi = Math.min(tokens.length - a, 420);
    if (fits(a, a + hi)) lo = hi;
    else while (lo < hi) { const mid = (lo + hi + 1) >> 1; if (fits(a, a + mid)) lo = mid; else hi = mid - 1; }
    ranges.push([a, a + lo]); a += lo;
  }
  m.remove();
  return ranges;
}
