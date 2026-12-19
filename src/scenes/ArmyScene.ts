import { classById, classesOfTier, classStats } from '../data/classes';
import { formatCout, peutPayer } from '../data/resources';
import { ROLE_LABEL } from '../data/stats';
import { troupesMax, type GameState } from '../game/state';
import { estAbsent } from '../game/sorties';
import { ameliorerTroupe, dissoudreTroupe, leverTroupe, regarnirTroupe } from '../game/tavern';
import { COUT_LEVEE, coutAmeliorationTroupe, coutRegarnir, EFFECTIF_TROUPE, troopStats } from '../game/units';
import { ColonyScene, CONTENT_TOP } from './ColonyScene';
import { button, COLORS, statsLine } from './ui';

const TROUPES_PAR_PAGE = 4;

/** Onglet Armée : lever des troupes (à gauche) et gérer celles de la caserne (à droite). */
export class ArmyScene extends ColonyScene {
  /** Page de la liste des troupes (gardée quand l'écran se redessine). */
  private pageTroupes = 0;

  constructor() {
    super('Army');
  }

  protected drawContent(s: GameState): void {
    const col2 = 560;
    const pleine = s.troupes.length >= troupesMax(s);
    const abordable = peutPayer(s.ressources, COUT_LEVEE);

    // Lever une troupe
    this.text(40, CONTENT_TOP, 'Lever une troupe', 20, COLORS.sableTexte);
    this.text(40, CONTENT_TOP + 28, `${EFFECTIF_TROUPE} soldats · ${formatCout(COUT_LEVEE)}`, 14,
      abordable ? COLORS.texteDoux : COLORS.danger);
    classesOfTier(1).forEach((k, i) => {
      const y = CONTENT_TOP + 62 + i * 62;
      this.text(40, y, `${k.name}s`, 18);
      this.text(220, y + 2, ROLE_LABEL[k.role], 15, COLORS.sableTexte);
      this.text(40, y + 25, statsLine(classStats(k)), 13, COLORS.texteDoux);
      const btn = button(this, 450, y + 18, 'Lever', () => {
        const r = leverTroupe(this.state, k.id);
        if (r.ok) this.commit(r.state);
      }, 15);
      if (pleine || !abordable) btn.setAlpha(0.4).disableInteractive();
    });

    // Troupes de la caserne
    this.add.rectangle(col2 - 20, CONTENT_TOP + 200, 1, 400, COLORS.sable, 0.3);
    this.text(col2, CONTENT_TOP, `Caserne (${s.troupes.length}/${troupesMax(s)} troupes)`, 20, COLORS.sableTexte);
    if (!s.troupes.length) this.text(col2, CONTENT_TOP + 40, 'Aucune troupe levée.', 16, COLORS.texteDoux);
    this.pageTroupes = this.pagination(this.scale.width - 40, CONTENT_TOP - 4, this.pageTroupes, s.troupes.length, TROUPES_PAR_PAGE, (p) => {
      this.pageTroupes = p;
      this.scene.restart();
    });
    s.troupes.slice(this.pageTroupes * TROUPES_PAR_PAGE, (this.pageTroupes + 1) * TROUPES_PAR_PAGE).forEach((t, i) => {
      const y = CONTENT_TOP + 52 + i * 84;
      const k = classById(t.classId);
      this.text(col2, y, `Troupe de ${k.name}s`, 18);
      this.text(col2 + 230, y + 2, `niv. ${t.niveau} · ${t.effectif}/${t.effectifMax} soldats`, 15,
        t.effectif < t.effectifMax ? COLORS.danger : COLORS.sableTexte);
      this.text(col2, y + 25, `Par soldat : ${statsLine(troopStats(t))}`, 13, COLORS.texteDoux);
      if (estAbsent(t, s.jour)) this.text(col2, y - 14, `En sortie, retour au jour ${t.absentJusquAu! + 1}`, 12, COLORS.danger);

      const regarnir = coutRegarnir(t);
      const complet = t.effectif >= t.effectifMax;
      const b1 = button(this, col2 + 95, y + 62, complet ? 'Au complet' : `Regarnir (${formatCout(regarnir)})`, () => {
        const r = regarnirTroupe(this.state, t.id);
        if (r.ok) this.commit(r.state);
      }, 13);
      if (complet || !peutPayer(s.ressources, regarnir)) b1.setAlpha(0.4).disableInteractive();
      b1.setX(col2 + b1.width / 2);

      const amelio = coutAmeliorationTroupe(t);
      const b2 = button(this, 0, y + 62, `Améliorer (${formatCout(amelio)})`, () => {
        const r = ameliorerTroupe(this.state, t.id);
        if (r.ok) this.commit(r.state);
      }, 13);
      b2.setX(b1.x + b1.width / 2 + 12 + b2.width / 2);
      if (!peutPayer(s.ressources, amelio)) b2.setAlpha(0.4).disableInteractive();

      const b3 = button(this, 0, y + 62, 'Dissoudre', () => this.commit(dissoudreTroupe(this.state, t.id)), 13);
      b3.setX(b2.x + b2.width / 2 + 12 + b3.width / 2);
    });
  }
}
