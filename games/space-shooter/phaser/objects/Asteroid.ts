import * as Phaser from "phaser";

export type AsteroidSize = "L" | "M" | "S";

const RADIUS_BY_SIZE: Record<AsteroidSize, number> = {
  L: 52,
  M: 32,
  S: 20,
};

const SPEED_RANGE_BY_SIZE: Record<AsteroidSize, [number, number]> = {
  L: [40, 95],
  M: [90, 150],
  S: [130, 210],
};

export class Asteroid {
  public readonly sprite: Phaser.GameObjects.Image;

  public readonly velocity: Phaser.Math.Vector2;

  public readonly size: AsteroidSize;

  public readonly radius: number;

  private spinVelocity: number;

  public constructor(params: {
    scene: Phaser.Scene;
    x: number;
    y: number;
    size: AsteroidSize;
    texture: string;
    direction: Phaser.Math.Vector2;
    speedScalar: number;
    spinVelocity: number;
  }) {
    this.size = params.size;
    this.radius = RADIUS_BY_SIZE[params.size];
    this.spinVelocity = params.spinVelocity;

    this.sprite = params.scene.add
      .image(params.x, params.y, params.texture)
      .setDisplaySize(this.radius * 2, this.radius * 2)
      .setDepth(5);

    this.velocity = params.direction
      .clone()
      .normalize()
      .scale(params.speedScalar);
  }

  public static speedRange(size: AsteroidSize): [number, number] {
    return SPEED_RANGE_BY_SIZE[size];
  }

  public update(deltaSeconds: number, width: number, height: number): void {
    this.sprite.x += this.velocity.x * deltaSeconds;
    this.sprite.y += this.velocity.y * deltaSeconds;
    this.sprite.rotation += this.spinVelocity * deltaSeconds;

    if (this.sprite.x < -this.radius) {
      this.sprite.x = width + this.radius;
    } else if (this.sprite.x > width + this.radius) {
      this.sprite.x = -this.radius;
    }

    if (this.sprite.y < -this.radius) {
      this.sprite.y = height + this.radius;
    } else if (this.sprite.y > height + this.radius) {
      this.sprite.y = -this.radius;
    }
  }

  public destroy(): void {
    this.sprite.destroy();
  }
}
