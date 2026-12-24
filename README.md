# Ho Ho Hold the Line

A 3D lane-based auto-shooter for the browser. Lead Santa and his elves through the twelve busiest shopping days of the year, against bargain hunters, crying kids, mall moms, fake Santas and worse. Portrait-first for phones; also plays on desktop.

## Run it

```sh
npm install
npm run dev      # also prints a LAN address you can open on your phone
npm test         # simulation tests
npm run balance  # bot plays hundreds of runs and reports difficulty
npm run build    # static site in dist/
```

## Publish on GitHub Pages

1. Push this folder to the `main` branch of a GitHub repository.
2. In the repository, open Settings, then Pages, and set Source to **GitHub Actions**.

`.github/workflows/deploy.yml` tests, builds and publishes on every push to `main`. Paths are relative, so any repository name works.

## Controls

Tap either side of the screen or swipe. On a keyboard: A/D or arrows to move, 1–3 to pick a card, Shift to cycle game speed (1×, 2×, 3×), P or Esc to pause. On a phone, tap the 1× button.

Your crew shoots straight up its own lane. The map changes every three days:

| Days | Map | Lanes |
|---|---|---|
| 1–3 | Sugarplum Lane | 2 |
| 4–6 | Main Street | 3 |
| 7–9 | Inside the Mega Mall | 5 |
| 10–12 | Hell | 7 |

The street is kept full: whenever the crowd thins out, more people parachute in or march up from the far end, with two rush hours a day. Crowd size and toughness are the `CROWD` numbers in `src/sim/director.js`; `node tests/density.js` reports how full each day feels.

After day 12 come nine harder Boxing Days. Clearing the ninth ends the game (`public/victory.webp`), with an Endless mode to carry on in. `BOXING` in `src/sim/director.js` sets the difficulty, and `node tests/boxing.js 8 0.95 santa` measures it.

Every boss has a follower type that fills their day (`fan` in `src/data/enemies.js`, models in `src/render/followers.js`).

Ho-Ho-Hold the line! Anyone who reaches the striped line, in any lane, goes off and costs elves. Bigger crews fire more shots, faster; each bullet hits one person, and only splash, scatter, chain, beam and bouncing attacks hit more.

Twelve bosses, one per day, never repeat within the twelve days; Satan is the last. In Hell, flyers drop things on you. Only the Tree-Topper Launcher (given on arrival) and Jesus's light can hit them. Jesus can join the crew as a legendary upgrade from cheer level 14, and beating Satan unlocks him as a leader.

Santa and Silver Bryce are available from the start. Bryce starts with 12 elves instead of 15, but brings the Twinkle-Light Coil, a Nutcracker Guard and 25% more damage.

Progress is saved in the browser (`localStorage`). Settings has a code for moving it to another device. There is also a hidden character; a classic cheat code on the main menu finds them. On a touchscreen, swipe the directions and then tap twice.

Add `?seed=anything` to the address to play a specific run.

## How the code is laid out

| Folder | What it does |
|---|---|
| `src/sim` | The whole game as a fixed-step, seeded simulation. Boss attacks are in `bossMoves.js`. No rendering code, so it runs in Node for tests. |
| `src/data` | Enemies, bosses, weapons, upgrades, gear and unlocks. Most tuning happens here and in `src/sim/director.js`. |
| `src/render` | Babylon.js view. `kit.js` is a small modelling toolkit, `characters.js` builds every model with it. |
| `src/ui` | HUD, menus and icons in HTML/CSS. |
| `src/audio.js` | Synthesised music and sound effects. |

There are no binary art assets apart from the app icons. See [CREDITS.md](CREDITS.md).
