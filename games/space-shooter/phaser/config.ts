export const GAME_WIDTH = 1280;
export const GAME_HEIGHT = 720;

export const BOOT_SCENE_KEY = "BootScene";
export const PRELOAD_SCENE_KEY = "PreloadScene";
export const GAME_SCENE_KEY = "GameScene";
export const UI_SCENE_KEY = "UIScene";

export const STORAGE_VERSION = 1;

export type ParticleQuality = "low" | "medium" | "high";

export interface GameSettings {
  soundEnabled: boolean;
  musicEnabled: boolean;
  soundVolume: number;
  musicVolume: number;
  screenshake: boolean;
  particlesQuality: ParticleQuality;
  mouseAim: boolean;
  dailyChallenge: boolean;
}

export const DEFAULT_SETTINGS: GameSettings = {
  soundEnabled: true,
  musicEnabled: true,
  soundVolume: 0.8,
  musicVolume: 0.5,
  screenshake: true,
  particlesQuality: "high",
  mouseAim: false,
  dailyChallenge: false,
};

export const CONTROL_HINTS = {
  thrust: "W / Up",
  rotateLeft: "A / Left",
  rotateRight: "D / Right",
  shoot: "Space",
  boost: "Shift",
  pause: "Esc",
};
