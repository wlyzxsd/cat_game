import Phaser from 'phaser';
import type { ScreenState } from '../types/gameTypes';
import { SoundManager } from './SoundManager';

/**
 * Управляет кнопкой паузы и экраном паузы.
 * Состояние игры, таймер и переход в меню остаются под контролем GameScene.
 */
export class PauseManager {
  private pauseOverlayObjects: Phaser.GameObjects.GameObject[] = [];

  constructor(
    private readonly scene: Phaser.Scene,
    private readonly width: number,
    private readonly height: number,
    private readonly getState: () => ScreenState,
    private readonly setState: (state: ScreenState) => void,
    private readonly getSpawnTimer: () => Phaser.Time.TimerEvent | undefined,
    private readonly onReturnToMenu: () => void,
    private readonly soundManager: SoundManager,
  ) {}

  createPauseButton(): void {
    const x = this.width - 36;
    const y = 35;

    const glow = this.scene.add.rectangle(
      x, y, 46, 46, 0xd6a85f, 0.10,
    ).setDepth(900);

    const outer = this.scene.add.rectangle(
      x, y, 38, 38, 0x211a32, 1,
    ).setStrokeStyle(2, 0xd8b477, 1).setDepth(901);

    const inner = this.scene.add.rectangle(
      x, y, 30, 30, 0x493456, 1,
    ).setStrokeStyle(1, 0x8e719c, 1).setDepth(902);

    this.scene.add.rectangle(
      x - 4, y, 3, 11, 0xffedcf,
    ).setOrigin(0.5).setDepth(903);

    this.scene.add.rectangle(
      x + 4, y, 3, 11, 0xffedcf,
    ).setOrigin(0.5).setDepth(903);

    // Увеличенная прозрачная зона нажатия удобнее для пальца на телефоне.
    const hitTarget = this.scene.add.rectangle(
      x, y, 60, 60, 0xffffff, 0,
    ).setDepth(1000).setInteractive({
      useHandCursor: true,
    });

    hitTarget.on('pointerover', () => {
      this.soundManager.playHover();
      inner.setFillStyle(0x62466d);
      outer.setStrokeStyle(2, 0xf2d49a, 1);
      glow.setAlpha(0.28);
    });

    hitTarget.on('pointerout', () => {
      inner.setFillStyle(0x493456);
      outer.setStrokeStyle(2, 0xd8b477, 1);
      glow.setAlpha(0.16);
    });

    hitTarget.on('pointerdown', (pointer: Phaser.Input.Pointer) => {
      pointer.event.stopPropagation();
      this.togglePause();
    });
  }

  togglePause(): void {
    if (this.getState() === 'playing') {
      this.soundManager.playClick();
      this.setState('paused');

      const spawnTimer = this.getSpawnTimer();
      if (spawnTimer) spawnTimer.paused = true;

      this.scene.tweens.pauseAll();
      this.showPauseOverlay();
    } else if (this.getState() === 'paused') {
      this.soundManager.playClick();
      this.resumeGame();
    }
  }

  private resumeGame(): void {
    this.clearPauseOverlay();
    this.setState('playing');

    const spawnTimer = this.getSpawnTimer();
    if (spawnTimer) spawnTimer.paused = false;

    this.scene.tweens.resumeAll();
  }

  private clearPauseOverlay(): void {
    for (const object of this.pauseOverlayObjects) {
      if (object.active) object.destroy();
    }

    this.pauseOverlayObjects = [];
  }

  private showPauseOverlay(): void {
    // Защита от повторного создания нескольких экранов паузы.
    if (this.pauseOverlayObjects.length > 0) return;

    const overlay = this.scene.add.rectangle(
      this.width / 2,
      this.height / 2,
      this.width,
      this.height,
      0x090b16,
      0.82,
    ).setDepth(1100);

    const title = this.scene.add.text(
      this.width / 2,
      235,
      'Пауза',
      {
        fontFamily: 'Georgia, serif',
        fontSize: '48px',
        color: '#eee2d1',
      },
    ).setOrigin(0.5).setDepth(1101);

    const resume = this.createMenuButton(
      this.width / 2,
      330,
      'Продолжить',
      () => {
        overlay.destroy();
        title.destroy();
        resume.destroy();
        menu.destroy();
        this.resumeGame();
      },
    );

    const menu = this.createMenuButton(
      this.width / 2,
      395,
      'В главное меню',
      () => {
        this.clearPauseOverlay();
        this.onReturnToMenu();
      },
    );

    this.pauseOverlayObjects = [overlay, title, resume, menu];
  }

  private createMenuButton(
    x: number,
    y: number,
    label: string,
    callback: () => void,
  ): Phaser.GameObjects.Container {
    const background = this.scene.add.rectangle(
      0, 0, 260, 48,
      0x302542,
    ).setStrokeStyle(1, 0x806d89);

    const text = this.scene.add.text(
      0, 0, label,
      {
        fontFamily: 'Georgia, serif',
        fontSize: '18px',
        color: '#eee2d1',
      },
    ).setOrigin(0.5);

    const button = this.scene.add.container(
      x, y,
      [background, text],
    ).setDepth(1200);

    background.setInteractive({
      useHandCursor: true,
    });

    background.on('pointerover', () => {
      this.soundManager.playHover();
      background.setFillStyle(0x493751);
    });

    background.on('pointerout', () => {
      background.setFillStyle(0x302542);
    });

    background.on('pointerdown', () => {
      this.soundManager.playClick();
      callback();
    });

    return button;
  }
}
