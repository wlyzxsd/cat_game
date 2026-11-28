import Phaser from 'phaser';
import { GAME_CONFIG } from '../gameConfig';

/**
 * Хранит расчёты, связанные с фазами игры.
 * Не управляет отображением и не меняет состояние GameScene.
 */
export class PhaseManager {
  getPhase(score: number): number {
    const thresholds = [
      GAME_CONFIG.phase2Score,
      GAME_CONFIG.phase3Score,
      GAME_CONFIG.phase4Score,
      GAME_CONFIG.phase5Score,
      GAME_CONFIG.phase6Score,
      GAME_CONFIG.phase7Score,
    ];

    let phase = 1;
    for (let i = 0; i < thresholds.length; i++) {
      if (score >= thresholds[i]) phase = i + 2;
    }

    return phase;
  }

  getProgress(score: number, phase: number): number {
    const thresholds = [
      GAME_CONFIG.phase2Score,
      GAME_CONFIG.phase3Score,
      GAME_CONFIG.phase4Score,
      GAME_CONFIG.phase5Score,
      GAME_CONFIG.phase6Score,
      GAME_CONFIG.phase7Score,
    ];

    const previousThreshold = phase === 1 ? 0 : thresholds[phase - 2];
    const nextThreshold = thresholds[phase - 1];

    return nextThreshold === undefined
      ? 1
      : Phaser.Math.Clamp(
          (score - previousThreshold) /
          (nextThreshold - previousThreshold),
          0,
          1,
        );
  }

  getBonesChance(phase: number): number {
    if (phase === 1) return GAME_CONFIG.bonesChance;
    if (phase === 2) return GAME_CONFIG.phase2BonesChance;
    if (phase === 3) return GAME_CONFIG.phase3BonesChance;
    if (phase === 4) return GAME_CONFIG.phase4BonesChance;
    if (phase === 5) return GAME_CONFIG.phase5BonesChance;
    return GAME_CONFIG.phase6BonesChance;
  }

  getFallSpeed(phase: number, score: number): number {
    // Первые две фазы оставляем с прежней скоростью.
    if (phase <= 2) {
      let earlySpeed =
        GAME_CONFIG.fallSpeed +
        score * GAME_CONFIG.fallSpeedPerFish;
      if (phase === 2) earlySpeed += 25;
      return Math.min(earlySpeed, GAME_CONFIG.maxFallSpeed);
    }

    // С третьей фазы скорость растёт заметно медленнее.
    const speed =
      GAME_CONFIG.fallSpeed +
      score * GAME_CONFIG.phase3FallSpeedPerFish +
      (phase - 3) * 8;

    return Math.min(speed, GAME_CONFIG.maxFallSpeed);
  }

  getSpawnDelay(phase: number): number {
    if (phase === 1) return GAME_CONFIG.spawnDelayMs;
    if (phase === 2) return GAME_CONFIG.phase2SpawnDelayMs;
    if (phase === 3) return GAME_CONFIG.phase3SpawnDelayMs;
    if (phase === 4) return GAME_CONFIG.phase4SpawnDelayMs;
    if (phase === 5) return GAME_CONFIG.phase5SpawnDelayMs;
    return GAME_CONFIG.phase6SpawnDelayMs;
  }
}
