import * as Phaser from "phaser";
import {
  GAME_HEIGHT,
  GAME_SCENE_KEY,
  GAME_WIDTH,
  DEFAULT_SETTINGS,
  type GameSettings,
} from "@/games/space-shooter/phaser/config";
import {
  ASTEROID_TEXTURE_BY_SIZE,
} from "@/games/space-shooter/phaser/assets/manifest";
import { Asteroid, type AsteroidSize } from "@/games/space-shooter/phaser/objects/Asteroid";
import { Bullet } from "@/games/space-shooter/phaser/objects/Bullet";
import { Ship } from "@/games/space-shooter/phaser/objects/Ship";
import {
  EVENT_GAME_OVER,
  EVENT_HUD_UPDATE,
  EVENT_QUIT_TO_MENU,
  EVENT_RUN_STARTED,
  EVENT_SETTINGS_UPDATED,
  EVENT_START_RUN,
  gameEvents,
  type StartRunPayload,
} from "@/games/space-shooter/phaser/systems/events";
import {
  getDailyBest,
  getHighScore,
  setDailyBest,
  setHighScore,
} from "@/games/space-shooter/phaser/systems/storage";
import {
  createDailyRng,
  createRunRng,
  getTodayKey,
  type RandomFn,
} from "@/games/space-shooter/phaser/systems/rng";
import { GameAudioSystem } from "@/games/space-shooter/phaser/systems/audio";

interface FxParticle {
  sprite: Phaser.GameObjects.Image;
  velocity: Phaser.Math.Vector2;
  lifeSeconds: number;
}

const ASTEROID_DAMAGE: Record<AsteroidSize, number> = {
  L: 40,
  M: 24,
  S: 14,
};

const ASTEROID_SCORE: Record<AsteroidSize, number> = {
  L: 25,
  M: 65,
  S: 120,
};

const NEXT_SIZE: Record<AsteroidSize, AsteroidSize | null> = {
  L: "M",
  M: "S",
  S: null,
};

const PARTICLE_MULTIPLIER_BY_QUALITY = {
  low: 0,
  medium: 0.65,
  high: 1,
} as const;

export class GameScene extends Phaser.Scene {
  private ship!: Ship;

  private audioSystem!: GameAudioSystem;

  private starfield!: Phaser.GameObjects.TileSprite;

  private bullets: Bullet[] = [];

  private asteroids: Asteroid[] = [];

  private fxParticles: FxParticle[] = [];

  private settings: GameSettings = { ...DEFAULT_SETTINGS };

  private random: RandomFn = createRunRng("boot");

  private dailyChallenge = false;

  private dailyDateKey = getTodayKey();

  private keyW!: Phaser.Input.Keyboard.Key;

  private keyA!: Phaser.Input.Keyboard.Key;

  private keyD!: Phaser.Input.Keyboard.Key;

  private keyShoot!: Phaser.Input.Keyboard.Key;

  private keyBoost!: Phaser.Input.Keyboard.Key;

  private cursorKeys!: Phaser.Types.Input.Keyboard.CursorKeys;

  private score = 0;

  private combo = 1;

  private comboTimerSeconds = 0;

  private highScore = 0;

  private dailyBest = 0;

  private spawnTimerSeconds = 0.7;

  private fireCooldownSeconds = 0;

  private boostCooldownSeconds = 0;

  private runElapsedSeconds = 0;

  private runActive = false;

  private gameOver = false;

  public constructor() {
    super(GAME_SCENE_KEY);
  }

  public create(): void {
    this.starfield = this.add
      .tileSprite(0, 0, GAME_WIDTH, GAME_HEIGHT, "bgStars")
      .setOrigin(0)
      .setDepth(0);

    this.ship = new Ship({
      scene: this,
      x: GAME_WIDTH * 0.5,
      y: GAME_HEIGHT * 0.5,
      texture: "ship",
    });

    this.audioSystem = new GameAudioSystem(this.settings);

    if (!this.input.keyboard) {
      throw new Error("Keyboard input is unavailable.");
    }

    this.keyW = this.input.keyboard.addKey(Phaser.Input.Keyboard.KeyCodes.W);
    this.keyA = this.input.keyboard.addKey(Phaser.Input.Keyboard.KeyCodes.A);
    this.keyD = this.input.keyboard.addKey(Phaser.Input.Keyboard.KeyCodes.D);
    this.keyShoot = this.input.keyboard.addKey(Phaser.Input.Keyboard.KeyCodes.SPACE);
    this.keyBoost = this.input.keyboard.addKey(Phaser.Input.Keyboard.KeyCodes.SHIFT);
    this.cursorKeys = this.input.keyboard.createCursorKeys();

    this.highScore = getHighScore();
    this.dailyDateKey = getTodayKey();
    this.dailyBest = getDailyBest(this.dailyDateKey);

    gameEvents.on(EVENT_START_RUN, this.startRun, this);
    gameEvents.on(EVENT_SETTINGS_UPDATED, this.applySettings, this);
    gameEvents.on(EVENT_QUIT_TO_MENU, this.quitToMenu, this);

    this.events.once(Phaser.Scenes.Events.SHUTDOWN, this.handleShutdown, this);

    this.emitHud();
  }

