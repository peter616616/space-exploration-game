# Starfall Survey

[![make.fun · best-space-exploration-game-20261204-1200](https://make.fun/badge/best-space-exploration-game-20261204-1200.svg)](https://make.fun/bounty/best-space-exploration-game-20261204-1200?utm_source=github&utm_medium=readme&utm_campaign=best-space-exploration-game-20261204-1200)
[![rank](https://make.fun/badge/best-space-exploration-game-20261204-1200/peter616616/space-exploration-game/rank.svg)](https://make.fun/bounty/best-space-exploration-game-20261204-1200/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-space-exploration-game-20261204-1200)
[![reward](https://make.fun/badge/best-space-exploration-game-20261204-1200/peter616616/space-exploration-game/reward.svg)](https://make.fun/bounty/best-space-exploration-game-20261204-1200?utm_source=github&utm_medium=readme&utm_campaign=best-space-exploration-game-20261204-1200)

A space exploration game for the make.fun "best space exploration game" bounty.
You pilot the survey ship **Wayfarer** through the unmapped **Vela Reach** star system:
chart all nine worlds, harvest their resources, and bank the cargo at Meridian Station
before the six-minute mission window closes.

## How to play

- **WASD / arrow keys** — thrust (the ship has real inertia; it drifts).
- **Hold SPACE or E** near a planet — scan it. A scan takes about two seconds and
  reveals the world's resources, which go into your cargo hold.
- **Click a planet** — set a course line to it (distance shown).
- **Dock at Meridian Station** (fly inside the dashed ring) — refuels the ship and
  deposits cargo for points, 10 per unit. Cargo holds 40 units.
- **P / Esc** — pause. **M** — mute.

Fuel burns while you thrust, so every route is a decision: far worlds pay more but
cost more to reach. Asteroids in the belt hurt your hull. Solar flares shove the ship
unless a planet shelters you. The anomaly world, Pale Choir, answers back.

## Win / lose

- **Survey complete:** all 9 worlds charted — plus 2 points per second left on the clock.
- **Mission over:** fuel gone far from the station, hull destroyed, or time up.

## Run it

Static files, no build step, no network requests. Serve `game/` with any static server
and open `index.html` in desktop Chrome:

```
cd game && python3 -m http.server 8000
```

Screenshots are staged scenes of the real game: `?shot=start|play|end&seed=N`
plays the autopilot forward and paints the scene (see `game/src/shots.js`).

## Files

- `game/index.html` — page shell and canvas.
- `game/src/main.js` — boot, fixed-step loop, screens.
- `game/src/world.js` — ship physics, planets, asteroids, flares, scanning, cargo, scoring, log.
- `game/src/render.js` — canvas drawing: star system, HUD, log, minimap, screens.
- `game/src/input.js` — keyboard and pointer input.
- `game/src/audio.js` — synthesized sound (Web Audio, no audio files).
- `game/src/config.js` — tuning numbers, palette, the nine worlds.
- `game/src/random.js` — seeded RNG.
- `game/src/shots.js` — screenshot staging autopilot.
- `main.ts` — hands the game in: copies `game/` and `screenshots/` to `/output` and
  writes `dossier.json` with the vendored make.fun library.

## License

MIT. See LICENSE.
