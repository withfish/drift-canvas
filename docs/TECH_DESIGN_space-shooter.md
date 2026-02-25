# Tech Design: Bubble Strike (Space Shooter)

## 1. Stack
- Next.js App Router + TypeScript strict mode.
- Phaser 3 mounted in a client component.
- No heavy physics engine; custom kinematics + circle collision.

## 2. Project structure
- `app/`
  - `page.tsx` (home listing)
  - `games/space-shooter/page.tsx` (game route)
- `components/SpaceShooterCanvas.tsx`
- `games/space-shooter/phaser/`
  - `assets/manifest.ts`
  - `config.ts`
  - `objects/{Ship,Bullet,Asteroid}.ts`
  - `scenes/{BootScene,PreloadScene,GameScene,UIScene}.ts`
  - `systems/{events,rng,storage}.ts`
  - `createGame.ts`
- `public/assets/*`
- `docs/*`

## 3. Scene lifecycle
1. `BootScene`: immediate handoff.
2. `PreloadScene`: attempts to load manifest assets; generates fallback textures for missing files.
3. `GameScene`: gameplay simulation (movement, spawn, collision, score, health).
4. `UIScene`: HUD + overlays, emits run commands, persists settings.

## 4. Game systems
### 4.1 Movement
- Ship has velocity vector and damping.
- Rotation (A/D or arrows), thrust (W/Up), boost impulse (Shift cooldown).
- Optional mouse aim setting rotates toward pointer.

### 4.2 Combat and enemies
- Bullets spawned from ship nose with inherited velocity.
- Asteroids spawn from screen edges and wrap around bounds.
- Collision:
  - Bullet vs asteroid: asteroid breaks and may split.
  - Ship vs asteroid: shield/health damage + brief invulnerability.

### 4.3 Scoring
- Base points by asteroid size.
- Combo window increases multiplier for chained hits.
- High score persisted globally.

### 4.4 Daily challenge
- Date key: `YYYY-MM-DD`.
- Seeded PRNG uses mulberry32 + hashed date.
- Spawn parameters consume seeded RNG for deterministic patterning.
- Daily best persisted by date key.

### 4.5 Audio
- Lightweight WebAudio synth system (no heavy audio deps).
- SFX events: shoot, boost, asteroid break, ship hit, game over.
- Ambient oscillator-based loop while run is active.
- Runtime volume and toggle control from persisted settings.

## 5. UI overlays
- Start: controls + start button + daily toggle.
- Pause: resume/settings/quit.
- Settings: sound/music toggles, volumes, screenshake, particle quality, mouse aim, daily toggle.
- Game Over: final score, best, replay.

## 6. Persistence
`localStorage` key: `bubble-strike-state`

Schema v1:
- `version: 1`
- `settings: GameSettings`
- `highScore: number`
- `dailyBest: Record<string, number>`

Invalid/missing values are sanitized and merged with defaults.

## 7. Performance and safety
- Fixed logical resolution and fit scaling.
- DPR capped at 2.
- Lightweight entities with explicit destroy/cleanup.
- Scene shutdown unbinds event listeners to avoid memory leaks.
