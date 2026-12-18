import { BUILDINGS, type Categorie } from '../data/buildings';
import { formatCout, peutPayer } from '../data/resources';
import { ameliorer, coutAmelioration } from '../game/economy';
import type { GameState } from '../game/state';
import { ColonyScene, CONTENT_TOP } from './ColonyScene';
import { button, COLORS } from './ui';

/** Liste de bâtiments d'une catégorie, avec leurs améliorations. */
abstract class BuildingListScene extends ColonyScene {
  protected abstract categorie: Categorie;

  protected drawContent(s: GameState): void {
    const { width } = this.scale;
    BUILDINGS.filter((b) => b.categorie === this.categorie).forEach((b, i) => {
      const y = CONTENT_TOP + i * 58;
      const niveau = s.batiments[b.id];
      const cout = coutAmelioration(s, b.id);
      const abordable = cout !== null && peutPayer(s.ressources, cout);

      this.text(40, y, b.name, 20);
      this.text(260, y + 3, niveau === 0 ? 'non construit' : `niv. ${niveau}/${b.niveauMax}`, 16,
        niveau === 0 ? COLORS.texteDoux : COLORS.sableTexte);
      this.text(40, y + 27, b.description, 14, COLORS.texteDoux);

      if (cout === null) {
        this.text(width - 40, y + 12, 'Niveau max', 16, COLORS.texteDoux).setOrigin(1, 0);
        return;
      }
      this.text(width - 260, y + 14, formatCout(cout), 15, abordable ? COLORS.texte : COLORS.danger).setOrigin(1, 0);
      const btn = button(this, width - 140, y + 22, niveau === 0 ? 'Construire' : 'Améliorer', () => {
        const r = ameliorer(this.state, b.id);
        if (r.ok) this.commit(r.state);
      }, 16);
      if (!abordable) btn.setAlpha(0.4).disableInteractive();
    });
  }
}

/** Onglet Bâtiments : production, taverne, caserne. */
export class CityScene extends BuildingListScene {
  protected categorie: Categorie = 'colonie';
  constructor() {
    super('City');
  }
}

/** Onglet Défenses : le mur et ce qui le protège pendant les vagues. */
export class DefenseScene extends BuildingListScene {
  protected categorie: Categorie = 'defense';
  constructor() {
    super('Defense');
  }
}
