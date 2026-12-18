import { classById, classStats, TIER_COLOR, TIER_LABEL } from '../data/classes';
import { formatCout } from '../data/resources';
import { ROLE_LABEL } from '../data/stats';
import { blocageEvolution, coutEvolution, evoluer, evolutionsPossibles, NIVEAU_REQUIS } from '../game/evolution';
import type { GameState } from '../game/state';
import { heroStats } from '../game/units';
import { ColonyScene, CONTENT_TOP } from './ColonyScene';
import { button, COLORS, statsLine } from './ui';

/** Choix de la nouvelle classe d'un héros, au Sanctuaire d'ascension. */
export class EvolutionScene extends ColonyScene {
  protected piedDePage = false;
  private heroId = 0;

  constructor() {
    super('Evolution');
  }

  init(data: { heroId?: number }): void {
    if (data?.heroId) this.heroId = data.heroId;
  }

  protected drawContent(s: GameState): void {
    const { width, height } = this.scale;
    const h = s.heros.find((x) => x.id === this.heroId);
    button(this, width / 2, height - 40, 'Retour à la taverne', () => this.scene.start('Tavern'));
    if (!h) {
      this.text(40, CONTENT_TOP, 'Ce héros n\'est plus dans la colonie.', 20, COLORS.danger);
      return;
    }
    const k = classById(h.classId);
    this.text(40, CONTENT_TOP, `Ascension de ${h.nom}`, 24, COLORS.sableTexte);
    this.text(40, CONTENT_TOP + 34,
      `${k.name} · ${TIER_LABEL[k.tier]} · niv. ${h.niveau} (requis : ${NIVEAU_REQUIS[k.tier] === Infinity ? '—' : NIVEAU_REQUIS[k.tier]})`,
      16, TIER_COLOR[k.tier]);
    this.text(40, CONTENT_TOP + 58, `Aujourd'hui : ${statsLine(heroStats(h))}`, 14, COLORS.texteDoux);

    const blocage = blocageEvolution(s, h);
    const cout = coutEvolution(h);
    this.text(width - 40, CONTENT_TOP + 4, Object.keys(cout).length ? `Coût : ${formatCout(cout)}` : '', 17).setOrigin(1, 0);
    this.text(width - 40, CONTENT_TOP + 30, blocage ?? 'Prêt pour l\'ascension. Il repartira au niveau 1.', 15,
      blocage ? COLORS.danger : '#7fc27a').setOrigin(1, 0);

    evolutionsPossibles(h).forEach((id, i) => {
      const n = classById(id);
      const y = CONTENT_TOP + 100 + i * 74;
      this.add.rectangle(width / 2, y + 30, width - 80, 64, 0x1e1912).setStrokeStyle(1, 0x3a2f22);
      this.text(60, y + 6, n.name, 20, TIER_COLOR[n.tier]);
      this.text(240, y + 10, `${TIER_LABEL[n.tier]} · ${ROLE_LABEL[n.role]}`, 15, COLORS.texteDoux);
      this.text(60, y + 34, statsLine(classStats(n)), 14, COLORS.texte);
      const b = button(this, width - 150, y + 30, `Devenir ${n.name}`, () => {
        const r = evoluer(this.state, h.id, id);
        if (r.ok) {
          this.commit(r.state);
        }
      }, 15);
      if (blocage) b.setAlpha(0.4).disableInteractive();
    });
    if (!evolutionsPossibles(h).length) {
      this.text(40, CONTENT_TOP + 110, k.tier >= 4
        ? 'Ce héros est au sommet de son art. Seul un événement exceptionnel pourrait l\'élever plus haut.'
        : 'Aucune évolution connue.', 17, COLORS.texteDoux);
    }
  }
}