  public update(_time: number, deltaMs: number): void {
    const deltaSeconds = Math.min(deltaMs / 1000, 1 / 25);

    this.starfield.tilePositionX += 12 * deltaSeconds;
    this.starfield.tilePositionY += 6 * deltaSeconds;

    this.ship.update(deltaSeconds, GAME_WIDTH, GAME_HEIGHT);
    this.updateFxParticles(deltaSeconds);

    if (!this.runActive || this.gameOver) {
      this.emitHud();
      return;
    }

    this.runElapsedSeconds += deltaSeconds;
    this.spawnTimerSeconds -= deltaSeconds;
    this.fireCooldownSeconds = Math.max(0, this.fireCooldownSeconds - deltaSeconds);
    this.boostCooldownSeconds = Math.max(0, this.boostCooldownSeconds - deltaSeconds);

    if (this.comboTimerSeconds > 0) {
      this.comboTimerSeconds = Math.max(0, this.comboTimerSeconds - deltaSeconds);
      if (this.comboTimerSeconds <= 0) {
        this.combo = 1;
      }
    }

    this.handlePlayerInput(deltaSeconds);
    this.updateBullets(deltaSeconds);
    this.updateAsteroids(deltaSeconds);
    this.handleBulletAsteroidCollisions();
    this.handleShipAsteroidCollisions();

    if (this.spawnTimerSeconds <= 0) {
      this.spawnAsteroid("L");
      const challengeScale = Math.min(1.1, this.runElapsedSeconds / 95);
      const randomPart = this.random() * 0.36;
      this.spawnTimerSeconds = Math.max(0.48, 1.48 - challengeScale + randomPart);
    }

    this.emitHud();
  }

  private handlePlayerInput(deltaSeconds: number): void {
    const turnLeft = this.keyA.isDown || !!this.cursorKeys.left?.isDown;
    const turnRight = this.keyD.isDown || !!this.cursorKeys.right?.isDown;
    const thrust = this.keyW.isDown || !!this.cursorKeys.up?.isDown;

    if (this.settings.mouseAim) {
      const pointer = this.input.activePointer;
      const desired = Phaser.Math.Angle.Between(
        this.ship.sprite.x,
        this.ship.sprite.y,
        pointer.worldX,
        pointer.worldY,
      );
      this.ship.sprite.rotation = Phaser.Math.Angle.RotateTo(
        this.ship.sprite.rotation,
        desired,
        4 * deltaSeconds,
      );
    } else {
      let rotationDirection = 0;
      if (turnLeft) {
        rotationDirection -= 1;
      }
      if (turnRight) {
        rotationDirection += 1;
      }
      this.ship.rotate(rotationDirection, deltaSeconds);
    }

    if (thrust) {
      this.ship.applyThrust(1, deltaSeconds);
    }

    if (Phaser.Input.Keyboard.JustDown(this.keyBoost) && this.boostCooldownSeconds <= 0) {
      this.ship.applyBoost();
      this.boostCooldownSeconds = 2.6;
      const tail = this.ship.getTailPosition(2);
      this.spawnImpactFx(tail.x, tail.y, 0xfff17a, 0.8, 7);
      this.audioSystem.playBoost();
    }

    if (this.keyShoot.isDown && this.fireCooldownSeconds <= 0) {
      this.fireBullet();
      this.fireCooldownSeconds = 0.14;
    }
  }

