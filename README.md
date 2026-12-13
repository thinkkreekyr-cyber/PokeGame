# Bronze Chronicles (`PokeGame`)

An original **2.5D / 3D browser-based creature-collecting RPG** inspired by *Pokémon Brick Bronze*, built with zero external dependencies using pure **WebGL**, **ES Modules**, procedural 32×32 pixel-art creature sprites, and a **Web Audio API** chiptune/synth soundtrack.

## Features

- **Seamless 3D Blocky World (4 Connected Zones)**:
  - **Mitisvale** — Starter town featuring Prof. Copper's Research Lab, Mitisvale Aether Center, Item Mart, central fountain, and your home cottage.
  - **Sunbrick Trail (Route 1)** — Rolling brick trail, wooden bridge over a shimmering brook, swaying 3D tall grass patches, rookie trainers, and hidden item crates.
  - **Whisperwood Grove** — Misty emerald forest with glowing mushrooms, a healing Spring Crystal, rare creature spawns, and a battle against Rival Kael.
  - **Silvanburg & The Bronze Sanctum** — Grand bronze-trimmed plaza town crowned by the open-air Bronze Sanctum Gym and Gym Leader Aurelia.
- **18 Original Creatures + Evolutions** across 9 elemental types (`Fire`, `Water`, `Grass`, `Electric`, `Earth`, `Wind`, `Bronze`, `Shadow`, `Normal`), including 3 evolving starters (`Embercub`, `Dewdrop`, `Leafkit`).
- **3D Turn-Based Battle Arena**:
  - Biome-matched 3D arenas, orbiting battle camera, lunge animations, screen shake, elemental particle VFX, live type-effectiveness indicators, status conditions (`BRN`, `PAR`, `PSN`, `SLP`), and animated 3D Capture Orb throws.
- **Party, Storage Box, Bag, Mart, Bronze Dex & Auto-Save**:
  - Carry up to 6 creatures, swap extras with your Storage Box, shop for orbs & healing supplies, track all 18 species in the Bronze Dex, and persist progress automatically via `localStorage`.

## Controls

| Key / Input | Action |
|---|---|
| `WASD` / `Arrow Keys` | Move |
| `Shift` | Sprint |
| `Space` / `E` / `Enter` | Interact (talk, heal, open crates, advance dialogue) |
| `Mouse Drag` or `Q` / `R` | Orbit 3D camera |
| `Mouse Wheel` | Zoom camera |
| `P` | Open Party & Storage Box |
| `B` | Open Bag |
| `X` | Open Bronze Dex |
| `V` | Save game |
| `M` | Toggle audio mute |
| `H` | Controls & world guide |

## How to Run Locally

Because the game uses standard ES Modules with **zero build tools or dependencies**, serve the folder with any static HTTP server:

```bash
python3 -m http.server 8000
```

Then open [http://localhost:8000](http://localhost:8000) in your browser.

You can also enable **GitHub Pages** on this repository's `main` branch (`/` root) to play directly online.

## Project Structure

```
PokeGame/
├── index.html              # Game shell & HUD overlays
├── styles.css              # Modern Brick-Bronze-inspired UI styling
└── src/
    ├── main.js             # Game loop, overworld controls, progression, save/load
    ├── engine/
    │   └── webgl3d.js      # Custom WebGL 3D renderer (studded/brick/water shaders + billboards)
    ├── world/
    │   └── world.js        # 4 connected 3D zones, buildings, NPCs, trainers, tall grass, minimap
    ├── battle/
    │   └── battle.js       # 3D battle arena, turn-based combat, capturing, XP & evolution
    ├── data/
    │   ├── types.js        # 9 elemental types & effectiveness chart
    │   ├── moves.js        # 32 moves with power, accuracy, status & stat effects
    │   ├── items.js        # Capture orbs, potions, tonics, revives & mart catalog
    │   ├── creatures.js    # 18 original creatures, stats, learnsets & evolution logic
    │   └── sprites.js      # Procedural 32x32 pixel-art sprite painter with auto-outlines
    ├── ui/
    │   └── menus.js        # Starter modal, Party/Box, Bag, Shop, Bronze Dex & Help panels
    └── audio/
        └── sound.js        # Zero-asset Web Audio synth SFX & background music loops
```
