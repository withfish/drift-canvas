# PRD: Bubble Strike (Space Shooter)

## 1. Product summary
Bubble Strike is a PC-first browser mini game where players pilot a ship to survive asteroid waves. The game emphasizes fast controls, readable arcade feedback, and high replay value via seeded daily challenge runs.

## 2. Goals
- Deliver a playable web game in Next.js + Phaser 3.
- Maintain steady performance target (60fps typical hardware).
- Support quick sessions (1-5 minutes) with persistent high score.
- Add deterministic daily challenge seed (YYYY-MM-DD) with local best tracking.

## 3. Scope (MVP)
- Ship movement with inertia, rotation, thrust, and temporary boost.
- Shooting bullets with cooldown.
- Asteroid spawning and splitting chain: `L -> 2M`, `M -> 2S`, `S -> removed`.
- Circle-based collision detection.
- Scoring + combo multiplier.
- Shield and health system with game over state.
- In-canvas overlays: Start, Pause, Settings, Game Over.
- Local persistence for settings + high score + daily best.

## 4. Controls
- `W` / `Up`: thrust
- `A` / `Left`: rotate left
- `D` / `Right`: rotate right
- `Space`: shoot
- `Shift`: boost
- `Esc`: pause/resume (when playing)

## 5. UX requirements
- Logical scene resolution: `1280 x 720`.
- Scaling strategy: Phaser FIT mode, preserve `16:9`, DPR capped at `2`.
- Neon/glass sticker look with thick outlines and high contrast text.
- Starfield visible behind letterboxing areas.

## 6. Persistence schema
Versioned `localStorage` object:
- `version`
- `settings`
- `highScore`
- `dailyBest[YYYY-MM-DD]`

## 7. Non-goals (MVP)
- Online leaderboard
- Account login/sync
- Advanced enemy AI or boss fights
- Mobile-first control design (layout remains playable on mobile)

## 8. Acceptance criteria
- Game is playable at `/games/space-shooter`.
- Home page lists the game and links to the route.
- Score and settings persist across reloads.
- Daily challenge uses deterministic seed from date and stores best score locally.
- `npm run dev`, `npm run build`, `npm run typecheck`, and `npm run lint` pass.
