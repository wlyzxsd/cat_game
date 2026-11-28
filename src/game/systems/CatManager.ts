import Phaser from 'phaser';
import { GAME_CONFIG } from '../gameConfig';
import type { CatId, ScreenState } from '../types/gameTypes';

/** Визуал котика и всё его управление: клавиатура, касание и границы арены. */
export class CatManager {
  private readonly catTextureKeys: Record<CatId, string> = {
    black: 'cat-black',
    calico: 'cat-calico',
  };
  private cat!: Phaser.GameObjects.Container;
  private cursors!: Phaser.Types.Input.Keyboard.CursorKeys;
  private wasd!: Record<'left' | 'right', Phaser.Input.Keyboard.Key>;
  private pointerTarget: number | null = null;
  private pointerActive = false;

  constructor(
    private readonly scene: Phaser.Scene,
    private readonly groundY: number,
    private readonly getState: () => ScreenState,
    private readonly getArenaBounds: () => { left: number; right: number },
  ) {}

  createCat(x: number, y: number, selectedCat: CatId): Phaser.GameObjects.Container {
    const shadow = this.scene.add.ellipse(0, 0, 76, 12, 0x090b16, 0.38);
    const sprite = this.scene.add.image(0, -42, this.catTextureKeys[selectedCat]).setDisplaySize(92, 92);
    this.cat = this.scene.add.container(x, y, [shadow, sprite]);

    this.scene.tweens.add({
      targets: sprite, y: -46, duration: 1000, yoyo: true, repeat: -1,
      ease: 'Sine.easeInOut',
      onUpdate: () => { sprite.y = Math.round(sprite.y); },
    });
    return this.cat;
  }

  createControls(): void {
    const keyboard = this.scene.input.keyboard;
    if (!keyboard) throw new Error('Keyboard input is unavailable.');
    this.cursors = keyboard.createCursorKeys();
    this.wasd = keyboard.addKeys({
      left: Phaser.Input.Keyboard.KeyCodes.A,
      right: Phaser.Input.Keyboard.KeyCodes.D,
    }) as Record<'left' | 'right', Phaser.Input.Keyboard.Key>;

    this.scene.input.on('pointerdown', (pointer: Phaser.Input.Pointer) => {
      if (this.getState() !== 'playing') return;

      // Верхняя полоса оставлена для HUD и кнопки паузы.
      if (pointer.y > 100 && pointer.y < this.groundY) {
        this.pointerActive = true;
        this.pointerTarget = pointer.x;
      }
    });

    this.scene.input.on('pointermove', (pointer: Phaser.Input.Pointer) => {
      if (this.getState() === 'playing' && pointer.isDown && this.pointerActive) {
        this.pointerTarget = pointer.x;
      }
    });

    const stopTouchControl = (): void => {
      this.pointerActive = false;
      this.pointerTarget = null;
    };

    this.scene.input.on('pointerup', stopTouchControl);
    this.scene.input.on('pointerupoutside', stopTouchControl);
    this.scene.input.on('gameout', stopTouchControl);
  }

  move(seconds: number): void {
    let direction = 0;
    if (this.cursors.left.isDown || this.wasd.left.isDown) direction--;
    if (this.cursors.right.isDown || this.wasd.right.isDown) direction++;

    if (direction !== 0) {
      this.cat.x += direction * GAME_CONFIG.catSpeed * seconds;
    } else if (this.pointerTarget !== null) {
      const difference = this.pointerTarget - this.cat.x;
      if (Math.abs(difference) > GAME_CONFIG.touchDeadZone) {
        this.cat.x += Math.sign(difference) * Math.min(
          Math.abs(difference), GAME_CONFIG.catSpeed * seconds * 1.4,
        );
      }
    }

    this.keepCatInArena();
    this.cat.setScale(this.cat.scaleX, 1);
  }

  keepCatInArena(): void {
    const bounds = this.getArenaBounds();
    this.cat.x = Phaser.Math.Clamp(this.cat.x, bounds.left + 35, bounds.right - 35);
  }
}
