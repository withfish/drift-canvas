import * as Phaser from "phaser";
import {
  GAME_SCENE_KEY,
  PRELOAD_SCENE_KEY,
  UI_SCENE_KEY,
} from "@/games/space-shooter/phaser/config";
import {
  ASSET_KEYS,
  ASSET_MANIFEST,
  type AssetKey,
} from "@/games/space-shooter/phaser/assets/manifest";

export class PreloadScene extends Phaser.Scene {
  private failedKeys = new Set<AssetKey>();

  public constructor() {
    super(PRELOAD_SCENE_KEY);
  }

  public preload(): void {
    this.load.on(Phaser.Loader.Events.FILE_LOAD_ERROR, (file: Phaser.Loader.File) => {
      this.failedKeys.add(file.key as AssetKey);
    });

    ASSET_KEYS.forEach((key) => {
      this.load.image(key, ASSET_MANIFEST[key]);
    });
  }

  public create(): void {
    const missingKeys = ASSET_KEYS.filter((key) => !this.textures.exists(key));
    this.failedKeys.forEach((key) => {
      if (!missingKeys.includes(key)) {
        missingKeys.push(key);
      }
    });
    missingKeys.forEach((key) => this.createFallbackTexture(key));

    this.scene.start(GAME_SCENE_KEY);
    this.scene.start(UI_SCENE_KEY);
  }

  private createFallbackTexture(key: AssetKey): void {
    switch (key) {
      case "ship":
        this.createShipTexture();
        return;
      case "bullet":
        this.createBulletTexture();
        return;
      case "asteroidLarge":
        this.createAsteroidTexture("asteroidLarge", 56, 0x7fc6ff, 0x11355f, 0.19);
        return;
      case "asteroidMedium":
        this.createAsteroidTexture("asteroidMedium", 36, 0x65aaf0, 0x102845, 0.23);
        return;
      case "asteroidSmall":
        this.createAsteroidTexture("asteroidSmall", 24, 0x4e8ed3, 0x0d213a, 0.29);
        return;
      case "panel":
        this.createPanelTexture();
        return;
      case "button":
        this.createButtonTexture();
        return;
      case "particle":
        this.createParticleTexture();
        return;
      case "bgStars":
        this.createStarfieldTexture();
        return;
      default:
        return;
    }
  }

  private createShipTexture(): void {
    const graphics = this.add.graphics({ x: 0, y: 0 });
    graphics.lineStyle(6, 0x09172c, 1);
    graphics.fillStyle(0x76f8ff, 1);
    graphics.beginPath();
    graphics.moveTo(12, 64);
    graphics.lineTo(40, 38);
    graphics.lineTo(86, 26);
    graphics.lineTo(116, 42);
    graphics.lineTo(124, 64);
    graphics.lineTo(116, 86);
    graphics.lineTo(86, 102);
    graphics.lineTo(40, 90);
    graphics.closePath();
    graphics.fillPath();
    graphics.strokePath();

    graphics.lineStyle(5, 0x3f1234, 1);
    graphics.fillStyle(0xff89df, 1);
    graphics.beginPath();
    graphics.moveTo(34, 54);
    graphics.lineTo(66, 14);
    graphics.lineTo(94, 20);
    graphics.lineTo(72, 58);
    graphics.closePath();
    graphics.fillPath();
    graphics.strokePath();

    graphics.beginPath();
    graphics.moveTo(34, 74);
    graphics.lineTo(66, 114);
    graphics.lineTo(94, 108);
    graphics.lineTo(72, 70);
    graphics.closePath();
    graphics.fillPath();
    graphics.strokePath();

    graphics.lineStyle(4, 0x13325c, 1);
    graphics.fillStyle(0x1d4678, 1);
    graphics.fillEllipse(84, 64, 32, 26);
    graphics.strokeEllipse(84, 64, 32, 26);
    graphics.fillStyle(0x9cf9ff, 0.85);
    graphics.fillEllipse(90, 61, 17, 12);

    graphics.fillStyle(0x122647, 1);
    graphics.fillCircle(24, 64, 10);
    graphics.fillStyle(0xffd877, 0.95);
    graphics.fillCircle(22, 64, 8);
    graphics.fillStyle(0xff708f, 0.85);
    graphics.fillCircle(16, 64, 4);

    graphics.lineStyle(3, 0x1b3b64, 1);
    graphics.beginPath();
    graphics.moveTo(56, 64);
    graphics.lineTo(102, 64);
    graphics.strokePath();

    graphics.generateTexture("ship", 128, 128);
    graphics.destroy();
  }

