import Phaser from 'phaser';
import { GAME_CONFIG } from './gameConfig';
import { track } from '../analytics';

import catBlackUrl from '../assets/cats/cat_black.png';
import catCalicoUrl from '../assets/cats/cat_calico.png';
import granny1Url from '../assets/enemies/granny_1.png';
import granny2Url from '../assets/enemies/granny_2.png';
import granny3Url from '../assets/enemies/granny_3.png';
import witchUrl from '../assets/enemies/witch_3.png';
import rooftopUrl from '../assets/backgrounds/rooftop.png';
import europeUrl from '../assets/backgrounds/europe.png';
import seasideUrl from '../assets/backgrounds/seaside.png';
import fishBlueUrl from '../assets/items/fish_blue.png';
import fishOrangeUrl from '../assets/items/fish_orange.png';
import fishPurpleUrl from '../assets/items/fish_purple.png';
import fishTealUrl from '../assets/items/fish_teal.png';
import fishPinkUrl from '../assets/items/fish_pink.png';
import fishGoldUrl from '../assets/items/fish_gold.png';
import fishBoneUrl from '../assets/items/fish_bone.png';

import type { ScreenState, LocationId, CatId } from './types/gameTypes';
import { BackgroundManager } from './systems/BackgroundManager';
import { CatManager } from './systems/CatManager';
import { EnemyManager } from './systems/EnemyManager';
import { ItemManager, type ItemKind } from './systems/ItemManager';
import { HudManager } from './systems/HudManager';
import { MenuManager } from './systems/MenuManager';
import { GameOverManager } from './systems/GameOverManager';
import { PhaseManager } from './systems/PhaseManager';
import { PauseManager } from './systems/PauseManager';
import { SoundManager } from './systems/SoundManager';

export class GameScene extends Phaser.Scene {
  private state: ScreenState = 'menu';

  private cat!: Phaser.GameObjects.Container;
  private selectedCat: CatId = 'black';
  private decorations: Phaser.GameObjects.GameObject[] = [];
  private backgroundManager!: BackgroundManager;
  private catManager!: CatManager;
  private enemyManager!: EnemyManager;
  private itemManager!: ItemManager;
  private hudManager!: HudManager;
  private menuManager!: MenuManager;
  private gameOverManager!: GameOverManager;
  private phaseManager!: PhaseManager;
  private pauseManager!: PauseManager;
  private soundManager!: SoundManager;

  private score = 0;
  private lives = GAME_CONFIG.startLives;
  private bestScore = 0;
  private phase = 1;

  private location: LocationId = 'rooftop';

  private witchFlightTime = 0;
  private damageCooldown = 0;
  private shieldActive = false;
  private shieldRemainingMs = 0;
  private shieldVisual?: Phaser.GameObjects.Container;

  private leftGranny?: Phaser.GameObjects.Container;
  private rightGranny?: Phaser.GameObjects.Container;

  // Аналитика текущей попытки
  private runId = '';
  private attemptStartedAt = 0;
  private phase2EventSent = false;
  private phase3EventSent = false;

  private readonly width = GAME_CONFIG.width;
  private readonly height = GAME_CONFIG.height;
  private readonly groundY = 612;

  constructor() {
    super('GameScene');
  }

  preload(): void {
    this.load.image('cat-black', catBlackUrl);
    this.load.image('cat-calico', catCalicoUrl);
    this.load.image('granny-1', granny1Url);
    this.load.image('granny-2', granny2Url);
    this.load.image('granny-3', granny3Url);
    this.load.image('witch', witchUrl);
    this.load.image('background-rooftop', rooftopUrl);
    this.load.image('background-europe', europeUrl);
    this.load.image('background-seaside', seasideUrl);
    this.load.image('fish-blue', fishBlueUrl);
    this.load.image('fish-orange', fishOrangeUrl);
    this.load.image('fish-purple', fishPurpleUrl);
    this.load.image('fish-teal', fishTealUrl);
    this.load.image('fish-pink', fishPinkUrl);
    this.load.image('fish-gold', fishGoldUrl);
    this.load.image('fish-bone', fishBoneUrl);
  }

