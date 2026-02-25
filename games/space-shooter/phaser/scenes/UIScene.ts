import * as Phaser from "phaser";
import {
  CONTROL_HINTS,
  GAME_SCENE_KEY,
  GAME_HEIGHT,
  GAME_WIDTH,
  UI_SCENE_KEY,
  type GameSettings,
  type ParticleQuality,
} from "@/games/space-shooter/phaser/config";
import {
  EVENT_GAME_OVER,
  EVENT_HUD_UPDATE,
  EVENT_QUIT_TO_MENU,
  EVENT_RUN_STARTED,
  EVENT_SETTINGS_UPDATED,
  EVENT_START_RUN,
  gameEvents,
  type GameOverPayload,
  type HudState,
} from "@/games/space-shooter/phaser/systems/events";
import { getTodayKey } from "@/games/space-shooter/phaser/systems/rng";
import { loadSettings, saveSettings } from "@/games/space-shooter/phaser/systems/storage";

const PARTICLE_QUALITY_ORDER: ParticleQuality[] = ["low", "medium", "high"];

type OverlayMode = "start" | "pause" | "settings" | "gameover" | "none";
type SettingsReturnTarget = "start" | "pause";
type SettingsAction =
  | "soundEnabled"
  | "musicEnabled"
  | "soundVolume"
  | "musicVolume"
  | "screenshake"
  | "particlesQuality"
  | "mouseAim"
  | "dailyChallenge"
  | "back";

interface SettingsRow {
  label: string;
  action: SettingsAction;
}

const SETTINGS_ROWS: SettingsRow[] = [
  { label: "Sound", action: "soundEnabled" },
  { label: "Music", action: "musicEnabled" },
  { label: "SFX Volume", action: "soundVolume" },
  { label: "Music Volume", action: "musicVolume" },
  { label: "Screen Shake", action: "screenshake" },
  { label: "Particles", action: "particlesQuality" },
  { label: "Mouse Aim", action: "mouseAim" },
  { label: "Daily Challenge", action: "dailyChallenge" },
  { label: "Back", action: "back" },
];

export class UIScene extends Phaser.Scene {
  private hudScoreText!: Phaser.GameObjects.Text;

  private hudStatusText!: Phaser.GameObjects.Text;

  private hudHealthText!: Phaser.GameObjects.Text;

  private hudBestText!: Phaser.GameObjects.Text;

  private hintText!: Phaser.GameObjects.Text;

  private startOverlay!: Phaser.GameObjects.Container;

  private pauseOverlay!: Phaser.GameObjects.Container;

  private settingsOverlay!: Phaser.GameObjects.Container;

  private gameOverOverlay!: Phaser.GameObjects.Container;

  private startDailyText!: Phaser.GameObjects.Text;

  private gameOverSummaryText!: Phaser.GameObjects.Text;

  private settingsRows: Phaser.GameObjects.Text[] = [];

  private settingsSelection = 0;

  private settingsReturnTarget: SettingsReturnTarget = "start";

  private overlayMode: OverlayMode = "start";

  private runStarted = false;

  private runPaused = false;

  private settings: GameSettings = loadSettings();

  private hudState: HudState = {
    score: 0,
    combo: 1,
    health: 100,
    shield: 100,
    highScore: 0,
    dailyBest: 0,
    boostCooldownLeft: 0,
    dailyChallenge: false,
    dailyDateKey: getTodayKey(),
  };

  private keyEsc!: Phaser.Input.Keyboard.Key;

  private keyEnter!: Phaser.Input.Keyboard.Key;

  private keySpace!: Phaser.Input.Keyboard.Key;

  private keyS!: Phaser.Input.Keyboard.Key;

  private keyT!: Phaser.Input.Keyboard.Key;

  private keyUp!: Phaser.Input.Keyboard.Key;

  private keyDown!: Phaser.Input.Keyboard.Key;

