import Phaser from 'phaser';

/**
 * Процедурная отрисовка локаций.
 * Сейчас игровые фоны загружаются изображениями через BackgroundManager;
 * эти методы сохранены отдельно для процедурных вариантов оформления.
 */
export class LocationBackgrounds {
  constructor(
    private readonly scene: Phaser.Scene,
    private readonly width: number,
    private readonly height: number,
    private readonly decorations: Phaser.GameObjects.GameObject[],
  ) {}

  drawLocation(location: 'rooftop' | 'europe' | 'seaside'): void {
    switch (location) {
      case 'rooftop':
        this.drawRooftop();
        break;
      case 'europe':
        this.drawEuropeanCity();
        break;
      case 'seaside':
        this.drawSeaside();
        break;
    }
  }

  private drawMoon(x: number, y: number, radius: number): void {
    this.scene.add.circle(x, y, radius * 1.9, 0xe7d8b9, 0.07);
    this.scene.add.circle(x, y, radius * 1.45, 0xe7d8b9, 0.10);

    this.scene.add.circle(
      x, y, radius, 0xf2e6c9,
    );

    this.scene.add.circle(
      x - radius * 0.35,
      y - radius * 0.2,
      radius * 0.15,
      0xd4c5a5,
      0.45,
    );

    this.scene.add.circle(
      x + radius * 0.25,
      y + radius * 0.25,
      radius * 0.2,
      0xd4c5a5,
      0.35,
    );
  }

  private drawRooftop(): void {
    this.scene.add.rectangle(
      0, 0, this.width, 470, 0x171a35,
    ).setOrigin(0);

    this.drawMoon(790, 115, 44);

    // Дальние здания
    for (let i = 0; i < 10; i++) {
      const x = i * 105 - 20;
      const h = Phaser.Math.Between(120, 245);

      this.scene.add.rectangle(
        x, 470 - h, 110, h,
        0x20223d,
      ).setOrigin(0);

      for (let row = 0; row < Math.floor(h / 30); row++) {
        for (let col = 0; col < 3; col++) {
          const lit = Math.random() > 0.45;

          this.scene.add.rectangle(
            x + 15 + col * 29,
            470 - h + 20 + row * 27,
            9, 13,
            lit ? 0xd9ad72 : 0x34334d,
            lit ? 0.85 : 0.6,
          ).setOrigin(0);
        }
      }
    }

    // Крыша
    this.scene.add.rectangle(
      0, 470, this.width, 90, 0x29213b,
    ).setOrigin(0);

    this.scene.add.rectangle(
      0, 470, this.width, 5, 0x66506b,
    ).setOrigin(0);

    // Черепица
    for (let x = 0; x < this.width; x += 45) {
      this.scene.add.line(
        x, 470, 0, 0, 45, 45, 0x493650,
      ).setOrigin(0);
    }
  }

  private drawEuropeanCity(): void {
    this.scene.add.rectangle(
      0, 0, this.width, 480, 0x18233a,
    ).setOrigin(0);

    this.drawMoon(800, 105, 34);

    // Городские дома
    for (let i = 0; i < 9; i++) {
      const x = i * 112 - 15;
      const h = Phaser.Math.Between(210, 330);
      const colors = [
        0x343047,
        0x403348,
        0x2d3347,
        0x49384b,
      ];

      const color = colors[i % colors.length];

      this.scene.add.rectangle(
        x, 490 - h, 115, h,
        color,
      ).setOrigin(0);

      // Крыша
      const roof = this.scene.add.triangle(
        x + 57, 490 - h,
        -58, 30,
        0, -22,
        58, 30,
        0x211c35,
      );

      this.decorations.push(roof);

      // Окна
      for (let row = 0; row < 5; row++) {
        for (let col = 0; col < 3; col++) {
          this.scene.add.rectangle(
            x + 19 + col * 34,
            490 - h + 48 + row * 44,
            13, 21,
            Math.random() > 0.35
              ? 0xe0b77d
              : 0x252941,
          ).setOrigin(0);
        }
      }

      // Балконы
      if (i % 2 === 0) {
        this.scene.add.rectangle(
          x + 56,
          490 - h + 112,
          50, 4,
          0x987b78,
        );
      }
    }

    // Улица
    this.scene.add.rectangle(
      0, 490, this.width, 70, 0x30263b,
    ).setOrigin(0);

    this.scene.add.rectangle(
      0, 490, this.width, 5, 0x756071,
    ).setOrigin(0);

    // Мягкое освещение фонарей
    for (let x = 100; x < this.width; x += 240) {
      this.scene.add.circle(x, 430, 38, 0xe7b67b, 0.07);
      this.scene.add.line(
        x, 395, 0, 0, 0, 90, 0x9b8c87,
      ).setOrigin(0);

      this.scene.add.circle(
        x, 395, 7, 0xe7bd86, 0.9,
      );
    }
  }

  private drawSeaside(): void {
    this.scene.add.rectangle(
      0, 0, this.width, this.height,
      0x142038,
    ).setOrigin(0);

    this.drawMoon(760, 115, 38);

    // Ночной горизонт
    this.scene.add.rectangle(
      0, 355, this.width, 200,
      0x172f49,
    ).setOrigin(0);

    // Лунная дорожка на воде
    for (let i = 0; i < 12; i++) {
      const x = 690 + (i % 3) * 30;
      const y = 210 + i * 17;

      this.scene.add.ellipse(
        x, y, 75 - i * 3, 3,
        0xe7d9b6,
        0.25 - i * 0.012,
      );
    }

    // Спокойные волны
    for (let i = 0; i < 9; i++) {
      this.scene.add.ellipse(
        Phaser.Math.Between(0, this.width),
        380 + i * 17,
        Phaser.Math.Between(35, 110),
        3,
        0x7292a9,
        0.22,
      );
    }

    // Далёкий берег
    this.scene.add.ellipse(
      750, 365, 450, 70,
      0x20283b,
    );

    // Песчаный пляж
    this.scene.add.rectangle(
      0, 475, this.width, 85,
      0x554759,
    ).setOrigin(0);

    this.scene.add.rectangle(
      0, 475, this.width, 6,
      0xa18b91,
    ).setOrigin(0);

    // Песок и мелкие камни
    for (let i = 0; i < 25; i++) {
      this.scene.add.ellipse(
        Phaser.Math.Between(0, this.width),
        Phaser.Math.Between(490, 550),
        Phaser.Math.Between(3, 9),
        Phaser.Math.Between(2, 4),
        0xb7a0a0,
        0.35,
      );
    }
  }


}