  create(data?: {
    screen?: ScreenState;
    location?: LocationId;
    cat?: CatId;
  }): void {
    this.decorations = [];

    this.score = 0;
    this.lives = GAME_CONFIG.startLives;
    this.phase = 1;

    this.runId = '';
    this.attemptStartedAt = 0;
    this.phase2EventSent = false;
    this.phase3EventSent = false;

    this.damageCooldown = 0;
    this.clearShield();
    this.witchFlightTime = 0;
    this.leftGranny = undefined;
    this.rightGranny = undefined;

    this.bestScore = this.readBestScore();
    this.soundManager = new SoundManager(this);

    this.location = data?.location ?? 'rooftop';
    this.selectedCat = data?.cat ?? this.selectedCat;
    this.state = data?.screen ?? 'menu';

    this.cameras.main.roundPixels = true;

    this.backgroundManager = new BackgroundManager(
      this,
      this.width,
      this.height,
      this.decorations,
    );

    this.enemyManager = new EnemyManager(this, this.width, () => this.phase);
    this.catManager = new CatManager(
      this, this.groundY, () => this.state, () => this.enemyManager.getBounds(),
    );
    this.phaseManager = new PhaseManager();
    this.itemManager = new ItemManager(
      this,
      () => this.state === 'playing',
      () => this.phase,
      () => this.enemyManager.getBounds(),
      () => this.phaseManager.getBonesChance(this.phase),
    );
    this.hudManager = new HudManager(this, this.width);
    this.menuManager = new MenuManager(
      this,
      this.width,
      this.height,
      this.decorations,
      () => this.backgroundManager.createStars(),
      this.soundManager,
    );
    this.gameOverManager = new GameOverManager(
      this,
      this.width,
      this.height,
      this.soundManager,
    );
    this.pauseManager = new PauseManager(
      this,
      this.width,
      this.height,
      () => this.state,
      state => { this.state = state; },
      () => this.itemManager.getSpawnTimer(),
      () => {
        this.scene.restart({
          screen: 'menu',
          location: this.location,
          cat: this.selectedCat,
        });
      },
      this.soundManager,
    );

    this.backgroundManager.drawBackground(
      this.state,
      this.location,
    );

    if (this.state === 'menu') {
      this.showMenu();
      return;
    }

    this.createGame();
    this.startGame();
  }

  update(_time: number, delta: number): void {
    if (this.state !== 'playing') return;

    const seconds = delta / 1000;

    this.damageCooldown = Math.max(
      0,
      this.damageCooldown - delta,
    );

    if (this.shieldActive) {
      this.shieldRemainingMs -= delta;
      if (this.shieldRemainingMs <= 0) this.clearShield();
    }

    this.catManager.move(seconds);
    this.updateItems(seconds);

    if (this.phase >= 3) {
      this.updateGrannies(seconds);
    }

    if (this.phase >= 3) {
      this.enemyManager.checkCollision(
        this.cat, this.phase, this.leftGranny, this.rightGranny,
        this.damageCooldown <= 0, () => this.loseLife(),
      );
    }
  }

  // --------------------------------------------------
  // MENU
  // --------------------------------------------------

  private showMenu(): void {
    this.menuManager.create(
      this.location,
      this.selectedCat,
      this.bestScore,
      location => {
        this.location = location;
        this.scene.restart({
          screen: 'playing',
          location: this.location,
          cat: this.selectedCat,
        });
      },
      cat => {
        this.scene.restart({
          screen: 'menu',
          location: this.location,
          cat,
        });
      },
    );
  }

  // --------------------------------------------------
  // GAME SETUP
  // --------------------------------------------------

