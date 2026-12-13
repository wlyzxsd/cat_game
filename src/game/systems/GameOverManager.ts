import Phaser from 'phaser';
import { SoundManager } from './SoundManager';

export class GameOverManager {
  constructor(
    private readonly scene: Phaser.Scene,
    private readonly width: number,
    private readonly height: number,
    private readonly soundManager: SoundManager,
  ) {}

  show(
    score: number,
    bestScore: number,
    onRetry: () => void,
    onMenu: () => void,
  ): void {
    this.scene.add.rectangle(
      this.width / 2,
      this.height / 2,
      this.width,
      this.height,
      0x0c0b18,
      0.86,
    );

    this.scene.add.text(
      this.width / 2,
      205,
      'Ночная прогулка окончена',
      {
        fontFamily: 'Georgia, serif',
        fontSize: '35px',
        color: '#eee2d1',
        align: 'center',
      },
    ).setOrigin(0.5);

    this.scene.add.text(
      this.width / 2,
      275,
      `Поймано рыбок: ${score}\nРекорд: ${bestScore}`,
      {
        fontFamily: 'Georgia, serif',
        fontSize: '25px',
        color: '#d6c4d9',
        align: 'center',
        lineSpacing: 15,
      },
    ).setOrigin(0.5);

    this.createButton(this.width / 2, 390, 'Попробовать ещё раз', onRetry);
    this.createButton(this.width / 2, 455, 'Вернуться в меню', onMenu);
  }

  private createButton(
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

    const button = this.scene.add.container(x, y, [background, text])
      .setDepth(1200);

    background.setInteractive({ useHandCursor: true });
    background.on('pointerover', () => {
      this.soundManager.playHover();
      background.setFillStyle(0x493751);
    });
    background.on('pointerout', () => background.setFillStyle(0x302542));
    background.on('pointerdown', () => {
      this.soundManager.playClick();
      callback();
    });

    return button;
  }
}