  private createBulletTexture(): void {
    const graphics = this.add.graphics({ x: 0, y: 0 });
    graphics.lineStyle(2, 0x01343d, 1);
    graphics.fillStyle(0xfff785, 1);
    graphics.fillCircle(8, 8, 6);
    graphics.strokeCircle(8, 8, 6);
    graphics.generateTexture("bullet", 16, 16);
    graphics.destroy();
  }

  private createAsteroidTexture(
    key: "asteroidLarge" | "asteroidMedium" | "asteroidSmall",
    radius: number,
    fillColor: number,
    strokeColor: number,
    jitter: number,
  ): void {
    const size = radius * 2 + 10;
    const center = size / 2;
    const points: Phaser.Math.Vector2[] = [];
    const sides = 13;

    for (let index = 0; index < sides; index += 1) {
      const angle = (Math.PI * 2 * index) / sides;
      const variance = 1 - jitter + (((index * 71) % 100) / 100) * jitter * 2;
      points.push(
        new Phaser.Math.Vector2(
          center + Math.cos(angle) * radius * variance,
          center + Math.sin(angle) * radius * variance,
        ),
      );
    }

    const graphics = this.add.graphics({ x: 0, y: 0 });
    graphics.lineStyle(6, strokeColor, 1);
    graphics.fillStyle(fillColor, 1);
    graphics.beginPath();
    graphics.moveTo(points[0].x, points[0].y);
    points.slice(1).forEach((point) => graphics.lineTo(point.x, point.y));
    graphics.closePath();
    graphics.fillPath();
    graphics.strokePath();

    graphics.fillStyle(0xd7f5ff, 0.25);
    graphics.fillCircle(center - radius * 0.25, center - radius * 0.2, radius * 0.3);
    graphics.generateTexture(key, size, size);
    graphics.destroy();
  }

  private createPanelTexture(): void {
    const width = 512;
    const height = 300;
    const graphics = this.add.graphics({ x: 0, y: 0 });

    graphics.lineStyle(6, 0x56f1ff, 0.95);
    graphics.fillStyle(0x11213f, 0.72);
    graphics.fillRoundedRect(0, 0, width, height, 28);
    graphics.strokeRoundedRect(0, 0, width, height, 28);

    graphics.lineStyle(2, 0xffffff, 0.35);
    graphics.strokeRoundedRect(10, 10, width - 20, height - 20, 20);

    graphics.generateTexture("panel", width, height);
    graphics.destroy();
  }

  private createButtonTexture(): void {
    const width = 300;
    const height = 74;
    const graphics = this.add.graphics({ x: 0, y: 0 });

    graphics.lineStyle(5, 0xfff26b, 1);
    graphics.fillStyle(0x1f2f56, 0.9);
    graphics.fillRoundedRect(0, 0, width, height, 20);
    graphics.strokeRoundedRect(0, 0, width, height, 20);

    graphics.fillStyle(0x70f3ff, 0.2);
    graphics.fillRoundedRect(8, 8, width - 16, 24, 12);

    graphics.generateTexture("button", width, height);
    graphics.destroy();
  }

  private createParticleTexture(): void {
    const graphics = this.add.graphics({ x: 0, y: 0 });
    graphics.fillStyle(0xffffff, 1);
    graphics.fillCircle(6, 6, 5);
    graphics.generateTexture("particle", 12, 12);
    graphics.destroy();
  }

  private createStarfieldTexture(): void {
    const width = 512;
    const height = 512;
    const graphics = this.add.graphics({ x: 0, y: 0 });

    graphics.fillStyle(0x060a17, 1);
    graphics.fillRect(0, 0, width, height);

    for (let index = 0; index < 260; index += 1) {
      const x = (index * 67) % width;
      const y = (index * 131) % height;
      const brightness = 0.35 + ((index * 17) % 65) / 100;
      const size = index % 8 === 0 ? 3 : 2;
      graphics.fillStyle(0xffffff, brightness);
      graphics.fillCircle(x, y, size);
    }

    graphics.generateTexture("bgStars", width, height);
    graphics.destroy();
  }
}
