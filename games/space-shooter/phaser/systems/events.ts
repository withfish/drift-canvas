import * as Phaser from "phaser";
import type { GameSettings } from "@/games/space-shooter/phaser/config";

export const EVENT_HUD_UPDATE = "hud:update";
export const EVENT_START_RUN = "ui:start-run";
export const EVENT_GAME_OVER = "run:game-over";
export const EVENT_SETTINGS_UPDATED = "ui:settings-updated";
export const EVENT_QUIT_TO_MENU = "ui:quit-to-menu";
export const EVENT_RUN_STARTED = "run:started";

export interface StartRunPayload {
  settings: GameSettings;
  dailyChallenge: boolean;
  dailyDateKey: string;
}

export interface HudState {
  score: number;
  combo: number;
  health: number;
  shield: number;
  highScore: number;
  dailyBest: number;
  boostCooldownLeft: number;
  dailyChallenge: boolean;
  dailyDateKey: string;
}

export interface GameOverPayload {
  finalScore: number;
  highScore: number;
  dailyBest: number;
  dailyDateKey: string;
  dailyChallenge: boolean;
}

export const gameEvents = new Phaser.Events.EventEmitter();
