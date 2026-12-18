// Lanternfall Duel rules: match state, playing cards, resonance, the opponent AI
// and its telegraphed intent. Pure logic — no canvas, no DOM — so the screenshot
// scenes can play real turns forward through exactly these functions.
//
// The duel: both keepers start at 30 HP with a 28-card deck. Each round your
// energy refills (and its cap grows), you draw, then play any cards you can
// afford. Unspent energy is lost, but a second card of the same suit in one
// turn resonates for +2. Mira's intent chip shows what she is about to do,
// so a shield played into her big attack is a decision, not a guess.

import { DUEL } from './config.js';
import { buildDeck, cardById } from './cards.js';

export function makeFighter(name, title, rng) {
  return {
    name, title,
    hp: DUEL.startHp, maxHp: DUEL.startHp, shield: 0,
    energy: DUEL.startEnergy, maxEnergy: DUEL.startEnergy,
    deck: buildDeck(rng), hand: [], discard: [],
    suitsThisTurn: [],
  };
}

export function newMatch(rng) {
  const state = {
    rng,
    round: 1,
    turn: 'player',           // 'player' | 'opponent' | 'over'
    winner: null,             // 'player' | 'opponent'
    player: makeFighter('You', 'Lantern Keeper', rng),
    opponent: makeFighter('Mira', 'the Tidewitch', rng),
    lastPlayed: null,         // { side, card } shown face-up in the middle
    log: 'Mira shuffles by lantern-light. Your move.',
    events: [],               // floaters/particles for the renderer: {type, side, amount, text}
    intent: null,
  };
  drawCards(state, state.player, DUEL.startHand);
  drawCards(state, state.opponent, DUEL.startHand);
  state.intent = readIntent(state);
  return state;
}

export function drawCards(state, fighter, count) {
  let drawn = 0;
  for (let i = 0; i < count && fighter.hand.length < DUEL.handLimit; i += 1) {
    if (fighter.deck.length === 0) {
      if (fighter.discard.length === 0) break;
      fighter.deck = fighter.discard.splice(0);
      for (let j = fighter.deck.length - 1; j > 0; j -= 1) {
        const k = Math.floor(state.rng() * (j + 1));
        [fighter.deck[j], fighter.deck[k]] = [fighter.deck[k], fighter.deck[j]];
      }
    }
    fighter.hand.push(fighter.deck.pop());
    drawn += 1;
  }
  return drawn;
}

function hurt(state, side, fighter, amount, pierce) {
  let left = amount;
  if (!pierce && fighter.shield > 0) {
    const absorbed = Math.min(fighter.shield, left);
    fighter.shield -= absorbed;
    left -= absorbed;
    if (absorbed > 0) state.events.push({ type: 'shieldHit', side, amount: absorbed });
  }
  fighter.hp = Math.max(0, fighter.hp - left);
  state.events.push({ type: pierce ? 'pierce' : 'damage', side, amount: left });
  return left;
}

function heal(state, side, fighter, amount) {
  const gained = Math.min(fighter.maxHp - fighter.hp, amount);
  fighter.hp += gained;
  state.events.push({ type: 'heal', side, amount: gained });
  return gained;
}

/** Can `fighter` pay for this hand card right now? */
export function canPlay(fighter, instance) {
  return cardById(instance.id).cost <= fighter.energy;
}

/**
 * Play hand[index] for `side`. Returns true when the card was played.
 * Resonance: the second (and later) card of a suit already played this turn
 * gets +DUEL.resonanceBonus on its number (surge draws one extra instead).
 */
export function playCard(state, side, index) {
  if (state.turn !== side) return false;
  const me = state[side];
  const foeSide = side === 'player' ? 'opponent' : 'player';
  const foe = state[foeSide];
  const instance = me.hand[index];
  if (!instance) return false;
  const card = cardById(instance.id);
  if (card.cost > me.energy) return false;

  me.hand.splice(index, 1);
  me.energy -= card.cost;
  const resonates = me.suitsThisTurn.includes(card.suit);
  me.suitsThisTurn.push(card.suit);
  const amount = card.amount + (resonates && card.kind !== 'surge' ? DUEL.resonanceBonus : 0);
  state.lastPlayed = { side, card, resonates };
  me.discard.push(instance);

  const who = side === 'player' ? 'You play' : 'Mira plays';
  const ring = resonates ? ' Resonance!' : '';
  switch (card.kind) {
    case 'strike': {
      const dealt = hurt(state, foeSide, foe, amount, false);
      state.log = `${who} ${card.name} — ${dealt} damage.${ring}`;
      break;
    }
    case 'pierce': {
      const dealt = hurt(state, foeSide, foe, amount, true);
      state.log = `${who} ${card.name} — ${dealt} through shield.${ring}`;
      break;
    }
    case 'drain': {
      const dealt = hurt(state, foeSide, foe, amount, false);
      const healed = heal(state, side, me, Math.floor(amount / 2));
      state.log = `${who} ${card.name} — ${dealt} damage, heal ${healed}.${ring}`;
      break;
    }
    case 'guard':
      me.shield += amount;
      state.events.push({ type: 'shield', side, amount });
      state.log = `${who} ${card.name} — +${amount} shield.${ring}`;
      break;
    case 'mend': {
      const healed = heal(state, side, me, amount);
      state.log = `${who} ${card.name} — heal ${healed} HP.${ring}`;
      break;
    }
    case 'surge': {
      const drawn = drawCards(state, me, amount + (resonates ? 1 : 0));
      state.log = `${who} ${card.name} — draw ${drawn}.${ring}`;
      break;
    }
    default: break;
  }
  state.events.push({ type: 'play', side, card });
  checkEnd(state);
  return true;
}

