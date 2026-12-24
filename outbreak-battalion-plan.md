# Outbreak Battalion — Browser Game Build Plan

## 1. Game vision

A fast, visually explosive, fully 3D lane-based auto-shooter with army building, math gates, procedural zombie encounters and roguelite progression. Runs should feel different because enemy composition, loot, weapons and skill combinations change every time.

**Target:** Portrait-first mobile browser game, playable on desktop, hosted as a static site on GitHub Pages. Aim for 10–20 minute runs, with endless scaling sectors after the initial progression.

**Design pillars:** Satisfying combat • meaningful lane choices • visible army growth • powerful build synergies • fair procedural difficulty • responsive mobile performance.

## 2. Core gameplay loop

1. Start with a small squad and basic weapon; the army automatically advances, aims and fires.
2. Switch lanes to select mathematical gates, defeat enemy waves, avoid hazards and reach supply barrels.
3. Gain recruits, XP, weapons and equipment; level up and choose one of three randomized upgrades.
4. Combine weapons, skills and items to unlock increasingly powerful combat behaviors.
5. Defeat the sector boss, collect guaranteed loot and advance to a harder sector.
6. On defeat, retain research credits, unlocks and records; reset the run's squad and build.

### Movement and encounters

- Three lanes; two side-by-side math gates span the available safe routes, with clear choices and optional edge rewards.
- Mobile: tap the left/right screen half to shift one lane; support swipes. Brief edge highlight/chevron confirms input. Smooth lane transitions (~150 ms); no accidental controls during menus.
- Desktop: A/D or arrow keys; mouse click also moves toward the selected side.
- Auto-fire targets eligible enemies ahead; troop count directly affects damage and survivability.
- Gates: addition, multiplication, subtraction, division, damage/fire-rate improvements and troop-for-item sacrifices. Show the projected troop count where helpful.
- Side-lane destructible barrels provide recruits (+10/+20), gear, XP or temporary boosts; reaching or destroying them requires timing.
- Display exact numeric HP on important enemies and bosses, with compact health bars for crowds. Warn clearly before unavoidable-looking attacks and hazards.

## 3. Visual identity and technology

Use **Babylon.js + JavaScript ES modules + Vite + HTML/CSS**. Babylon handles true 3D rendering; gameplay logic remains independent of the renderer. Use a fixed angled perspective looking ahead over the squad, inspired by mobile runners but with original models, presentation and levels.

**Art direction:** colorful stylized low-poly apocalypse; blue/cyan friendly troops, visually distinct zombie silhouettes, dark industrial surroundings, bright glowing gates, warm muzzle flashes, readable damage numbers and strong rarity colors. Prioritize graphical impact and legibility over photorealism.

### Asset sourcing

