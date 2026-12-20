# Crimson Canyon — Golden Hour Ring Run

[![make.fun bounty](https://make.fun/badge/best-flight-game-20261220-1200.svg)](https://make.fun/bounty/best-flight-game-20261220-1200?utm_source=github&utm_medium=readme&utm_campaign=best-flight-game-20261220-1200)
[![rank](https://make.fun/badge/best-flight-game-20261220-1200/Hagai17/crimson-canyon-flight-dec20/rank.svg)](https://make.fun/bounty/best-flight-game-20261220-1200/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-flight-game-20261220-1200)
[![reward](https://make.fun/badge/best-flight-game-20261220-1200/Hagai17/crimson-canyon-flight-dec20/reward.svg)](https://make.fun/bounty/best-flight-game-20261220-1200?utm_source=github&utm_medium=readme&utm_campaign=best-flight-game-20261220-1200)

A flight game for the [make.fun best flight game bounty](https://make.fun/bounty/best-flight-game-20261220-1200):
pilot a little crimson biplane down a winding desert river canyon at golden hour,
thread the numbered gold rings, then grease the landing on the home strip.

## The three legs

1. **Golden Canyon** — 8 rings down the river gorge as the sun drops.
2. **Mesa Slalom** — 10 low gates between banded mesas, crosswind off the plateau, dusk sky.
3. **Night Approach** — 6 lit gates under the stars, then an instrument landing on the
   floodlit strip.

Dead-centre ring crossings earn a bonus; near misses are called out so you can circle
back. The flight model has throttle, pitch, roll-into-turn, energy bleed in climbs, a
real stall with nose-drop and buffet, hull damage from hard contacts, fuel management,
boost, and a touchdown grade (greased / firm / bumpy) with a smoothness bonus.

## Controls

- **Arrows / WASD** — pitch and roll · **Shift / Ctrl** — throttle · **Space** — boost
- **Mouse** — gentle stick steering
- **C** — chase/cockpit camera · **P** — pause · **R** — restart leg · **M** — mute
- **Enter / click** — start, next leg, fly again

The HUD carries a heading ribbon, speed and altitude tapes, artificial horizon,
throttle/fuel/hull bars, a course minimap with ring pips, a guidance arrow with range
to the active gate, and stall/terrain/fuel/hull warnings. Engine, wind, chimes, stall
horn and victory figure are all synthesised with WebAudio — no audio files.

## Run it

Static files, no build step, no network: serve `game/` with any static server
(`node serve.ts`, then open the printed URL) or open `game/index.html` in desktop Chrome.
`main.ts` hands the entry in: it copies `game/` and `screenshots/` to the output
directory and writes `dossier.json` with the kit's `buildDossier`.

## Source map

- `game/src/terrain.js` — seeded canyon heightfield, strata, river, home strip, props
- `game/src/aircraft.js` — flight model: stall, energy, crosswind, hull, fuel
- `game/src/course.js` — ring layout per leg, crossing checks, touchdown judging
- `game/src/render-world.js` — painter's-algorithm canyon mesh, ring gates, runway lights
- `game/src/render-plane.js` — the biplane and the lit cockpit instrument panel
- `game/src/hud.js` — heading ribbon, tapes, attitude, minimap, guidance, warnings
- `game/src/weather.js` — golden/dusk/night skies, stars, clouds, birds, dust
- `game/src/audio.js`, `game/src/input.js`, `game/src/shots.js`, `game/src/main.js`
