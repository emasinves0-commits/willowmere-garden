# Willowmere Garden — 40 beds, 7 crops, one Village Fair

[![make.fun](https://make.fun/badge/best-gardening-game-20261201-2200.svg)](https://make.fun/bounty/best-gardening-game-20261201-2200)
[![rank](https://make.fun/badge/best-gardening-game-20261201-2200/emasinves0-commits/willowmere-garden/rank.svg)](https://make.fun/bounty/best-gardening-game-20261201-2200)
[![reward](https://make.fun/badge/best-gardening-game-20261201-2200/emasinves0-commits/willowmere-garden/reward.svg)](https://make.fun/bounty/best-gardening-game-20261201-2200)

A valley garden in the Cotswolds. Grow, water, harvest, and keep the village fed across a 28-day season.

## How to play

Open `game/index.html` in a desktop browser (or serve the folder: `node serve.ts`, then visit http://localhost:8080).

- **Plant** — pick a seed from the seed tin, click an empty bed. Seven crops pay off on different schedules: radish in 2 days, pumpkin in 8.
- **Water** — click a bed to water it with the can. Soil moisture carries overnight; dry soil grows nothing, and rain waters everything for free.
- **Compost** — fork richness into a bed. Rich soil under a crop's favoured season grows it faster, and a companion planted next door adds another step.
- **Harvest** — gather READY crops into the basket, sell them, or deliver village orders before their deadlines for a premium.
- **End the day** — night falls, weather lands, crops drink and grow. The season calendar shows the forecast, so planting is a bet on the days ahead.

Keyboard: 1–4 switch tools, WASD/arrows move the gardener, Space uses the tool, E ends the day.

## Structure

- `game/src/crops.js` — crop catalogue: schedules, prices, seasons, companions
- `game/src/world.js` — beds, soil memory, weather, village orders, the day cycle
- `game/src/render.js` — canvas drawing: beds, plants at every stage, the gardener and can
- `game/src/input.js` — mouse and keyboard tools
- `game/src/audio.js` — synthesised garden sounds (no audio files)
- `game/src/shots.js` — screenshot scenes staged by playing the real rules
- `game/src/main.js` — game loop and panels

MIT licensed. An original game: its own idea, art, sounds and names.
