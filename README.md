# NEON FUTSAL — Rooftop 3v3

[![make.fun](https://make.fun/badge/best-soccer-game-20261207-1600.svg)](https://make.fun/bounty/best-soccer-game-20261207-1600)
[![rank](https://make.fun/badge/best-soccer-game-20261207-1600/xwJ09/best-soccer-game-20261207/rank.svg)](https://make.fun/bounty/best-soccer-game-20261207-1600)
[![reward](https://make.fun/badge/best-soccer-game-20261207-1600/xwJ09/best-soccer-game-20261207/reward.svg)](https://make.fun/bounty/best-soccer-game-20261207-1600)

A complete, original soccer game for the [make.fun best-soccer-game-20261207-1600 bounty](https://make.fun/bounty/best-soccer-game-20261207-1600): 3v3 street futsal on a neon rooftop court at night. The walls rebound the ball, so play never stops — no throw-ins, just two minutes of end-to-end football under the neon.

## How it plays

- You are **NOVA #7**, striker for the NEON STRIKERS (pink) against the ROOFTOP ROVERS (cyan).
- **WASD / arrows** — move. **SPACE (hold)** — charge a power shot, release to fire. **X / click** — pass to a teammate.
- 2:00 match clock, big scoreboard, live match log. A goal flashes a banner and resets to kickoff; at full time the winner is shown and **R** restarts.
- Teammates hold formation and chase loose balls; keepers track the ball along their line and smother shots.

## Run it

Serve `game/` with any static server (`node serve.ts`, then open http://localhost:8080) — no network, no build step. `main.ts` hands the game in: it copies `game/` and `screenshots/` to `/output` and writes `/output/dossier.json` with the vendored make.fun library.

## Screenshots

1. Title screen over the court · 2. Mid-match, 1–0, 1:12 left · 3. NOVA charging a power shot, 1–1 · 4. Full time, 3–2.

## License

MIT.