  private keyLeft!: Phaser.Input.Keyboard.Key;

  private keyRight!: Phaser.Input.Keyboard.Key;

  public constructor() {
    super(UI_SCENE_KEY);
  }

  public create(): void {
    if (!this.input.keyboard) {
      throw new Error("Keyboard input is unavailable.");
    }

    this.keyEsc = this.input.keyboard.addKey(Phaser.Input.Keyboard.KeyCodes.ESC);
    this.keyEnter = this.input.keyboard.addKey(Phaser.Input.Keyboard.KeyCodes.ENTER);
    this.keySpace = this.input.keyboard.addKey(Phaser.Input.Keyboard.KeyCodes.SPACE);
    this.keyS = this.input.keyboard.addKey(Phaser.Input.Keyboard.KeyCodes.S);
    this.keyT = this.input.keyboard.addKey(Phaser.Input.Keyboard.KeyCodes.T);
    this.keyUp = this.input.keyboard.addKey(Phaser.Input.Keyboard.KeyCodes.UP);
    this.keyDown = this.input.keyboard.addKey(Phaser.Input.Keyboard.KeyCodes.DOWN);
    this.keyLeft = this.input.keyboard.addKey(Phaser.Input.Keyboard.KeyCodes.LEFT);
    this.keyRight = this.input.keyboard.addKey(Phaser.Input.Keyboard.KeyCodes.RIGHT);

    this.createHud();
    this.startOverlay = this.buildStartOverlay();
    this.pauseOverlay = this.buildPauseOverlay();
    this.settingsOverlay = this.buildSettingsOverlay();
    this.gameOverOverlay = this.buildGameOverOverlay();

    gameEvents.on(EVENT_HUD_UPDATE, this.onHudUpdate, this);
    gameEvents.on(EVENT_GAME_OVER, this.onGameOver, this);
    gameEvents.on(EVENT_RUN_STARTED, this.onRunStarted, this);

    this.events.once(Phaser.Scenes.Events.SHUTDOWN, this.handleShutdown, this);

    this.refreshStartOverlayText();
    this.refreshHudText();
    this.refreshSettingsRows();
    this.setOverlayMode("start");
  }

  public update(): void {
    if (Phaser.Input.Keyboard.JustDown(this.keyEsc)) {
      this.handleEsc();
    }

    if (this.overlayMode === "start") {
      if (Phaser.Input.Keyboard.JustDown(this.keyEnter) || Phaser.Input.Keyboard.JustDown(this.keySpace)) {
        this.startRun();
      }

      if (Phaser.Input.Keyboard.JustDown(this.keyS)) {
        this.openSettings("start");
      }

      if (Phaser.Input.Keyboard.JustDown(this.keyT)) {
        this.settings.dailyChallenge = !this.settings.dailyChallenge;
        this.persistSettings();
        this.refreshStartOverlayText();
      }
    }

    if (this.overlayMode === "pause") {
      if (Phaser.Input.Keyboard.JustDown(this.keyEnter)) {
        this.resumeRun();
      }

      if (Phaser.Input.Keyboard.JustDown(this.keyS)) {
        this.openSettings("pause");
      }
    }

    if (this.overlayMode === "gameover") {
      if (Phaser.Input.Keyboard.JustDown(this.keyEnter) || Phaser.Input.Keyboard.JustDown(this.keySpace)) {
        this.startRun();
      }
    }

    if (this.overlayMode === "settings") {
      this.updateSettingsInput();
    }
  }