  private fireBullet(): void {
    const spawnPosition = this.ship.getNosePosition(6);

    const bullet = new Bullet({
      scene: this,
      x: spawnPosition.x,
      y: spawnPosition.y,
      rotation: this.ship.sprite.rotation,
      inheritedVelocity: this.ship.velocity,
      texture: "bullet",
    });

    this.bullets.push(bullet);
    this.spawnImpactFx(spawnPosition.x, spawnPosition.y, 0xffe58a, 0.35, 3);
    this.audioSystem.playShoot();
  }

  private updateBullets(deltaSeconds: number): void {
    for (let index = this.bullets.length - 1; index >= 0; index -= 1) {
      const bullet = this.bullets[index];
      bullet.update(deltaSeconds);
      if (bullet.getExpired(GAME_WIDTH, GAME_HEIGHT)) {
        bullet.destroy();
        this.bullets.splice(index, 1);
      }
    }
  }

  private updateAsteroids(deltaSeconds: number): void {
    this.asteroids.forEach((asteroid) => asteroid.update(deltaSeconds, GAME_WIDTH, GAME_HEIGHT));
  }

  private handleBulletAsteroidCollisions(): void {
    for (let bulletIndex = this.bullets.length - 1; bulletIndex >= 0; bulletIndex -= 1) {
      const bullet = this.bullets[bulletIndex];
      let collided = false;

      for (let asteroidIndex = this.asteroids.length - 1; asteroidIndex >= 0; asteroidIndex -= 1) {
        const asteroid = this.asteroids[asteroidIndex];
        if (!this.isColliding(bullet.sprite, bullet.radius, asteroid.sprite, asteroid.radius)) {
          continue;
        }

        collided = true;
        this.removeBulletAt(bulletIndex);
        this.breakAsteroidAt(asteroidIndex, true);
        break;
      }

      if (collided) {
        continue;
      }
    }
  }

  private handleShipAsteroidCollisions(): void {
    for (let asteroidIndex = this.asteroids.length - 1; asteroidIndex >= 0; asteroidIndex -= 1) {
      const asteroid = this.asteroids[asteroidIndex];
      if (
        !this.isColliding(
          this.ship.sprite,
          this.ship.collisionRadius,
          asteroid.sprite,
          asteroid.radius,
        )
      ) {
        continue;
      }

      const damage = ASTEROID_DAMAGE[asteroid.size];
      const dealtToHealth = this.ship.takeDamage(damage);

      const pushDirection = new Phaser.Math.Vector2(
        this.ship.sprite.x - asteroid.sprite.x,
        this.ship.sprite.y - asteroid.sprite.y,
      )
        .normalize()
        .scale(140);
      this.ship.velocity.add(pushDirection);

      this.spawnImpactFx(asteroid.sprite.x, asteroid.sprite.y, 0xff7a9b, 1, 12);
      this.audioSystem.playShipHit();
      this.removeAsteroidAt(asteroidIndex);

      if (this.settings.screenshake) {
        this.cameras.main.shake(120, 0.004);
      }

      if (dealtToHealth > 0 && this.ship.isDestroyed()) {
        this.endRun();
        return;
      }
    }
  }

  private breakAsteroidAt(index: number, wasShot: boolean): void {
    const asteroid = this.asteroids[index];
    const asteroidX = asteroid.sprite.x;
    const asteroidY = asteroid.sprite.y;
    const asteroidVelocity = asteroid.velocity.clone();
    this.removeAsteroidAt(index);

    const points = ASTEROID_SCORE[asteroid.size];
    if (wasShot) {
      if (this.comboTimerSeconds > 0) {
        this.combo = Math.min(9, this.combo + 1);
      } else {
        this.combo = 1;
      }

      this.comboTimerSeconds = 1.8;
      this.score += points * this.combo;
      if (this.score > this.highScore) {
        this.highScore = this.score;
      }
    }

    this.spawnImpactFx(asteroidX, asteroidY, 0x8be3ff, 1.2, 11);
    this.audioSystem.playAsteroidBreak(asteroid.size);

    if (this.settings.screenshake) {
      const shakePower = asteroid.size === "L" ? 0.0024 : asteroid.size === "M" ? 0.0018 : 0.0012;
      this.cameras.main.shake(75, shakePower);
    }

    const nextSize = NEXT_SIZE[asteroid.size];
    if (!nextSize) {
      return;
    }

    for (let childIndex = 0; childIndex < 2; childIndex += 1) {
      const baseAngle = Math.atan2(asteroidVelocity.y, asteroidVelocity.x);
      const spread = this.randomRange(0.42, 0.9) * (childIndex === 0 ? 1 : -1);
      const nextDirection = new Phaser.Math.Vector2(
        Math.cos(baseAngle + spread),
        Math.sin(baseAngle + spread),
      );
      const [minSpeed, maxSpeed] = Asteroid.speedRange(nextSize);
      const speed = Phaser.Math.Linear(minSpeed, maxSpeed, this.random());
      const child = new Asteroid({
        scene: this,
        x: asteroidX + nextDirection.x * 12,
        y: asteroidY + nextDirection.y * 12,
        size: nextSize,
        texture: ASTEROID_TEXTURE_BY_SIZE[nextSize],
        direction: nextDirection,
        speedScalar: speed,
        spinVelocity: this.randomRange(-1.7, 1.7),
      });
      this.asteroids.push(child);
    }
  }

