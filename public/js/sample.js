// A hand-written story (free, works offline, no AI needed). It teaches the many faces of "interesting".
export const SAMPLE = {
  id: 'sample-interesting',
  title: 'The Fairy, the Owl and the Word “Interesting”',
  cast: [{ kind: 'fairy', name: 'Lumi' }, { kind: 'owl', name: 'Orrin' }],
  theme: 'an enchanted forest', level: 'A2', magicWords: ['interesting'],
  pages: [
    { text: 'One evening, Lumi the fairy found an old book under a glowing mushroom. “What an **interesting** book!” she whispered. Orrin the owl flew down. “Tell me everything,” he said, his eyes wide. “What is it about?”', scene: 'forest', time: 'dusk', mood: 'wonder', chars: [0, 1],
      note: { tone: 'warm', explain: 'When something is “interesting”, it holds your attention and you want to know more. Said with bright eyes and questions, it is a real compliment.' } },
    { text: 'The next day, Lumi baked a star-cake with extra pepper. Orrin took a small bite. He looked at the ceiling for a long time. “Hmm,” he said slowly. “It’s… **interesting**.”', scene: 'village', time: 'night', mood: 'tender', chars: [0, 1],
      note: { tone: 'cool', explain: 'A slow, flat “It’s… interesting” with a pause and no details is a polite way to avoid saying “I don’t like it.” English speakers often hide a negative opinion this way.', better: 'It’s very sweet! I’m not sure about the pepper, though.' } },
    { text: 'Lumi’s wings dropped. “You don’t like it,” she said quietly. Orrin looked down. “I didn’t want to hurt you,” he said. “‘**Interesting**’ was easier than the truth.”', scene: 'village', time: 'night', mood: 'tender', chars: [0, 1],
      note: { tone: 'cool', explain: 'Friends and family usually hear the real meaning behind “interesting”. If you only say that word, people may think you are hiding something.' } },
    { text: 'Orrin took a deep breath. “The pepper is too strong for me. But I love the sparkle on top! Maybe a little less pepper next time?” Lumi smiled and her wings lifted. “Thank you for being honest and kind,” she said.', scene: 'garden', time: 'night', mood: 'wonder', chars: [0, 1],
      note: { tone: 'warm', explain: 'To be honest and kind, say what you like first, then what you would change: “I love…, but it’s a bit too… for me.”', better: 'I love the sparkle, but the pepper is too strong for me.' } },
    { text: 'On the next morning, they tried a new cake with honey and moon-mint. Orrin’s eyes lit up. “This is delicious! What is in it?” “Moon-mint,” said Lumi. “Oh, how **interesting**! I never thought of mint in a cake. How did you find it?”', scene: 'sky', time: 'dawn', mood: 'adventure', chars: [0, 1],
      note: { tone: 'warm', explain: '“How interesting!” plus a specific detail and a question shows real curiosity. The extra words make the meaning clear and friendly.' } },
    { text: 'That night, Lumi came to dinner wearing a hat made of cabbage. “That is a very **interesting** hat,” said Orrin. Lumi laughed. “You don’t like it!” “I love the colour,” Orrin laughed, “but it smells like soup!” And they laughed together under the stars.', scene: 'forest', time: 'night', mood: 'sleepy', chars: [0, 1],
      note: { tone: 'neutral', explain: 'About clothes, art or ideas, “interesting” can mean “unusual”, and sometimes “I’m not sure.” Add a clear feeling (“I love it!”) so nobody has to guess.' } },
  ],
  words: [{
    word: 'interesting',
    senses: [
      { meaning: 'holds your attention; you want to know more', tone: 'warm', example: 'She told me an interesting story about her trip to Peru.' },
      { meaning: 'shows real curiosity (with a question)', tone: 'warm', example: 'Oh, how interesting! How did you start?' },
      { meaning: 'polite way to avoid saying “I don’t like it”', tone: 'cool', example: 'Hmm… that’s… interesting.' },
      { meaning: 'unusual or a bit strange (about a choice, outfit or idea)', tone: 'neutral', example: 'That’s an interesting choice of colour.' },
      { meaning: 'not the same as “interested”', tone: 'neutral', example: 'I’m interested in history. History is interesting.' },
    ],
    tip: 'Interesting is the thing; interested is how you feel. To sound genuinely curious, add a detail and a question: “How interesting! What made you try that?”',
  }],
  quiz: [
    { q: 'You bake a cake for a colleague. She takes a bite, pauses, and says, “Hmm. That’s… interesting.” What does she probably think?', options: ['She loves it.', 'She isn’t sure she likes it.', 'She wants the recipe.'], answer: 1, why: 'A pause and a short “interesting” with no details is often a polite way to avoid a negative opinion.' },
    { q: 'A friend tells you about her new hobby. How can you show you really want to know more?', options: ['“Interesting.”', '“How interesting! How did you start?”', '“Interesting, I guess.”'], answer: 1, why: 'Extra words, a specific question and warm energy show real curiosity.' },
    { q: 'Choose the correct word: “I’m very ___ in dragons.”', options: ['interesting', 'interested', 'interest'], answer: 1, why: '“Interested” describes how a person feels. “Interesting” describes the thing that attracts you.' },
  ],
};