  private createHud(): void {
    const titleStyle: Phaser.Types.GameObjects.Text.TextStyle = {
      fontFamily: "Orbitron, sans-serif",
      fontSize: "28px",
      color: "#98f8ff",
      stroke: "#00192a",
      strokeThickness: 6,
    };

    const bodyStyle: Phaser.Types.GameObjects.Text.TextStyle = {
      fontFamily: "Orbitron, sans-serif",
      fontSize: "20px",
      color: "#ffffff",
      stroke: "#0a0f22",
      strokeThickness: 5,
    };

    this.hudScoreText = this.add.text(22, 20, "Score 0", titleStyle).setDepth(100);
    this.hudStatusText = this.add.text(22, 58, "Combo x1", bodyStyle).setDepth(100);
    this.hudHealthText = this.add.text(22, 90, "HP 100 | Shield 100", bodyStyle).setDepth(100);
    this.hudBestText = this.add
      .text(GAME_WIDTH - 22, 20, "Best 0", {
        ...bodyStyle,
        align: "right",
      })
      .setOrigin(1, 0)
      .setDepth(100);

    this.hintText = this.add
      .text(
        GAME_WIDTH * 0.5,
        GAME_HEIGHT - 24,
        "Esc Pause | Shift Boost | Space Fire",
        {
          fontFamily: "Orbitron, sans-serif",
          fontSize: "16px",
          color: "#90f4ff",
          stroke: "#061025",
          strokeThickness: 4,
        },
      )
      .setOrigin(0.5, 1)
      .setDepth(100)
      .setAlpha(0.95);
  }

  private buildStartOverlay(): Phaser.GameObjects.Container {
    const panel = this.createPanelContainer("BUBBLE STRIKE", 560, 620);

    const subtitle = this.add
      .text(0, -206, "Neon Sticker Space Shooter", {
        fontFamily: "Bangers, Orbitron, sans-serif",
        fontSize: "36px",
        color: "#ffe786",
        stroke: "#563100",
        strokeThickness: 6,
        align: "center",
      })
      .setOrigin(0.5);

    const controls = this.add
      .text(
        0,
        -114,
        [
          `Thrust: ${CONTROL_HINTS.thrust}`,
          `Turn: ${CONTROL_HINTS.rotateLeft} / ${CONTROL_HINTS.rotateRight}`,
          `Shoot: ${CONTROL_HINTS.shoot}  |  Boost: ${CONTROL_HINTS.boost}`,
          `Pause: ${CONTROL_HINTS.pause}`,
        ].join("\n"),
        {
          fontFamily: "Orbitron, sans-serif",
          fontSize: "18px",
          color: "#def7ff",
          stroke: "#07152f",
          strokeThickness: 4,
          align: "center",
          lineSpacing: 6,
        },
      )
      .setOrigin(0.5);

    this.startDailyText = this.add
      .text(0, 34, "", {
        fontFamily: "Orbitron, sans-serif",
        fontSize: "18px",
        color: "#a9f7ff",
        stroke: "#06182c",
        strokeThickness: 4,
        align: "center",
      })
      .setOrigin(0.5);

    const playButton = this.createMenuButton("START RUN", 146, () => this.startRun());
    const settingsButton = this.createMenuButton("SETTINGS", 228, () => this.openSettings("start"));

    panel.add([subtitle, controls, this.startDailyText, playButton, settingsButton]);
    return panel;
  }

  private buildPauseOverlay(): Phaser.GameObjects.Container {
    const panel = this.createPanelContainer("PAUSED", 470, 370);

    const helper = this.add
      .text(0, -65, "Take a breath, pilot.", {
        fontFamily: "Bangers, Orbitron, sans-serif",
        fontSize: "34px",
        color: "#ffe381",
        stroke: "#5a3700",
        strokeThickness: 6,
      })
      .setOrigin(0.5);

    const resumeButton = this.createMenuButton("RESUME", 30, () => this.resumeRun());
    const settingsButton = this.createMenuButton("SETTINGS", 108, () => this.openSettings("pause"));
    const quitButton = this.createMenuButton("QUIT TO START", 186, () => this.quitToStart());

    panel.add([helper, resumeButton, settingsButton, quitButton]);
    return panel;
  }

