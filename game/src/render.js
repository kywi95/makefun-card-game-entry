// Canvas renderer: the lantern-lit harbour table, both hands, readable cards,
// HP/shield/energy, Mira's intent chip, and the title / win / loss screens.
// Everything is drawn with shapes and system fonts — no images, no network.

import { VIEW, SUITS, KIND_LABEL } from './config.js';
import { cardById } from './cards.js';

export const CARD_W = 138;
export const CARD_H = 192;
const FONT = '"Trebuchet MS", "Segoe UI", system-ui, sans-serif';

export function handLayout(count) {
  const spacing = count <= 1 ? 0 : Math.min(122, 760 / (count - 1));
  const startX = VIEW.width / 2 - (spacing * (count - 1)) / 2;
  return Array.from({ length: count }, (_, i) => ({
    x: startX + i * spacing - CARD_W / 2,
    y: VIEW.height - CARD_H - 14 + Math.abs(i - (count - 1) / 2) * 7,
    rot: (i - (count - 1) / 2) * 0.035,
  }));
}

export const BUTTONS = {
  endTurn: { x: 1078, y: 556, w: 172, h: 62, label: 'END TURN ▸' },
  start: { x: 490, y: 576, w: 300, h: 66, label: '⚔  START DUEL' },
  again: { x: 490, y: 540, w: 300, h: 66, label: '↻  DUEL AGAIN' },
};

