import Phaser from 'phaser';
import { button, COLORS, FONT, getState, nouvellePartie } from './ui';

/** Le mur est tombé : fin de la partie. */
export class GameOverScene extends Phaser.Scene {
  constructor() {
    super('GameOver');
  }

  create(): void {
    const { width, height } = this.scale;
    const s = getState(this);
    const style = (size: number, color: string) => ({ fontFamily: FONT, fontSize: `${size}px`, color, align: 'center' });

    this.add.text(width / 2, height / 2 - 120, s.abandon ? 'La colonie est abandonnée' : 'La colonie est tombée', style(44, COLORS.danger))
      .setOrigin(0.5);
    this.add
      .text(width / 2, height / 2 - 40,
        (s.abandon
          ? `Les derniers colons quittent le Whorag au jour ${s.jour}.\n`
          : `Le Whorag a repris ses terres au jour ${s.jour}.\n`) +
        `Héros encore debout : ${s.heros.length}   ·   Troupes : ${s.troupes.length}`,
        style(20, COLORS.texteDoux))
      .setOrigin(0.5)
      .setLineSpacing(10);

    button(this, width / 2, height / 2 + 90, 'Nouvelle partie', () => {
      nouvellePartie(this);
      this.scene.start('City');
    });
  }
}
