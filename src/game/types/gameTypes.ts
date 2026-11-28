import Phaser from 'phaser';

export type ItemKind = 'fish' | 'bones';

export type ScreenState =
  | 'menu'
  | 'playing'
  | 'paused'
  | 'gameover';

export type LocationId =
  | 'rooftop'
  | 'europe'
  | 'seaside';

export type CatId = 'black' | 'calico';

export interface FallingItem {
  view: Phaser.GameObjects.Container;
  kind: ItemKind;
}