// A hand-written story (free, works offline, no AI needed). It teaches the many faces of "fine".
export const SAMPLE = {
  id: 'sample-fine',
  title: 'The Princess, the Dragon and the Word “Fine”',
  cast: [{ kind: 'princess', name: 'Princess Mira' }, { kind: 'dragon', name: 'Ember' }],
  theme: 'a moon castle', level: 'A2', magicWords: ['fine'],
  pages: [
    { text: 'It was a **fine** evening at Moon Castle. Princess Mira looked up at the silver sky and smiled. “What a **fine** night for an adventure!” she said.', scene: 'castle', time: 'dusk', mood: 'wonder', chars: [0, 1],
      note: { tone: 'warm', explain: '“Fine” can mean lovely or excellent. A fine night is a beautiful night. It is a little old-fashioned, but friendly and positive.' } },
    { text: 'Ember the little dragon yawned. “I’m tired, Mira.” “Please, Ember! The Crystal Garden opens only tonight!” Ember looked at his warm bed. Then he looked at her hopeful face. “**Fine**,” he said, staring at the floor. “Let’s go.”', scene: 'castle', time: 'night', mood: 'tender', chars: [0, 1],
      note: { tone: 'cool', explain: 'When a sentence starts with a flat “Fine,” it means: “I don’t really want to, but I will.” It sounds unhappy, even a little cold.', better: 'That sounds great, let’s do it!' } },
    { text: 'Mira’s smile disappeared. “Ember, you don’t sound happy.” “I’m **fine**,” said Ember. But his tail was hanging low, and his wings were quiet.', scene: 'castle', time: 'night', mood: 'tender', chars: [0, 1],
      note: { tone: 'cool', explain: '“I’m fine” can mean “I’m okay”, but with a flat voice it often hides a problem. Friends listen for the feeling behind it.', better: 'I’m a bit tired, but I’m happy to come.' } },
    { text: 'Mira took his paw. “Let’s try again. How can you say yes and show you are excited?” Ember thought hard. Slowly, his eyes began to glow. “**That sounds great!** Let’s do it!” His tail wagged, and little sparks flew into the air.', scene: 'garden', time: 'night', mood: 'wonder', chars: [0, 1],
      note: { tone: 'warm', explain: 'To say yes with real energy, use “That sounds great!”, “Sure, I’d love to!” or “Sounds like fun!”. They show you are happy about the plan.' } },
    { text: 'In the Crystal Garden, a **fine** silver thread of light hung between the flowers. “Careful,” whispered Mira. “It is thinner than a hair!” Ember touched it, and the whole garden began to sing.', scene: 'garden', time: 'night', mood: 'mystery', chars: [0, 1],
      note: { tone: 'neutral', explain: '“Fine” can also describe something very thin or small: fine thread, fine sand, fine rain, a fine line.' } },
    { text: 'Later, on the castle roof, Mira asked, “Are you tired now?” Ember smiled. “A little. But I’m really happy. Everything is **fine**, and I mean it!” Mira laughed, and the stars twinkled with them.', scene: 'castle', time: 'night', mood: 'sleepy', chars: [0, 1],
      note: { tone: 'warm', explain: '“I’m fine” sounds warm when your voice is bright and you add a reason: “I’m fine, really happy!” The extra words make the feeling clear.' } },
  ],
  words: [{
    word: 'fine',
    senses: [
      { meaning: 'lovely, excellent', tone: 'warm', example: 'It’s a fine day for a picnic.' },
      { meaning: 'okay, healthy (answer to “How are you?”)', tone: 'neutral', example: '“How are you?” “I’m fine, thanks. And you?”' },
      { meaning: 'reluctant “yes” or “I give up”', tone: 'cool', example: '“Fine. Do whatever you want.”' },
      { meaning: 'very thin or tiny', tone: 'neutral', example: 'The fine sand ran through her fingers.' },
      { meaning: 'money you must pay as a punishment', tone: 'neutral', example: 'He got a fine for parking in the wrong place.' },
    ],
    tip: 'To agree happily, don’t start with “Fine.” Say “Sure!”, “Sounds great!” or “I’d love to!” Use “Fine” only when you truly mean “okay, if I must.”',
  }],
  quiz: [
    { q: 'A friend asks, “Do you want to go to the cinema tonight?” You are very excited. What is the best reply?', options: ['Fine.', 'That sounds great, I’d love to!', 'Fine, whatever.'], answer: 1, why: 'Short “Fine” sounds unenthusiastic. “That sounds great” shows you really want to go.' },
    { q: 'Someone says “Fine.” in a flat voice after your idea. What do they probably feel?', options: ['They don’t really want to, but will agree.', 'They are super excited.', 'They are very hungry.'], answer: 0, why: 'A flat, short “Fine.” usually means reluctant agreement.' },
    { q: 'Which sentence uses “fine” to mean “very thin”?', options: ['What a fine morning!', 'The fine thread was hard to see.', 'I’m fine, thank you.'], answer: 1, why: 'A fine thread is very thin. The other sentences mean “lovely” and “okay”.' },
  ],
};
