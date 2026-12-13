
import Phaser from 'phaser';
import { GAME_CONFIG } from '../gameConfig';
import type { LocationId, CatId } from '../types/gameTypes';
import { SoundManager } from './SoundManager';

/**
 * Создаёт главное меню и обрабатывает выбор котика и локации.
 * Переходы между экранами выполняет GameScene через callbacks.
 */
export class MenuManager {
  constructor(
    private readonly scene: Phaser.Scene,
    private readonly width: number,
    private readonly height: number,
    private readonly decorations: Phaser.GameObjects.GameObject[],
    private readonly createStars: () => void,
    private readonly soundManager: SoundManager,
  ) {}

  create(
    location: LocationId,
    selectedCat: CatId,
    bestScore: number,
    onSelectLocation: (location: LocationId) => void,
    onSelectCat: (cat: CatId) => void,
  ): void {
    // Светлый ночной узор: звёзды и мягкие орнаментальные круги.
    this.scene.add.rectangle(0, 0, this.width, this.height, 0x17172d).setOrigin(0);
    this.scene.add.rectangle(0, 0, this.width, this.height, 0x28304a, 0.22).setOrigin(0);
    this.createStars();

    // Контурные рыбки в четырёх углах вместо кругового орнамента.
    const drawCornerFish = (x: number, y: number, flipX: boolean, flipY: boolean): void => {
      const fish = this.scene.add.graphics().setPosition(x, y).setDepth(0);
      fish.setScale(flipX ? -1 : 1, flipY ? -1 : 1);
      fish.lineStyle(2, 0x9a86ad, 0.20);
      fish.strokeEllipse(0, 0, 42, 24);
      fish.beginPath();
      fish.moveTo(-20, 0);
      fish.lineTo(-34, -11);
      fish.lineTo(-34, 11);
      fish.closePath();
      fish.strokePath();
      fish.strokeCircle(11, -2, 2);
      this.decorations.push(fish);
    };
    drawCornerFish(65, 76, false, false);
    drawCornerFish(this.width - 65, 76, true, false);
    drawCornerFish(48, this.height - 42, false, true);
    drawCornerFish(this.width - 48, this.height - 42, true, true);

    this.scene.add.text(this.width / 2, 105, 'ВЫБЕРИ КОТИКА', {
      fontFamily: 'Georgia, serif',
      fontSize: '19px',
      color: '#f3e6d4',
      letterSpacing: 2,
      stroke: '#51445f',
      strokeThickness: 1,
    }).setOrigin(0.5);

    this.createCatSelector(selectedCat, location, onSelectCat);

    this.scene.add.text(this.width / 2, 340, 'ВЫБЕРИ ЛОКАЦИЮ, ЧТОБЫ НАЧАТЬ', {
      fontFamily: 'Georgia, serif',
      fontSize: '22px',
      color: '#f4e5d2',
      letterSpacing: 0.5,
      stroke: '#51445f',
      strokeThickness: 1,
    }).setOrigin(0.5);

    const locations = GAME_CONFIG.locations;
    const locationTitles: Record<LocationId, string> = {
      rooftop: 'Закат на крыше',
      europe: 'Старый город',
      seaside: 'Ночной берег',
    };
    const cardWidth = 255;
    const cardY = 445;

    locations.forEach((item, index) => {
      const x = 190 + index * 290;
      const selected = location === item.id;
      const card = this.scene.add.rectangle(
        x, cardY, cardWidth, 104,
        selected ? 0x51445f : 0x302b49, 0.98,
      ).setStrokeStyle(selected ? 2 : 1, selected ? 0xf0ce91 : 0x8c789e);
      card.setInteractive({ useHandCursor: true });

      const name = this.scene.add.text(x, cardY, locationTitles[item.id as LocationId], {
        fontFamily: 'Georgia, serif',
        fontSize: '21px',
        color: '#fff0d9',
        align: 'center',
        stroke: '#45384f',
        strokeThickness: 1,
      }).setOrigin(0.5);

      card.on('pointerover', () => {
        this.soundManager.playHover();
        card.setFillStyle(0x62516b);
        card.setStrokeStyle(2, 0xffdda0);
        name.setColor('#ffffff');
      });
      card.on('pointerout', () => {
        card.setFillStyle(selected ? 0x51445f : 0x302b49);
        card.setStrokeStyle(selected ? 2 : 1, selected ? 0xf0ce91 : 0x8c789e);
        name.setColor('#fff0d9');
      });
      card.on('pointerdown', () => {
        this.soundManager.playClick();
        onSelectLocation(item.id as LocationId);
      });
      this.decorations.push(card, name);
    });

    // Панель движения и кнопка звука на одной горизонтальной линии.
    const controlsWidth = 470;
    const soundButtonSize = 42;
    const controlsGap = 12;
    const totalWidth = controlsWidth + controlsGap + soundButtonSize;
    const rowStart = (this.width - totalWidth) / 2;
    const controlsCenterX = rowStart + controlsWidth / 2;
    const soundCenterX = rowStart + controlsWidth + controlsGap + soundButtonSize / 2;
    const rowY = 570;

    const controlsPanel = this.scene.add.rectangle(
      controlsCenterX, rowY, controlsWidth, 42, 0x29283f, 0.82,
    ).setStrokeStyle(1, 0x7e718f, 0.8);

    const controlsText = this.scene.add.text(
      controlsCenterX, rowY, 'ДВИЖЕНИЕ:  ←  →', {
        fontFamily: 'Georgia, serif',
        fontSize: '17px',
        color: '#e8d8c5',
        letterSpacing: 1,
      },
    ).setOrigin(0.5);

    this.decorations.push(controlsPanel, controlsText);

    this.createSoundToggle(soundCenterX, rowY);

    this.scene.add.text(24, 610, `Рекорд: ${bestScore}`, {
      fontFamily: 'Georgia, serif',
      fontSize: '17px',
      color: '#f0d6a5',
      stroke: '#30263f',
      strokeThickness: 1,
    });
  }

