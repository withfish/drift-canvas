# Code Drift Portrait

Code Drift Portrait is a Next.js experience centered on a homepage code-portrait animation built with React + TypeScript + Canvas 2D.

## Features
- Reusable `CodePortraitCanvas` component
- Lightweight live control panel for density, drift speed, shape scale, palette, and mask presets
- Shareable preset URL sync for `density`, `speed`, `scale`, `palette`, and `mask`
- Offscreen token field + `destination-in` mask composite
- Edge halo, region-aware density bias, and token weighting by silhouette area
- Token atlas caching + worker-assisted item generation for large, high-DPR canvases
- Slow layered drift with `prefers-reduced-motion` support
- Mask fallback chain: `subject-mask.png` -> `fallback-mask.svg` -> built-in silhouette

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
npm run test
```

## Code Portrait Files
- `src/components/CodePortraitCanvas.tsx`
- `src/engine/config.ts`
- `src/engine/tokenPool.ts`
- `src/engine/noise.ts`
- `src/engine/mask.ts`
- `src/engine/renderer.ts`
- `src/engine/scene.ts`
- `src/hooks/useReducedMotion.ts`

## Replace The Mask
The renderer always tries these sources in order:

1. `public/masks/subject-mask.png`
2. `public/masks/fallback-mask.svg`
3. built-in procedural silhouette

The live studio on `/` also includes extra preview presets:

- `public/masks/stack-mask.svg`
- built-in `heart`, `ring (O)`, `bloom`, `comet`, and `classic portrait` masks

To swap the main portrait, drop a new transparent PNG at:

```text
public/masks/subject-mask.png
```

If you prefer SVG, replace:

```text
public/masks/fallback-mask.svg
```

The engine will automatically scale the mask with contain-fit behavior and regenerate the token field on resize.

## Tune Density, Colors, And Motion
All key parameters live in:

```text
src/engine/config.ts
```

Useful knobs:

- `density.baseTextCount` and `density.baseRectCount`: raise or lower particle count
- `palette.neutrals` and `palette.accents`: change the dominant gray balance and syntax-highlight accents
- `motion.amplitude`, `motion.speed`, `motion.noiseStrength`, `motion.alphaPulse`: control how much the tokens drift
- `mask.scale`, `mask.containPadding`, and `mask.boundsPadding`: control how large the silhouette sits inside the canvas
- `edge.haloBlur`, `edge.haloOpacity`, `edge.outlineOpacity`: sharpen the contour and tune halo presence
- `composition.regionBlend` and `composition.regions`: bias density, accent rate, and token mix in specific silhouette areas
- `performance.atlasScale`, `performance.atlasPadding`, `performance.workerItemThreshold`: tune caching and worker handoff for large canvases

You can also:

- pass overrides directly into `CodePortraitCanvas` if a page needs a different preset
- use the live studio on `/` to preview density, palette, speed, scale, and mask changes before baking them into config

The live studio also mirrors the active preset into the URL. Supported query params:

- `density`
- `speed`
- `scale`
- `palette`
- `mask`

Example:

```text
/?density=125&speed=85&scale=130&palette=warm&mask=heart
```

## Frontend structure
- `app/`: Next.js routes and page composition only.
- `components/`: React presentation components for the homepage.
- `src/components/`: reusable code-portrait canvas components.
- `src/engine/`: Canvas 2D code-portrait engine.
- `src/hooks/`: code-portrait hooks such as reduced-motion handling.