  private createGame(): void {
    this.createGround();

    this.cat = this.catManager.createCat(
      this.width / 2,
      this.groundY,
      this.selectedCat,
    );

    this.hudManager.create(this.lives);

    this.pauseManager.createPauseButton();

    if (!this.input.keyboard) {
      throw new Error('Keyboard input is unavailable.');
    }

    this.catManager.createControls();

    this.input.keyboard.on('keydown-ESC', () => {
      this.pauseManager.togglePause();
    });

    this.input.keyboard.on('keydown-P', () => {
      this.pauseManager.togglePause();
    });
  }

  private createGround(): void {
    this.add.rectangle(
      0, this.groundY,
      this.width, this.height - this.groundY,
      0x241d35,
    ).setOrigin(0, 0);

    this.add.rectangle(
      0, this.groundY,
      this.width, 3,
      0x8f7895,
      0.9,
    ).setOrigin(0, 0);

    this.add.rectangle(
      0, this.groundY + 3,
      this.width, 1,
      0x4c3b58,
      0.8,
    ).setOrigin(0, 0);

    for (let x = 24; x < this.width; x += 112) {
      this.add.line(
        x, this.groundY + 9,
        0, 0, 24, 12,
        0x51415e,
        0.35,
      ).setOrigin(0);
    }
  }

  // --------------------------------------------------
  // ITEMS
  // --------------------------------------------------

  private updateItems(seconds: number): void {
    this.itemManager.update(
      seconds,
      this.getFallSpeed(),
      this.cat.x,
      this.cat.y - 45,
      GAME_CONFIG.catchDistance,
      kind => this.catchItem(kind),
      this.height + 40,
    );
  }

  // --------------------------------------------------
  // GAME RULES
  // --------------------------------------------------

  private getFallSpeed(): number {
    return this.phaseManager.getFallSpeed(this.phase, this.score);
  }

  private catchItem(kind: ItemKind): void {
    if (kind === 'shield') {
      this.activateShield();
      this.showPopup('ЩИТ!', '#8be7ff');
      return;
    }

    if (kind === 'fish' || kind === 'goldenFish') {
      this.soundManager.playCatch();
      const points = kind === 'goldenFish' ? 2 : 1;
      this.score += points;

      this.hudManager.setScore(this.score);

      this.showPopup(`+${points}`, kind === 'goldenFish' ? '#ffd76a' : '#e8c78b');

      this.updatePhase();

      return;
    }

    this.loseLife();
  }

  private updatePhase(): void {
    const nextPhase = this.phaseManager.getPhase(this.score);

    if (nextPhase !== this.phase) {
      this.phase = nextPhase;
      this.onPhaseChanged();
    }

    const progress = this.phaseManager.getProgress(
      this.score,
      this.phase,
    );

    this.hudManager.setProgress(progress);
  }

  private onPhaseChanged(): void {
    this.soundManager.playPhaseUp();

    const names = [
      '',
      'СПОКОЙНАЯ НОЧЬ',
      'НОЧНАЯ СУЕТА',
      'БАБУШКИ НА ОХОТЕ',
      'БАБУШКИ ТЕСНЯТ',
      'ВЕДЬМЫ НА КРЫШЕ',
      'ЛЕТАЮЩИЕ ВЕДЬМЫ',
      '',
    ];

    this.hudManager.setPhase(this.phase);

    // Отправляем события достижения фаз один раз за попытку.
    const elapsedSec = Math.floor(
      (Date.now() - this.attemptStartedAt) / 1000,
    );

    if (this.phase === 2 && !this.phase2EventSent) {
      this.phase2EventSent = true;

      track('phase_2_reached', {
        run_id: this.runId,
        score: this.score,
        elapsed_sec: elapsedSec,
      });
    }

    if (this.phase === 3 && !this.phase3EventSent) {
      this.phase3EventSent = true;

      track('phase_3_reached', {
        run_id: this.runId,
        score: this.score,
        elapsed_sec: elapsedSec,
      });
    }

    this.cameras.main.flash(450, 215, 185, 210, false);
    this.showBanner(`ФАЗА ${this.phase}`, names[this.phase]);

    if (this.phase === 3 && !this.leftGranny) {
      const grannies = this.enemyManager.createGrannies(this.groundY);
      this.leftGranny = grannies.left;
      this.rightGranny = grannies.right;
    }

    if (this.phase === 5) {
      this.enemyManager.replaceGranniesWithWitches(
        this.leftGranny,
        this.rightGranny,
      );
    }

    if (this.phase === 6) {
      this.witchFlightTime = 0;
      if (this.leftGranny) this.tweens.killTweensOf(this.leftGranny);
      if (this.rightGranny) this.tweens.killTweensOf(this.rightGranny);
    }

    if (this.phase === 7) {
      this.witchFlightTime = 0;
      this.enemyManager.startPhaseSeven();
    }

    this.itemManager.startSpawnTimer(this.phaseManager.getSpawnDelay(this.phase));
  }

