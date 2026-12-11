# Once Upon a Word ✨

A magical storybook that teaches how English is *really* used. A learner picks characters, a place and 1–3 "magic words"
(and, optionally, a mistake they keep making). An AI writes a short fairy tale that shows each word in several senses
and tones, with colour-coded notes (☀️ warm · ❄️ cold/reluctant · 💬 neutral), a "try this instead" phrase, a magic-word
summary page and a quiz. Read aloud with the 🔊 buttons.

* **Bilingual**: pick the learner's language and every story is written in English *and* that language; a tab at the top flips the whole book (story, notes, meanings, tips, quiz explanations) instantly
* **🌙 Night-mystery mode**: a gentle, gripping whodunit (clues, a red herring, a twist) with the magic words woven into the plot. Strict safety rules in the prompt: no violence, horror or death, cozy resolution. Pages switch to a dark "midnight paper" theme
* **📖 Novel style** (no illustrations): one continuous text flowing across the pages like a real book, re-flowing to fit any screen. Tap a highlighted magic word for its tone and nuance, or a dotted-underline word for a definition (with a translation in the learner's language)
* **Levels A1–C2 and three lengths** (6 / 8 / 10 pages, up to ~200 words a page). C1/C2 produce novel-style prose for advanced readers
* The book opens to a landing spread: a New story button with your previous stories listed beside it (under it on phones). A 📚 button top right always takes you back to them
* Opening the book is one continuous camera move (closed book, cover peels open, both pages in view, glide in to the first page). The setup screen is a two-page spread with a seam; on phones you slide between its two pages by swiping or with the ‹ › buttons
* Pages turn like real paper: the sheet bends as a curl, its text stays visible on both sides (ghosted through on phones), and you can drag it with a finger or mouse so the point you grab follows you. Flick, arrow keys or the ‹ › buttons also work, with moving light, a cast shadow and page-edge stacks
* Two-page spread on tablets/desktops, single page on phones (rotating keeps your place)
* Twinkling starfield, shooting stars, fairy dust, procedural illustrations, generative music-box score that follows the story's mood
* No build step: static files in `public/` + one Cloudflare Worker (`src/worker.js`) that talks to the AI

## Run it

```bash
npm install
cp .dev.vars.example .dev.vars   # put your key in .dev.vars
npm run dev                       # http://localhost:8787
```
Without a key the app still works: the bundled sample story (about the word *interesting*) is free and offline-friendly.
Stories you make are saved to the on-device bookshelf (localStorage) so re-reading never costs anything.

## Deploy to Cloudflare

```bash
npx wrangler login
npx wrangler secret put GEMINI_API_KEY      # key from https://aistudio.google.com/apikey
npx wrangler kv namespace create STORIES    # optional but recommended: cache + rate limit
#   then uncomment kv_namespaces in wrangler.jsonc and paste the id
npm run deploy
```
Only `/api/*` runs the Worker; the site itself is served from Cloudflare's CDN (free).

## Keeping AI cost tiny

* One call per story (~1.5k output tokens). `gemini-3.5-flash-lite` (default, set by `GEMINI_MODEL`) costs a fraction of a cent per story; `gemini-3.5-flash` is richer but pricier. Google retired the 2.5 models for new accounts.
* Identical requests are served from KV (free). "Another version" bumps a `variant` number so it is a new generation.
* Soft per-visitor hourly limit (`HOURLY_LIMIT`), input length caps, `max output` cap. Add a Cloudflare rate-limiting rule on `/api/story` for hard protection.
* Illustrations are procedural SVG chosen by name, not generated images; music is synthesised in the browser.
* Novel-style stories use `GEMINI_MODEL_RICH` (default `gemini-3.5-flash`, a stronger writer, needed to reach 1,000+ words), falling back to the cheap model if it is busy or slow. Picture books use `GEMINI_MODEL` (Flash-Lite).
* Switch provider with `AI_PROVIDER=anthropic` + `ANTHROPIC_API_KEY` (model in `ANTHROPIC_MODEL`).

## Layout

| path | what |
|---|---|
| `public/js/book.js` | Page-curl engine (bending strips, drag/flick, spread/single) |
| `public/js/scenes.js` | the 8 illustrated scenes × 4 times of day |
| `public/js/audio.js` | generative fairy-tale music + sounds |
| `public/js/stars.js` | twinkling sky |
| `public/js/app.js` | screens, form, page builders |
| `public/js/sample.js` | hand-written sample story |
| `public/js/novel.js` | tokenises, paginates and links the text-only novel style |
| `public/js/sample-night.js` | a real AI-written night mystery (saved, so the sample is free) |
| `public/js/tricky.js` | curated list of 29 nuance-trap words (teaser for the learner + hidden nuance note for the AI). Add more by appending to the list |
| `src/worker.js` | `/api/story`: prompt, Gemini/Anthropic calls, validation, cache |
| `tests/worker.test.mjs` | `npm test` (mocked AI) |
