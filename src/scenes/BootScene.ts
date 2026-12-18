import Phaser from 'phaser';
import { chargerSprites, preparerSprites } from './sprites';
import { COLORS, FONT } from './ui';

/** Charge les images avant d'ouvrir la colonie. */
export class BootScene extends Phaser.Scene {
  constructor() {
    super('Boot');
  }

  preload(): void {
    const { width, height } = this.scale;
    const t = this.add.text(width / 2, height / 2, 'Chargement…', { fontFamily: FONT, fontSize: '22px', color: COLORS.texteDoux }).setOrigin(0.5);
    this.load.on('progress', (p: number) => t.setText(`Chargement… ${Math.round(p * 100)} %`));
    chargerSprites(this);
  }

  create(): void {
    preparerSprites(this);
    this.scene.start('City');
  }
}
