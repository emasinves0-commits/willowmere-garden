# Willowmere Garden — 12 crops, 72 growth stages, 24 beds, 20 village orders

[![make.fun](https://make.fun/badge/best-gardening-game-20261201-2200.svg)](https://make.fun/bounty/best-gardening-game-20261201-2200)
[![rank](https://make.fun/badge/best-gardening-game-20261201-2200/emasinves0-commits/willowmere-garden/rank.svg)](https://make.fun/bounty/best-gardening-game-20261201-2200)
[![reward](https://make.fun/badge/best-gardening-game-20261201-2200/emasinves0-commits/willowmere-garden/reward.svg)](https://make.fun/bounty/best-gardening-game-20261201-2200)

A valley garden in the Cotswolds. Grow, water, harvest, fill the village order
board, and keep four festival scoreboards green across a 56-day year.

## How to play

Open `game/index.html` in a desktop browser (or serve the folder: `node serve.ts`, then visit http://localhost:8080).

- **Plant** — pick a seed from the seed tin, click an empty bed. Twelve crops pay off on different schedules — radish in 2 days, pumpkin in 10 — each drawn at 6 growth stages (72 stages in all), with companions that sparkle next door.
- **Water** — click a bed to water it with the can. Soil moisture carries overnight; dry soil grows nothing, rain waters everything for free, and the glasshouse row grows faster but drinks deeper and never feels frost.
- **Compost** — fork richness into a bed. Rich soil under a crop's favoured season grows it faster, and compost is also the cure for aphid outbreaks.
- **Harvest** — gather READY crops into the basket. Bee-pollinated beds yield +1; fine harvests earn heirloom stars, and a ★ seed saved today grows a generation that sells for more tomorrow.
- **Sell & deliver** — sell to the market or to 12 named regulars at a premium (Moon Market: +25% in a festival's last 3 days), or fill the 5 village orders pinned each season — 20 a year, each with a buyer, a deadline and premium pay.
- **End the day** — night falls, weather lands, events strike with numbers (aphids on 3 beds, crows took 2 sowings), crops drink and grow. Six quests (£285 in rewards) and five tool upgrades (Big Can, Compost Bin, Rain Barrel, Scarecrow, Beehive) shape the year, and each season closes with its own festival contest on the scoreboard.

Keyboard: 1–4 switch tools, WASD/arrows move the gardener, Space uses the tool, E ends the day.
The footer links four demo gardens (spring cover, summer market, autumn fair, season ledger).

## Structure

- `game/src/crops.js` — the 12-crop catalogue: schedules, prices, seasons, companions, heirloom quality
- `game/src/seasons.js` — the 56-day year: 4 seasons × 14 days, 6 weathers, 4 festival contests + scoreboard
- `game/src/world.js` — beds, soil memory, the glasshouse row, and the day cycle
- `game/src/market.js` — daily drifting prices, 12 regulars, Moon Market
- `game/src/orders.js` — the village order book: 20 orders a year, deadlines, premium pay
- `game/src/quests.js` — the 6-quest chain and its deed ledger
- `game/src/tools.js` — the tool shed: 5 upgrades and what each one changes
- `game/src/events.js` — aphid outbreaks, crow raids, frost and heatwave tallies
- `game/src/render.js` — canvas drawing: beds, plants at every stage, bees, gardener and can
- `game/src/input.js` — mouse and keyboard tools
- `game/src/audio.js` — synthesised garden sounds (no audio files)
- `game/src/shots.js` — the four demo gardens, staged by playing the real rules
- `game/src/main.js` — game loop and panels

MIT licensed. An original game: its own idea, art, sounds and names.