function rr(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function text(ctx, str, x, y, size, color, align = 'center', weight = '700', style = '') {
  ctx.font = `${style} ${weight} ${size}px ${FONT}`;
  ctx.fillStyle = color;
  ctx.textAlign = align;
  ctx.textBaseline = 'middle';
  ctx.fillText(str, x, y);
}

/** The four suit shapes, drawn as paths so colour is never the only signal. */
export function drawSuitShape(ctx, shape, cx, cy, size, color) {
  ctx.save();
  ctx.translate(cx, cy);
  ctx.fillStyle = color;
  ctx.strokeStyle = color;
  const s = size;
  ctx.beginPath();
  if (shape === 'flame') {
    ctx.moveTo(0, -s);
    ctx.bezierCurveTo(s * 0.75, -s * 0.25, s * 0.62, s * 0.45, 0, s * 0.85);
    ctx.bezierCurveTo(-s * 0.62, s * 0.45, -s * 0.75, -s * 0.25, 0, -s);
  } else if (shape === 'wave') {
    ctx.lineWidth = s * 0.34;
    ctx.lineCap = 'round';
    for (const dy of [-s * 0.42, s * 0.28]) {
      ctx.beginPath();
      ctx.moveTo(-s, dy);
      ctx.bezierCurveTo(-s * 0.4, dy - s * 0.55, s * 0.4, dy + s * 0.55, s, dy);
      ctx.stroke();
    }
    ctx.restore();
    return;
  } else if (shape === 'thorn') {
    ctx.moveTo(0, -s);
    ctx.quadraticCurveTo(s * 0.28, -s * 0.1, s * 0.85, s * 0.55);
    ctx.quadraticCurveTo(s * 0.2, s * 0.42, 0, s);
    ctx.quadraticCurveTo(-s * 0.2, s * 0.42, -s * 0.85, s * 0.55);
    ctx.quadraticCurveTo(-s * 0.28, -s * 0.1, 0, -s);
  } else { // star
    for (let i = 0; i < 10; i += 1) {
      const r = i % 2 === 0 ? s : s * 0.45;
      const a = -Math.PI / 2 + (i * Math.PI) / 5;
      const px = Math.cos(a) * r;
      const py = Math.sin(a) * r;
      if (i === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
    }
  }
  ctx.closePath();
  ctx.fill();
  ctx.restore();
}

function wrap(ctx, str, maxWidth) {
  const words = str.split(' ');
  const lines = [];
  let line = '';
  for (const word of words) {
    const trial = line ? `${line} ${word}` : word;
    if (ctx.measureText(trial).width > maxWidth && line) { lines.push(line); line = word; }
    else line = trial;
  }
  if (line) lines.push(line);
  return lines;
}

/** One face-up card. opts: playable, lifted, resonates (would trigger resonance). */
export function drawCard(ctx, x, y, w, h, card, opts = {}) {
  const suit = SUITS[card.suit];
  const scale = w / CARD_W;
  ctx.save();
  ctx.translate(x + w / 2, y + h / 2);
  ctx.rotate(opts.rot || 0);
  ctx.translate(-w / 2, -h / 2);
  ctx.shadowColor = 'rgba(0,0,0,0.55)';
  ctx.shadowBlur = opts.lifted ? 26 : 12;
  ctx.shadowOffsetY = opts.lifted ? 14 : 6;
  const grad = ctx.createLinearGradient(0, 0, 0, h);
  grad.addColorStop(0, suit.pale);
  grad.addColorStop(0.42, '#fffaf0');
  grad.addColorStop(1, '#f3e7cf');
  rr(ctx, 0, 0, w, h, 14 * scale);
  ctx.fillStyle = grad;
  ctx.fill();
  ctx.shadowBlur = 0;
  ctx.shadowOffsetY = 0;
  ctx.lineWidth = opts.lifted ? 4 : 2.5;
  ctx.strokeStyle = opts.resonates ? '#ffd34d' : suit.deep;
  ctx.stroke();
  // Suit band across the top.
  ctx.save();
  rr(ctx, 0, 0, w, h, 14 * scale);
  ctx.clip();
  ctx.fillStyle = suit.main;
  ctx.fillRect(0, 0, w, 44 * scale);
  ctx.fillStyle = 'rgba(255,255,255,0.18)';
  ctx.fillRect(0, 38 * scale, w, 6 * scale);
  drawSuitShape(ctx, suit.shape, w / 2, h * 0.52, 44 * scale, `${suit.main}2e`);
  ctx.restore();
  // Cost gem.
  ctx.beginPath();
  ctx.arc(24 * scale, 24 * scale, 17 * scale, 0, Math.PI * 2);
  ctx.fillStyle = '#173a5e';
  ctx.fill();
  ctx.lineWidth = 2.5;
  ctx.strokeStyle = '#ffd34d';
  ctx.stroke();
  text(ctx, String(card.cost), 24 * scale, 25 * scale, 21 * scale, '#ffe9a8');
  text(ctx, '⚡', 24 * scale, 47 * scale, 11 * scale, suit.deep);
  // Name + suit, shrunk to fit between the cost gem and the suit shape.
  let nameSize = 16.5 * scale;
  ctx.font = `700 ${nameSize}px ${FONT}`;
  while (ctx.measureText(card.name).width > w - 78 * scale && nameSize > 10 * scale) {
    nameSize -= 0.5 * scale;
    ctx.font = `700 ${nameSize}px ${FONT}`;
  }
  text(ctx, card.name, 46 * scale, 20 * scale, nameSize, '#ffffff', 'left');
  text(ctx, suit.name.toUpperCase(), 46 * scale, 37 * scale, 10.5 * scale, 'rgba(255,255,255,0.9)', 'left');
  drawSuitShape(ctx, suit.shape, w - 18 * scale, 22 * scale, 10 * scale, '#ffffff');
  // Big kind + amount: the number a thumbnail reader needs.
  const icon = { strike: '⚔', pierce: '➶', guard: '🛡', mend: '✚', drain: '◐', surge: '✦' }[card.kind];
  text(ctx, `${icon} ${card.amount}`, w / 2, h * 0.47, 40 * scale, suit.deep);
  text(ctx, KIND_LABEL[card.kind].toUpperCase(), w / 2, h * 0.47 + 30 * scale, 13 * scale, suit.deep);
  // Rules text, then flavour.
  ctx.font = `600 ${13.5 * scale}px ${FONT}`;
  const lines = wrap(ctx, card.text, w - 22 * scale);
  lines.forEach((line, i) => text(ctx, line, w / 2, h * 0.70 + i * 17 * scale, 13.5 * scale, '#3a2f22', 'center', '600'));
  ctx.font = `italic 500 ${10.5 * scale}px ${FONT}`;
  wrap(ctx, card.flavour, w - 20 * scale).slice(0, 2)
    .forEach((line, i) => text(ctx, line, w / 2, h - 24 * scale + i * 13 * scale, 10.5 * scale, '#8a7a5f', 'center', '500', 'italic'));
  if (opts.resonates) {
    rr(ctx, w / 2 - 52 * scale, 48 * scale, 104 * scale, 20 * scale, 10 * scale);
    ctx.fillStyle = '#ffd34d';
    ctx.fill();
    text(ctx, 'RESONANCE +2', w / 2, 59 * scale, 12 * scale, '#6b4a08');
  }
  if (opts.dim) {
    rr(ctx, 0, 0, w, h, 14 * scale);
    ctx.fillStyle = 'rgba(10,16,28,0.45)';
    ctx.fill();
  }
  ctx.restore();
}

function drawCardBack(ctx, x, y, w, h, rot) {
  ctx.save();
  ctx.translate(x + w / 2, y + h / 2);
  ctx.rotate(rot);
  ctx.translate(-w / 2, -h / 2);
  ctx.shadowColor = 'rgba(0,0,0,0.5)';
  ctx.shadowBlur = 10;
  ctx.shadowOffsetY = 5;
  const grad = ctx.createLinearGradient(0, 0, w, h);
  grad.addColorStop(0, '#274b73');
  grad.addColorStop(1, '#12283f');
  rr(ctx, 0, 0, w, h, 10);
  ctx.fillStyle = grad;
  ctx.fill();
  ctx.shadowBlur = 0;
  ctx.lineWidth = 2;
  ctx.strokeStyle = '#d9a441';
  ctx.stroke();
  rr(ctx, 7, 7, w - 14, h - 14, 7);
  ctx.strokeStyle = 'rgba(217,164,65,0.55)';
  ctx.stroke();
  // Lantern emblem.
  ctx.beginPath();
  ctx.arc(w / 2, h / 2, w * 0.24, 0, Math.PI * 2);
  ctx.fillStyle = 'rgba(255,190,80,0.9)';
  ctx.fill();
  ctx.fillStyle = '#7a4a12';
  ctx.fillRect(w / 2 - w * 0.16, h / 2 - h * 0.30, w * 0.32, 5);
  ctx.fillRect(w / 2 - w * 0.16, h / 2 + h * 0.30 - 5, w * 0.32, 5);
  ctx.restore();
}

function drawBackdrop(ctx, t) {
  const sky = ctx.createLinearGradient(0, 0, 0, VIEW.height);
  sky.addColorStop(0, '#0a1626');
  sky.addColorStop(0.55, '#10283d');
  sky.addColorStop(1, '#0b1c2c');
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, VIEW.width, VIEW.height);
  // Stars (fixed pseudo-random field) and moon.
  ctx.fillStyle = 'rgba(255,244,214,0.8)';
  for (let i = 0; i < 90; i += 1) {
    const x = (i * 173) % VIEW.width;
    const y = (i * 97) % 300;
    const tw = 0.5 + 0.5 * Math.sin(t * 1.7 + i);
    ctx.globalAlpha = 0.25 + tw * 0.6;
    ctx.fillRect(x, y, 2, 2);
  }
  ctx.globalAlpha = 1;
  ctx.beginPath();
  ctx.arc(1168, 74, 34, 0, Math.PI * 2);
  ctx.fillStyle = '#f7ead0';
  ctx.fill();
  ctx.beginPath();
  ctx.arc(1152, 64, 30, 0, Math.PI * 2);
  ctx.fillStyle = '#0c1a2c';
  ctx.fill();
  // Harbour silhouettes: masts and rooftops along the horizon.
  ctx.fillStyle = '#081120';
  ctx.beginPath();
  ctx.moveTo(0, 210);
  for (let x = 0; x <= VIEW.width; x += 80) {
    ctx.lineTo(x + 40, 168 + ((x * 7) % 34));
    ctx.lineTo(x + 80, 210);
  }
  ctx.lineTo(VIEW.width, VIEW.height);
  ctx.lineTo(0, VIEW.height);
  ctx.closePath();
  ctx.fill();
  // The table: wooden rim, teal felt, stitched ring.
  ctx.beginPath();
  ctx.ellipse(640, 408, 620, 300, 0, 0, Math.PI * 2);
  ctx.fillStyle = '#4a2f1b';
  ctx.fill();
  ctx.beginPath();
  ctx.ellipse(640, 400, 598, 284, 0, 0, Math.PI * 2);
  const felt = ctx.createRadialGradient(640, 380, 80, 640, 400, 620);
  felt.addColorStop(0, '#1d6a63');
  felt.addColorStop(0.7, '#14524e');
  felt.addColorStop(1, '#0d3a3c');
  ctx.fillStyle = felt;
  ctx.fill();
  ctx.beginPath();
  ctx.ellipse(640, 400, 470, 205, 0, 0, Math.PI * 2);
  ctx.lineWidth = 2;
  ctx.setLineDash([7, 9]);
  ctx.strokeStyle = 'rgba(255,220,160,0.35)';
  ctx.stroke();
  ctx.setLineDash([]);
  // Lantern glows at the table corners.
  for (const [lx, ly] of [[86, 300], [1194, 300], [86, 560], [1194, 560]]) {
    const glow = ctx.createRadialGradient(lx, ly, 2, lx, ly, 86);
    glow.addColorStop(0, 'rgba(255,186,84,0.85)');
    glow.addColorStop(0.25, 'rgba(255,160,60,0.28)');
    glow.addColorStop(1, 'rgba(255,160,60,0)');
    ctx.fillStyle = glow;
    ctx.beginPath();
    ctx.arc(lx, ly, 86, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.arc(lx, ly, 11, 0, Math.PI * 2);
    ctx.fillStyle = '#ffcf87';
    ctx.fill();
    ctx.fillStyle = '#5d3a14';
    ctx.fillRect(lx - 13, ly - 20, 26, 6);
    ctx.fillRect(lx - 13, ly + 14, 26, 6);
  }
}

function drawFighterPanel(ctx, fighter, x, y, isPlayer, t) {
  const w = 308;
  const h = 92;
  rr(ctx, x, y, w, h, 16);
  ctx.fillStyle = 'rgba(8,20,34,0.82)';
  ctx.fill();
  ctx.lineWidth = 2;
  ctx.strokeStyle = isPlayer ? '#d9a441' : '#7a5aa8';
  ctx.stroke();
  // Portrait medallion: a lantern for you, a tide-owl for Mira.
  ctx.beginPath();
  ctx.arc(x + 48, y + 46, 34, 0, Math.PI * 2);
  ctx.fillStyle = isPlayer ? '#274b73' : '#3a2a5e';
  ctx.fill();
  ctx.strokeStyle = '#d9a441';
  ctx.stroke();
  if (isPlayer) {
    const flicker = 0.9 + 0.1 * Math.sin(t * 9);
    ctx.beginPath();
    ctx.arc(x + 48, y + 46, 15 * flicker, 0, Math.PI * 2);
    ctx.fillStyle = '#ffc266';
    ctx.fill();
    ctx.fillStyle = '#5d3a14';
    ctx.fillRect(x + 34, y + 22, 28, 6);
    ctx.fillRect(x + 34, y + 64, 28, 6);
  } else {
    ctx.fillStyle = '#e8ddff';
    ctx.beginPath(); ctx.arc(x + 36, y + 40, 8, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.arc(x + 60, y + 40, 8, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#1c1230';
    ctx.beginPath(); ctx.arc(x + 36, y + 40, 3.6, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.arc(x + 60, y + 40, 3.6, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath();
    ctx.moveTo(x + 42, y + 54); ctx.lineTo(x + 54, y + 54); ctx.lineTo(x + 48, y + 64);
    ctx.closePath();
    ctx.fillStyle = '#ffb84d';
    ctx.fill();
  }
  text(ctx, fighter.name.toUpperCase(), x + 94, y + 24, 21, '#fff3da', 'left');
  text(ctx, fighter.title, x + 94, y + 46, 13.5, 'rgba(255,243,218,0.72)', 'left', '600');
  // HP bar with the number a judge can read at thumbnail size.
  const barX = x + 94;
  const barW = w - 112;
  rr(ctx, barX, y + 58, barW, 20, 9);
  ctx.fillStyle = 'rgba(255,255,255,0.14)';
  ctx.fill();
  const frac = Math.max(0, fighter.hp / fighter.maxHp);
  if (frac > 0) {
    rr(ctx, barX, y + 58, Math.max(18, barW * frac), 20, 9);
    ctx.fillStyle = frac > 0.35 ? '#57c96b' : '#e05252';
    ctx.fill();
  }
  text(ctx, `♥ ${fighter.hp} / ${fighter.maxHp}`, barX + barW / 2, y + 69, 15, '#ffffff');
  if (fighter.shield > 0) {
    rr(ctx, x + w - 76, y + 10, 66, 30, 15);
    ctx.fillStyle = '#2e6fb7';
    ctx.fill();
    text(ctx, `🛡 ${fighter.shield}`, x + w - 43, y + 26, 17, '#eaf4ff');
  }
}

function drawIntentChip(ctx, intent) {
  if (!intent) return;
  const x = 946;
  const y = 22;
  rr(ctx, x, y, 308, 74, 16);
  ctx.fillStyle = 'rgba(46,16,24,0.86)';
  ctx.fill();
  ctx.lineWidth = 2;
  ctx.strokeStyle = '#e06a6a';
  ctx.stroke();
  text(ctx, 'MIRA INTENDS', x + 154, y + 19, 12.5, '#ffb3b3');
  const icon = { strike: '⚔', pierce: '➶', guard: '🛡', mend: '✚', drain: '◐', surge: '✦' }[intent.kind] || '⚔';
  text(ctx, `${icon} ${intent.label} · ${intent.detail}`, x + 154, y + 49, 20, '#ffe9e9');
}

function drawEnergy(ctx, fighter) {
  // Above the player panel, clear of the fanned hand.
  const x = 26;
  const y = 578;
  rr(ctx, x, y - 21, 308, 42, 14);
  ctx.fillStyle = 'rgba(8,20,34,0.82)';
  ctx.fill();
  ctx.lineWidth = 1.8;
  ctx.strokeStyle = '#d9a441';
  ctx.stroke();
  text(ctx, '⚡ ENERGY', x + 16, y + 1, 14, '#ffe9a8', 'left');
  for (let i = 0; i < fighter.maxEnergy; i += 1) {
    ctx.beginPath();
    ctx.arc(x + 128 + i * 30, y, 12, 0, Math.PI * 2);
    ctx.fillStyle = i < fighter.energy ? '#ffd34d' : 'rgba(255,255,255,0.14)';
    ctx.fill();
    ctx.lineWidth = 2;
    ctx.strokeStyle = '#b8860b';
    ctx.stroke();
    if (i < fighter.energy) text(ctx, '⚡', x + 128 + i * 30, y + 1, 12, '#7a4a12');
  }
}

function drawButton(ctx, btn, enabled, hover) {
  rr(ctx, btn.x, btn.y, btn.w, btn.h, 16);
  const grad = ctx.createLinearGradient(btn.x, btn.y, btn.x, btn.y + btn.h);
  if (enabled) { grad.addColorStop(0, hover ? '#f2b04e' : '#d98e2b'); grad.addColorStop(1, '#a86414'); }
  else { grad.addColorStop(0, '#5a6572'); grad.addColorStop(1, '#3c454f'); }
  ctx.fillStyle = grad;
  ctx.fill();
  ctx.lineWidth = 2.5;
  ctx.strokeStyle = enabled ? '#ffe1a8' : 'rgba(255,255,255,0.3)';
  ctx.stroke();
  text(ctx, btn.label, btn.x + btn.w / 2, btn.y + btn.h / 2 + 1, 22, enabled ? '#fff8ea' : 'rgba(255,255,255,0.65)');
}

/** The full duel table. ui: { selected, hover, hoverButton, t, floaters, particles, shake } */
export function drawTable(ctx, state, ui) {
  ctx.save();
  if (ui.shake > 0) ctx.translate((Math.random() - 0.5) * ui.shake, (Math.random() - 0.5) * ui.shake);
  drawBackdrop(ctx, ui.t);

  // Mira's hand: face-down backs, count readable.
  const opp = state.opponent;
  const backW = 76;
  const backH = 106;
  const spread = Math.min(56, 420 / Math.max(1, opp.hand.length));
  const startX = 640 - (spread * (opp.hand.length - 1)) / 2;
  opp.hand.forEach((_, i) => {
    drawCardBack(ctx, startX + i * spread - backW / 2, 16 + Math.abs(i - (opp.hand.length - 1) / 2) * 5,
      backW, backH, (i - (opp.hand.length - 1) / 2) * 0.05);
  });
  text(ctx, `Mira's hand · ${opp.hand.length} cards · deck ${opp.deck.length}`,
    640, 142, 14.5, 'rgba(255,243,218,0.9)');

  drawFighterPanel(ctx, opp, 26, 22, false, ui.t);
  drawIntentChip(ctx, state.turn === 'player' ? state.intent : null);
  drawFighterPanel(ctx, state.player, 26, 606, true, ui.t);
  drawEnergy(ctx, state.player);
  text(ctx, `Your deck ${state.player.deck.length} · discard ${state.player.discard.length}`,
    1250, 522, 14.5, 'rgba(255,243,218,0.9)', 'right', '600');

  // Round chip and the running log line.
  rr(ctx, 572, 160, 136, 34, 17);
  ctx.fillStyle = 'rgba(8,20,34,0.8)';
  ctx.fill();
  ctx.strokeStyle = '#d9a441';
  ctx.lineWidth = 1.8;
  ctx.stroke();
  text(ctx, `ROUND ${state.round}`, 640, 178, 16, '#ffe9a8');
  rr(ctx, 340, 452, 600, 36, 18);
  ctx.fillStyle = 'rgba(8,20,34,0.72)';
  ctx.fill();
  text(ctx, state.log, 640, 471, 16.5, '#fff3da', 'center', '600');

  // The last card played, face-up in the middle of the table.
  if (state.lastPlayed) {
    const { card, side, resonates } = state.lastPlayed;
    const bob = Math.sin(ui.t * 2.2) * 4;
    if (resonates) {
      ctx.beginPath();
      ctx.arc(640, 318 + bob, 104, 0, Math.PI * 2);
      ctx.strokeStyle = `rgba(255,211,77,${0.55 + 0.3 * Math.sin(ui.t * 5)})`;
      ctx.lineWidth = 4;
      ctx.stroke();
    }
    drawCard(ctx, 640 - 69, 222 + bob, CARD_W, CARD_H, card, { rot: side === 'player' ? -0.04 : 0.04 });
    text(ctx, side === 'player' ? 'you played' : 'Mira played', 640, 428, 13.5,
      'rgba(255,243,218,0.85)', 'center', '600', 'italic');
  } else {
    text(ctx, 'Play a card — same suit twice resonates for +2', 640, 318, 19,
      'rgba(255,243,218,0.75)', 'center', '600', 'italic');
  }

  // Suit legend: shape + colour + name, small but complete.
  Object.values(SUITS).forEach((suit, i) => {
    const lx = 1010 + (i % 2) * 118;
    const ly = 150 + Math.floor(i / 2) * 34;
    drawSuitShape(ctx, suit.shape, lx, ly, 11, suit.main);
    text(ctx, suit.name, lx + 20, ly, 14.5, '#fff3da', 'left', '700');
  });

  // Your hand, fanned; unaffordable cards dim, resonance-ready cards glow.
  const layout = handLayout(state.player.hand.length);
  const order = state.player.hand.map((_, i) => i)
    .sort((a, b) => (a === ui.hover || a === ui.selected ? 1 : 0) - (b === ui.hover || b === ui.selected ? 1 : 0));
  for (const i of order) {
    const instance = state.player.hand[i];
    const card = cardById(instance.id);
    const lifted = i === ui.hover || i === ui.selected;
    const pos = layout[i];
    drawCard(ctx, pos.x, pos.y - (lifted ? 30 : 0), CARD_W, CARD_H, card, {
      rot: lifted ? 0 : pos.rot,
      lifted,
      dim: state.turn !== 'player' || card.cost > state.player.energy,
      resonates: state.player.suitsThisTurn.includes(card.suit),
    });
    text(ctx, String(i + 1), pos.x + CARD_W / 2, pos.y + CARD_H + 2 - (lifted ? 30 : 0), 12,
      'rgba(255,243,218,0.75)');
  }

  drawButton(ctx, BUTTONS.endTurn, state.turn === 'player', ui.hoverButton === 'endTurn');
  if (state.turn === 'opponent') {
    text(ctx, 'Mira is playing…', 640, 512, 18, '#ffd9a8', 'center', '700', 'italic');
  }

  drawFloaters(ctx, ui);
  ctx.restore();
}

function drawFloaters(ctx, ui) {
  for (const p of ui.particles) {
    ctx.globalAlpha = Math.max(0, 1 - p.t / p.life);
    ctx.beginPath();
    ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
    ctx.fillStyle = p.color;
    ctx.fill();
  }
  ctx.globalAlpha = 1;
  for (const f of ui.floaters) {
    ctx.globalAlpha = Math.max(0, 1 - f.t / 1.4);
    text(ctx, f.text, f.x, f.y - f.t * 52, 30, f.color);
  }
  ctx.globalAlpha = 1;
}

export function drawTitle(ctx, ui) {
  drawBackdrop(ctx, ui.t);
  text(ctx, '🏮', 640, 92, 54, '#ffd34d');
  ctx.shadowColor = 'rgba(255,170,60,0.65)';
  ctx.shadowBlur = 26;
  text(ctx, 'LANTERNFALL DUEL', 640, 158, 68, '#fff3da');
  ctx.shadowBlur = 0;
  text(ctx, 'Out-duel Mira the Tidewitch by lantern-light — 30 HP, four suits, one harbour.',
    640, 204, 19.5, 'rgba(255,243,218,0.92)', 'center', '600');
  // Four real cards, one per suit, fanned as the cover art.
  const showcase = ['flame-arc', 'undertow', 'briar-guard', 'starfall'].map(cardById);
  showcase.forEach((card, i) => {
    drawCard(ctx, 640 + (i - 1.5) * 158 - CARD_W / 2, 238 + Math.abs(i - 1.5) * 12,
      CARD_W, CARD_H, card, { rot: (i - 1.5) * 0.07, lifted: i === 1 });
  });
  rr(ctx, 300, 462, 680, 96, 16);
  ctx.fillStyle = 'rgba(8,20,34,0.85)';
  ctx.fill();
  ctx.lineWidth = 2;
  ctx.strokeStyle = '#d9a441';
  ctx.stroke();
  text(ctx, 'HOW TO PLAY', 640, 484, 15, '#ffe9a8');
  text(ctx, 'Click a card (or ←/→ + Enter) to play it for ⚡ energy. E ends your turn.', 640, 510, 16.5, '#fff3da', 'center', '600');
  text(ctx, 'Same suit twice in a turn = RESONANCE +2. Read Mira\'s intent, shield the big hit!', 640, 536, 16.5, '#fff3da', 'center', '600');
  drawButton(ctx, BUTTONS.start, true, ui.hoverButton === 'start');
  text(ctx, 'Keyboard + mouse · R restart · M mute · works fully offline', 640, 676, 14,
    'rgba(255,243,218,0.75)', 'center', '600');
}

export function drawEnd(ctx, state, ui) {
  drawTable(ctx, state, { ...ui, hover: -1, selected: -1 });
  ctx.fillStyle = state.winner === 'player' ? 'rgba(20,40,16,0.55)' : 'rgba(16,14,40,0.62)';
  ctx.fillRect(0, 0, VIEW.width, VIEW.height);
  const won = state.winner === 'player';
  rr(ctx, 340, 168, 600, 352, 24);
  ctx.fillStyle = 'rgba(8,20,34,0.94)';
  ctx.fill();
  ctx.lineWidth = 3;
  ctx.strokeStyle = won ? '#ffd34d' : '#7a5aa8';
  ctx.stroke();
  text(ctx, won ? '🏆' : '🌊', 640, 232, 58, '#ffd34d');
  ctx.shadowColor = won ? 'rgba(255,190,80,0.7)' : 'rgba(120,90,200,0.7)';
  ctx.shadowBlur = 22;
  text(ctx, won ? 'VICTORY!' : 'DEFEAT', 640, 300, 64, won ? '#ffe9a8' : '#cfc2ff');
  ctx.shadowBlur = 0;
  text(ctx, won
    ? 'Mira bows to the brighter lantern. The harbour is yours tonight.'
    : 'The tide takes your lantern… Mira keeps the harbour, this time.',
  640, 348, 18.5, '#fff3da', 'center', '600');
  const stats = won
    ? `Won in round ${state.round} · your HP ${state.player.hp}/${state.player.maxHp} · shield ${state.player.shield}`
    : `Fell in round ${state.round} · Mira's HP ${state.opponent.hp}/${state.opponent.maxHp} · shield ${state.opponent.shield}`;
  text(ctx, stats, 640, 392, 17, 'rgba(255,243,218,0.9)', 'center', '600');
  text(ctx, won ? 'Tip: resonance and pierce cards end duels fast.' : 'Tip: shield when her intent shows a heavy strike.',
    640, 428, 15.5, 'rgba(255,243,218,0.75)', 'center', '600', 'italic');
  drawButton(ctx, BUTTONS.again, true, ui.hoverButton === 'again');
  drawFloaters(ctx, ui);
}
