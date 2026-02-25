import {
  DEFAULT_SETTINGS,
  type GameSettings,
  type ParticleQuality,
  STORAGE_VERSION,
} from "@/games/space-shooter/phaser/config";

const STORAGE_KEY = "bubble-strike-state";

export interface PersistedState {
  version: number;
  settings: GameSettings;
  highScore: number;
  dailyBest: Record<string, number>;
}

const DEFAULT_STATE: PersistedState = {
  version: STORAGE_VERSION,
  settings: { ...DEFAULT_SETTINGS },
  highScore: 0,
  dailyBest: {},
};

const PARTICLE_QUALITY: ParticleQuality[] = ["low", "medium", "high"];

const hasWindow = (): boolean => typeof window !== "undefined";

const clamp01 = (value: number): number => {
  return Math.max(0, Math.min(1, value));
};

const sanitizeSettings = (raw: Partial<GameSettings> | undefined): GameSettings => {
  const safe = raw ?? {};
  const particlesQuality = PARTICLE_QUALITY.includes(
    safe.particlesQuality as ParticleQuality,
  )
    ? (safe.particlesQuality as ParticleQuality)
    : DEFAULT_SETTINGS.particlesQuality;

  return {
    soundEnabled:
      typeof safe.soundEnabled === "boolean"
        ? safe.soundEnabled
        : DEFAULT_SETTINGS.soundEnabled,
    musicEnabled:
      typeof safe.musicEnabled === "boolean"
        ? safe.musicEnabled
        : DEFAULT_SETTINGS.musicEnabled,
    soundVolume:
      typeof safe.soundVolume === "number"
        ? clamp01(safe.soundVolume)
        : DEFAULT_SETTINGS.soundVolume,
    musicVolume:
      typeof safe.musicVolume === "number"
        ? clamp01(safe.musicVolume)
        : DEFAULT_SETTINGS.musicVolume,
    screenshake:
      typeof safe.screenshake === "boolean"
        ? safe.screenshake
        : DEFAULT_SETTINGS.screenshake,
    particlesQuality,
    mouseAim:
      typeof safe.mouseAim === "boolean"
        ? safe.mouseAim
        : DEFAULT_SETTINGS.mouseAim,
    dailyChallenge:
      typeof safe.dailyChallenge === "boolean"
        ? safe.dailyChallenge
        : DEFAULT_SETTINGS.dailyChallenge,
  };
};

const sanitizeState = (raw: unknown): PersistedState => {
  if (!raw || typeof raw !== "object") {
    return { ...DEFAULT_STATE, settings: { ...DEFAULT_STATE.settings } };
  }

  const candidate = raw as Partial<PersistedState>;
  const highScore =
    typeof candidate.highScore === "number" && Number.isFinite(candidate.highScore)
      ? Math.max(0, Math.floor(candidate.highScore))
      : 0;

  const dailyBest: Record<string, number> = {};
  if (candidate.dailyBest && typeof candidate.dailyBest === "object") {
    Object.entries(candidate.dailyBest).forEach(([key, value]) => {
      if (typeof value === "number" && Number.isFinite(value)) {
        dailyBest[key] = Math.max(0, Math.floor(value));
      }
    });
  }

  return {
    version: STORAGE_VERSION,
    settings: sanitizeSettings(candidate.settings),
    highScore,
    dailyBest,
  };
};

export const loadPersistedState = (): PersistedState => {
  if (!hasWindow()) {
    return { ...DEFAULT_STATE, settings: { ...DEFAULT_STATE.settings } };
  }

  try {
    const rawValue = window.localStorage.getItem(STORAGE_KEY);
    if (!rawValue) {
      return { ...DEFAULT_STATE, settings: { ...DEFAULT_STATE.settings } };
    }

    const parsed = JSON.parse(rawValue) as unknown;
    return sanitizeState(parsed);
  } catch {
    return { ...DEFAULT_STATE, settings: { ...DEFAULT_STATE.settings } };
  }
};

export const savePersistedState = (state: PersistedState): void => {
  if (!hasWindow()) {
    return;
  }

  try {
    window.localStorage.setItem(
      STORAGE_KEY,
      JSON.stringify({
        version: STORAGE_VERSION,
        settings: sanitizeSettings(state.settings),
        highScore: Math.max(0, Math.floor(state.highScore)),
        dailyBest: state.dailyBest,
      }),
    );
  } catch {
    // Ignore localStorage write failures.
  }
};

export const loadSettings = (): GameSettings => {
  return loadPersistedState().settings;
};

export const saveSettings = (settings: GameSettings): void => {
  const state = loadPersistedState();
  state.settings = sanitizeSettings(settings);
  savePersistedState(state);
};

export const getHighScore = (): number => {
  return loadPersistedState().highScore;
};

export const setHighScore = (score: number): number => {
  const state = loadPersistedState();
  const next = Math.max(state.highScore, Math.floor(score));
  state.highScore = next;
  savePersistedState(state);
  return next;
};

export const getDailyBest = (dateKey: string): number => {
  return loadPersistedState().dailyBest[dateKey] ?? 0;
};

export const setDailyBest = (dateKey: string, score: number): number => {
  const state = loadPersistedState();
  const current = state.dailyBest[dateKey] ?? 0;
  const next = Math.max(current, Math.floor(score));
  state.dailyBest[dateKey] = next;
  savePersistedState(state);
  return next;
};
