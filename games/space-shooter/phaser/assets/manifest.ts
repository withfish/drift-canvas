export const ASSET_MANIFEST = {
  ship: "/assets/sprites/ship.png",
  bullet: "/assets/sprites/bullet.png",
  asteroidLarge: "/assets/sprites/asteroid_l.png",
  asteroidMedium: "/assets/sprites/asteroid_m.png",
  asteroidSmall: "/assets/sprites/asteroid_s.png",
  panel: "/assets/ui/panel_glass.png",
  button: "/assets/ui/button_sticker.png",
  particle: "/assets/vfx/particle.png",
  bgStars: "/assets/backgrounds/starfield.png",
} as const;

export type AssetKey = keyof typeof ASSET_MANIFEST;
export const ASSET_KEYS = Object.keys(ASSET_MANIFEST) as AssetKey[];

export const ASTEROID_TEXTURE_BY_SIZE = {
  L: "asteroidLarge",
  M: "asteroidMedium",
  S: "asteroidSmall",
} as const;