  private spawnAsteroid(size: AsteroidSize): void {
    const padding = 40;
    const edge = Math.floor(this.random() * 4);

    let x = GAME_WIDTH * 0.5;
    let y = GAME_HEIGHT * 0.5;

    if (edge === 0) {
      x = -padding;
      y = this.random() * GAME_HEIGHT;
    } else if (edge === 1) {
      x = GAME_WIDTH + padding;
      y = this.random() * GAME_HEIGHT;
    } else if (edge === 2) {
      x = this.random() * GAME_WIDTH;
      y = -padding;
    } else {
      x = this.random() * GAME_WIDTH;
      y = GAME_HEIGHT + padding;
    }

    const centerBias = new Phaser.Math.Vector2(
      GAME_WIDTH * 0.5 + this.randomRange(-260, 260),
      GAME_HEIGHT * 0.5 + this.randomRange(-170, 170),
    );

    let direction = centerBias.subtract(new Phaser.Math.Vector2(x, y));
    if (direction.lengthSq() < 0.001) {
      direction = new Phaser.Math.Vector2(1, 0);
    }

    const [minSpeed, maxSpeed] = Asteroid.speedRange(size);
    const challengeScale = 1 + Math.min(0.45, this.runElapsedSeconds / 150);
    const speed = Phaser.Math.Linear(minSpeed, maxSpeed, this.random()) * challengeScale;

    const asteroid = new Asteroid({
      scene: this,
      x,
      y,
      size,
      texture: ASTEROID_TEXTURE_BY_SIZE[size],
      direction,
      speedScalar: speed,
      spinVelocity: this.randomRange(-1.2, 1.2),
    });

    this.asteroids.push(asteroid);
  }

  private startRun(payload: StartRunPayload): void {
    this.settings = { ...payload.settings };
    this.dailyChallenge = payload.dailyChallenge;
    this.dailyDateKey = payload.dailyDateKey;
    this.highScore = getHighScore();
    this.dailyBest = getDailyBest(this.dailyDateKey);

    this.random = payload.dailyChallenge
      ? createDailyRng(payload.dailyDateKey)
      : createRunRng(`${Date.now()}`);

    this.runActive = true;
    this.gameOver = false;
    this.runElapsedSeconds = 0;
    this.score = 0;
    this.combo = 1;
    this.comboTimerSeconds = 0;
    this.fireCooldownSeconds = 0;
    this.boostCooldownSeconds = 0;
    this.spawnTimerSeconds = 0.8;

    this.clearBullets();
    this.clearAsteroids();
    this.clearFxParticles();

    this.ship.reset(new Phaser.Math.Vector2(GAME_WIDTH * 0.5, GAME_HEIGHT * 0.5));
    this.audioSystem.applySettings(this.settings);
    this.audioSystem.setRunActive(true);
    void this.audioSystem.unlock();

    for (let index = 0; index < 3; index += 1) {
      this.spawnAsteroid("L");
    }

    gameEvents.emit(EVENT_RUN_STARTED);
    this.emitHud();
  }

  private applySettings(settings: GameSettings): void {
    this.settings = { ...settings };
    this.audioSystem.applySettings(this.settings);
  }

  private quitToMenu(): void {
    this.runActive = false;
    this.gameOver = false;
    this.score = 0;
    this.combo = 1;
    this.comboTimerSeconds = 0;

    this.clearBullets();
    this.clearAsteroids();
    this.clearFxParticles();
    this.audioSystem.setRunActive(false);

    this.ship.reset(new Phaser.Math.Vector2(GAME_WIDTH * 0.5, GAME_HEIGHT * 0.5));
    this.emitHud();
  }

