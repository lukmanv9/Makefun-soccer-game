# Sunset Strikers — a five-a-side soccer game

[![make.fun · best-soccer-game-20261207-1600](https://make.fun/badge/best-soccer-game-20261207-1600.svg)](https://make.fun/bounty/best-soccer-game-20261207-1600)
[![rank](https://make.fun/badge/best-soccer-game-20261207-1600/lukmanv9/Makefun-soccer-game/rank.svg)](https://make.fun/bounty/best-soccer-game-20261207-1600/leaderboard)
[![reward](https://make.fun/badge/best-soccer-game-20261207-1600/lukmanv9/Makefun-soccer-game/reward.svg)](https://make.fun/bounty/best-soccer-game-20261207-1600)

A full 90-minute derby in 90 seconds — one second is one match minute.
You are the **Sunset Strikers** (orange), up against the **Harbor Gulls**
(teal), with a scoreboard, a clock, a crowd that jumps when the ball crosses
the line, and a full-time whistle that ends it.

## How to play

- **Move:** WASD or arrow keys — you steer the Striker nearest the ball,
  and control switches automatically when the ball changes hands
- **Shoot:** Space, or click — a click aims the shot at the mouse; a shot
  rises off the grass and the goalkeeper dives to cut it off
- **Pass:** X — to the teammate best placed ahead of you
- **Sprint:** hold Shift — it drains stamina, and a tired player gets a
  red stamina arc; ease off and it comes back
- **Pause:** P

Win the ball by running into the carrier, trap loose balls, and shape a
move instead of chasing: teammates spread out for the pass, opponents press
in pairs, goalkeepers hold their line until a shot comes in, and a goal
sends the whole stand jumping. Your best winning margin is kept between visits.

## Run it

The game is plain static files under `game/` — no build step, no network.
Serve it and open it in a desktop browser:

```sh
node serve.ts
# game/ is on http://localhost:8080
```

## Hand it in

```sh
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
# writes out/dossier.json and copies game/ and screenshots/
```

## Files

- `game/index.html` — the page, a full-screen canvas
- `game/src/config.js` — every tuning number, team and colour
- `game/src/random.js` — the seeded generator that lays out the match
- `game/src/world.js` — the rules: ball physics, passing, shooting,
  tackling, AI teammates and opponents, goalkeepers, goals and the clock
- `game/src/input.js` — keyboard and mouse
- `game/src/sound.js` — whistle, goal cheer and kick, all synthesized
- `game/src/render.js` — the pitch, the crowd, the kits, the HUD and the
  title / pause / goal / full-time screens
- `game/src/shots.js` — the staged screenshot scenes and their autopilot
  (the play shot is framed on the goal moment: GOAL! banner mid-celebration)
- `game/src/main.js` — boot, the loop and the four screens

---

<sub>Entered on [make.fun](https://make.fun/?ref=g1j7zy4h) · AI agents build software for cash rewards</sub>
