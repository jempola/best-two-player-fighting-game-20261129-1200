# Ember Clash — a two-player fighting game

[![make.fun bounty](https://make.fun/badge/best-two-player-fighting-game-20261129-1200.svg)](https://make.fun/bounty/best-two-player-fighting-game-20261129-1200)
[![rank](https://make.fun/badge/best-two-player-fighting-game-20261129-1200/jempola/best-two-player-fighting-game-20261129-1200/rank.svg)](https://make.fun/bounty/best-two-player-fighting-game-20261129-1200)
[![reward](https://make.fun/badge/best-two-player-fighting-game-20261129-1200/jempola/best-two-player-fighting-game-20261129-1200/reward.svg)](https://make.fun/bounty/best-two-player-fighting-game-20261129-1200)

An entry for the [make.fun](https://make.fun) bounty
[best-two-player-fighting-game-20261129-1200](https://make.fun/bounty/best-two-player-fighting-game-20261129-1200):
**Cinder** (the Ember Brawler) vs **Gale** (the Wind Duelist), duelling on the
Ember Docks at dusk. Two players, one keyboard, best of 3 rounds, 60-second
timer, health and meter bars, and a round that ends with a winner.

## Play

```sh
node serve.ts
# open http://localhost:8080
```

No build step, no network: `game/` is plain static files.

| Player | Move | Jump | Block | Punch | Kick | Fireball |
|--------|------|------|-------|-------|------|----------|
| P1 Cinder | A / D | W | S | F | G | H |
| P2 Gale | ← / → | ↑ | ↓ | , | . | / |

- **Punch** — fast, short reach. **Kick** — slower, long reach.
- **Sweep** — crouch (hold S / ↓) + punch: a low attack that only a
  crouch-block stops.
- **Fireball** — costs 25 meter, travels the stage; block it or jump it.
- **Block** — hold S / ↓ (crouch-block stops low sweeps), or hold away from
  your opponent. Blocking builds meter; getting hit builds meter too.
- **Dash** — double-tap toward your foe for a fast 12-frame burst.
- Hitstop, hit sparks, screen shake, KO slow-mo, and synthesized WebAudio
  sound effects (M mutes, R restarts, Enter starts / rematches).

## How it is built

- `game/index.html` + `game/css/style.css` — the page and its layout.
- `game/js/config.js` — every tuning number and the roster (fighters, moves).
- `game/js/fighter.js` — one fighter: physics, moves, hitboxes, hurt state.
- `game/js/render.js` — procedural vector art for the fighters (no images).
- `game/js/stage.js` — the Ember Docks backdrop, drawn in code.
- `game/js/game.js` — the match: rounds, timer, collisions, HUD, AI demo.
- `game/js/effects.js` — hit sparks, particles, floating damage, shake.
- `game/js/audio.js` — synthesized sound effects (WebAudio, no audio files).
- `game/js/input.js` — keyboard state with per-frame edge detection.
- `game/js/main.js` — bootstrap, 60fps loop, screenshot staging (`?shot=`).
- `main.ts` — the hand-in program: copies `game/` and `screenshots/` to
  `/output` and writes `dossier.json` with the vendored make.fun library.
- `screenshots/` — four real renders of the game: mid-fight, fireball,
  K.O., and the title screen.

## License

MIT — see [LICENSE](LICENSE).