  private createSoundToggle(x: number, y: number): void {
    const background = this.scene.add.rectangle(
      x, y, 42, 42, 0x302b49, 0.98,
    ).setStrokeStyle(1, 0x8c789e);

    const icon = this.scene.add.graphics();

    const drawSpeaker = (enabled: boolean): void => {
      icon.clear();

      icon.lineStyle(2.2, 0xfff0d9, 1);
      icon.fillStyle(0xfff0d9, 1);

      // Корпус динамика.
      icon.beginPath();
      icon.moveTo(x - 11, y - 5);
      icon.lineTo(x - 5, y - 5);
      icon.lineTo(x + 2, y - 11);
      icon.lineTo(x + 2, y + 11);
      icon.lineTo(x - 5, y + 5);
      icon.lineTo(x - 11, y + 5);
      icon.closePath();
      icon.fillPath();

      // Звуковые волны или перечёркивание.
      icon.lineStyle(2, 0xfff0d9, 1);

      if (enabled) {
        icon.beginPath();
        icon.arc(x + 1, y, 9, -0.85, 0.85, false);
        icon.strokePath();

        icon.beginPath();
        icon.arc(x + 1, y, 15, -0.75, 0.75, false);
        icon.strokePath();
      } else {
        icon.beginPath();
        icon.moveTo(x - 15, y - 15);
        icon.lineTo(x + 15, y + 15);
        icon.strokePath();
      }
    };

    drawSpeaker(this.soundManager.isEnabled());

    background.setInteractive({ useHandCursor: true });

    background.on('pointerover', () => {
      this.soundManager.playHover();
      background.setFillStyle(0x62516b);
      background.setStrokeStyle(2, 0xffdda0);
    });

    background.on('pointerout', () => {
      background.setFillStyle(0x302b49);
      background.setStrokeStyle(1, 0x8c789e);
    });

    background.on('pointerdown', () => {
      this.soundManager.playClick();
      const nowEnabled = this.soundManager.toggle();
      drawSpeaker(nowEnabled);
    });

    this.decorations.push(background, icon);
  }

  private createCatSelector(
    selectedCat: CatId,
    location: LocationId,
    onSelectCat: (cat: CatId) => void,
  ): void {
    const options: Array<{ id: CatId; texture: string; x: number }> = [
      { id: 'calico', texture: 'cat-calico', x: 390 },
      { id: 'black', texture: 'cat-black', x: 570 },
    ];

    options.forEach(option => {
      const selected = selectedCat === option.id;
      const card = this.scene.add.rectangle(
        option.x, 220, 145, 112,
        selected ? 0x51445f : 0x302b49, 0.97,
      ).setStrokeStyle(selected ? 2 : 1, selected ? 0xf0ce91 : 0x8c789e);

      const icon = this.scene.add.image(option.x, 220, option.texture).setDisplaySize(68, 68);
      this.scene.tweens.add({
        targets: icon,
        y: 213,
        duration: 1250 + (option.id === 'black' ? 180 : 0),
        yoyo: true,
        repeat: -1,
        ease: 'Sine.easeInOut',
      });

      card.setInteractive({ useHandCursor: true });
      icon.setInteractive({ useHandCursor: true });

      const choose = (): void => {
        this.soundManager.playClick();
        onSelectCat(option.id);
      };

      card.on('pointerover', () => {
        this.soundManager.playHover();
        card.setFillStyle(0x62516b);
        card.setStrokeStyle(2, 0xffdda0);
      });
      card.on('pointerout', () => {
        card.setFillStyle(selected ? 0x51445f : 0x302b49);
        card.setStrokeStyle(selected ? 2 : 1, selected ? 0xf0ce91 : 0x8c789e);
      });
      card.on('pointerdown', choose);
      icon.on('pointerdown', choose);
      this.decorations.push(card, icon);
    });
  }
}
