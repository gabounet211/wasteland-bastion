import { monsterById } from '../data/monsters';
import { formatCout } from '../data/resources';
import { chapitreCourant, recompensesPlafonnees, sortieFaiteAujourdhui, TYPE_LABEL, type Destination } from '../game/sorties';
import type { GameState } from '../game/state';
import { ColonyScene, CONTENT_TOP } from './ColonyScene';
import { button, COLORS } from './ui';

const COULEUR_TYPE: Record<Destination['type'], string> = {
  histoire: '#f0b84a',
  camp: '#d9b36c',
  ruines: '#c58be6',
  chasse: '#7fc27a',
};

/** « 3 × Éclaireur gobelin, 1 × Loup du Wasteland » */
const resumeHorde = (horde: string[]): string => {
  const compte = new Map<string, number>();
  for (const id of horde) compte.set(id, (compte.get(id) ?? 0) + 1);
  return [...compte].map(([id, n]) => `${n} × ${monsterById(id).name}`).join(', ');
};

/** Choix de la destination de la sortie du jour. */
export class SortieScene extends ColonyScene {
  protected piedDePage = false;

  constructor() {
    super('Sortie');
  }

  protected drawContent(s: GameState): void {
    const { width, height } = this.scale;
    this.text(40, CONTENT_TOP, 'Où partir aujourd\'hui ?', 22, COLORS.sableTexte);
    const c = chapitreCourant(s);
    this.text(width - 40, CONTENT_TOP + 4,
      c ? `Chapitre ${c.index + 1} · ${c.def.titre} : ${c.niveau}/10` : 'Toute l\'histoire est jouée', 16, COLORS.texteDoux)
      .setOrigin(1, 0);
    if (recompensesPlafonnees(s)) {
      this.text(width - 40, CONTENT_TOP + 24, 'Les butins des environs ne grandissent plus : avancez dans l\'histoire pour en trouver de plus riches.',
        13, COLORS.danger).setOrigin(1, 0);
    }

    const faite = sortieFaiteAujourdhui(s);
    s.destinations.forEach((d, i) => {
      const y = CONTENT_TOP + 44 + i * 128;
      this.add.rectangle(width / 2, y + 56, width - 80, 116, 0x1e1912).setStrokeStyle(1, 0x3a2f22);
      this.text(60, y + 8, d.chapitre ?? TYPE_LABEL[d.type], 14, COULEUR_TYPE[d.type]);
      this.text(60, y + 28, d.nom, 21);
      this.text(60, y + 56, d.description, 14, COLORS.texteDoux).setWordWrapWidth(820);
      const aguerrie = (d.force ?? 1) > 1.005 ? `  ·  horde aguerrie (+${Math.round(((d.force ?? 1) - 1) * 100)} % PV et Attaque)` : '';
      this.text(60, y + 88, `Menace : ${resumeHorde(d.horde)}${aguerrie}`, 13, COLORS.danger).setWordWrapWidth(820);
      this.text(width - 60, y + 14, `Récompense : ${formatCout(d.recompense)}`, 15).setOrigin(1, 0);
      this.text(width - 60, y + 38, `Absence : ${d.duree} jour(s)`, 14, COLORS.texteDoux).setOrigin(1, 0);
      const b = button(this, width - 120, y + 84, 'Partir', () => this.scene.start('Battle', { destinationId: d.id }), 17);
      if (faite) b.setAlpha(0.4).disableInteractive();
    });

    button(this, width / 2, height - 40, 'Retour à la colonie', () => this.scene.start('City'));
  }
}
