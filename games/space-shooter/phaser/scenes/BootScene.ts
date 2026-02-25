import * as Phaser from "phaser";
import { PRELOAD_SCENE_KEY, BOOT_SCENE_KEY } from "@/games/space-shooter/phaser/config";

export class BootScene extends Phaser.Scene {
  public constructor() {
    super(BOOT_SCENE_KEY);
  }

  public create(): void {
    this.scene.start(PRELOAD_SCENE_KEY);
  }
}
