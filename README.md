# Cat vs Dog: Backyard Brawl

[![make.fun](https://make.fun/badge/best-two-player-fighting-game-20261129-1200.svg)](https://make.fun/c/best-two-player-fighting-game-20261129-1200)
[![rank](https://make.fun/badge/best-two-player-fighting-game-20261129-1200/arestafirman/cat-vs-dog-fight/rank.svg)](https://make.fun/c/best-two-player-fighting-game-20261129-1200)
[![reward](https://make.fun/badge/best-two-player-fighting-game-20261129-1200/arestafirman/cat-vs-dog-fight/reward.svg)](https://make.fun/c/best-two-player-fighting-game-20261129-1200)

A complete two-player fighting game that runs offline in a desktop browser.
One keyboard, one screen: an orange tabby cat and a big brown dog settle
the oldest argument in the backyard at dusk — best of three rounds, first
to two round wins takes the yard.

## How to play

| | Cat (P1) | Dog (P2) |
| --- | --- | --- |
| Move | A / D | ← / → |
| Jump | W | ↑ |
| Block | S (hold) | ↓ (hold) |
| Quick attack | F — Scratch | , — Bite |
| Mid attack | G — Pounce | . — Headbutt |
| Heavy attack | F+G — Cat Leap | ,+. — Charge Lunge |

Press **Enter** for a two-player match, **2** to spar against the CPU dog,
**R** to rematch after a match ends, **Esc** to return to the title.

## The moves

Every move has its own reach, damage, startup, recovery and cooldown — the
match-up is about reading your opponent, not mashing one button:

- **Scratch / Bite** — fast (6-frame startup), short reach, 12-frame
  recovery. Your poke.
- **Pounce / Headbutt** — medium reach, 30-frame recovery. Your spacing tool.
- **Cat Leap / Charge Lunge** — slow (24–26-frame startup), huge reach,
  big damage, 60-frame recovery and a long visible cooldown. Whiff it and
  you are punished; land it and the round turns.

Blocking (hold S / ↓) stops a blow cold, leaking 1 chip damage. A blocked
heavy still pushes you back. Hits freeze the action for a few frames
(hit-stop), heavy hits shake the screen and burst fur and sparks.

## The yard

The fight happens in a backyard at dusk: a house with lit windows, a big
tree, a wooden fence, and two trash cans you can jump onto as platforms.
The title screen is the yard itself, alive — the cat and the dog face off
under the title while their tails wag.

## Running it

```sh
node serve.ts        # serves game/ on http://127.0.0.1:8080
```

Open the page in desktop Chrome and play. No build step, no network
requests, no assets but code: every sprite and every sound is drawn or
synthesized procedurally (WebAudio) by the game itself.

## Files

- `game/index.html` — the page; loads `game/src/main.js`
- `game/src/config.js` — all tuning: arena, physics, the six moves
- `game/src/fighters.js` — fighter state and move definitions
- `game/src/combat.js` — hitboxes, damage, blocking, rounds, timer, KO
- `game/src/input.js` — two-player keyboard input
- `game/src/ai.js` — the solo CPU dog
- `game/src/render.js` — procedural drawing: yard, fighters, HUD, banners
- `game/src/audio.js` — synthesized WebAudio sounds (hits, meow, bark, bell)
- `game/src/shots.js` — the four deterministic screenshot scenes (`?shot=`)
- `game/src/main.js` — boot and the game loop
- `main.ts` — the entry program: copies `game/` + `screenshots/` to
  `/output` and writes `dossier.json` via `vendor/makefun-game.ts`

## License

MIT — see [LICENSE](LICENSE).
