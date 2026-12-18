import Phaser from 'phaser';
import { button, COLORS, getState, setState } from './ui';

/**
 * Combat automatique. Deux modes partageront le même moteur :
 * - vague : une horde attaque le mur de la colonie ;
 * - sortie : l'armée du joueur affronte une armée ennemie dans le Wasteland.
 * Pour l'étape 1, c'est un écran provisoire.
 */
export class BattleScene extends Phaser.Scene {
  constructor() {
    super('Battle');
  }

  create(): void {
    const { width, height } = this.scale;
    const s = getState(this);
    const titre = s.phase === 'vague' ? 'Une horde attaque le mur !' : 'Sortie dans le Wasteland';

    this.add
      .text(width / 2, height / 2 - 60, titre, {
        fontFamily: 'Georgia, serif',
        fontSize: '36px',
        color: s.phase === 'vague' ? COLORS.danger : COLORS.texte,
      })
      .setOrigin(0.5);

    this.add
      .text(width / 2, height / 2, '(le combat automatique arrive à une prochaine étape)', {
        fontFamily: 'Georgia, serif',
        fontSize: '18px',
        color: COLORS.texteDoux,
      })
      .setOrigin(0.5);

    button(this, width / 2, height - 100, 'Retour à la colonie', () => {
      setState(this, { ...s, phase: 'ville' });
      this.scene.start('City');
    });
  }
}
