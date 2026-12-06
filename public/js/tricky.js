// Curated list of words/phrases whose tone or nuance often surprises learners.
// w = the word, g = one-line teaser shown to the learner, h = nuance note sent to the AI so the story demonstrates it precisely.
export const TRICKY = [
  { cat: '❄️ Sounds cold (without meaning to)', items: [
    { w: 'fine', g: '“Fine.” can sound unhappy or cold', h: 'A flat “Fine.” or “Fine, let’s do it.” means reluctant agreement and sounds cold/annoyed; “I’m fine” can hide real feelings; warm alternatives: “That sounds great!”. Other senses: lovely (a fine day), very thin (fine thread), a penalty (a parking fine).' },
    { w: 'whatever', g: '“Whatever.” can mean “I don’t care”', h: 'A flat “Whatever.” is dismissive/rude (“I don’t care”). But “whatever you like” or “do whatever you want” is generous and friendly. Show both, and the different tone of voice.' },
    { w: 'interesting', g: '“That’s… interesting” can mean “I don’t like it”', h: 'A slow “That’s… interesting” with no detail is a polite way to avoid a negative opinion; “How interesting! Tell me more” is genuine curiosity. Also contrast interesting vs interested.' },
    { w: 'nice', g: '“That’s nice.” can be very lukewarm', h: '“Nice” can be a bland, unenthusiastic compliment (“Oh, that’s nice.”) versus a warm “Nice!” or “That’s so nice of you”. Show enthusiastic alternatives (wonderful, lovely, I love it).' },
    { w: 'okay', g: '“It’s okay” usually means just average', h: '“It’s okay” / “OK.” can mean mediocre or lack of enthusiasm, versus asking permission (“Is it okay if…?”) or a happy “Okay!”. Show how tone changes it.' },
    { w: 'I guess', g: '“I guess so” sounds unsure or reluctant', h: '“I guess so” / “I guess” signals reluctance or doubt, not real agreement; show a more enthusiastic yes (“Absolutely!”, “I’d love to!”).' },
    { w: 'really', g: '“Really?” can show surprise… or doubt', h: '“Really?” can be real surprise (rising, bright) or doubt/disbelief (flat). Also “really good” vs “not really”, which is a soft no.' },
  ] },
  { cat: '🙏 Polite or too direct?', items: [
    { w: 'please', g: '“Please” can sound impatient', h: '“Please” does not always sound polite: “Please sit down!” or “Could you PLEASE be quiet” can sound irritated or commanding. Polite use: “Could you help me, please?” Show tone and word order.' },
    { w: 'want', g: '“I want…” is too blunt; try “I’d like…”', h: '“I want a coffee” sounds blunt/childish; “I’d like a coffee, please” or “Could I have…?” is polite. Show a character making the mistake and a kinder alternative.' },
    { w: 'should', g: '“You should…” can sound bossy', h: '“You should…” can sound like criticism or an order; softer: “Maybe you could…”, “Have you thought about…?”, “If I were you, I’d…”.' },
    { w: 'why', g: '“Why did you…?” can sound like blame', h: '“Why did you do that?” can sound accusing; “Why don’t you…?” is a friendly suggestion. Show how a character’s feelings change.' },
    { w: 'sorry', g: 'Apology, “pardon?”, or sympathy', h: '“Sorry” = apology, “Sorry?” (rising) = please repeat, “I’m sorry to hear that” = sympathy, and a sharp “Sorry!” can be sarcastic. Show 3 uses.' },
    { w: 'no offense', g: '“No offense, but…” warns of something rude', h: '“No offense, but…” / “Not to be rude, but…” usually comes right before an offensive or blunt comment. Show how to give honest feedback kindly instead.' },
    { w: 'with all due respect', g: 'Often means “I strongly disagree”', h: '“With all due respect” signals strong disagreement and can be quite sharp; show a polite alternative (“I see it a little differently”).' },
    { w: 'honestly', g: '“Honestly?” can introduce a blunt opinion', h: '“Honestly,…” / “To be honest,…” can introduce an unwelcome opinion; also “Honestly!” = exasperation. Contrast with gentle, kind honesty.' },
  ] },
  { cat: '🤔 Sounds like yes, means maybe or no', items: [
    { w: 'maybe', g: '“Maybe” is often a polite no', h: 'In everyday English “Maybe” / “We’ll see” / “I’ll think about it” often means a polite no. Show how to say a clear yes and a clear but kind no.' },
    { w: 'I’ll try', g: '“I’ll try” may mean “probably not”', h: '“I’ll try” or “I’ll try to come” often signals a weak commitment (“probably not”). Contrast with “I’ll be there!” and “I can’t make it, sorry.”' },
    { w: 'we’ll see', g: '“We’ll see” is rarely a yes', h: '“We’ll see” is usually a soft no or delay (parents say it!). Contrast clear answers.' },
    { w: 'fair enough', g: 'Accepting a view, maybe reluctantly', h: '“Fair enough” = “I accept your point” — friendly or slightly reluctant depending on tone; show both.' },
    { w: 'actually', g: 'Softens corrections (not “currently”)', h: '“Actually” introduces a correction or surprising truth (“Actually, it’s Thursday”) and softens disagreement; it does NOT mean “currently” (common false friend). Show a polite correction.' },
    { w: 'just', g: '“Just” softens… or sounds harsh', h: '“I just wanted to ask…” softens a request; “Just do it!” or “It’s just…” can sound impatient or dismissive; also “just” = only/exactly/a moment ago. Show tone differences.' },
  ] },
  { cat: '✨ Small words with big surprises', items: [
    { w: 'quite', g: 'British “quite good” ≠ American “quite good”', h: '“Quite” differs by region: British “quite good” = fairly/moderately good; American “quite good” = very good. “Quite right” = exactly. Show a misunderstanding and how to clarify.' },
    { w: 'pretty', g: '“Pretty good” means fairly good', h: '“Pretty” before an adjective (pretty good, pretty tired) means fairly/quite, not beautiful. Contrast with “a pretty dress”.' },
    { w: 'not bad', g: '“Not bad” often means good!', h: '“Not bad” is understatement: it often means good or very good (esp. British); tone matters. Show how understatement works and when it can sound lukewarm.' },
    { w: 'literally', g: 'Often just means “really” (for emphasis)', h: '“Literally” originally means “exactly as said” but is often used as exaggeration (“I’m literally dying of hunger”). Show the literal use vs the exaggeration, and a funny misunderstanding.' },
    { w: 'kind of', g: '“Kind of / sort of” = a little, softening', h: '“Kind of” / “sort of” soften statements (“It’s kind of cold”, “I kind of liked it”) and hedge opinions; show how they make feedback gentler.' },
    { w: 'cool', g: 'Cold, great, or “it’s okay with me”', h: '“Cool” can mean low temperature, great/impressive, or relaxed agreement (“Cool, see you then”). Show the three and tone.' },
    { w: 'brilliant', g: 'British for “great!”', h: '“Brilliant!” in British English is a very common word for “great!”, not only “very clever”. Show warm everyday use and the other sense (a brilliant idea).' },
    { w: 'how are you', g: 'A greeting, not a real question', h: '“How are you?” is usually a greeting, and the expected answer is short (“Good, thanks! You?”). Show when someone really wants to know (“How are you really?”).' },
  ] },
];

export const HINTS = Object.fromEntries(TRICKY.flatMap((c) => c.items).map((i) => [i.w.toLowerCase().replace(/[’']/g, "'"), { word: i.w, hint: i.h }]));
export const ALL_TRICKY = TRICKY.flatMap((c) => c.items);
export const hintFor = (w) => HINTS[String(w).toLowerCase().replace(/[’']/g, "'").trim()];
