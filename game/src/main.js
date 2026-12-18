// Lanternfall Duel entry point: owns the screen (title / play / over), the
// animation clock, floaters and particles, Mira's timed turns, and input.
// Rules live in rules.js, drawing in render.js, cards in cards.js.

import { VIEW } from './config.js';
import { cardById } from './cards.js';
import { makeRng } from './random.js';
import { endOpponentTurn, endPlayerTurn, newMatch, opponentStep, playCard } from './rules.js';
import { BUTTONS, CARD_H, CARD_W, drawEnd, drawTable, drawTitle, handLayout } from './render.js';
import { attachInput } from './input.js';
import { isMuted, setMuted, sfx } from './audio.js';
import { stageShot } from './shots.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const statusEl = document.getElementById('status');
canvas.width = VIEW.width;
canvas.height = VIEW.height;

const params = new URLSearchParams(location.search);
const seedParam = Number(params.get('seed'));
const shotName = params.get('shot');

let state;
let screen = 'title';
if (shotName) {
  const staged = stageShot(shotName, makeRng(Number.isFinite(seedParam) && seedParam ? seedParam : 7));
  state = staged.state;
  screen = staged.screen;
} else {
  state = newMatch(makeRng((Date.now() % 2147483647) || 7));
}

const ui = {
  t: 0, selected: 0, hover: -1, hoverButton: null,
  floaters: [], particles: [], shake: 0,
};
let miraTimer = 0;
let announcedEnd = false;

function announce() {
  statusEl.textContent = screen === 'title'
    ? 'Lanternfall Duel title screen. Press Enter to start.'
    : `${state.log} Your HP ${state.player.hp}, Mira HP ${state.opponent.hp}, round ${state.round}.`;
}

function burst(x, y, color, count = 16) {
  for (let i = 0; i < count; i += 1) {
    const a = (i / count) * Math.PI * 2 + Math.random() * 0.4;
    const speed = 40 + Math.random() * 130;
    ui.particles.push({
      x, y, vx: Math.cos(a) * speed, vy: Math.sin(a) * speed - 40,
      r: 2 + Math.random() * 3.5, color, t: 0, life: 0.7 + Math.random() * 0.5,
    });
  }
}

/** Turn rule events into floaters, particles, shake and sound. */
function drainEvents() {
  for (const event of state.events.splice(0)) {
    const atPlayer = event.side === 'player';
    const x = 180;
    const y = atPlayer ? 600 : 118;
    if (event.type === 'damage' && event.amount > 0) {
      ui.floaters.push({ x, y, text: `-${event.amount} ♥`, color: '#ff8a7a', t: 0 });
      burst(x, y + 20, '#ff7a3c');
      ui.shake = Math.max(ui.shake, atPlayer ? 7 : 4);
      sfx.hit();
    } else if (event.type === 'pierce' && event.amount > 0) {
      ui.floaters.push({ x, y, text: `-${event.amount} ♥ pierce!`, color: '#ffb3ff', t: 0 });
      burst(x, y + 20, '#b78cff');
      ui.shake = Math.max(ui.shake, 6);
      sfx.pierce();
    } else if (event.type === 'shieldHit' && event.amount > 0) {
      ui.floaters.push({ x, y, text: `🛡 -${event.amount}`, color: '#9fd0ff', t: 0 });
      sfx.shield();
    } else if (event.type === 'shield') {
      ui.floaters.push({ x, y, text: `🛡 +${event.amount}`, color: '#9fd0ff', t: 0 });
      burst(x, y + 20, '#2ec5d3', 10);
      sfx.shield();
    } else if (event.type === 'heal' && event.amount > 0) {
      ui.floaters.push({ x, y, text: `+${event.amount} ♥`, color: '#8fe388', t: 0 });
      burst(x, y + 20, '#63c74d', 12);
      sfx.heal();
    } else if (event.type === 'play') {
      sfx.play();
      if (state.lastPlayed && state.lastPlayed.resonates) {
        ui.floaters.push({ x: 640, y: 200, text: 'RESONANCE +2', color: '#ffd34d', t: 0 });
        burst(640, 318, '#ffd34d', 22);
        sfx.resonance();
      }
    }
  }
  if (state.turn === 'over' && !announcedEnd) {
    announcedEnd = true;
    screen = 'over';
    if (state.winner === 'player') { sfx.win(); burst(640, 300, '#ffd34d', 60); }
    else sfx.lose();
    announce();
  }
}

