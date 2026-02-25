# Bubble Strike Asset Naming

The Phaser loader uses keys from `games/space-shooter/phaser/assets/manifest.ts`.

## Required paths
- `public/assets/sprites/ship.png`
- `public/assets/sprites/bullet.png`
- `public/assets/sprites/asteroid_l.png`
- `public/assets/sprites/asteroid_m.png`
- `public/assets/sprites/asteroid_s.png`
- `public/assets/ui/panel_glass.png`
- `public/assets/ui/button_sticker.png`
- `public/assets/vfx/particle.png`
- `public/assets/backgrounds/starfield.png`

## Notes
- If any file is missing, Phaser generates a runtime fallback texture.
- Keep transparent backgrounds and square textures for sprites where possible.
- Asteroid textures are expected to face no specific direction (they rotate at runtime).
