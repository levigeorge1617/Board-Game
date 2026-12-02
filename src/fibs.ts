// "Stuck for a fib?" idea spinner. Hand-written, family-friendly parts only.
const WHO = [
  'a grandma in a tutu', 'a goat in sunglasses', 'two firefighters', 'a llama in a bow tie',
  'a man in a hot dog costume', 'a whole wedding party', 'a mail carrier', 'a very calm penguin',
  'a bulldog in a raincoat', 'a marching band', 'a guy dressed as a pirate', 'three nuns',
  'a pig in rain boots', 'a lady with a parrot on her head', 'a dentist', 'a chef holding a fish',
  'an orchestra', 'a cowboy', 'a horse wearing pyjamas', 'a giant inflatable gorilla',
  'a scarecrow', 'a birthday-party clown', 'a man in a full suit of armour', 'twin grannies',
  'a duck with a tiny hat', 'a lumberjack', 'a referee', 'a ballerina', 'a camel', 'a mime',
];
const DOING = [
  'riding a lawnmower', 'eating a huge plate of spaghetti', 'juggling melons', 'stuck in a hedge',
  'surfing on an ironing board', 'balancing on a stack of tyres', 'painting a portrait',
  'having a picnic', 'racing shopping carts', 'napping in a hammock', 'pushing a piano',
  'flying a giant kite', 'reading a newspaper', 'carrying a wedding cake', 'playing the bagpipes',
  'doing yoga', 'walking a cat on a leash', 'roasting marshmallows', 'holding a trophy',
  'sitting in a bathtub full of beans', 'getting a haircut', 'riding a unicycle',
];
const WHERE = [
  'in a laundromat', 'on top of a minivan', 'in the middle of a cornfield', 'at a bowling alley',
  'inside a bouncy castle', 'on a frozen lake', 'in a library', 'at a car wash', 'on an escalator',
  'in a hot-air balloon basket', 'outside a fast-food drive-through', 'in a hospital waiting room',
  'on a rooftop', 'in a furniture store', 'at the beach in the snow', 'next to a giant pumpkin',
  'in a parking garage', 'on a ferry', 'at a county fair', 'inside a phone box',
];
const TWIST = [
  '', '', '', ' while it rains confetti', ' and nobody else seems to notice', ' at sunrise',
  ' surrounded by pigeons', ' with a crowd cheering', ' in matching outfits', ' in black and white',
];

const pick = <T,>(a: T[]) => a[Math.floor(Math.random() * a.length)];

export function fibIdea(): string {
  const s = `${pick(WHO)} ${pick(DOING)} ${pick(WHERE)}${pick(TWIST)}`;
  return s[0].toUpperCase() + s.slice(1) + '.';
}