  private buildSettingsOverlay(): Phaser.GameObjects.Container {
    const panel = this.createPanelContainer("SETTINGS", 620, 520);

    const tipText = this.add
      .text(
        0,
        -186,
        "UP/DOWN select  LEFT/RIGHT adjust  ENTER toggle",
        {
          fontFamily: "Orbitron, sans-serif",
          fontSize: "16px",
          color: "#9cefff",
          stroke: "#07142a",
          strokeThickness: 4,
          align: "center",
        },
      )
      .setOrigin(0.5);

    panel.add(tipText);

    this.settingsRows = SETTINGS_ROWS.map((row, index) => {
      const line = this.add
        .text(-228, -136 + index * 36, "", {
          fontFamily: "Orbitron, sans-serif",
          fontSize: "22px",
          color: "#ffffff",
          stroke: "#07142a",
          strokeThickness: 4,
          align: "left",
        })
        .setOrigin(0, 0.5);
      panel.add(line);
      return line;
    });

    return panel;
  }

  private buildGameOverOverlay(): Phaser.GameObjects.Container {
    const panel = this.createPanelContainer("MISSION FAILED", 520, 420);

    this.gameOverSummaryText = this.add
      .text(0, -72, "", {
        fontFamily: "Orbitron, sans-serif",
        fontSize: "24px",
        color: "#e2f7ff",
        stroke: "#08172e",
        strokeThickness: 5,
        align: "center",
        lineSpacing: 8,
      })
      .setOrigin(0.5);

    const replayButton = this.createMenuButton("REPLAY", 85, () => this.startRun());
    const menuButton = this.createMenuButton("BACK TO START", 165, () => this.quitToStart());

    panel.add([this.gameOverSummaryText, replayButton, menuButton]);
    return panel;
  }

  private createPanelContainer(
    title: string,
    width: number,
    height: number,
  ): Phaser.GameObjects.Container {
    const container = this.add
      .container(GAME_WIDTH * 0.5, GAME_HEIGHT * 0.5)
      .setDepth(200)
      .setVisible(false);

    const bg = this.add.image(0, 0, "panel").setDisplaySize(width, height).setAlpha(0.95);
    const titleText = this.add
      .text(0, -(height * 0.5) + 48, title, {
        fontFamily: "Bangers, Orbitron, sans-serif",
        fontSize: "52px",
        color: "#91f8ff",
        stroke: "#08203c",
        strokeThickness: 8,
      })
      .setOrigin(0.5);

    container.add([bg, titleText]);
    return container;
  }

  private createMenuButton(
    label: string,
    y: number,
    onClick: () => void,
  ): Phaser.GameObjects.Container {
    const button = this.add.container(0, y).setSize(312, 76);

    const bg = this.add
      .image(0, 0, "button")
      .setDisplaySize(312, 76)
      .setTint(0xffffff);

    const text = this.add
      .text(0, 0, label, {
        fontFamily: "Bangers, Orbitron, sans-serif",
        fontSize: "36px",
        color: "#fff8a0",
        stroke: "#2d1b00",
        strokeThickness: 8,
      })
      .setOrigin(0.5);

    button.add([bg, text]);
    button
      .setInteractive(
        new Phaser.Geom.Rectangle(-156, -38, 312, 76),
        Phaser.Geom.Rectangle.Contains,
      )
      .on("pointerdown", onClick)
      .on("pointerover", () => bg.setTint(0x92ffff))
      .on("pointerout", () => bg.setTint(0xffffff));

    return button;
  }

  private onHudUpdate(payload: HudState): void {
    this.hudState = payload;
    this.refreshHudText();
  }

  private onGameOver(payload: GameOverPayload): void {
    this.runStarted = false;
    this.runPaused = false;

    this.gameOverSummaryText.setText(
      [
        `Final Score: ${payload.finalScore}`,
        `High Score: ${payload.highScore}`,
        payload.dailyChallenge
          ? `Daily ${payload.dailyDateKey} Best: ${payload.dailyBest}`
          : `Today ${payload.dailyDateKey} Daily Best: ${payload.dailyBest}`,
      ].join("\n"),
    );

    this.setOverlayMode("gameover");
  }