  private loseLife(): void {
    if (this.damageCooldown > 0) return;

    if (this.shieldActive) {
      this.clearShield();
      this.damageCooldown = 1100;
      return;
    }

    this.damageCooldown = 1100;
    this.soundManager.playLifeLost();
    this.lives--;

    this.hudManager.setLives(this.lives);

    this.showPopup('-1 ♥', '#df8191');

    this.cameras.main.shake(160, 0.004);

    this.tweens.add({
      targets: this.cat,
      alpha: 0.25,
      duration: 100,
      yoyo: true,
      repeat: 3,
      onComplete: () => this.cat.setAlpha(1),
    });

    if (this.lives <= 0) {
      this.endGame();
    }
  }

  private activateShield(): void {
    this.clearShield();
    this.shieldActive = true;

    const aura = this.add.circle(0, -45, 58, 0x5bdcff, 0.12)
      .setStrokeStyle(3, 0x8be7ff, 0.95);
    const emblem = this.add.graphics();
    emblem.fillStyle(0x38a9d8, 1);
    emblem.lineStyle(3, 0xe4fbff, 1);
    emblem.beginPath();
    emblem.moveTo(0, -119);
    emblem.lineTo(16, -112);
    emblem.lineTo(13, -96);
    emblem.lineTo(0, -87);
    emblem.lineTo(-13, -96);
    emblem.lineTo(-16, -112);
    emblem.closePath();
    emblem.fillPath();
    emblem.strokePath();

    this.shieldVisual = this.add.container(0, 0, [aura, emblem]);
    this.cat.add(this.shieldVisual);

    this.tweens.add({
      targets: aura,
      alpha: 0.32,
      scaleX: 1.06,
      scaleY: 1.06,
      duration: 500,
      yoyo: true,
      repeat: -1,
      ease: 'Sine.easeInOut',
    });

    this.shieldRemainingMs = 10000;
  }

  private clearShield(): void {
    this.shieldActive = false;
    this.shieldRemainingMs = 0;
    this.shieldVisual?.destroy();
    this.shieldVisual = undefined;
  }

  private showPopup(text: string, color: string): void {
    const popup = this.add.text(
      this.cat.x,
      this.cat.y - 125,
      text,
      {
        fontFamily: 'Georgia, serif',
        fontSize: '26px',
        color,
      },
    ).setOrigin(0.5);

    this.tweens.add({
      targets: popup,
      y: popup.y - 50,
      alpha: 0,
      duration: 850,
      onComplete: () => popup.destroy(),
    });
  }

