// Lanternfall Duel — shared constants: table size, duel numbers and the four suits.
// A suit is told apart by colour AND shape (flame, wave, thorn, star), never by text alone.

export const VIEW = { width: 1280, height: 720 };

export const DUEL = {
  startHp: 30,
  startHand: 5,
  handLimit: 7,
  startEnergy: 3,
  maxEnergy: 6,
  energyGrowthEvery: 2, // +1 max energy every two rounds, up to maxEnergy
  resonanceBonus: 2,    // second card of the same suit in one turn hits/heals/shields harder
};

export const SUITS = {
  ember: { id: 'ember', name: 'Ember', shape: 'flame', main: '#ff7a3c', deep: '#8f2d12', pale: '#ffe3cf' },
  tide:  { id: 'tide',  name: 'Tide',  shape: 'wave',  main: '#2ec5d3', deep: '#0d5a6b', pale: '#d8f6f8' },
  thorn: { id: 'thorn', name: 'Thorn', shape: 'thorn', main: '#63c74d', deep: '#265c1e', pale: '#e2f5d8' },
  star:  { id: 'star',  name: 'Star',  shape: 'star',  main: '#b78cff', deep: '#4b2a86', pale: '#eee4ff' },
};

export const KIND_LABEL = {
  strike: 'Strike', pierce: 'Pierce', guard: 'Guard',
  mend: 'Mend', drain: 'Drain', surge: 'Surge',
};
