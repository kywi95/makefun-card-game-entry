// The card pool and deck builder. Every card is an original Lanternfall design:
// a suit, an energy cost, one clear effect, and a short line of harbour flavour.
// kind: strike (damage, shield absorbs) · pierce (damage through shield) · guard (+shield)
//       mend (heal) · drain (damage and heal for half) · surge (draw cards, gain energy)

export const CARD_POOL = [
  // Ember — cheap, hot, impatient.
  { id: 'cinder-jab',   name: 'Cinder Jab',   suit: 'ember', cost: 1, kind: 'strike', amount: 3, text: 'Deal 3 damage.', flavour: 'A spark with opinions.' },
  { id: 'flame-arc',    name: 'Flame Arc',    suit: 'ember', cost: 2, kind: 'strike', amount: 5, text: 'Deal 5 damage.', flavour: 'It curves like a gull.' },
  { id: 'pyre-lance',   name: 'Pyre Lance',   suit: 'ember', cost: 3, kind: 'pierce', amount: 6, text: 'Deal 6, ignoring shield.', flavour: 'Shields are just slow doors.' },
  { id: 'kindle',       name: 'Kindle',       suit: 'ember', cost: 1, kind: 'surge',  amount: 2, text: 'Draw 2 cards.', flavour: 'Feed the lantern first.' },
  // Tide — patient, draining, hard to drown.
  { id: 'undertow',     name: 'Undertow',     suit: 'tide',  cost: 2, kind: 'drain',  amount: 4, text: 'Deal 4. Heal 2.', flavour: 'The harbour takes its share.' },
  { id: 'brine-wall',   name: 'Brine Wall',   suit: 'tide',  cost: 2, kind: 'guard',  amount: 6, text: 'Gain 6 shield.', flavour: 'Salt remembers every storm.' },
  { id: 'moonlit-tide', name: 'Moonlit Tide', suit: 'tide',  cost: 3, kind: 'mend',   amount: 7, text: 'Heal 7 HP.', flavour: 'The moon does the rowing.' },
  { id: 'ripple',       name: 'Ripple',       suit: 'tide',  cost: 1, kind: 'strike', amount: 2, text: 'Deal 2 damage.', flavour: 'Small rings, long reach.' },
  // Thorn — grows a wall, then pokes through yours.
  { id: 'briar-guard',  name: 'Briar Guard',  suit: 'thorn', cost: 1, kind: 'guard',  amount: 4, text: 'Gain 4 shield.', flavour: 'Hedges make honest fences.' },
  { id: 'thorn-volley', name: 'Thorn Volley', suit: 'thorn', cost: 2, kind: 'strike', amount: 4, text: 'Deal 4 damage.', flavour: 'The garden fights back.' },
  { id: 'root-mend',    name: 'Root Mend',    suit: 'thorn', cost: 2, kind: 'mend',   amount: 5, text: 'Heal 5 HP.', flavour: 'Drink deep, stand tall.' },
  { id: 'seed-lance',   name: 'Seed Lance',   suit: 'thorn', cost: 3, kind: 'pierce', amount: 5, text: 'Deal 5, ignoring shield.', flavour: 'It was always going to sprout.' },
  // Star — expensive, swingy, a little smug.
  { id: 'starfall',     name: 'Starfall',     suit: 'star',  cost: 4, kind: 'strike', amount: 9, text: 'Deal 9 damage.', flavour: 'Aim where the sky is thin.' },
  { id: 'comet-drain',  name: 'Comet Drain',  suit: 'star',  cost: 3, kind: 'drain',  amount: 6, text: 'Deal 6. Heal 3.', flavour: 'Borrowed light, kept.' },
  { id: 'nova-ward',    name: 'Nova Ward',    suit: 'star',  cost: 2, kind: 'guard',  amount: 5, text: 'Gain 5 shield.', flavour: 'A small sun, on duty.' },
  { id: 'astral-surge', name: 'Astral Surge', suit: 'star',  cost: 2, kind: 'surge',  amount: 3, text: 'Draw 3 cards.', flavour: 'The chart redraws itself.' },
];

const byId = new Map(CARD_POOL.map((card) => [card.id, card]));
export function cardById(id) { return byId.get(id); }

// One 28-card deck recipe shared by both duelists, so the duel is about choices, not collections.
const RECIPE = [
  ['cinder-jab', 3], ['flame-arc', 2], ['pyre-lance', 1], ['kindle', 2],
  ['undertow', 2], ['brine-wall', 2], ['moonlit-tide', 1], ['ripple', 2],
  ['briar-guard', 2], ['thorn-volley', 2], ['root-mend', 1], ['seed-lance', 1],
  ['starfall', 1], ['comet-drain', 1], ['nova-ward', 2], ['astral-surge', 1],
];

let uid = 0;
/** A fresh shuffled deck of card instances ({ uid, id }) using the caller's rng. */
export function buildDeck(rng) {
  const deck = [];
  for (const [id, copies] of RECIPE) {
    for (let i = 0; i < copies; i += 1) deck.push({ uid: (uid += 1), id });
  }
  for (let i = deck.length - 1; i > 0; i -= 1) {
    const j = Math.floor(rng() * (i + 1));
    [deck[i], deck[j]] = [deck[j], deck[i]];
  }
  return deck;
}