  private showBanner(title: string, _subtitle: string): void {
    const background = this.add.rectangle(
      this.width / 2,
      220,
      360, 86,
      0x30283f,
      0.62,
    ).setStrokeStyle(1, 0xd8bd8a, 0.72);

    const phaseMatch = title.match(/^(ФАЗА)\s+(\d+)$/);
    const word = phaseMatch?.[1] ?? title;
    const number = phaseMatch?.[2];

    const wordText = this.add.text(
      0,
      220,
      word,
      {
        fontFamily: 'Georgia, serif',
        fontSize: '24px',
        color: '#f5dfb5',
        stroke: '#49334f',
        strokeThickness: 2,
      },
    ).setOrigin(0, 0.5);

    const bannerParts: Phaser.GameObjects.GameObject[] = [
      background,
      wordText,
    ];

    if (number) {
      const numberText = this.add.text(
        0,
        215,
        number,
        {
          fontFamily: 'Georgia, serif',
          fontSize: '33px',
          color: '#f5dfb5',
          stroke: '#49334f',
          strokeThickness: 2,
        },
      ).setOrigin(0, 0.5);

      const gap = 7;
      const totalWidth = wordText.width + gap + numberText.width;
      const left = this.width / 2 - totalWidth / 2;

      wordText.setX(left);
      numberText.setX(left + wordText.width + gap);
      bannerParts.push(numberText);
    } else {
      wordText.setX(this.width / 2 - wordText.width / 2);
    }

    const group = this.add.container(
      0, 0,
      bannerParts,
    ).setAlpha(0).setScale(0.88);

    this.tweens.add({
      targets: group,
      alpha: 1,
      scale: 1,
      duration: 350,
      ease: 'Back.easeOut',
    });

    this.tweens.add({
      targets: group,
      alpha: 0,
      delay: 1900,
      duration: 400,
      onComplete: () => group.destroy(),
    });
  }

  // --------------------------------------------------
  // GRANNIES
  // --------------------------------------------------

  private updateGrannies(seconds: number): void {
    if (!this.leftGranny || !this.rightGranny) return;

    if (this.phase >= 6) this.witchFlightTime += seconds;
    const horizontalWave = this.phase >= 6
      ? Math.sin(this.witchFlightTime * GAME_CONFIG.witchHorizontalSpeed)
      : 0;
    const verticalWave = this.phase >= 6
      ? Math.sin(this.witchFlightTime * GAME_CONFIG.witchVerticalSpeed)
      : 0;

    this.enemyManager.update(
      seconds, this.phase, horizontalWave, verticalWave, this.groundY,
      this.leftGranny, this.rightGranny,
      () => this.catManager.keepCatInArena(),
      this.cat.x,
    );
  }

  // --------------------------------------------------
  // SPAWNING
  // --------------------------------------------------

  private startGame(): void {
    this.state = 'playing';

    // Создаём отдельный ID для каждой новой попытки.
    this.runId = crypto.randomUUID();
    this.attemptStartedAt = Date.now();
    this.phase2EventSent = false;
    this.phase3EventSent = false;

    track('game_start', {
      run_id: this.runId,
    });

    this.itemManager.startSpawnTimer(this.phaseManager.getSpawnDelay(this.phase));
  }

  // --------------------------------------------------
  // GAME OVER
  // --------------------------------------------------

  private endGame(): void {
    this.state = 'gameover';
    this.itemManager.stopSpawnTimer();

    const durationSec = Math.floor(
      (Date.now() - this.attemptStartedAt) / 1000,
    );

    track('game_over', {
      run_id: this.runId,
      score: this.score,
      phase: this.phase,
      duration_sec: durationSec,
      outcome: 'defeat',
    });

    // Сохраняем рекорд, если текущий результат оказался выше.
    this.bestScore = Math.max(this.bestScore, this.score);
    this.saveBestScore();
    this.itemManager.clear();

    this.gameOverManager.show(
      this.score,
      this.bestScore,
      () => {
        track('restart', {
          run_id: this.runId,
        });

        this.scene.restart({
          screen: 'playing',
          location: this.location,
          cat: this.selectedCat,
        });
      },
      () => {
        this.scene.restart({
          screen: 'menu',
          location: this.location,
          cat: this.selectedCat,
        });
      },
    );
  }

  // --------------------------------------------------
  // RECORD
  // --------------------------------------------------

  private readBestScore(): number {
    try {
      return Number(
        localStorage.getItem(
          GAME_CONFIG.storageKey,
        ) ?? 0,
      );
    } catch {
      return 0;
    }
  }

  private saveBestScore(): void {
    try {
      localStorage.setItem(
        GAME_CONFIG.storageKey,
        String(this.bestScore),
      );
    } catch {
      // Игра продолжит работать, даже если хранилище недоступно.
    }
  }
}
