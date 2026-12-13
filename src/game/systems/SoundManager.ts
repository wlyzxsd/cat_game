import Phaser from 'phaser';
import { GAME_CONFIG } from '../gameConfig';

type SoundEffect =
  | 'hover'
  | 'click'
  | 'catch'
  | 'lifeLost'
  | 'phaseUp';

export class SoundManager {
  private context?: AudioContext;
  private enabled = true;
  private readonly storageKey = GAME_CONFIG.soundStorageKey;

  constructor(private readonly scene: Phaser.Scene) {
    this.loadSetting();

    // Разрешаем запуск аудио после первого действия игрока.
    this.scene.input.once('pointerdown', () => {
      this.unlock();
    });

    this.scene.input.keyboard?.once('keydown', () => {
      this.unlock();
    });
  }

  private loadSetting(): void {
    try {
      const saved = localStorage.getItem(this.storageKey);

      if (saved !== null) {
        this.enabled = saved === 'true';
      }
    } catch {
      this.enabled = true;
    }
  }

  private saveSetting(): void {
    try {
      localStorage.setItem(
        this.storageKey,
        String(this.enabled),
      );
    } catch {
      // Игра продолжает работать без localStorage.
    }
  }

  private unlock(): void {
    if (!this.enabled) return;

    try {
      if (!this.context) {
        const AudioContextClass =
          window.AudioContext ||
          (window as typeof window & {
            webkitAudioContext?: typeof AudioContext;
          }).webkitAudioContext;

        if (!AudioContextClass) return;

        this.context = new AudioContextClass();
      }

      if (this.context.state === 'suspended') {
        void this.context.resume();
      }
    } catch {
      // Игра продолжает работать, даже если аудио недоступно.
    }
  }

  isEnabled(): boolean {
    return this.enabled;
  }

  toggle(): boolean {
    this.enabled = !this.enabled;
    this.saveSetting();

    if (this.enabled) {
      this.unlock();
    }

    return this.enabled;
  }

  playHover(): void {
    this.play('hover');
  }

  playClick(): void {
    this.play('click');
  }

  playCatch(): void {
    this.play('catch');
  }

  playLifeLost(): void {
    this.play('lifeLost');
  }

  playPhaseUp(): void {
    this.play('phaseUp');
  }

  private play(effect: SoundEffect): void {
    if (!this.enabled) return;

    this.unlock();

    const context = this.context;
    if (!context || context.state !== 'running') return;

    const now = context.currentTime;

    const sounds: Record<
      SoundEffect,
      { notes: number[]; duration: number; volume: number }
    > = {
      hover: {
        notes: [620],
        duration: 0.045,
        volume: 0.035,
      },
      click: {
        notes: [480, 680],
        duration: 0.075,
        volume: 0.055,
      },
      catch: {
        notes: [740, 990],
        duration: 0.14,
        volume: 0.075,
      },
      lifeLost: {
        notes: [260, 190],
        duration: 0.22,
        volume: 0.065,
      },
      phaseUp: {
        notes: [523, 659, 784],
        duration: 0.34,
        volume: 0.065,
      },
    };

    const sound = sounds[effect];
    const noteDuration = sound.duration / sound.notes.length;

    sound.notes.forEach((frequency, index) => {
      const oscillator = context.createOscillator();
      const gain = context.createGain();

      const start = now + index * noteDuration;
      const end = start + noteDuration;

      oscillator.type = 'sine';
      oscillator.frequency.setValueAtTime(frequency, start);

      gain.gain.setValueAtTime(0.0001, start);
      gain.gain.exponentialRampToValueAtTime(
        sound.volume,
        start + 0.01,
      );
      gain.gain.exponentialRampToValueAtTime(
        0.0001,
        end,
      );

      oscillator.connect(gain);
      gain.connect(context.destination);

      oscillator.start(start);
      oscillator.stop(end + 0.01);
    });
  }
}
