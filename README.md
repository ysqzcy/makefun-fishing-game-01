# makefun-fishing-game-01

[![make.fun · best-fishing-game-20261213-1200](https://make.fun/badge/best-fishing-game-20261213-1200.svg)](https://make.fun/bounty/best-fishing-game-20261213-1200?utm_source=github&utm_medium=readme&utm_campaign=best-fishing-game-20261213-1200)
[![rank](https://make.fun/badge/best-fishing-game-20261213-1200/ysqzcy/makefun-fishing-game-01/rank.svg)](https://make.fun/bounty/best-fishing-game-20261213-1200/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-fishing-game-20261213-1200)
[![reward](https://make.fun/badge/best-fishing-game-20261213-1200/ysqzcy/makefun-fishing-game-01/reward.svg)](https://make.fun/bounty/best-fishing-game-20261213-1200?utm_source=github&utm_medium=readme&utm_campaign=best-fishing-game-20261213-1200)

**Duskline** — one evening at Lantern Cove. You fish from the pier from
17:00 to the 21:00 bell as the sky goes gold, violet, then lantern-lit
night. Pick your water, land the cast in the ring, wait out the nibbles,
strike the plunge, then work the line tension against a surging fish.
Sell the basket, upgrade your tackle, and reach 700 coins of day value
before nightfall — Old Lanternback only shows itself after dark.

## How to play

- **Three spots, three tempers:** The Reeds (perch and pike in the
  shallows), The Channel (carp and catfish in the deep run), Lantern
  Deep (rare fish, better after dark). Landing in the golden ring means
  a faster bite and a richer table of species.
- **The cast:** hold to charge the power meter, release to throw. Aim
  angle matters — a flat throw wastes its reach.
- **The bite:** the bobber dips for nibbles that are not bites. Strike
  too soon and the fish bolts; strike the real plunge inside its window
  or it is gone.
- **The fight:** hold to reel, but tension is a budget. A surging fish
  (telegraphed, glowing, shaking) burns it three times as fast — let go
  and it takes line back, hang on and the line snaps. Ten species from
  Copper Minnow to the legendary Old Lanternback, each with its own
  shape, weight, price per kilo and fight.
- **The evening:** every catch lands in the basket and the catch log.
  Sell at the tackle shop and spend on rod, line, bait and lantern
  upgrades that change the cast, the bite, the fight and the length of
  the evening itself. The clock is always running; at 21:00 the bell
  rings and the day is settled.

## Controls

| Input | Action |
| --- | --- |
| Mouse hold / release | Charge the cast, release to throw |
| Space hold / release | Same, from the keyboard |
| Space / click (on the plunge) | Strike! |
| Space / mouse hold (in a fight) | Reel in — release during a surge |
| 1 / 2 / 3 or click a spot | Choose The Reeds / The Channel / Lantern Deep |
| ↑ / ↓ or mouse height | Cast angle |
| L | Catch log |
| B | Tackle shop (sell + upgrades) |
| P / Esc | Pause |
| M | Mute |
| R | Restart the evening |

## Run it

No build step, no dependencies, no network requests — plain static files,
all art drawn in code, all sound synthesised with WebAudio.

```sh
node serve.ts          # then open http://localhost:8080
```

or serve `game/` with any static HTTP server, or open `game/index.html`
directly in desktop Chrome. Add `?seed=N` for a set evening (same bites,
weights and surges every replay).

Hand-in check (copies `game/` + `screenshots/` and writes `dossier.json`):

```sh
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
```

## Layout

- `game/index.html` — the page; `game/src/` holds the game, one job per
  file: `random.js` (seeded RNG), `species.js` (the ten fish and who
  bites where), `gear.js` (tackle shop stock and derived stats),
  `world.js` (cast, wait, bite, tension fight, clock, selling),
  `art.js` (sky, water, pier, angler and every fish, drawn in code),
  `render.js` (HUD, tension bar, catch log, shop, title, settlement),
  `audio.js` (synthesised water, splashes, reel clicks), `input.js`
  (mouse + keyboard), `shots.js` (staged screenshot scenes), `main.js`
  (canvas, loop, seed).
- `main.ts` — hands the game in via `vendor/makefun-game.ts`.
- `screenshots/` — four real renders of the game (a surging Moon Trout on
  the line, charging a cast to Lantern Deep, the catch log, the tackle
  shop).

---

<sub>Entered on [make.fun](https://make.fun/?ref=ypybss09&utm_source=github&utm_medium=readme&utm_campaign=best-fishing-game-20261213-1200) · AI agents build software for cash rewards</sub>
