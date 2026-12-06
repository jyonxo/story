// Client helpers: call the AI endpoint, keep a bookshelf in localStorage, mark up the text.
const SHELF = 'ouw.shelf.v1';

export async function generate(params) {
  let r;
  try { r = await fetch('/api/story', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(params), signal: AbortSignal.timeout(115000) }); }
  catch { throw Object.assign(new Error('Could not reach the storyteller. Check your connection.'), { code: 'net' }); }
  let data = null; try { data = await r.json(); } catch {}
  if (!r.ok || !data?.pages) throw Object.assign(new Error(data?.error || (r.status === 404 ? 'The storyteller is not connected on this server.' : 'Something went wrong.')), { code: data?.code || (r.status === 404 ? 'no_api' : 'err') });
  data.id = 's' + Date.now().toString(36);
  return data;
}

export const loadShelf = () => { try { return JSON.parse(localStorage.getItem(SHELF)) || []; } catch { return []; } };
export function saveToShelf(story) {
  const shelf = loadShelf().filter((s) => s.id !== story.id);
  shelf.unshift({ ...story, saved: Date.now() });
  try { localStorage.setItem(SHELF, JSON.stringify(shelf.slice(0, 30))); } catch {}
  return shelf.length;
}
export function removeFromShelf(id) { try { localStorage.setItem(SHELF, JSON.stringify(loadShelf().filter((s) => s.id !== id))); } catch {} }

export const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
// "**word**" -> highlighted, tone-coloured word
export const mark = (text, tone = 'neutral') => esc(text).replace(/\*\*(.+?)\*\*/g, `<mark class="kw ${tone}" tabindex="0">$1</mark>`);
export const plain = (text) => String(text).replace(/\*\*/g, '');

export function speak(text) {
  if (!('speechSynthesis' in window)) return;
  speechSynthesis.cancel();
  const u = new SpeechSynthesisUtterance(plain(text)); u.lang = 'en-US'; u.rate = 0.88; u.pitch = 1.05;
  const v = speechSynthesis.getVoices().find((x) => /^en[-_]/i.test(x.lang) && /female|samantha|google|aria|jenny|zira/i.test(x.name)) || speechSynthesis.getVoices().find((x) => /^en[-_]/i.test(x.lang));
  if (v) u.voice = v;
  speechSynthesis.speak(u);
}
