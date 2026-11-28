export const GAME_CONFIG = {
  // Игровое поле
  width: 960,
  height: 640,

  // Котик
  catSpeed: 390,
  startLives: 3,
  catchDistance: 48,

  // Предметы
  spawnDelayMs: 950,
  bonesChance: 0.22,
  fallSpeed: 190,
  fallSpeedPerFish: 5,
  maxFallSpeed: 500,
  phase3FallSpeedPerFish: 1.6,

  // Фаза 2 — ночная суета (оставлена без изменений)
  phase2Score: 10,
  phase2SpawnDelayMs: 700,
  phase2BonesChance: 0.32,

  // Фаза 3 — бабушки немного сужают арену
  phase3Score: 24,
  phase3SpawnDelayMs: 650,
  phase3BonesChance: 0.38,
  grannySpeed: 34,
  phase3ArenaMinWidth: 570,

  // Фаза 4 — бабушки сильнее сужают арену
  phase4Score: 42,
  phase4SpawnDelayMs: 620,
  phase4BonesChance: 0.43,
  grannySpeedFinal: 62,
  phase4ArenaMinWidth: 430,

  // Фаза 5 — ведьмы сужают арену
  phase5Score: 62,
  phase5SpawnDelayMs: 600,
  phase5BonesChance: 0.45,
  witchBoundarySpeed: 54,
  phase5ArenaMinWidth: 390,

  // Фаза 6 — ведьмы летают у краёв арены
  phase6Score: 84,
  phase6SpawnDelayMs: 580,
  phase6BonesChance: 0.46,
  witchHorizontalSpeed: 0.85,
  witchVerticalSpeed: 1.25,

  // Фаза 7 — ведьмы выполняют налёты
  phase7Score: 110,

  // Локации
  locations: [
    {
      id: 'rooftop',
      name: 'Лунная крыша',
      subtitle: 'Под светом ночной луны',
    },
    {
      id: 'europe',
      name: 'Старый город',
      subtitle: 'Тихие улочки Европы',
    },
    {
      id: 'seaside',
      name: 'Ночной берег',
      subtitle: 'Там, где встречаются море и звёзды',
    },
  ],

  // Визуальная палитра
  colors: {
    background: 0x100e20,
    panel: 0x211b35,
    panelLight: 0x302542,
    text: '#eee8f5',
    muted: '#aaa0bb',
    accent: '#c5a5d8',
    gold: '#e8c78b',
    danger: '#d98291',
    life: '#dc91a5',
  },

  // Мобильное управление
  touchDeadZone: 12,

  // Сохранение
  storageKey: 'cat-game-best-score',
  soundStorageKey: 'cat-game-sound',
} as const;