  private onRunStarted(): void {
    this.runStarted = true;
    this.runPaused = false;
    this.setOverlayMode("none");
  }

  private startRun(): void {
    this.scene.resume(GAME_SCENE_KEY);
    gameEvents.emit(EVENT_START_RUN, {
      settings: this.settings,
      dailyChallenge: this.settings.dailyChallenge,
      dailyDateKey: getTodayKey(),
    });
  }

  private pauseRun(): void {
    if (!this.runStarted) {
      return;
    }
    this.runPaused = true;
    this.scene.pause(GAME_SCENE_KEY);
    this.setOverlayMode("pause");
  }

  private resumeRun(): void {
    this.runPaused = false;
    this.scene.resume(GAME_SCENE_KEY);
    this.setOverlayMode("none");
  }

  private quitToStart(): void {
    this.runStarted = false;
    this.runPaused = false;
    this.scene.resume(GAME_SCENE_KEY);
    gameEvents.emit(EVENT_QUIT_TO_MENU);
    this.setOverlayMode("start");
  }

  private openSettings(target: SettingsReturnTarget): void {
    this.settingsReturnTarget = target;
    this.settingsSelection = 0;
    this.refreshSettingsRows();
    this.setOverlayMode("settings");
  }

  private closeSettings(): void {
    this.setOverlayMode(this.settingsReturnTarget);
  }

  private updateSettingsInput(): void {
    if (Phaser.Input.Keyboard.JustDown(this.keyUp)) {
      this.settingsSelection =
        (this.settingsSelection - 1 + SETTINGS_ROWS.length) % SETTINGS_ROWS.length;
      this.refreshSettingsRows();
    }

    if (Phaser.Input.Keyboard.JustDown(this.keyDown)) {
      this.settingsSelection = (this.settingsSelection + 1) % SETTINGS_ROWS.length;
      this.refreshSettingsRows();
    }

    const activate = Phaser.Input.Keyboard.JustDown(this.keyEnter);
    const decrement = Phaser.Input.Keyboard.JustDown(this.keyLeft);
    const increment = Phaser.Input.Keyboard.JustDown(this.keyRight);

    if (activate || decrement || increment) {
      const row = SETTINGS_ROWS[this.settingsSelection];
      this.changeSetting(row.action, decrement ? -1 : increment ? 1 : 0);
    }
  }

  private changeSetting(action: SettingsAction, direction: number): void {
    switch (action) {
      case "soundEnabled":
        this.settings.soundEnabled = !this.settings.soundEnabled;
        break;
      case "musicEnabled":
        this.settings.musicEnabled = !this.settings.musicEnabled;
        break;
      case "soundVolume":
        this.settings.soundVolume = Phaser.Math.Clamp(
          this.settings.soundVolume + (direction === 0 ? 0.1 : direction * 0.1),
          0,
          1,
        );
        break;
      case "musicVolume":
        this.settings.musicVolume = Phaser.Math.Clamp(
          this.settings.musicVolume + (direction === 0 ? 0.1 : direction * 0.1),
          0,
          1,
        );
        break;
      case "screenshake":
        this.settings.screenshake = !this.settings.screenshake;
        break;
      case "particlesQuality": {
        const current = PARTICLE_QUALITY_ORDER.indexOf(this.settings.particlesQuality);
        const next = (current + (direction === 0 ? 1 : direction) + PARTICLE_QUALITY_ORDER.length) % PARTICLE_QUALITY_ORDER.length;
        this.settings.particlesQuality = PARTICLE_QUALITY_ORDER[next];
        break;
      }
      case "mouseAim":
        this.settings.mouseAim = !this.settings.mouseAim;
        break;
      case "dailyChallenge":
        this.settings.dailyChallenge = !this.settings.dailyChallenge;
        this.refreshStartOverlayText();
        break;
      case "back":
        this.closeSettings();
        return;
      default:
        return;
    }

    this.persistSettings();
    this.refreshSettingsRows();
  }

