import Phaser from 'phaser';

/**
 * Отвечает только за отображение счёта, жизней и прогресса фазы.
 * Игровые значения и правила остаются в GameScene.
 */
export class HudManager {
  private scoreText!: Phaser.GameObjects.Text;
  private livesText!: Phaser.GameObjects.Container;
  private phaseNumberText!: Phaser.GameObjects.Text;
  private progressFill!: Phaser.GameObjects.Rectangle;

  constructor(
    private readonly scene: Phaser.Scene,
    private readonly width: number,
  ) {}

  create(initialLives: number): void {
    this.scoreText = this.scene.add.text(
      25, 5, '0',
      {
        fontFamily: 'Georgia, serif',
        fontSize: '33px',
        color: '#f5dfb5',
        stroke: '#49334f',
        strokeThickness: 2,
      },
    );

    this.scene.add.text(
      67, 15, 'РЫБОК',
      {
        fontFamily: 'Georgia, serif',
        fontSize: '24px',
        color: '#f5dfb5',
        stroke: '#49334f',
        strokeThickness: 2,
      },
    );

    // Жизни показываем добавленными PNG-сердечками.
    this.livesText = this.scene.add.container(this.width - 175, 18);
    this.setLives(initialLives);

    this.scene.add.text(
      this.width / 2 - 8, 30,
      'ФАЗА',
      {
        fontFamily: 'Georgia, serif',
        fontSize: '24px',
        color: '#f5dfb5',
        stroke: '#49334f',
        strokeThickness: 2,
      },
    ).setOrigin(1, 0.5);

    this.phaseNumberText = this.scene.add.text(
      this.width / 2 + 1, 25,
      '1',
      {
        fontFamily: 'Georgia, serif',
        fontSize: '33px',
        color: '#f5dfb5',
        stroke: '#49334f',
        strokeThickness: 2,
      },
    ).setOrigin(0, 0.5);

    this.scene.add.rectangle(
      this.width / 2, 66, 240, 5,
      0x4a3c55,
    );

    this.progressFill = this.scene.add.rectangle(
      this.width / 2 - 120, 66, 0, 5,
      0xe8c78b,
    ).setOrigin(0, 0.5);
  }

  setScore(score: number): void {
    this.scoreText.setText(String(score));
  }

  setPhase(phase: number): void {
    this.phaseNumberText.setText(String(phase));
  }

  setProgress(progress: number): void {
    this.progressFill.width = 240 * progress;
  }

  setLives(lives: number): void {
    this.livesText.removeAll(true);

    // Сердца собраны из ярких квадратных пикселей.
    const heartPattern = [
      '01100110',
      '11111111',
      '11111111',
      '01111110',
      '00111100',
      '00011000',
    ];
    const pixelSize = 4;

    for (let i = 0; i < lives; i++) {
      const heart = this.scene.add.container(i * 38, 0);
      heartPattern.forEach((row, rowIndex) => {
        [...row].forEach((pixel, columnIndex) => {
          if (pixel !== '1') return;
          const square = this.scene.add.rectangle(
            columnIndex * pixelSize,
            rowIndex * pixelSize,
            pixelSize,
            pixelSize,
            rowIndex === 0 ? 0xff8b9e : 0xff315f,
          ).setOrigin(0);
          heart.add(square);
        });
      });
      this.livesText.add(heart);
    }
  }
}
