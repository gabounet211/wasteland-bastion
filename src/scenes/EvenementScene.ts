import { formatCout, peutPayer } from '../data/resources';
import { choisir, evenementById } from '../game/evenements';
import type { GameState } from '../game/state';
import { ColonyScene, CONTENT_TOP } from './ColonyScene';
import { button, COLORS, setState } from './ui';

interface Resultat {
  titre?: string;
  image?: string;
  texte?: string;
  /** Rappel de l'effet choisi. */
  effet?: string;
}

/** Un événement de colonie : un récit, des choix, puis ce qui en découle. */
export class EvenementScene extends ColonyScene {
  protected piedDePage = false;
  private resultat: Resultat = {};

  constructor() {
    super('Evenement');
  }

  init(data: Resultat): void {
    this.resultat = data ?? {};
  }

  protected drawContent(s: GameState): void {
    const { width, height } = this.scale;
    const { titre, image, texte, effet } = this.resultat;
    if (texte) {
      this.dessinerRecit(titre!, image!, texte);
      this.text(190, CONTENT_TOP + 124, effet ?? '', 15, COLORS.texteDoux).setWordWrapWidth(width - 250);
      button(this, width / 2, height - 60, 'Continuer', () => this.scene.start('City'));
      return;
    }
    const e = s.evenement;
    if (!e) {
      this.scene.start('City');
      return;
    }
    const def = evenementById(e.id);
    this.dessinerRecit(def.titre, def.image, def.recit(s, e));

    const choix = def.choix(s, e);
    choix.forEach((c, i) => {
      const y = CONTENT_TOP + 150 + i * 104;
      const abordable = !c.cout || peutPayer(s.ressources, c.cout);
      this.add.rectangle(width / 2, y + 44, width - 80, 92, 0x1e1912).setStrokeStyle(1, 0x3a2f22);
      this.text(60, y + 8, c.titre, 21);
      this.text(60, y + 38, c.effet, 15, COLORS.texteDoux).setWordWrapWidth(780);
      if (c.risque) this.text(60, y + 62, `Risque : ${c.risque}`, 14, COLORS.danger);
      if (c.cout) this.text(width - 250, y + 34, `Coût : ${formatCout(c.cout)}`, 16, abordable ? COLORS.texte : COLORS.danger).setOrigin(1, 0);
      const b = button(this, width - 140, y + 44, choix.length > 1 ? 'Choisir' : 'Continuer', () => {
        const r = choisir(this.state, i);
        if (!r.ok) return;
        setState(this, r.state);
        this.scene.restart({ titre: def.titre, image: def.image, texte: r.texte, effet: c.effet } satisfies Resultat);
      }, 17);
      if (!abordable) b.setAlpha(0.4).disableInteractive();
    });
  }

  private dessinerRecit(titre: string, image: string, recit: string): void {
    this.add.image(100, CONTENT_TOP + 60, image, 0).setScale(4);
    this.text(190, CONTENT_TOP, titre, 28, COLORS.sableTexte);
    this.text(190, CONTENT_TOP + 44, recit, 18).setWordWrapWidth(this.scale.width - 250).setLineSpacing(5);
  }
}
