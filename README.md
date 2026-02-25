# Bubble Strike

Bubble Strike is a PC-first mini game web app built with Next.js + Phaser 3.

## Features
- Home page with game listing and route to `/games/space-shooter`.
- Phaser game at fixed logical resolution `1280x720`.
- FIT scaling with preserved `16:9` and DPR cap `2`.
- MVP gameplay:
  - inertia movement + rotate + thrust
  - bullets and asteroid splitting (`L -> 2M`, `M -> 2S`)
  - score, combo multiplier, shield/health, game over
- In-canvas overlays:
  - start
  - pause (`Esc`)
  - settings (sound/music toggles, volume, screenshake, particles, mouse aim)
  - game over + replay
- Procedural synth sound effects + ambient music (driven by settings volume/toggles).
- Local persistence (versioned schema): settings + high score + daily best.
- Daily challenge deterministic seed using current date (`YYYY-MM-DD`).
- Runtime-generated fallback textures if art files are missing.

## Controls
- `W` / `Up`: thrust
- `A` / `Left`: rotate left
- `D` / `Right`: rotate right
- `Space`: shoot
- `Shift`: boost
- `Esc`: pause/resume

## Setup
```bash
npm install
```

## Run (dev)
```bash
npm run dev
```

Then open [http://localhost:3000](http://localhost:3000).

## Build
```bash
npm run build
```

## Lint + typecheck
```bash
npm run lint
npm run typecheck
```

## Asset pipeline
Asset keys and paths are defined in:
- `games/space-shooter/phaser/assets/manifest.ts`
- `public/assets/manifest.json`

Expected folders:
- `public/assets/sprites`
- `public/assets/ui`
- `public/assets/vfx`
- `public/assets/backgrounds`

If files are missing, fallback textures are generated at runtime in `PreloadScene`.

## Docs
- `docs/PRD_space-shooter.md`
- `docs/TECH_DESIGN_space-shooter.md`
