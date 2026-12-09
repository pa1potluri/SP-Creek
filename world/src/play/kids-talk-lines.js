// What the kids say in each play group (keys = GROUPS area names in play-cast.js).
// A line is [member index in that group, text]. Edit freely: plain words, short lines.
// Public build: neutral names (the family version uses its own).
export const BROTHER = 'Tiku', SISTER = 'Mini';

const B = BROTHER, S = SISTER;
export const TALKS = {
  'Playground': { kind: '🎵 Rhyme game', lines: [
    [0, 'I see a cat!'], [1, 'Sitting on a mat!'],
    [2, 'I see a frog!'], [0, 'Jumping on a log!'],
    [1, 'I see a bee!'], [2, 'Up in the tree!'],
    [0, 'I see a star!'], [1, 'Shining on a car!'],
    [2, 'Your turn! Say a word that rhymes!'],
  ]},
  'Town square': { kind: '🔤 ABC time', lines: [
    [0, 'A for Apple!'], [1, 'A, A, Apple!'], [0, 'B for Ball!'], [1, 'B, B, Ball!'],
    [0, 'C for Cat!'], [1, 'C, C, Cat!'], [0, 'D for Duck!'], [1, 'D, D, Duck!'],
    [0, 'E for Egg!'], [1, 'E, E, Egg!'], [0, 'F for Fish!'], [1, 'F, F, Fish!'],
    [0, 'G for Goat!'], [1, 'G, G, Goat!'], [0, 'H for Hat!'], [1, 'H, H, Hat!'],
    [0, 'Say it with us!'],
  ]},
  'Town campfire': { kind: '🎵 Campfire song', lines: [
    [2, 'Twinkle, twinkle, little star,'], [1, 'how I wonder what you are!'],
    [0, 'Up above the world so high,'], [3, 'like a diamond in the sky!'],
    [2, 'Row, row, row your boat,'], [1, 'gently down the stream!'],
    [0, 'Merrily, merrily, merrily, merrily,'], [3, 'life is but a dream!'],
    [4, 'Sing again! Sing again!'],
  ]},
  'Meadow': { kind: '🎵 Rhyme game', lines: [
    [0, 'Look, a little mouse!'], [1, 'Running to his house!'],
    [0, 'Look, a yellow sun!'], [1, 'Time to have some fun!'],
    [0, 'Look, a big red ball!'], [1, 'Bouncing by the wall!'],
    [0, 'Look, a sleepy sheep!'], [1, 'Shh... it fell asleep!'],
  ]},
  'Camping': { kind: '🔢 Counting rhyme', lines: [
    [0, 'One, two,'], [1, 'buckle my shoe!'], [0, 'Three, four,'], [1, 'knock at the door!'],
    [0, 'Five, six,'], [1, 'pick up sticks!'], [0, 'Seven, eight,'], [1, 'lay them straight!'],
    [0, 'Nine, ten,'], [1, 'a big fat hen!'], [0, 'Count with us: one to ten!'],
  ]},
  'Pony farm': { kind: '🐮 Animal sounds', lines: [
    [0, 'The cow says...'], [1, 'Moo, moo!'], [0, 'The horse says...'], [1, 'Neigh, neigh!'],
    [0, 'The sheep says...'], [1, 'Baa, baa!'], [0, 'The duck says...'], [1, 'Quack, quack!'],
    [0, 'The dog says...'], [1, 'Woof, woof!'], [0, 'What does the cat say?'], [1, 'Meow!'],
  ]},
  'River': { kind: '🎨 Colours', lines: [
    [0, 'The river is...'], [1, 'Blue!'], [0, 'The grass is...'], [1, 'Green!'],
    [0, 'The sun is...'], [1, 'Yellow!'], [0, 'A strawberry is...'], [1, 'Red!'],
    [0, 'An orange is...'], [1, 'Orange! Ha ha!'], [0, 'What colour do you see?'],
  ]},
  'Honey Bun Café': { kind: '🧼 Good habits', lines: [
    [0, 'Before we eat, we...'], [1, 'Wash our hands!'], [0, 'When we get a cake, we say...'], [1, 'Thank you!'],
    [0, 'When we want more, we say...'], [1, 'Please!'], [0, 'After eating, we...'], [1, 'Clean our plate!'],
    [0, 'And before bed, we...'], [1, 'Brush our teeth!'],
  ]},
  'Train station': { kind: '📅 Days of the week', lines: [
    [0, 'Monday!'], [1, 'Tuesday!'], [0, 'Wednesday!'], [1, 'Thursday!'],
    [0, 'Friday!'], [1, 'Saturday!'], [0, 'Sunday!'], [1, 'Seven days, and the train goes round!'],
    [0, 'Choo choo! Say them with us!'],
  ]},
  'Willow Creek': { kind: '🔺 Shapes', lines: [
    [0, 'A wheel is a...'], [1, 'Circle!'], [0, 'A window is a...'], [1, 'Square!'],
    [0, 'A roof is a...'], [1, 'Triangle!'], [0, 'A door is a...'], [1, 'Rectangle!'],
    [0, 'Find a circle near you!'],
  ]},
  'Firefly forest': { kind: '🌙 Night rhyme', lines: [
    [0, 'Little firefly, glow so bright,'], [1, 'light the forest in the night!'],
    [0, 'The owl says hoo,'], [1, 'and I say hoo too!'],
    [0, 'Hey diddle diddle, the cat and the fiddle,'], [1, 'the cow jumped over the moon!'],
  ]},
  'Crystal Mine': { kind: '🪙 Gold coins!', lines: [
    [0, 'Look! Shiny gold nuggets!'], [1, 'Walk into them to get coins!'],
    [0, 'Find them all around the mine!'], [1, 'Fill your treasure jar: 20 coins!'],
    [0, 'They come back after a little while!'],
  ]},
  'Balloon hill': { kind: '☁️ Sky talk', lines: [
    [0, 'Why is the sky blue?'], [1, 'Sunlight bounces in the air!'],
    [0, 'Where does rain come from?'], [1, 'From clouds full of water!'],
    [0, 'What makes a rainbow?'], [1, 'Sun and rain together!'],
  ]},
  'Sunset beach': { kind: `📖 ${B} & ${S} stories`, stories: [
    [ [0, `Story time! ${B} and ${S}, brother and sister.`],
      [1, `${S} built a big sandcastle.`], [0, `A wave came and washed it away!`],
      [1, `${S} was sad. ${B} said: "Let's build it again, together!"`],
      [0, `Two hands are faster than one!`], [1, `Good habit: help each other.`] ],
    [ [0, `${B} found a shiny shell on the sand.`], [1, `${S} wanted it too.`],
      [0, `${B} said: "You keep it today, I keep it tomorrow."`],
      [1, `Good habit: share with your brother and sister!`] ],
    [ [0, `It was hot on the beach. ${S} felt tired.`], [1, `${B} said: "Drink some water!"`],
      [0, `${S} drank water and sat in the shade.`], [1, `Good habit: drink water, rest in the shade.`] ],
    [ [0, `${B} and ${S} had a picnic by the sea.`], [1, `After eating, ${S} saw the wrappers.`],
      [0, `They put every wrapper in the bin.`], [1, `Good habit: keep the beach clean!`] ],
    [ [0, `${S} said a mean word when she lost a game.`], [1, `Then she said: "Sorry, ${B}."`],
      [0, `${B} smiled: "That's okay! Play again?"`], [1, `Good habit: say sorry, and forgive.`] ],
  ]},
  'Old Hollow': { kind: '👻 Ghost stories', stories: [
    [ [0, 'Once there was a little ghost called Boo.'], [1, 'Boo was scared of the dark!'],
      [0, 'So the fireflies came to sit with him.'], [1, 'Now Boo glows too, and he is never scared.'] ],
    [ [0, 'An old ghost lives in the mill.'], [1, 'Every night he counts the stars.'],
      [0, 'He gets to a hundred and falls asleep!'], [1, 'Shhh... do not wake him. Hee hee!'] ],
    [ [0, 'Do you hear the creak, creak?'], [1, 'Is it a ghost?'],
      [0, 'No! It is the old sign in the wind.'], [1, 'Some spooky sounds are just the wind!'] ],
  ]},
};

// Lines to play for a group: a story group tells one story per visit, in turn.
export function linesFor(area, visit = 0) {
  const t = TALKS[area];
  if (!t) return null;
  return t.lines || t.stories[visit % t.stories.length];
}
