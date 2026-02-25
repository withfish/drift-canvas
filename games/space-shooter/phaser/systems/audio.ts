import type { AsteroidSize } from "@/games/space-shooter/phaser/objects/Asteroid";
import { DEFAULT_SETTINGS, type GameSettings } from "@/games/space-shooter/phaser/config";

type LegacyWindow = Window & typeof globalThis & { webkitAudioContext?: typeof AudioContext };

interface ToneOptions {
  startHz: number;
  endHz: number;
  durationSeconds: number;
  gain: number;
  type: OscillatorType;
  pan?: number;
  offsetSeconds?: number;
}

const MASTER_SFX_SCALE = 0.6;
const MASTER_MUSIC_SCALE = 0.3;

const getAudioContextCtor = (): typeof AudioContext | null => {
  if (typeof window === "undefined") {
    return null;
  }

  const legacyWindow = window as LegacyWindow;
  return window.AudioContext ?? legacyWindow.webkitAudioContext ?? null;
};

export class GameAudioSystem {
  private settings: GameSettings = { ...DEFAULT_SETTINGS };

  private runActive = false;

  private context: AudioContext | null = null;

  private sfxGain: GainNode | null = null;

  private musicGain: GainNode | null = null;

  private musicNodes:
    | {
        lead: OscillatorNode;
        bass: OscillatorNode;
        lfo: OscillatorNode;
        filter: BiquadFilterNode;
        lfoDepthLead: GainNode;
        lfoDepthBass: GainNode;
        mix: GainNode;
      }
    | null = null;

  public constructor(settings?: GameSettings) {
    if (settings) {
      this.settings = { ...settings };
    }
  }

  public applySettings(settings: GameSettings): void {
    this.settings = { ...settings };
    this.syncLevels();
    this.syncMusicState();
  }

  public setRunActive(runActive: boolean): void {
    this.runActive = runActive;
    this.syncLevels();
    this.syncMusicState();
  }

  public async unlock(): Promise<void> {
    const context = this.ensureAudioGraph();
    if (!context) {
      return;
    }

    if (context.state === "suspended") {
      try {
        await context.resume();
      } catch {
        return;
      }
    }

    this.syncLevels();
    this.syncMusicState();
  }

  public playShoot(): void {
    this.playTone({
      startHz: this.jitter(890, 45),
      endHz: 620,
      durationSeconds: 0.09,
      gain: 0.22,
      type: "square",
      pan: this.jitter(0, 0.15),
    });
  }

  public playBoost(): void {
    this.playTone({
      startHz: 170,
      endHz: 340,
      durationSeconds: 0.24,
      gain: 0.26,
      type: "sawtooth",
      pan: this.jitter(0, 0.08),
    });
  }

  public playAsteroidBreak(size: AsteroidSize): void {
    if (size === "L") {
      this.playTone({
        startHz: 220,
        endHz: 80,
        durationSeconds: 0.34,
        gain: 0.34,
        type: "triangle",
      });
      return;
    }

    if (size === "M") {
      this.playTone({
        startHz: 320,
        endHz: 120,
        durationSeconds: 0.24,
        gain: 0.27,
        type: "triangle",
      });
      return;
    }

    this.playTone({
      startHz: 460,
      endHz: 180,
      durationSeconds: 0.16,
      gain: 0.2,
      type: "triangle",
    });
  }

  public playShipHit(): void {
    this.playTone({
      startHz: 180,
      endHz: 70,
      durationSeconds: 0.28,
      gain: 0.35,
      type: "sawtooth",
      pan: this.jitter(0, 0.2),
    });
  }

  public playGameOver(): void {
    this.playTone({
      startHz: 280,
      endHz: 170,
      durationSeconds: 0.2,
      gain: 0.26,
      type: "triangle",
      offsetSeconds: 0,
    });
    this.playTone({
      startHz: 210,
      endHz: 120,
      durationSeconds: 0.24,
      gain: 0.24,
      type: "triangle",
      offsetSeconds: 0.16,
    });
    this.playTone({
      startHz: 160,
      endHz: 80,
      durationSeconds: 0.35,
      gain: 0.28,
      type: "triangle",
      offsetSeconds: 0.34,
    });
  }

  public destroy(): void {
    this.stopMusic();
    if (!this.context) {
      return;
    }

    try {
      void this.context.close();
    } catch {
      // Ignore audio context close failures.
    }

    this.context = null;
    this.sfxGain = null;
    this.musicGain = null;
  }

