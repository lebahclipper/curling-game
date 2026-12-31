[![make.fun bounty](https://make.fun/badge/best-curling-game-20261228-2125.svg)](https://make.fun/bounty/best-curling-game-20261228-2125)
[![rank](https://make.fun/badge/best-curling-game-20261228-2125/lebahclipper/curling-game/rank.svg)](https://make.fun/bounty/best-curling-game-20261228-2125)
[![reward](https://make.fun/badge/best-curling-game-20261228-2125/lebahclipper/curling-game/reward.svg)](https://make.fun/bounty/best-curling-game-20261228-2125)

# BUTTON & BROOM — The Aurora Sheet

![Button and Broom cover: the sheet from above, Ember and Fjord stones in the house, a guard up and a brush trail on the ice](screenshots/1-cover.jpg)

Curling under the northern lights. You skip **Ember** (coral) against
Skip Aila's **Fjord** (teal) over four ends, six stones each, on a
top-down sheet with the full house, hog line, guards and hammer. Aim the
broom, pick your turn, charge the weight — guard, draw, hit-and-roll or
take-out — then sweep hard to melt the ice and bend the curling line
straight. Closest stone to the button scores, one point for every stone
beating their best; blank an end and the hammer stays put. Guards are
protected for the first four stones, and a stone that never crosses the
hog line is removed, just like the rule book says.

Aila is no pushover: she searches hundreds of real deliveries through
the same stone physics you face — draws around guards, hit-and-rolls,
take-outs — and picks the shot that leaves her counting.

## Controls

| Input | Action |
| --- | --- |
| Mouse move / `←` `→` | aim the broom (dotted line previews the curl) |
| `Q` / `E` or click | out-turn / in-turn |
| Hold `SPACE` or mouse, release | charge the weight, deliver the stone |
| Scrub mouse / hold `S` / hold mouse | sweep — stone runs farther, line bends straight |
| `P` / `M` / `R` | pause / mute / restart |
| `Enter` / click | start, next end, rematch |

## Run it locally

No build step, no network: plain static files under `game/`.

```sh
node serve.ts          # then open http://localhost:8080
```

Screenshot scenes render deterministically with
`?shot=cover|aim|sweep|score` (see `shots.json`). The make.fun entry
program copies `game/` and `screenshots/` to the output directory and
writes `dossier.json`:

```sh
MAKEFUN_OUTPUT_DIR=out node main.ts
```

## Source layout

- `game/src/config.js` — sheet geometry, teams, ice physics constants
- `game/src/physics.js` — sliding, curl, sweeping, collisions, scoring
- `game/src/ai.js` — Skip Aila's shot search over the real physics
- `game/src/render.js` — aurora rink, house, scoreboard, shot card
- `game/src/audio.js` — synthesised rumble, clacks, brush swishes
- `game/src/shots.js` — deterministic screenshot scenes
- `game/src/main.js` — match flow, hammer, free-guard ruling, input
