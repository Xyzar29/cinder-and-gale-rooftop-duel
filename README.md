# Cinder & Gale — Rooftop Duel

[![make.fun](https://make.fun/badge/best-two-player-fighting-game-20261129-1200.svg)](https://make.fun/bounty/best-two-player-fighting-game-20261129-1200)
[![rank](https://make.fun/badge/best-two-player-fighting-game-20261129-1200/xyzar29/cinder-and-gale-rooftop-duel/rank.svg)](https://make.fun/bounty/best-two-player-fighting-game-20261129-1200)
[![reward](https://make.fun/badge/best-two-player-fighting-game-20261129-1200/xyzar29/cinder-and-gale-rooftop-duel/reward.svg)](https://make.fun/bounty/best-two-player-fighting-game-20261129-1200)

An original two-player fighting game for the [make.fun bounty](https://make.fun/bounty/best-two-player-fighting-game-20261129-1200): two fighters on one rooftop at dusk, health bars, a 60-second timer, and a best-of-three match that ends with a winner. Static files only — no network, no build step.

## The fighters

- **Cinder, the Ember Brawler** — broad, slow, heavy-handed. Throws a rolling Ember Roll special.
- **Gale, the Storm Duelist** — lean, quick, longer reach on the heavy. Throws a fast Gale Slice special.

Both are drawn procedurally in code; the stage, the fighters, the sparks and the sounds are all original.

## How to play

Open `game/index.html` in a desktop browser (or serve `game/` with any static server). Press **1** for two players on one keyboard, **2** to fight the CPU.

| | P1 — Cinder | P2 — Gale |
|---|---|---|
| Move | A / D | ← / → |
| Jump | W | ↑ |
| Block | S (or hold away) | ↓ (or hold away) |
| Jab | F | , |
| Heavy | G | . |
| Sweep kick | H | / |
| Special (50 meter) | T | Right Shift |
| Dash | Left Shift | Numpad 0 |

- Jab is fast with short reach; heavy hits harder and further but recovers slowly; the sweep reaches low; the uppercut catches jumpers.
- Blocking stops almost all damage (1 chip). Meter builds when you hit and when you get hit; at 50 you can throw your special — the two projectiles cancel each other out mid-air.
- First to two rounds takes the night. **R** runs it back, **Enter** returns to the title, **M** mutes.

## Screenshots

1. `1-fight.jpg` — mid-fight: Gale's heavy lands on Cinder, health bars and meter live.
2. `2-start.jpg` — the title screen and both control schemes.
3. `3-special.jpg` — Cinder's Ember Roll crossing the roof while Gale blocks.
4. `4-ko.jpg` — the K.O. and the winner's screen.

## Layout

- `game/index.html` + `game/style.css` — the page and its frame.
- `game/src/config.js` — tuning, moves, the two fighters, the stage palette.
- `game/src/input.js` — one keyboard, two fighters, edge-triggered presses.
- `game/src/fighter.js` — fighter state machine, physics, move timing.
- `game/src/combat.js` — hit tests, projectiles, meter, rounds, timer, K.O.
- `game/src/ai.js` — the CPU opponent.
- `game/src/audio.js` — synthesized WebAudio effects, no audio files.
- `game/src/render.js` — the rooftop, the fighters, the HUD, sparks, screens.
- `game/src/main.js` — the loop, the screens, the `?shot=` poses used for screenshots.
- `main.ts` — the entry program: copies `game/` and `screenshots/` to the output directory and writes `dossier.json` with `buildDossier` from `vendor/makefun-game.ts`.
- `screenshots/` — four real renders of the game's own code.

## License

MIT — see [LICENSE](LICENSE).
