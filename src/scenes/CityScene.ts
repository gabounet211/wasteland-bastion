import Phaser from 'phaser';
import { BUILDINGS } from '../data/buildings';
import { RESOURCE_IDS, RESOURCES } from '../data/resources';
import { ameliorer, coutAmelioration, finirJournee, formatCout, peutPayer, productionJournaliere } from '../game/economy';
import { JOURS_ENTRE_VAGUES, murPvMax } from '../game/state';
import { button, COLORS, getState, setState } from './ui';

const FONT = 'Georgia, serif';

/** Gestion de la colonie : ressources et bâtiments. Le recrutement viendra à l'étape 3. */
export class CityScene extends Phaser.Scene {
  constructor() {
    super('City');
  }

  create(): void {
    const { width, height } = this.scale;
    const s = getState(this);

    // En-tête
    this.add.text(40, 28, 'Colonie du Whorag', { fontFamily: FONT, fontSize: '34px', color: COLORS.texte });
    const reste = JOURS_ENTRE_VAGUES - (s.jour % JOURS_ENTRE_VAGUES);
    const alerte = reste === JOURS_ENTRE_VAGUES ? 'Horde aujourd\'hui !' : `Prochaine horde dans ${reste} jour(s)`;
    this.add
      .text(width - 40, 34, `Jour ${s.jour}   ·   Mur ${s.murPv}/${murPvMax(s)}   ·   ${alerte}`, {
        fontFamily: FONT,
        fontSize: '20px',
        color: COLORS.texteDoux,
      })
      .setOrigin(1, 0);

    // Ressources et production
    const prod = productionJournaliere(s);
    RESOURCE_IDS.forEach((id, i) => {
      const x = 40 + i * 240;
      this.add.text(x, 90, `${RESOURCES[id].name} ${s.ressources[id]}`, {
        fontFamily: FONT,
        fontSize: '22px',
        color: COLORS.texte,
      });
      this.add.text(x, 120, `+${prod[id]} / jour`, { fontFamily: FONT, fontSize: '15px', color: COLORS.texteDoux });
    });

    // Liste des bâtiments
    this.add.rectangle(width / 2, 160, width - 80, 1, COLORS.sable, 0.4);
    BUILDINGS.forEach((b, i) => {
      const y = 185 + i * 68;
      const niveau = s.batiments[b.id];
      const cout = coutAmelioration(s, b.id);
      const abordable = cout !== null && peutPayer(s.ressources, cout);

      this.add.text(40, y, `${b.name}`, { fontFamily: FONT, fontSize: '22px', color: COLORS.texte });
      this.add.text(260, y + 3, niveau === 0 ? 'non construit' : `niv. ${niveau}/${b.niveauMax}`, {
        fontFamily: FONT,
        fontSize: '17px',
        color: niveau === 0 ? COLORS.texteDoux : COLORS.sableTexte,
      });
      this.add.text(40, y + 30, b.description, { fontFamily: FONT, fontSize: '15px', color: COLORS.texteDoux });

      if (cout === null) {
        this.add.text(width - 40, y + 14, 'Niveau max', { fontFamily: FONT, fontSize: '17px', color: COLORS.texteDoux }).setOrigin(1, 0);
        return;
      }
      this.add
        .text(width - 260, y + 16, formatCout(cout, RESOURCES), {
          fontFamily: FONT,
          fontSize: '16px',
          color: abordable ? COLORS.texte : COLORS.danger,
        })
        .setOrigin(1, 0);
      const btn = button(this, width - 140, y + 26, niveau === 0 ? 'Construire' : 'Améliorer', () => {
        const r = ameliorer(getState(this), b.id);
        if (r.ok) {
          setState(this, r.state);
          this.scene.restart();
        }
      }, 17);
      if (!abordable) btn.setAlpha(0.4).disableInteractive();
    });

    // Actions de la journée
    button(this, width / 2 - 170, height - 50, 'Lancer une sortie', () => {
      setState(this, { ...getState(this), phase: 'sortie' });
      this.scene.start('Battle');
    });
    button(this, width / 2 + 170, height - 50, 'Finir la journée', () => {
      const next = finirJournee(getState(this));
      setState(this, next);
      if (next.phase === 'vague') this.scene.start('Battle');
      else this.scene.restart();
    });
  }
}