| Source | Intended use |
|---|---|
| [Quaternius — Zombie Apocalypse Kit](https://quaternius.com/packs/zombieapocalypsekit.html) | CC0 animated survivors, zombies, vehicles and props; primary starter pack |
| [Quaternius — Ultimate Monsters](https://quaternius.com/packs/ultimatemonsters.html) | CC0 mutants and boss models; convert FBX/Blend to GLB |
| [Quaternius — Modular Men](https://quaternius.com/packs/ultimatemodularcharacters.html) | CC0 modular soldiers and character variation |
| [Quaternius — Sci-Fi Modular Guns](https://quaternius.com/packs/scifimodularguns.html) | CC0 weapon models and evolving attachments |
| [Quaternius — Sci-Fi Essentials](https://quaternius.com/packs/scifiessentialskit.html) | Optional robots, crates and electronic props; free/paid tiers |
| [Kenney UI Pack](https://kenney-assets.itch.io/ui-pack) / [Game-icons.net](https://game-icons.net/) | Interface foundations and skill icons; credit CC-BY icons |
| [Blender](https://www.blender.org/) / [Mixamo](https://www.mixamo.com/) | Model preparation, rigging and supplemental animations |

Verify the license of each downloaded asset; use CC0 models for the initial public repository. Keep restricted source assets out of public GitHub even if their use in a finished game is permitted. Store optimized GLB files, shared textures and a credits manifest.

### Graphics that make combat pop

- Animated run, fire/recoil, hit, stagger and death states; color and silhouette variations per enemy.
- Babylon GlowLayer, selective bloom, emissive materials and GPU particles for gates, shots, explosions and shield effects.
- Distinct visual signatures for fire, frost, poison, lightning, lasers and explosive ammunition.
- Recruitment materialization, animated troop counters, barrel destruction, XP collection and loot beams.
- Restrained hit-stop, camera shake and slow-motion boss finishes; reduced-effects option.
- Weapons gain visible attachments, changed models and projectile effects when evolved.
- Responsive HTML/CSS HUD: troop count, DPS, XP, equipped skills, sector progress, numeric HP, rarity-bordered upgrade cards, pause and settings. Keep it readable over the action.
- First biome: ruined/coastal highway. Later: city streets, research facility and wasteland using modular reusable scenery.

## 4. Procedural encounter director

Generate sectors from seeded segments (waves, gates, hazards, supply opportunities, elites, boss). Keep simulation randomness separate from cosmetic randomness so a seed reproduces the gameplay.

| Sector | Illustrative HP scaling | Typical wave size | Loot pool |
|---|---:|---:|---|
| 1–3 | 1–2× | 3–12 | Common/uncommon, occasional rare |
| 4–6 | 2–4× | 8–25 | Uncommon/rare, occasional epic |
| 7–10 | 4–8× | 15–40 | Rare/epic, occasional legendary |
| 11–15 | 8–16× | 25–65 | Epic/legendary + lower rarities |
| 16+ | Scaled by curve and budget | Capped by performance | All unlocked rarities |

These are provisional targets, not guarantees. Tune growth through playtesting.

- Define band-specific base HP, speed, spawn budget, gate value, enemy eligibility, elite chance and loot weights.
- Sample HP within ±15% and movement speed within ±10% of the selected archetype/band; do not roll every parameter independently without limits.
- Spend a threat-point budget on compatible enemy archetypes (walker 1, runner 2, armored 4, spitter 5, mutant 10, elite 20). Randomize wave composition, spacing and formations.
- Scale by sector and encounter index; cap speed and density to preserve reaction time. Use modest adaptive adjustment (up to ±15% threat) based on DPS, recent losses and clearance time; never erase the benefit of a strong upgrade.
- Guarantee a reachable safe route, gate reaction time, periodic recovery and meaningful choice; don't stack incompatible hazards or force lethal gate math.
- Enemies: walker, runner, armored, spitter, splitter, brute, exploder and summoner. Later modifiers include shielded, regenerating, frenzied, toxic and resistant. Visually communicate each modifier with color, materials, armor or aura.
- Bosses: at least three archetypes, numeric HP, telegraphed lane attacks, phases, adds and guaranteed appropriate loot. Add compatible randomized modifiers at higher sectors.

## 5. Roguelite builds and loot

**Squad:** Army size affects damage, formation size and survivability. Use a separate logical troop count from rendered soldiers. Apply soft diminishing returns at extreme counts. Later troop classes: heavy gunner, medic, engineer, sniper and shield bearer.

**Weapons:** Start with rifle, shotgun, minigun, grenade launcher, Tesla cannon and flamethrower. Later add drones, railguns and plasma weapons.

**Loot:** Each item has a type, rarity, item level, stat rolls, tags and optional affixes. Generate item level around current sector (e.g., sector ±1); restrict eligible rarity and modifier power by band. Use weighted rolls with bounded stat variance and duplicate/rank-up rules. Keep occasional rare drops exciting, not required to survive.

**XP:** Pause on level-up; offer three distinct weighted choices drawn from an eligible upgrade pool. Bias one offer toward a potential synergy without guaranteeing the same build each run. Provide stacking, rank caps and occasional rerolls.

**Example synergies:**

| Combination | Combat outcome |
|---|---|
| Tesla cannon + conductive rounds + overcharge | Chain lightning / evolved Stormbringer |
| Shotgun + ricochet | Bouncing pellets |
| Grenade launcher + cluster munitions | Secondary explosions |
| Minigun + overclock | Temporary extreme firing speed |
| Flamethrower + critical ignition | Spreading fire |
| Combat drone + replication | More autonomous drones |
| Any weapon + recruitment beacon | Chance to recruit on kills |

Use data-defined tags and event hooks (on hit, kill, fire, recruit) to create combinations rather than hardcode all pairings. Cap recursive procs and projectiles so synergistic builds remain stable.

**Permanent progression:** Local research currency unlocks new weapons, commanders, starting options, classes and harder modes. Favor variety over permanent stat inflation. Save unlocks, settings, records and best seeds using versioned LocalStorage.

## 6. Engineering and performance

```text
src/
  main.js                  # Bootstrap and state transitions
  core/                    # Fixed-step simulation, input, RNG, saves
  gameplay/                # Squad, enemies, gates, waves, combat, boss
  systems/                 # Director, difficulty, loot, skills, synergies
  rendering/               # Babylon scene, camera, assets, particles, LOD
  data/                    # Enemy, weapon, item, skill and biome catalogs
  ui/                      # DOM HUD, menus, upgrades
public/assets/             # Optimized GLB, textures, icon sprites, licenses
index.html
vite.config.js
README.md
```

- Simulation uses fixed time steps and a render interpolation loop; pause on hidden tab and upgrade screens.
- Pool entities, projectiles and particles. Use lane/spatial-grid targeting rather than all-pairs collision checks; avoid simulating individual bullets for every logical soldier.
- Render a capped representative crowd, not thousands of independent skinned models. Use shared meshes/materials, GPU instancing and [baked texture animations](https://doc.babylonjs.com/features/featuresDeepDive/animation/baked_texture_animations/) for crowds; dedicated rigged models for priority characters.
- Use reusable road chunks, inexpensive blob shadows, few lights, compressed assets and lazy-loaded biomes. Adaptive render scale and VFX limits keep phones responsive.
- Test on actual iOS Safari, Android Chrome and desktop browsers. Target 60 FPS where feasible and ≥30 FPS on modest phones; profile rather than promise a fixed crowd count.
- Build with Vite using relative/base paths appropriate to GitHub Pages; publish the production `dist/` output through GitHub Actions. No backend, accounts or online leaderboard required.

## 7. Milestones — ship the fun first

| Milestone | Deliverable / exit criteria |
|---|---|
| **M1 — 3D vertical slice** | 60–90 seconds of high-polish combat: animated squad, responsive lane controls, road, enemies, gates, barrels, HP bars, rifle/explosive/electric effects, one upgrade selection and a boss. Prove it feels good on a phone before expanding scope. |
| **M2 — Complete run** | Start/pause/death/victory, XP, three-choice upgrades, sector transitions, loot rewards and functional saves. A full run works without dead ends. |
| **M3 — Procedural engine** | Seeded threat-budget encounters, fair gate/hazard placement, scaling bands, randomized enemy variants, elite modifiers and bounded loot rarity/item-level rolls. Validate many seeded runs. |
| **M4 — Build depth** | Expand toward 8 enemies, 3 bosses, 6 weapons, 20 skills, 25 items and 10 synergies. Add weapon evolution visuals, stacking rules and permanent unlocks. These are content goals, not launch blockers. |
| **M5 — Polish and publish** | Optimize crowds and loading; mobile QA, accessibility/reduced effects, tuning, credits and GitHub Pages deployment. Ship one polished biome first; expand only after testing. |

## 8. Release checks

- [ ] Both tap zones, swipes and desktop controls work; no accidental browser scrolling.
- [ ] Combat, enemy HP, gates, upgrades and evolving weapons are visually clear and satisfying.
- [ ] Same seed reproduces combat encounters; different seeds produce meaningful variety.
- [ ] No impossible routes, exploitable infinite proc loops or abrupt unfair scaling jumps.
- [ ] Loot remains relevant to sector progression; multiple builds can defeat bosses.
- [ ] Large crowds maintain playable frame rate; particle caps and reduced-effects settings work.
- [ ] Refresh retains permanent progression, and all assets load from the GitHub Pages subpath.
- [ ] License/credit manifest included; only redistributable assets checked into the repository.

**Scope rule:** Do not build multiplayer, cloud saves, a complex inventory editor or many biomes until one visually compelling, replayable 3D run has been tested and shipped.
