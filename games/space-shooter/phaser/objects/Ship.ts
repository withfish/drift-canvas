import * as Phaser from "phaser";

const ROTATION_SPEED_RAD = Phaser.Math.DEG_TO_RAD * 230;
const THRUST_ACCELERATION = 520;
const BOOST_IMPULSE = 380;
const MAX_SPEED = 560;
const DAMPING_PER_60FPS_FRAME = 0.992;

export class Ship {
  public readonly sprite: Phaser.GameObjects.Image;

  public readonly velocity = new Phaser.Math.Vector2();

  public readonly collisionRadius = 26;

  public readonly noseOffset = 30;

  public readonly maxHealth = 100;

  public readonly maxShield = 100;

  public health = this.maxHealth;

  public shield = this.maxShield;

  private invulnerableSeconds = 0;

  private shieldRegenDelaySeconds = 0;

  public constructor(params: {
    scene: Phaser.Scene;
    x: number;
    y: number;
    texture: string;
  }) {
    this.sprite = params.scene.add
      .image(params.x, params.y, params.texture)
      .setDepth(10)
      .setDisplaySize(62, 62)
      .setRotation(0);
  }

  public reset(position: Phaser.Math.Vector2): void {
    this.sprite.setPosition(position.x, position.y);
    this.sprite.setRotation(0);
    this.velocity.set(0, 0);
    this.health = this.maxHealth;
    this.shield = this.maxShield;
    this.invulnerableSeconds = 0;
    this.shieldRegenDelaySeconds = 0;
    this.sprite.setAlpha(1);
  }

  public rotate(direction: number, deltaSeconds: number): void {
    this.sprite.rotation += direction * ROTATION_SPEED_RAD * deltaSeconds;
  }

  public applyThrust(power: number, deltaSeconds: number): void {
    const forward = this.getForwardVector();
    this.velocity.add(forward.scale(THRUST_ACCELERATION * power * deltaSeconds));

    if (this.velocity.lengthSq() > MAX_SPEED * MAX_SPEED) {
      this.velocity.normalize().scale(MAX_SPEED);
    }
  }

  public applyBoost(): void {
    const forward = this.getForwardVector();
    this.velocity.add(forward.scale(BOOST_IMPULSE));
    if (this.velocity.lengthSq() > MAX_SPEED * MAX_SPEED) {
      this.velocity.normalize().scale(MAX_SPEED);
    }
  }

  public update(deltaSeconds: number, width: number, height: number): void {
    const frameScale = deltaSeconds * 60;
    this.velocity.scale(DAMPING_PER_60FPS_FRAME ** frameScale);

    this.sprite.x += this.velocity.x * deltaSeconds;
    this.sprite.y += this.velocity.y * deltaSeconds;

    if (this.sprite.x < -this.collisionRadius) {
      this.sprite.x = width + this.collisionRadius;
    } else if (this.sprite.x > width + this.collisionRadius) {
      this.sprite.x = -this.collisionRadius;
    }

    if (this.sprite.y < -this.collisionRadius) {
      this.sprite.y = height + this.collisionRadius;
    } else if (this.sprite.y > height + this.collisionRadius) {
      this.sprite.y = -this.collisionRadius;
    }

    this.invulnerableSeconds = Math.max(0, this.invulnerableSeconds - deltaSeconds);
    this.shieldRegenDelaySeconds = Math.max(
      0,
      this.shieldRegenDelaySeconds - deltaSeconds,
    );

    if (this.shieldRegenDelaySeconds <= 0) {
      this.shield = Math.min(this.maxShield, this.shield + 10 * deltaSeconds);
    }

    if (this.invulnerableSeconds > 0) {
      const flicker = 0.4 + Math.abs(Math.sin(performance.now() * 0.02)) * 0.6;
      this.sprite.setAlpha(flicker);
    } else {
      this.sprite.setAlpha(1);
    }
  }

  public getForwardVector(): Phaser.Math.Vector2 {
    return new Phaser.Math.Vector2(
      Math.cos(this.sprite.rotation),
      Math.sin(this.sprite.rotation),
    );
  }

  public getNosePosition(extraOffset = 0): Phaser.Math.Vector2 {
    const forward = this.getForwardVector();
    const distance = this.noseOffset + extraOffset;
    return new Phaser.Math.Vector2(
      this.sprite.x + forward.x * distance,
      this.sprite.y + forward.y * distance,
    );
  }

  public getTailPosition(extraOffset = 0): Phaser.Math.Vector2 {
    const forward = this.getForwardVector();
    const distance = this.noseOffset - 10 + extraOffset;
    return new Phaser.Math.Vector2(
      this.sprite.x - forward.x * distance,
      this.sprite.y - forward.y * distance,
    );
  }

  public takeDamage(amount: number): number {
    if (this.invulnerableSeconds > 0) {
      return 0;
    }

    this.shieldRegenDelaySeconds = 1.4;
    this.invulnerableSeconds = 0.55;

    const absorbed = Math.min(this.shield, amount);
    this.shield -= absorbed;
    const remaining = amount - absorbed;

    if (remaining > 0) {
      this.health = Math.max(0, this.health - remaining);
    }

    return remaining;
  }

  public isDestroyed(): boolean {
    return this.health <= 0;
  }

  public destroy(): void {
    this.sprite.destroy();
  }
}
