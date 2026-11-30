# Emberfall Vale — Survival Game

[![make.fun](https://make.fun/badge/best-survival-game-20261130-2200.svg)](https://make.fun/bounty/best-survival-game-20261130-2200)
[![rank](https://make.fun/badge/best-survival-game-20261130-2200/jewellrydev/emberfall-survival/rank.svg)](https://make.fun/bounty/best-survival-game-20261130-2200)
[![reward](https://make.fun/badge/best-survival-game-20261130-2200/jewellrydev/emberfall-survival/reward.svg)](https://make.fun/bounty/best-survival-game-20261130-2200)

**Emberfall Vale** is an original 2D top-down survival game. You are Ash, a lone
wanderer in a pine valley. Gather wood, stone and berries by day, build a
campfire and craft a spear before dusk, and keep the wolves at bay through
the night. Hunger drains, health only returns on a full belly, and every
dawn the vale grows a little colder. Survive as many days as you can.

## How to play

| Key | Action |
| --- | --- |
| WASD / Arrows | Move |
| E | Gather (chop a pine, mine a rock, pick berries) |
| F | Build a campfire (5 wood + 3 stone), or stoke one nearby with wood |
| C | Craft a wooden spear (3 wood + 2 stone) |
| Space / Click | Swing the spear (or gather toward the cursor) |
| Q | Eat a berry (cooked berries restore more hunger) |
| K | Cook berries at a nearby campfire |
| R | Restart after the vale claims you |
| Enter / Click | Begin from the title screen |

Wolves hunt at dusk and through the night — spear hits knock them back, and
campfire light keeps them circling at a wary distance. Rain makes hunger
drain faster. Deer wander the valley and flee when you come close.

## How to run

Serve the `game/` directory with any static server and open `index.html`:

```sh
cd game
python3 -m http.server 8000
# open http://localhost:8000/
```

No build step, no dependencies, no network: all art is drawn procedurally
on canvas and all sounds are synthesized with WebAudio.

Deterministic screenshot scenes are available at `?shot=start`, `?shot=play`
and `?shot=end`.
