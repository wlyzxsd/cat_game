import Phaser from 'phaser';
import { GAME_CONFIG } from '../gameConfig';

type ArenaBounds = { left: number; right: number };
type WitchSide = 'left' | 'right';

/** Создание и поведение противников, границ арены и проверка столкновений. */
export class EnemyManager {
  private bounds: ArenaBounds = { left: 45, right: 915 };
  private nextSwoopIn = 3.2;
  private swoopSide: WitchSide = 'left';
  private swoopProgress = 0;
  private swoopActive = false;
  private swoopStartX = 0;
  private swoopStartY = 0;
  private swoopTargetX = 0;
  private swoopTargetY = 0;
  private swoopBaseX = 0;
  private swoopBaseY = 0;

  constructor(
    private readonly scene: Phaser.Scene,
    private readonly width: number,
    private readonly getPhase: () => number,
  ) {}

  resetArena(): void { this.bounds = { left: 45, right: 915 }; }
  getBounds(): ArenaBounds { return { ...this.bounds }; }

  startPhaseSeven(): void {
    this.nextSwoopIn = 2.4;
    this.swoopSide = 'left';
    this.swoopProgress = 0;
    this.swoopActive = false;
  }

  createGrannies(groundY: number): { left: Phaser.GameObjects.Container; right: Phaser.GameObjects.Container } {
    const left = this.createGranny(this.bounds.left, 1, groundY);
    const right = this.createGranny(this.bounds.right, -1, groundY);
    this.scene.tweens.add({
      targets: [left, right], y: groundY - 3, duration: 700,
      yoyo: true, repeat: -1, ease: 'Sine.easeInOut',
    });
    return { left, right };
  }

  replaceGranniesWithWitches(left?: Phaser.GameObjects.Container, right?: Phaser.GameObjects.Container): void {
    [left, right].forEach(enemy => {
      const sprite = enemy?.list[0];
      if (sprite instanceof Phaser.GameObjects.Image) {
        sprite.setTexture('witch').setDisplaySize(92, 92);
      }
    });
  }

  update(seconds: number, phase: number, horizontalWave: number, verticalWave: number, groundY: number,
    leftEnemy?: Phaser.GameObjects.Container, rightEnemy?: Phaser.GameObjects.Container,
    keepCatInArena?: () => void, catX = this.width / 2): void {
    if (!leftEnemy || !rightEnemy) return;

    if (phase === 6 || phase === 7) {
      this.bounds.left = 250 + horizontalWave * 25;
      this.bounds.right = this.width - 250 - horizontalWave * 25;
      const leftBaseY = groundY - (35 + (verticalWave + 1) * 60);
      const rightBaseY = groundY - (120 - (verticalWave + 1) * 35);

      leftEnemy.x = this.bounds.left;
      rightEnemy.x = this.bounds.right;
      leftEnemy.y = leftBaseY;
      rightEnemy.y = rightBaseY;

      if (phase === 7) {
        this.updateWitchSwoop(seconds, catX, groundY, leftEnemy, rightEnemy,
          leftBaseY, rightBaseY);
      } else {
        this.swoopActive = false;
      }

      keepCatInArena?.();
      return;
    }

    const speed = phase === 4 ? GAME_CONFIG.grannySpeedFinal
      : phase === 5 ? GAME_CONFIG.witchBoundarySpeed : GAME_CONFIG.grannySpeed;
    this.bounds.left += speed * seconds;
    this.bounds.right -= speed * seconds;
    const minimum = phase === 3 ? GAME_CONFIG.phase3ArenaMinWidth
      : phase === 4 ? GAME_CONFIG.phase4ArenaMinWidth : GAME_CONFIG.phase5ArenaMinWidth;
    if (this.bounds.right - this.bounds.left < minimum) {
      this.bounds.left = (this.width - minimum) / 2;
      this.bounds.right = this.bounds.left + minimum;
    }
    leftEnemy.x = this.bounds.left;
    rightEnemy.x = this.bounds.right;
    leftEnemy.y = groundY;
    rightEnemy.y = groundY;
    keepCatInArena?.();
  }