  private endRun(): void {
    this.runActive = false;
    this.gameOver = true;
    this.audioSystem.playGameOver();
    this.audioSystem.setRunActive(false);
    this.highScore = setHighScore(this.score);
    this.dailyBest = setDailyBest(this.dailyDateKey, this.score);

    gameEvents.emit(EVENT_GAME_OVER, {
      finalScore: this.score,
      highScore: this.highScore,
      dailyBest: this.dailyBest,
      dailyDateKey: this.dailyDateKey,
      dailyChallenge: this.dailyChallenge,
    });

    this.emitHud();
  }

  private emitHud(): void {
    gameEvents.emit(EVENT_HUD_UPDATE, {
      score: this.score,
      combo: this.combo,
      health: Math.round(this.ship.health),
      shield: Math.round(this.ship.shield),
      highScore: this.highScore,
      dailyBest: this.dailyBest,
      boostCooldownLeft: this.boostCooldownSeconds,
      dailyChallenge: this.dailyChallenge,
      dailyDateKey: this.dailyDateKey,
    });
  }

  private removeBulletAt(index: number): void {
    this.bullets[index].destroy();
    this.bullets.splice(index, 1);
  }

  private removeAsteroidAt(index: number): void {
    this.asteroids[index].destroy();
    this.asteroids.splice(index, 1);
  }

  private clearBullets(): void {
    this.bullets.forEach((bullet) => bullet.destroy());
    this.bullets = [];
  }

  private clearAsteroids(): void {
    this.asteroids.forEach((asteroid) => asteroid.destroy());
    this.asteroids = [];
  }

  private clearFxParticles(): void {
    this.fxParticles.forEach((particle) => particle.sprite.destroy());
    this.fxParticles = [];
  }

  private isColliding(
    first: Phaser.GameObjects.Image,
    firstRadius: number,
    second: Phaser.GameObjects.Image,
    secondRadius: number,
  ): boolean {
    const dx = first.x - second.x;
    const dy = first.y - second.y;
    const radii = firstRadius + secondRadius;
    return dx * dx + dy * dy <= radii * radii;
  }

  private spawnImpactFx(
    x: number,
    y: number,
    tint: number,
    speedScalar: number,
    amount: number,
  ): void {
    const spawnCount = Math.floor(
      amount * PARTICLE_MULTIPLIER_BY_QUALITY[this.settings.particlesQuality],
    );
    if (spawnCount <= 0) {
      return;
    }

    for (let index = 0; index < spawnCount; index += 1) {
      const angle = (Math.PI * 2 * index) / spawnCount + this.random() * 0.6;
      const velocity = new Phaser.Math.Vector2(
        Math.cos(angle),
        Math.sin(angle),
      ).scale((60 + this.random() * 180) * speedScalar);

      const sprite = this.add
        .image(x, y, "particle")
        .setDepth(8)
        .setTint(tint)
        .setAlpha(0.9)
        .setScale(this.randomRange(0.45, 1.1));

      this.fxParticles.push({
        sprite,
        velocity,
        lifeSeconds: this.randomRange(0.35, 0.75),
      });
    }
  }

  private randomRange(min: number, max: number): number {
    return min + (max - min) * this.random();
  }

  private updateFxParticles(deltaSeconds: number): void {
    for (let index = this.fxParticles.length - 1; index >= 0; index -= 1) {
      const particle = this.fxParticles[index];
      particle.lifeSeconds -= deltaSeconds;
      particle.sprite.x += particle.velocity.x * deltaSeconds;
      particle.sprite.y += particle.velocity.y * deltaSeconds;
      particle.sprite.alpha = Math.max(0, particle.lifeSeconds * 1.2);

      if (particle.lifeSeconds <= 0) {
        particle.sprite.destroy();
        this.fxParticles.splice(index, 1);
      }
    }
  }

  private handleShutdown(): void {
    gameEvents.off(EVENT_START_RUN, this.startRun, this);
    gameEvents.off(EVENT_SETTINGS_UPDATED, this.applySettings, this);
    gameEvents.off(EVENT_QUIT_TO_MENU, this.quitToMenu, this);

    this.clearBullets();
    this.clearAsteroids();
    this.clearFxParticles();
    this.audioSystem.setRunActive(false);
    this.audioSystem.destroy();
    this.ship.destroy();
  }
}
