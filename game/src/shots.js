// Screenshot scenes behind ?shot=title|table|win|loss&seed=N. Each scene plays
// the real rules forward from a fresh match — greedy keeper versus Mira's own
// AI — so every frame is a state the game genuinely reaches, and the same seed
// always deals the same frame. No state is faked for the camera.

import { cardById } from './cards.js';
import { endOpponentTurn, endPlayerTurn, newMatch, opponentStep, playCard } from './rules.js';

/** The keeper's simple autopilot: best affordable card by rough value, else pass. */
function keeperStep(state) {
  const me = state.player;
  const foe = state.opponent;
  let best = -1;
  let bestScore = 0.8;
  me.hand.forEach((instance, index) => {
    const card = cardById(instance.id);
    if (card.cost > me.energy) return;
    const resonates = me.suitsThisTurn.includes(card.suit) ? 2 : 0;
    const amount = card.amount + (card.kind === 'surge' ? 0 : resonates);
    let score = 0;
    if (card.kind === 'strike' || card.kind === 'pierce') {
      const through = card.kind === 'pierce' ? amount : Math.max(0, amount - foe.shield);
      score = through >= foe.hp ? 1000 : through * 2;
    } else if (card.kind === 'drain') score = Math.max(0, amount - foe.shield) * 2 + 2;
    else if (card.kind === 'guard') score = me.hp <= 16 ? amount * 1.3 : amount * 0.6;
    else if (card.kind === 'mend') score = Math.min(me.maxHp - me.hp, amount) * 1.6;
    else if (card.kind === 'surge') score = me.hand.length <= 3 ? 6 : 2;
    score -= card.cost * 0.3;
    if (score > bestScore) { bestScore = score; best = index; }
  });
  if (best === -1) return false;
  return playCard(state, 'player', best);
}

function miraTurn(state) {
  let guard = 0;
  while (state.turn === 'opponent' && opponentStep(state) && (guard += 1) < 12) { /* play out */ }
  if (state.turn === 'opponent') endOpponentTurn(state);
}

function keeperTurn(state) {
  let guard = 0;
  while (state.turn === 'player' && keeperStep(state) && (guard += 1) < 12) { /* play out */ }
  if (state.turn === 'player') endPlayerTurn(state);
}

/**
 * Stage a scene and return { state, screen } for the renderer.
 * table: three full rounds, left mid-turn with cards on the table.
 * win/loss: whole duels played out (the keeper fights, or only passes).
 */
export function stageShot(name, rng) {
  const state = newMatch(rng);
  if (name === 'title') return { state, screen: 'title' };
  if (name === 'table') {
    for (let round = 0; round < 3 && state.turn !== 'over'; round += 1) {
      keeperTurn(state);
      if (state.turn === 'opponent') miraTurn(state);
    }
    // One card played this turn, so resonance and the centre card show.
    if (state.turn === 'player') keeperStep(state);
    state.events = [];
    return { state, screen: 'play' };
  }
  if (name === 'loss') {
    for (let round = 0; round < 80 && state.turn !== 'over'; round += 1) {
      endPlayerTurn(state); // the keeper only watches the tide come in
      if (state.turn === 'opponent') miraTurn(state);
    }
    state.events = [];
    return { state, screen: 'over' };
  }
  // win: the keeper fights properly until somebody's lantern goes out.
  for (let round = 0; round < 80 && state.turn !== 'over'; round += 1) {
    keeperTurn(state);
    if (state.turn === 'opponent') miraTurn(state);
  }
  state.events = [];
  return { state, screen: 'over' };
}
