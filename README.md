[![make.fun · best-fishing-game-20261213-1200](https://make.fun/badge/best-fishing-game-20261213-1200.svg)](https://make.fun/bounty/best-fishing-game-20261213-1200?utm_source=github&utm_medium=readme&utm_campaign=best-fishing-game-20261213-1200)
[![rank](https://make.fun/badge/best-fishing-game-20261213-1200/eagizoku-netizen/makefun-fishing-game-20261213/rank.svg)](https://make.fun/bounty/best-fishing-game-20261213-1200/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-fishing-game-20261213-1200)
[![reward](https://make.fun/badge/best-fishing-game-20261213-1200/eagizoku-netizen/makefun-fishing-game-20261213/reward.svg)](https://make.fun/bounty/best-fishing-game-20261213-1200?utm_source=github&utm_medium=readme&utm_campaign=best-fishing-game-20261213-1200)

# Tideledger — Seven Days at Lantern Pier

A complete fishing game that plays offline in a desktop browser from its own
files. The harbour ledger is short **2,000 coins** and the rent boat comes in
**7 days**. Fish it back: **8 casts a day**, dawn to night.

![A hooked Amber Koi leaping at dusk, the day's ledger filling beside it](screenshots/1-cover.jpg)

## What's in the water

- **14 species**, each with its own colours, pattern, weight range, price and
  fight — from the 0.1 kg Silver Minnow to the 18 kg Tide King.
- **4 spots**: Lantern Pier, Reed Marsh, Coral Shallows, Moonlit Deep.
- **4 times of day** — Dawn, Midday, Dusk, Night — and the fish change with
  the light: Dawn Trout only rise in the mist, Lantern Eels only after dark.
- **9 pieces of gear** in the harbour shop (3 rods, 3 lines, 3 baits). Better
  gear casts farther, holds harder runs, and draws rarer fish.
- A **ledger panel** that always shows the day, your coins, goal progress,
  catch count, and what today has been worth so far.

## How to play

1. **Cast** — stop the power needle with Space or a click. Far water hides
   rarer fish.
2. **Read the bobber** — small dips are nibbles, and they lie. Striking at one
   spooks the fish. Strike only when the red **!** bursts up; strike in the
   first blink for a perfect hook worth +25%.
3. **Reel** — hold Space or the mouse to wind in, and keep the tension needle
   in the green. When the fish runs, ease off or the line snaps; let it go
   fully slack for long and it shakes the hook free.
4. **Trade** — every catch is sold into the ledger. Spend the takings on gear
   (key **B**), change spots between casts (keys **1–4**), and reach 2,000
   coins of sales before the week ends.

Keys: Space / mouse for everything, 1–4 or ←/→ for spots, B shop, P pause,
M mute. Sound is synthesised with WebAudio; all art is drawn in canvas. No
network, no build step, no libraries.

## Run it

Serve `game/` with any static server (or `node serve.ts`, then open
http://localhost:8080). The hand-in program is `main.ts` (Node 22, standard
library only): `mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts` copies
`game/` and `screenshots/` to `out/` and writes `out/dossier.json`.

Screenshots are real renders of the game's own scenes (`?shot=cover|title|catch|shop`),
captured with `node tools/shoot.mjs`.

MIT licensed — see `LICENSE`.