  private persistSettings(): void {
    saveSettings(this.settings);
    gameEvents.emit(EVENT_SETTINGS_UPDATED, this.settings);
  }

  private refreshSettingsRows(): void {
    this.settingsRows.forEach((line, index) => {
      const row = SETTINGS_ROWS[index];
      const selected = index === this.settingsSelection;
      line.setText(`${selected ? ">" : " "} ${row.label}: ${this.formatSettingValue(row.action)}`);
      line.setColor(selected ? "#ffe681" : "#ffffff");
    });
  }

  private formatSettingValue(action: SettingsAction): string {
    switch (action) {
      case "soundEnabled":
        return this.settings.soundEnabled ? "ON" : "OFF";
      case "musicEnabled":
        return this.settings.musicEnabled ? "ON" : "OFF";
      case "soundVolume":
        return `${Math.round(this.settings.soundVolume * 100)}%`;
      case "musicVolume":
        return `${Math.round(this.settings.musicVolume * 100)}%`;
      case "screenshake":
        return this.settings.screenshake ? "ON" : "OFF";
      case "particlesQuality":
        return this.settings.particlesQuality.toUpperCase();
      case "mouseAim":
        return this.settings.mouseAim ? "ON" : "OFF";
      case "dailyChallenge":
        return this.settings.dailyChallenge ? "ON" : "OFF";
      case "back":
        return "RETURN";
      default:
        return "";
    }
  }

  private refreshStartOverlayText(): void {
    this.startDailyText.setText(
      [
        `Daily Challenge: ${this.settings.dailyChallenge ? "ON" : "OFF"}`,
        `Press T to toggle daily seed (${getTodayKey()}).`,
        "Press Enter/Space to launch.",
      ].join("\n"),
    );
  }

  private refreshHudText(): void {
    this.hudScoreText.setText(`Score ${this.hudState.score}`);
    this.hudStatusText.setText(`Combo x${this.hudState.combo}`);
    this.hudHealthText.setText(
      `HP ${this.hudState.health} | Shield ${this.hudState.shield} | Boost ${
        this.hudState.boostCooldownLeft <= 0
          ? "READY"
          : `${this.hudState.boostCooldownLeft.toFixed(1)}s`
      }`,
    );

    const dailyLine = this.hudState.dailyChallenge
      ? `Daily ${this.hudState.dailyDateKey}: ${this.hudState.dailyBest}`
      : `Today ${this.hudState.dailyDateKey}: ${this.hudState.dailyBest}`;

    this.hudBestText.setText(`Best ${this.hudState.highScore}\n${dailyLine}`);
  }

  private handleEsc(): void {
    if (this.overlayMode === "none" && this.runStarted) {
      this.pauseRun();
      return;
    }

    if (this.overlayMode === "pause") {
      this.resumeRun();
      return;
    }

    if (this.overlayMode === "settings") {
      this.closeSettings();
    }
  }

  private setOverlayMode(mode: OverlayMode): void {
    this.overlayMode = mode;
    this.startOverlay.setVisible(mode === "start");
    this.pauseOverlay.setVisible(mode === "pause");
    this.settingsOverlay.setVisible(mode === "settings");
    this.gameOverOverlay.setVisible(mode === "gameover");
  }

  private handleShutdown(): void {
    gameEvents.off(EVENT_HUD_UPDATE, this.onHudUpdate, this);
    gameEvents.off(EVENT_GAME_OVER, this.onGameOver, this);
    gameEvents.off(EVENT_RUN_STARTED, this.onRunStarted, this);
  }
}
