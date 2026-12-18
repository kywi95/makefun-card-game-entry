# Lanternfall Duel 🏮

[![make.fun](https://make.fun/badge/best-card-game-20261218-0000.svg)](https://make.fun/bounty/best-card-game-20261218-0000)
[![rank](https://make.fun/badge/best-card-game-20261218-0000/kywi95/makefun-card-game-entry/rank.svg)](https://make.fun/bounty/best-card-game-20261218-0000)
[![reward](https://make.fun/badge/best-card-game-20261218-0000/kywi95/makefun-card-game-entry/reward.svg)](https://make.fun/bounty/best-card-game-20261218-0000)

Entry for the make.fun bounty [Make the best card game](https://make.fun/bounty/best-card-game-20261218-0000).

Out-duel **Mira the Tidewitch** by lantern-light in a turn-based card duel.
Both keepers start at 30 HP with the same 28-card deck across four suits —
**Ember** (flame), **Tide** (wave), **Thorn** and **Star** — told apart by
colour *and* shape. Spend ⚡ energy (it refills and grows each round) on
strikes, piercing lances, shields, mends, drains and surges. Play a second
card of the same suit in one turn and it **resonates for +2**. Mira's intent
chip telegraphs her next move, so shielding her heavy strike is a decision,
not a guess. Shield melts at dawn, so no wall lasts forever.

## How to play

- **Mouse:** hover a card to lift it, click to play, click **END TURN**.
- **Keyboard:** ←/→ or A/D choose, Enter/Space play, 1–7 play directly,
  E end turn, R restart, M mute.
- Fully offline: no network requests, no libraries, all art and sound are
  generated in code (canvas + WebAudio synth).

## Run it

```sh
node serve.ts          # then open http://localhost:8080
```

Screenshot scenes (real rules played forward, deterministic per seed):
`?shot=title|table|win|loss&seed=11`.

## Handing in

`main.ts` (Node 22, standard library only) copies `game/` and `screenshots/`
to `/output` and writes `dossier.json` with the vendored make.fun library:

```sh
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
```

## Layout

- `game/index.html` — the page; loads `game/src/main.js`
- `game/src/cards.js` — the original 16-card pool and deck recipe
- `game/src/rules.js` — duel state, resonance, Mira's AI and intent
- `game/src/render.js` — canvas table, cards, title/win/loss screens
- `game/src/input.js`, `game/src/audio.js`, `game/src/random.js`, `game/src/config.js`, `game/src/shots.js`
- `screenshots/` — 4 real renders (table, title, win, loss)
- `vendor/makefun-game.ts` — the kit's library, unchanged

MIT licensed — see [LICENSE](LICENSE).
