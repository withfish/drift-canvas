import * as Phaser from "phaser";
import {
  GAME_HEIGHT,
  GAME_WIDTH,
} from "@/games/space-shooter/phaser/config";
import { BootScene } from "@/games/space-shooter/phaser/scenes/BootScene";
import { GameScene } from "@/games/space-shooter/phaser/scenes/GameScene";
import { PreloadScene } from "@/games/space-shooter/phaser/scenes/PreloadScene";
import { UIScene } from "@/games/space-shooter/phaser/scenes/UIScene";

export const createSpaceShooterGame = (parent: HTMLElement): Phaser.Game => {
  const config: Phaser.Types.Core.GameConfig & { resolution: number } = {
    type: Phaser.AUTO,
    parent,
    width: GAME_WIDTH,
    height: GAME_HEIGHT,
    backgroundColor: "#060c19",
    resolution:
      typeof window === "undefined" ? 1 : Math.min(window.devicePixelRatio || 1, 2),
    scene: [BootScene, PreloadScene, GameScene, UIScene],
    scale: {
      mode: Phaser.Scale.FIT,
      autoCenter: Phaser.Scale.CENTER_BOTH,
      width: GAME_WIDTH,
      height: GAME_HEIGHT,
    },
    fps: {
      target: 60,
      forceSetTimeOut: false,
    },
    audio: {
      disableWebAudio: false,
    },
    render: {
      antialias: true,
      powerPreference: "high-performance",
    },
  };

  const game = new Phaser.Game(config);

  return game;
};