export function checkEnd(state) {
  if (state.opponent.hp <= 0) { state.turn = 'over'; state.winner = 'player'; }
  else if (state.player.hp <= 0) { state.turn = 'over'; state.winner = 'opponent'; }
  return state.turn === 'over';
}

function beginTurn(state, fighter) {
  // Shield is for the opponent's turn only: leftovers melt at dawn, so a wall
  // must be rebuilt each round instead of stacking into a stall.
  fighter.shield = 0;
  fighter.maxEnergy = Math.min(
    DUEL.maxEnergy,
    DUEL.startEnergy + Math.floor((state.round - 1) / DUEL.energyGrowthEvery),
  );
  fighter.energy = fighter.maxEnergy;
  fighter.suitsThisTurn = [];
  drawCards(state, fighter, fighter.hand.length <= 2 ? 2 : 1);
}

/** Player ends their turn; Mira's turn is then stepped by opponentStep(). */
export function endPlayerTurn(state) {
  if (state.turn !== 'player') return;
  state.turn = 'opponent';
  state.log = 'Mira considers the tide…';
  beginTurn(state, state.opponent);
}

/** Hand the turn back after Mira is done; a new round begins. */
export function endOpponentTurn(state) {
  if (state.turn !== 'opponent') return;
  state.round += 1;
  state.turn = 'player';
  beginTurn(state, state.player);
  state.intent = readIntent(state);
  state.log = `Round ${state.round}. Your lantern, your move.`;
}

/**
 * What Mira is about to do, read from her hand and energy: the chip the player
 * counters. Honest but coarse — it names the biggest thing she can afford.
 */
export function readIntent(state) {
  const mira = state.opponent;
  const energy = Math.min(DUEL.maxEnergy,
    DUEL.startEnergy + Math.floor((state.round - 1) / DUEL.energyGrowthEvery));
  const affordable = mira.hand.map((c) => cardById(c.id)).filter((c) => c.cost <= energy);
  const damage = affordable
    .filter((c) => ['strike', 'pierce', 'drain'].includes(c.kind))
    .sort((a, b) => b.amount - a.amount)[0];
  if (mira.hp <= 10) {
    const mend = affordable.filter((c) => c.kind === 'mend' || c.kind === 'drain')
      .sort((a, b) => b.amount - a.amount)[0];
    if (mend) return { kind: 'mend', label: 'Mending', detail: `heals ~${mend.amount}` };
  }
  if (damage && damage.amount >= 5) {
    return { kind: damage.kind, label: damage.kind === 'pierce' ? 'Piercing!' : 'Heavy strike', detail: `~${damage.amount} damage` };
  }
  if (damage) return { kind: 'strike', label: 'Striking', detail: `~${damage.amount} damage` };
  const guard = affordable.find((c) => c.kind === 'guard');
  if (guard) return { kind: 'guard', label: 'Guarding', detail: `+${guard.amount} shield` };
  return { kind: 'surge', label: 'Gathering', detail: 'drawing cards' };
}

/** Score one candidate play for Mira; higher is better for her. */
function aiScore(state, card) {
  const mira = state.opponent;
  const you = state.player;
  const resonates = mira.suitsThisTurn.includes(card.suit) ? DUEL.resonanceBonus : 0;
  const amount = card.amount + (card.kind === 'surge' ? 0 : resonates);
  switch (card.kind) {
    case 'strike': case 'pierce': {
      const through = card.kind === 'pierce' ? amount : Math.max(0, amount - you.shield);
      if (through >= you.hp) return 1000;                 // lethal, always
      return through * 2 + (card.kind === 'pierce' && you.shield > 0 ? 3 : 0);
    }
    case 'drain': return Math.max(0, amount - you.shield) * 2 + Math.min(mira.maxHp - mira.hp, amount / 2);
    case 'guard': return mira.hp <= 14 ? amount * 1.4 : amount * 0.7;
    case 'mend': return Math.min(mira.maxHp - mira.hp, amount) * 1.6;
    case 'surge': return mira.hand.length <= 3 ? 6 : 2.5;
    default: return 0;
  }
}

/**
 * One Mira action: play her best affordable card, or pass. Returns the card
 * played (for animation/sound) or null when she is done for the turn.
 */
export function opponentStep(state) {
  if (state.turn !== 'opponent') return null;
  const mira = state.opponent;
  let bestIndex = -1;
  let bestScore = 1.2; // she will not waste a card for less than this
  mira.hand.forEach((instance, index) => {
    const card = cardById(instance.id);
    if (card.cost > mira.energy) return;
    const score = aiScore(state, card) - card.cost * 0.35;
    if (score > bestScore) { bestScore = score; bestIndex = index; }
  });
  if (bestIndex === -1) return null;
  const card = cardById(mira.hand[bestIndex].id);
  playCard(state, 'opponent', bestIndex);
  return card;
}
