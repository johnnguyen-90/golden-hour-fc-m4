# Golden Hour FC — Sunset Cliffs Soccer

[![make.fun · best-soccer-game-20261207-1600](https://make.fun/badge/best-soccer-game-20261207-1600.svg)](https://make.fun/bounty/best-soccer-game-20261207-1600?utm_source=github&utm_medium=readme&utm_campaign=best-soccer-game-20261207-1600)
[![rank](https://make.fun/badge/best-soccer-game-20261207-1600/johnnguyen-90/golden-hour-fc-m4/rank.svg)](https://make.fun/bounty/best-soccer-game-20261207-1600/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-soccer-game-20261207-1600)
[![reward](https://make.fun/badge/best-soccer-game-20261207-1600/johnnguyen-90/golden-hour-fc-m4/reward.svg)](https://make.fun/bounty/best-soccer-game-20261207-1600?utm_source=github&utm_medium=readme&utm_campaign=best-soccer-game-20261207-1600)

A complete 6-a-side soccer game in the browser, played across one day at the
Sunset Cliffs ground: kick-off under early sun, a midday goal, a golden-hour
counterattack, and a sunset full-time celebration with fireworks. Golden
Hour FC (amber) host Teal Bay United (teal) over a full 90-minute match
that can end — and usually does, one way or the other.

## Play it

Serve `game/` with any static file server (or `node serve.ts` from this
repo) and open `game/index.html` in a desktop browser. No network, no build
step, no libraries.

- **Move:** arrow keys or WASD — you drive the Golden Hour player nearest
  the ball (white ring); control hops as the ball moves. Click to run to a
  point.
- **Pass:** Space — to the teammate with the clearest lane.
- **Shoot:** X or K — aim with the mouse, or leave it to drive at goal.
- **Sprint:** Shift — faster, but the stamina arc under your player drains.

Passing, pressing, shooting and stamina reward shaping a move rather than
chasing the ball: carriers are protected just after winning it, the second
defender cuts the passing lane, keepers dive at close shots, and a shot
struck well rises over them.

## The four screenshots

`screenshots/` tells the match story, one act per frame:

1. `1-kickoff-dawn.jpg` — dawn kick-off, 0–0 at 04:12, both teams set.
2. `2-midday-goal.jpg` — midday sun: the #9 curls one into the top corner,
   keeper diving, 1–0 at 38:47.
3. `3-golden-counter.jpg` — golden afternoon: Teal Bay break fast at 67:24,
   level at 1–1.
4. `4-sunset-fulltime.jpg` — sunset, fireworks, the giant FULL TIME card:
   Golden Hour FC 2–1 Teal Bay United.

Each scene is staged by the game's own code (`?shot=1..4&seed=1`, see
`game/src/match.js` — `stageShot`) and rendered in a real browser.

## Structure

The game's own source is split into files with one clear job each:

- `game/src/config.js` — canvas, pitch geometry, teams, the four acts of light.
- `game/src/pitch.js` — the Sunset Cliffs ground: the hand-painted
  backdrop plates in `game/assets/` (one per act of light, laid over a
  procedural fallback painting), the line markings and both goals, and a
  few individual fans with scarves and flags over the painted crowd.
- `game/src/players.js` — the footballers: movement, stamina and the
  painted figure in its poses (run, kick, celebrate, dive, beaten),
  its kit filled with the team's impasto tile from `game/assets/`.
- `game/src/ball.js` — the ball: dribble, flight, height, goal lines.
- `game/src/ai.js` — the football brain: pressing, support runs, passing
  lanes, shooting, the keeper.
- `game/src/match.js` — the match: clock, score, event log, goal and
  full-time flow, and the staged screenshot scenes.
- `game/src/render.js` — composition: scoreboard with its live numbers,
  match log, GOAL banner, fireworks, the FULL TIME card.
- `game/src/main.js` — boot, input and the fixed-step loop.

## Hand it in

`main.ts` (Node 22, standard library only) copies `game/` and
`screenshots/` to the output directory and writes `dossier.json` with the
vendored `buildDossier`, then re-reads and proves the dossier against
`shots.json` and the scorer's caps (`verifyDossier`) before the entry
leaves the machine:

```sh
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
```

Entered in make.fun's
[best soccer game bounty](https://make.fun/bounty/best-soccer-game-20261207-1600?utm_source=github&utm_medium=readme&utm_campaign=best-soccer-game-20261207-1600)
by @bup-bu-bam. MIT licensed.
