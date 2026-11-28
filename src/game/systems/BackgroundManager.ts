
import Phaser from 'phaser';
import type { LocationId, ScreenState } from '../types/gameTypes';

export class BackgroundManager {
  constructor(
    private readonly scene: Phaser.Scene,
    private readonly width: number,
    private readonly height: number,
    private readonly decorations: Phaser.GameObjects.GameObject[],
  ) {}

  drawBackground(state: ScreenState, location: LocationId): void {
    if (state === 'menu') {
      this.scene.add.rectangle(
        0, 0, this.width, this.height,
        0x171326,
      ).setOrigin(0);
      return;
    }

    const texture = location === 'rooftop'
      ? 'background-rooftop'
      : location === 'europe'
        ? 'background-europe'
        : 'background-seaside';

    this.scene.add.image(
      this.width / 2 - 55,
      this.height / 2 - 38,
      texture,
    ).setDisplaySize(this.width + 150, this.height + 100);

    const overlay = this.scene.add.rectangle(
      0, 0, this.width, this.height,
      0x090b19,
    ).setOrigin(0).setAlpha(0.10);

    this.decorations.push(overlay);
  }

  createStars(): void {
    for (let i = 0; i < 75; i++) {
      const x = Phaser.Math.Between(0, this.width);
      const y = Phaser.Math.Between(15, 430);
      const radius = Phaser.Math.FloatBetween(0.6, 1.8);

      const star = this.scene.add.circle(
        x, y, radius, 0xf2e9d8,
        Phaser.Math.FloatBetween(0.25, 0.85),
      );

      this.decorations.push(star);

      if (i % 8 === 0) {
        this.scene.tweens.add({
          targets: star,
          alpha: 0.15,
          duration: Phaser.Math.Between(900, 2200),
          yoyo: true,
          repeat: -1,
        });
      }
    }
  }
}