  private updateWitchSwoop(seconds: number, catX: number, groundY: number,
    leftEnemy: Phaser.GameObjects.Container, rightEnemy: Phaser.GameObjects.Container,
    leftBaseY: number, rightBaseY: number): void {
    const witch = this.swoopSide === 'left' ? leftEnemy : rightEnemy;
    const baseX = this.swoopSide === 'left' ? this.bounds.left : this.bounds.right;
    const baseY = this.swoopSide === 'left' ? leftBaseY : rightBaseY;

    if (!this.swoopActive) {
      this.nextSwoopIn -= seconds;
      if (this.nextSwoopIn > 0) return;

      this.swoopActive = true;
      this.swoopProgress = 0;
      this.swoopStartX = baseX;
      this.swoopStartY = baseY;
      this.swoopBaseX = baseX;
      this.swoopBaseY = baseY;
      this.swoopTargetX = Phaser.Math.Clamp(catX, 100, this.width - 100);
      this.swoopTargetY = groundY + 3;
    }

    this.swoopProgress = Math.min(1, this.swoopProgress + seconds / 1.25);
    const progress = this.swoopProgress;
    const diving = progress < 0.52;
    const segmentProgress = diving ? progress / 0.52 : (progress - 0.52) / 0.48;
    const eased = Phaser.Math.Easing.Sine.InOut(segmentProgress);

    if (diving) {
      witch.x = Phaser.Math.Linear(this.swoopStartX, this.swoopTargetX, eased);
      witch.y = Phaser.Math.Linear(this.swoopStartY, this.swoopTargetY, eased);
    } else {
      witch.x = Phaser.Math.Linear(this.swoopTargetX, this.swoopBaseX, eased);
      witch.y = Phaser.Math.Linear(this.swoopTargetY, this.swoopBaseY, eased);
    }

    if (progress >= 1) {
      witch.x = this.swoopBaseX;
      witch.y = this.swoopBaseY;
      this.swoopActive = false;
      this.swoopSide = this.swoopSide === 'left' ? 'right' : 'left';
      this.nextSwoopIn = Phaser.Math.FloatBetween(2.8, 3.8);
    }
  }

  checkCollision(cat: Phaser.GameObjects.Container, phase: number,
    leftEnemy: Phaser.GameObjects.Container | undefined, rightEnemy: Phaser.GameObjects.Container | undefined,
    canTakeDamage: boolean, onCollision: () => void): void {
    if (!canTakeDamage) return;
    const bounds = this.bounds;
    if (phase >= 6 && leftEnemy && rightEnemy) {
      const catCenterY = cat.y - 45;
      const hitWidth = phase === 7 ? 58 : 52;
      const hitHeight = phase === 7 ? 72 : 66;
      for (const enemy of [leftEnemy, rightEnemy]) {
        const horizontalDistance = Math.abs(cat.x - enemy.x);
        const verticalDistance = Math.abs(catCenterY - (enemy.y - 48));
        if (horizontalDistance < hitWidth && verticalDistance < hitHeight) { onCollision(); return; }
      }
      return;
    }
    if (Math.abs(cat.x - bounds.left) < 48 || Math.abs(bounds.right - cat.x) < 48) onCollision();
  }

  private createGranny(x: number, direction: number, groundY: number): Phaser.GameObjects.Container {
    const frames = ['granny-1', 'granny-2', 'granny-3'];
    const sprite = this.scene.add.image(0, -48, frames[0]).setDisplaySize(76, 100).setFlipX(direction < 0);
    let frameIndex = 0;
    this.scene.time.addEvent({
      delay: 220, loop: true,
      callback: () => {
        if (this.getPhase() >= 4 || !sprite.active) return;
        frameIndex = (frameIndex + 1) % frames.length;
        sprite.setTexture(frames[frameIndex]);
      },
    });
    return this.scene.add.container(x, groundY, [sprite]);
  }
}
