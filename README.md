[![make.fun · best-flight-game-20261219-1200](https://make.fun/badge/best-flight-game-20261219-1200.svg?owner=huangyaomian&repo=flight-game-01)](https://make.fun/bounty/best-flight-game-20261219-1200?utm_source=github&utm_medium=readme&utm_campaign=flight-game-01)
[![rank](https://make.fun/badge/best-flight-game-20261219-1200/huangyaomian/flight-game-01/rank.svg)](https://make.fun/bounty/best-flight-game-20261219-1200/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=flight-game-01)
[![reward](https://make.fun/badge/best-flight-game-20261219-1200/huangyaomian/flight-game-01/reward.svg)](https://make.fun/bounty/best-flight-game-20261219-1200?utm_source=github&utm_medium=readme&utm_campaign=flight-game-01)

# Aurora Courier

An original chase-view flight game that runs offline in a desktop browser —
no build step, no libraries, no network requests. Every ridge, ring, balloon
and instrument is drawn with canvas paths; every sound (engine, ring chimes,
fanfare) is synthesised with WebAudio.

You fly the mail plane **Puffin** over the Lumen Isles. Thread the glowing
courier rings in order, grab stars for fuel and points, keep clear of hot-air
balloons and the terrain, then finish each route with a landing on the lit
strip. Three routes: **Dawn Post** over the harbour, **Canyon Express**
between red mesas with wind gusts, and the **Aurora Run** night mail under
the northern lights.

## How to play

- The gold arrow and distance readout point at the next ring; passed rings
  turn green, upcoming rings are blue.
- Flying through a ring scores 500; threading its centre adds a 250 bonus.
  Stars are worth 120 and top up fuel. A landing scores 1,000, plus 500 more
  if it is slow, level and gentle.
- Watch the instruments: airspeed and altitude gauges, a compass tape, an
  artificial horizon, hull and fuel bars, and the route timer. Fly too slow
  and the Puffin stalls — nose down and add throttle.
- Balloons and terrain strikes bend the airframe; lose all hull, run out of
  daylight, or glide dry into a field and the route fails.

## Controls

| Input | Action |
| --- | --- |
| `←` / `→` or `A` / `D` | Bank and turn |
| `↑` / `↓` or `W` / `S` | Climb and dive |
| Mouse | Steer (bank + pitch follow the pointer) |
| `Shift` / `Ctrl` | Throttle up / down |
| `Space` | Boost (burns fuel) |
| `Enter` | Take off / next route |
| `P` / `M` / `R` / `Esc` | Pause / mute / restart / title |

Add `?seed=N` to the URL for a deterministic set of routes.
`?shot=cover|title|aurora|runway` stages the screenshot scenes.

## Layout

```
game/index.html        the page (canvas + inline styles, no external refs)
game/src/config.js     tuning, the three routes, palettes, scoring
game/src/world.js      deterministic rings, stars, balloons, island shape
game/src/render.js     sky, ridges, ground plane, plane, instrument HUD
game/src/screens.js    title, pause and results screens
game/src/audio.js      synthesised engine, chimes and fanfare
game/src/main.js       flight model, ring/landing logic, input
main.ts                hands game/ + screenshots/ in with the dossier
vendor/makefun-game.ts the kit's dossier library, unchanged
tests/world.test.mjs   world-generation tests (node --test)
tools/screenshot.mjs   headless-Chrome screenshots + smoke flight
```

Run it with `node serve.ts`, then open http://localhost:8080.
