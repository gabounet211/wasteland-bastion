import Phaser from 'phaser';
import { finirJournee, JOURS_ENTRE_VAGUES } from '../game/state';
import { button, COLORS, getState, setState } from './ui';

/** Gestion de la colonie : ressources, construction et recrutement (à venir). */
export class CityScene extends Phaser.Scene {
  constructor() {
    super('City');
  }

  create(): void {
    const { width, height } = this.scale;
    const s = getState(this);

    this.add
      .text(width / 2, 60, 'Colonie du Whorag', {
        fontFamily: 'Georgia, serif',
        fontSize: '40px',
        color: COLORS.texte,
      })
      .setOrigin(0.5);

    const prochaineVague = JOURS_ENTRE_VAGUES - (s.jour % JOURS_ENTRE_VAGUES);
    const r = s.ressources;
    const lignes = [
      `Jour ${s.jour}`,
      `Mur : ${s.murPv} / ${s.murPvMax}`,
      `Or ${r.or}   Bois ${r.bois}   Pierre ${r.pierre}   Nourriture ${r.nourriture}`,
      prochaineVague === JOURS_ENTRE_VAGUES ? '' : `Prochaine horde dans ${prochaineVague} jour(s)`,
    ];
    this.add
      .text(width / 2, 160, lignes.join('\n'), {
        fontFamily: 'Georgia, serif',
        fontSize: '22px',
        color: COLORS.texteDoux,
        align: 'center',
        lineSpacing: 10,
      })
      .setOrigin(0.5, 0);

    button(this, width / 2 - 170, height - 100, 'Lancer une sortie', () => {
      setState(this, { ...s, phase: 'sortie' });
      this.scene.start('Battle');
    });

    button(this, width / 2 + 170, height - 100, 'Finir la journée', () => {
      const next = finirJournee(s);
      setState(this, next);
      this.scene.start(next.phase === 'vague' ? 'Battle' : 'City');
    });
  }
}
