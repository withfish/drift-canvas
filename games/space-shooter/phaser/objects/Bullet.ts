import * as Phaser from "phaser";

const BULLET_SPEED = 800;
const BULLET_LIFETIME_SECONDS = 1.2;

export class Bullet {
  public readonly sprite: Phaser.GameObjects.Image;

  public readonly velocity: Phaser.Math.Vector2;

  public readonly radius = 7;

  private lifeSeconds = BULLET_LIFETIME_SECONDS;

  public constructor(params: {
    scene: Phaser.Scene;
    x: number;
    y: number;
    rotation: number;
    inheritedVelocity: Phaser.Math.Vector2;
    texture: string;
  }) {
    this.sprite = params.scene.add
      .image(params.x, params.y, params.texture)
      .setDisplaySize(14, 14)
      .setDepth(6)
      .setRotation(params.rotation);

    this.velocity = new Phaser.Math.Vector2(
      Math.cos(params.rotation),
      Math.sin(params.rotation),
    )
      .scale(BULLET_SPEED)
      .add(params.inheritedVelocity.clone().scale(0.4));
  }

  public update(deltaSeconds: number): void {
    this.lifeSeconds -= deltaSeconds;
    this.sprite.x += this.velocity.x * deltaSeconds;
    this.sprite.y += this.velocity.y * deltaSeconds;
  }

  public getExpired(width: number, height: number): boolean {
    if (this.lifeSeconds <= 0) {
      return true;
    }

    return (
      this.sprite.x < -60 ||
      this.sprite.y < -60 ||
      this.sprite.x > width + 60 ||
      this.sprite.y > height + 60
    );
  }

  public destroy(): void {
    this.sprite.destroy();
  }
}