  private playTone(options: ToneOptions): void {
    if (!this.settings.soundEnabled || this.settings.soundVolume <= 0) {
      return;
    }

    const context = this.ensureAudioGraph();
    if (!context || !this.sfxGain) {
      return;
    }

    const now = context.currentTime + (options.offsetSeconds ?? 0);
    const oscillator = context.createOscillator();
    const gainNode = context.createGain();

    oscillator.type = options.type;
    oscillator.frequency.setValueAtTime(Math.max(20, options.startHz), now);
    oscillator.frequency.exponentialRampToValueAtTime(
      Math.max(20, options.endHz),
      now + options.durationSeconds,
    );

    const peak = options.gain * this.settings.soundVolume;
    gainNode.gain.setValueAtTime(0.0001, now);
    gainNode.gain.exponentialRampToValueAtTime(Math.max(0.0001, peak), now + 0.01);
    gainNode.gain.exponentialRampToValueAtTime(
      0.0001,
      now + options.durationSeconds,
    );

    oscillator.connect(gainNode);

    const maybeCreateStereoPanner = context.createStereoPanner?.bind(context);
    if (options.pan !== undefined && maybeCreateStereoPanner) {
      const panner = maybeCreateStereoPanner();
      panner.pan.setValueAtTime(options.pan, now);
      gainNode.connect(panner);
      panner.connect(this.sfxGain);
      oscillator.onended = () => {
        oscillator.disconnect();
        gainNode.disconnect();
        panner.disconnect();
      };
    } else {
      gainNode.connect(this.sfxGain);
      oscillator.onended = () => {
        oscillator.disconnect();
        gainNode.disconnect();
      };
    }

    oscillator.start(now);
    oscillator.stop(now + options.durationSeconds + 0.02);
  }

  private ensureAudioGraph(): AudioContext | null {
    if (this.context) {
      return this.context;
    }

    const ContextCtor = getAudioContextCtor();
    if (!ContextCtor) {
      return null;
    }

    const context = new ContextCtor();
    this.context = context;
    this.sfxGain = context.createGain();
    this.musicGain = context.createGain();

    this.sfxGain.gain.setValueAtTime(0, context.currentTime);
    this.musicGain.gain.setValueAtTime(0, context.currentTime);

    this.sfxGain.connect(context.destination);
    this.musicGain.connect(context.destination);

    this.syncLevels();
    return context;
  }

  private syncLevels(): void {
    if (!this.context || !this.sfxGain || !this.musicGain) {
      return;
    }

    const now = this.context.currentTime;
    const sfxTarget = this.settings.soundEnabled
      ? this.settings.soundVolume * MASTER_SFX_SCALE
      : 0;
    const musicTarget = this.settings.musicEnabled && this.runActive
      ? this.settings.musicVolume * MASTER_MUSIC_SCALE
      : 0;

    this.sfxGain.gain.cancelScheduledValues(now);
    this.sfxGain.gain.setTargetAtTime(sfxTarget, now, 0.02);

    this.musicGain.gain.cancelScheduledValues(now);
    this.musicGain.gain.setTargetAtTime(musicTarget, now, 0.08);
  }

  private syncMusicState(): void {
    if (this.settings.musicEnabled && this.runActive) {
      this.startMusic();
      return;
    }

    this.stopMusic();
  }

  private startMusic(): void {
    const context = this.ensureAudioGraph();
    if (!context || !this.musicGain || this.musicNodes) {
      return;
    }

    const lead = context.createOscillator();
    const bass = context.createOscillator();
    const lfo = context.createOscillator();
    const lfoDepthLead = context.createGain();
    const lfoDepthBass = context.createGain();
    const filter = context.createBiquadFilter();
    const mix = context.createGain();

    lead.type = "triangle";
    lead.frequency.setValueAtTime(132, context.currentTime);

    bass.type = "sawtooth";
    bass.frequency.setValueAtTime(66, context.currentTime);

    lfo.type = "sine";
    lfo.frequency.setValueAtTime(0.19, context.currentTime);

    lfoDepthLead.gain.setValueAtTime(12, context.currentTime);
    lfoDepthBass.gain.setValueAtTime(5, context.currentTime);

    filter.type = "lowpass";
    filter.frequency.setValueAtTime(960, context.currentTime);
    filter.Q.setValueAtTime(0.8, context.currentTime);

    mix.gain.setValueAtTime(0.35, context.currentTime);

    lfo.connect(lfoDepthLead);
    lfo.connect(lfoDepthBass);
    lfoDepthLead.connect(lead.frequency);
    lfoDepthBass.connect(bass.frequency);

    lead.connect(mix);
    bass.connect(mix);
    mix.connect(filter);
    filter.connect(this.musicGain);

    lead.start();
    bass.start();
    lfo.start();

    this.musicNodes = {
      lead,
      bass,
      lfo,
      filter,
      lfoDepthLead,
      lfoDepthBass,
      mix,
    };
  }

  private stopMusic(): void {
    if (!this.musicNodes) {
      return;
    }

    const { lead, bass, lfo, filter, lfoDepthLead, lfoDepthBass, mix } = this.musicNodes;

    try {
      lead.stop();
      bass.stop();
      lfo.stop();
    } catch {
      // Ignore stop errors on already-stopped oscillators.
    }

    lead.disconnect();
    bass.disconnect();
    lfo.disconnect();
    lfoDepthLead.disconnect();
    lfoDepthBass.disconnect();
    mix.disconnect();
    filter.disconnect();

    this.musicNodes = null;
  }

  private jitter(base: number, amplitude: number): number {
    return base + (Math.random() * 2 - 1) * amplitude;
  }
}
