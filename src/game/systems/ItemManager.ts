import Phaser from 'phaser';

export type ItemKind = 'fish' | 'goldenFish' | 'bones' | 'shield';
interface FallingItem { view: Phaser.GameObjects.Container; kind: ItemKind }

/** Полный цикл предметов: расписание, выбор и создание, падение, подбор и очистка. */
export class ItemManager {
  private items: FallingItem[] = [];
  private spawnTimer?: Phaser.Time.TimerEvent;
  private readonly fishTextureKeys = [
    'fish-blue', 'fish-orange', 'fish-purple', 'fish-teal', 'fish-pink',
  ];

  constructor(
    private readonly scene: Phaser.Scene,
    private readonly canSpawn: () => boolean,
    private readonly getPhase: () => number,
    private readonly getArenaBounds: () => { left: number; right: number },
    private readonly getBonesChance: () => number,
  ) {}

  startSpawnTimer(delay: number): void {
    this.stopSpawnTimer();
    this.spawnTimer = this.scene.time.addEvent({
      delay, loop: true, callback: () => this.spawnRandomItem(),
    });
  }

  stopSpawnTimer(): void {
    this.spawnTimer?.remove();
    this.spawnTimer = undefined;
  }

  getSpawnTimer(): Phaser.Time.TimerEvent | undefined { return this.spawnTimer; }

  private spawnRandomItem(): void {
    if (!this.canSpawn()) return;
    const bounds = this.getArenaBounds();
    const margin = this.getPhase() >= 5 ? 85 : 25;
    const minX = Math.min(bounds.left + margin, bounds.right - margin);
    const maxX = Math.max(bounds.left + margin, bounds.right - margin);
    const x = Phaser.Math.Between(minX, maxX);
    const roll = Math.random();
    const bonesChance = this.getBonesChance();
    const shieldChance = 0.02;
    const goldenFishChance = 0.025;

    const kind: ItemKind = roll < bonesChance
      ? 'bones'
      : roll < bonesChance + shieldChance
        ? 'shield'
        : roll < bonesChance + shieldChance + goldenFishChance
          ? 'goldenFish'
          : 'fish';

    const texture = kind === 'goldenFish'
      ? 'fish-gold'
      : Phaser.Utils.Array.GetRandom(this.fishTextureKeys);

    this.spawnItem(x, -25, kind, texture);
  }

  spawnItem(x: number, y: number, kind: ItemKind, fishTextureKey: string): void {
    const view = kind === 'bones'
      ? this.createBones(x, y)
      : kind === 'shield'
        ? this.createShield(x, y)
        : this.createFish(x, y, fishTextureKey, kind === 'goldenFish');
    this.items.push({ view, kind });
    this.scene.tweens.add({ targets: view, angle: kind === 'bones' ? -8 : 8, duration: 800, yoyo: true, repeat: -1 });
  }

  update(seconds: number, fallSpeed: number, catX: number, catY: number,
    catchDistance: number, onCatch: (kind: ItemKind) => void, despawnY: number): void {
    for (let i = this.items.length - 1; i >= 0; i--) {
      const item = this.items[i];
      item.view.y += fallSpeed * seconds;
      const distance = Phaser.Math.Distance.Between(catX, catY, item.view.x, item.view.y);
      if (distance < catchDistance) {
        this.removeItem(i);
        onCatch(item.kind);
        // Обработчик подбора может завершить игру и очистить весь список.
        if (this.items.length === 0) return;
        continue;
      }
      if (item.view.y > despawnY) this.removeItem(i);
    }
  }

  clear(): void {
    this.items.forEach(item => item.view.destroy());
    this.items = [];
  }

  private createFish(x: number, y: number, textureKey: string, isGolden = false): Phaser.GameObjects.Container {
    const sprite = this.scene.add.image(0, 0, textureKey).setDisplaySize(48, 38);

    if (!isGolden) {
      const fish = this.scene.add.container(x, y, [sprite]);
      fish.setRotation(Phaser.Math.FloatBetween(-0.15, 0.15));
      return fish;
    }

    // Золотая рыбка всегда появляется внутри отдельного круглого значка.
    const glow = this.scene.add.circle(0, 0, 32, 0xffd76a, 0.2)
      .setStrokeStyle(3, 0xffe6a3, 0.95);
    const fish = this.scene.add.container(x, y, [glow, sprite]);
    fish.setScale(1.08);
    fish.setRotation(Phaser.Math.FloatBetween(-0.15, 0.15));

    this.scene.tweens.add({
      targets: glow,
      alpha: 0.55,
      scaleX: 1.12,
      scaleY: 1.12,
      duration: 650,
      yoyo: true,
      repeat: -1,
      ease: 'Sine.easeInOut',
    });

    return fish;
  }

  private createShield(x: number, y: number): Phaser.GameObjects.Container {
    const background = this.scene.add.circle(0, 0, 27, 0x183f5b, 0.96)
      .setStrokeStyle(3, 0x8be7ff, 1);
    const emblem = this.scene.add.graphics();
    emblem.fillStyle(0x38a9d8, 1);
    emblem.lineStyle(2, 0xe4fbff, 1);
    emblem.beginPath();
    emblem.moveTo(0, -18);
    emblem.lineTo(12, -12);
    emblem.lineTo(10, 2);
    emblem.lineTo(0, 12);
    emblem.lineTo(-10, 2);
    emblem.lineTo(-12, -12);
    emblem.closePath();
    emblem.fillPath();
    emblem.strokePath();
    return this.scene.add.container(x, y, [background, emblem]);
  }

  private createBones(x: number, y: number): Phaser.GameObjects.Container {
    const sprite = this.scene.add.image(0, 0, 'fish-bone').setDisplaySize(48, 32);
    return this.scene.add.container(x, y, [sprite]);
  }

  private removeItem(index: number): void {
    this.items[index].view.destroy();
    this.items.splice(index, 1);
  }
}