function startDuel() {
  state = newMatch(makeRng((Date.now() % 2147483647) || 7));
  screen = 'play';
  ui.selected = 0;
  ui.hover = -1;
  ui.floaters = [];
  ui.particles = [];
  announcedEnd = false;
  sfx.turn();
  announce();
}

function tryPlay(index) {
  if (screen !== 'play' || state.turn !== 'player') return;
  const instance = state.player.hand[index];
  if (!instance) return;
  if (cardById(instance.id).cost > state.player.energy) {
    ui.floaters.push({ x: 640, y: 500, text: 'Not enough ⚡ energy', color: '#ffb3b3', t: 0 });
    sfx.denied();
    return;
  }
  playCard(state, 'player', index);
  ui.selected = Math.min(ui.selected, Math.max(0, state.player.hand.length - 1));
  drainEvents();
  announce();
}

function endTurn() {
  if (screen !== 'play' || state.turn !== 'player') return;
  endPlayerTurn(state);
  miraTimer = 0.65;
  sfx.turn();
  announce();
}

function inside(point, rect) {
  return point.x >= rect.x && point.x <= rect.x + rect.w
    && point.y >= rect.y && point.y <= rect.y + rect.h;
}

function cardAt(point) {
  const layout = handLayout(state.player.hand.length);
  for (let i = layout.length - 1; i >= 0; i -= 1) {
    const pos = layout[i];
    const lift = i === ui.hover || i === ui.selected ? 30 : 0;
    if (inside(point, { x: pos.x, y: pos.y - lift, w: CARD_W, h: CARD_H })) return i;
  }
  return -1;
}

attachInput(canvas, VIEW, {
  hover(point) {
    ui.hover = screen === 'play' ? cardAt(point) : -1;
    if (ui.hover >= 0) ui.selected = ui.hover;
    ui.hoverButton = null;
    for (const [name, btn] of Object.entries(BUTTONS)) {
      if (inside(point, btn)) ui.hoverButton = name;
    }
  },
  click(point) {
    if (screen === 'title' && inside(point, BUTTONS.start)) { startDuel(); return; }
    if (screen === 'over' && inside(point, BUTTONS.again)) { startDuel(); return; }
    if (screen !== 'play') return;
    if (inside(point, BUTTONS.endTurn)) { endTurn(); return; }
    const index = cardAt(point);
    if (index >= 0) tryPlay(index);
  },
  key(key) {
    if (key === 'm') { setMuted(!isMuted()); return; }
    if (key === 'r' && screen !== 'title') { startDuel(); return; }
    if (screen === 'title' && (key === 'enter' || key === ' ')) { startDuel(); return; }
    if (screen === 'over' && (key === 'enter' || key === ' ')) { startDuel(); return; }
    if (screen !== 'play' || state.turn !== 'player') return;
    const count = state.player.hand.length;
    if (key === 'arrowleft' || key === 'a') ui.selected = (ui.selected + count - 1) % Math.max(1, count);
    else if (key === 'arrowright' || key === 'd') ui.selected = (ui.selected + 1) % Math.max(1, count);
    else if (key === 'enter' || key === ' ') tryPlay(ui.selected);
    else if (key === 'e') endTurn();
    else if (/^[1-7]$/.test(key)) tryPlay(Number(key) - 1);
  },
});

let last = performance.now();
function frame(now) {
  const dt = Math.min(0.05, (now - last) / 1000);
  last = now;
  ui.t += dt;
  ui.shake = Math.max(0, ui.shake - dt * 26);
  for (const f of ui.floaters) f.t += dt;
  ui.floaters = ui.floaters.filter((f) => f.t < 1.4);
  for (const p of ui.particles) {
    p.t += dt;
    p.x += p.vx * dt;
    p.y += p.vy * dt;
    p.vy += 190 * dt;
  }
  ui.particles = ui.particles.filter((p) => p.t < p.life);

  // Mira plays one card at a time so her turn can be read and countered next round.
  if (screen === 'play' && state.turn === 'opponent') {
    miraTimer -= dt;
    if (miraTimer <= 0) {
      const played = opponentStep(state);
      drainEvents();
      if (state.turn === 'over') { /* drainEvents switched the screen */ }
      else if (played) miraTimer = 0.85;
      else {
        endOpponentTurn(state);
        sfx.draw();
        announce();
      }
    }
  }

  if (screen === 'title') drawTitle(ctx, ui);
  else if (screen === 'over') drawEnd(ctx, state, ui);
  else drawTable(ctx, state, ui);
  requestAnimationFrame(frame);
}
announce();
requestAnimationFrame(frame);
