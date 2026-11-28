
import Phaser from 'phaser';
import { GameScene } from './GameScene';
import { GAME_CONFIG } from './gameConfig';

export function createGame(parent: string): Phaser.Game {
  const config: Phaser.Types.Core.GameConfig = {
    type: Phaser.AUTO,
    parent,
    width: GAME_CONFIG.width,
    height: GAME_CONFIG.height,
    backgroundColor: GAME_CONFIG.colors.background,
    scene: [GameScene],

    scale: {
      mode: Phaser.Scale.FIT,
      autoCenter: Phaser.Scale.CENTER_BOTH,
      width: GAME_CONFIG.width,
      height: GAME_CONFIG.height,
    },

    input: {
      activePointers: 3,
    },

    render: {
      antialias: true,
      pixelArt: false,
      roundPixels: false,
    },

    audio: {
      disableWebAudio: false,
    },
  };

  return new Phaser.Game(config);
}
