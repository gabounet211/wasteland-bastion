import { classById, classStats, TIER_COLOR, TIER_LABEL } from '../data/classes';
import { ROLE_LABEL } from '../data/stats';
import type { GameState } from '../game/state';
import { congedierHeros, coutOffre, recruterHeros } from '../game/tavern';
import { passifById } from '../data/passifs';
import { blocageEvolution, evolutionsPossibles } from '../game/evolution';
import { equiper, piecesDe } from '../game/forge';
import { emplacements } from '../game/passifs';
import { estAbsent } from '../game/sorties';
import { estBlesse, heroSalaire, heroStats, SALAIRE } from '../game/units';
import { ColonyScene, CONTENT_TOP } from './ColonyScene';
import { button, COLORS, statsLine } from './ui';

const HEROS_PAR_PAGE = 5;
const HAUTEUR_HEROS = 76;

/** Onglet Taverne : recrues du jour (à gauche) et héros de la colonie (à droite). */
export class TavernScene extends ColonyScene {
  /** Page de la liste des héros (gardée quand l'écran se redessine). */
  private pageHeros = 0;

  constructor() {
    super('Tavern');
  }

  protected drawContent(s: GameState): void {
    const col2 = 660;

    // Recrues du jour
    this.text(40, CONTENT_TOP, 'Recrues du jour', 20, COLORS.sableTexte);
    if (!s.offres.length) this.text(40, CONTENT_TOP + 40, 'Plus personne aujourd\'hui. Revenez demain.', 16, COLORS.texteDoux);
    s.offres.forEach((o, i) => {
      const y = CONTENT_TOP + 36 + i * 66;
      const k = classById(o.classId);
      const cout = coutOffre(o);
      this.text(40, y, o.nom, 19);
      this.text(170, y + 2, `${k.name} · ${ROLE_LABEL[k.role]}`, 16, TIER_COLOR[k.tier]);
      this.text(40, y + 26, `${statsLine(classStats(k))}   ·   ${SALAIRE[k.tier]} or/jour`, 13, COLORS.texteDoux);
      const btn = button(this, 540, y + 20, `Recruter (${cout} or)`, () => {
        const r = recruterHeros(this.state, o.id);
        if (r.ok) this.commit(r.state);
      }, 15);
      if (s.ressources.or < cout) btn.setAlpha(0.4).disableInteractive();
    });

    // Héros de la colonie
    this.add.rectangle(col2 - 20, CONTENT_TOP + 200, 1, 400, COLORS.sable, 0.3);
    this.text(col2, CONTENT_TOP, `Héros de la colonie (${s.heros.length})`, 20, COLORS.sableTexte);
    // Rappel, utile quand le héros concerné est sur une autre page.
    const aChoisir = s.heros.filter((h) => h.choixPassif?.length).length;
    const prets = s.heros.filter((h) => blocageEvolution(s, h) === null).length;
    const rappel = [aChoisir ? `★ ${aChoisir} passif(s) à choisir` : '', prets ? `★ ${prets} prêt(s) à évoluer` : ''].filter(Boolean).join('  ·  ');
    if (rappel) this.text(col2, CONTENT_TOP + 26, rappel, 13, '#9fc76a');
    if (!s.heros.length) this.text(col2, CONTENT_TOP + 40, 'Aucun héros pour l\'instant.', 16, COLORS.texteDoux);
    this.pageHeros = this.pagination(this.scale.width - 40, CONTENT_TOP - 4, this.pageHeros, s.heros.length, HEROS_PAR_PAGE, (p) => {
      this.pageHeros = p;
      this.scene.restart();
    });
    s.heros.slice(this.pageHeros * HEROS_PAR_PAGE, (this.pageHeros + 1) * HEROS_PAR_PAGE).forEach((h, i) => {
      const y = CONTENT_TOP + 50 + i * HAUTEUR_HEROS;
      const k = classById(h.classId);
      this.text(col2, y, h.nom, 18);
      this.text(col2 + 120, y + 2, `${k.name} · ${TIER_LABEL[k.tier]} · niv. ${h.niveau} · ${h.xp} xp`, 14, TIER_COLOR[k.tier]);
      const etat = [
        estBlesse(h, s.jour) ? `Blessé encore ${h.blesseJusquAu! - s.jour} j` : '',
        estAbsent(h, s.jour) ? `En sortie, retour au jour ${h.absentJusquAu! + 1}` : '',
      ].filter(Boolean).join(' · ');
      if (etat) this.text(col2, y - 14, etat, 12, COLORS.danger);
      this.text(col2, y + 25, `${statsLine(equiper(heroStats(h), piecesDe(s, h.id)))}   ·   ${heroSalaire(h)} or/jour`, 13, COLORS.texteDoux);
      button(this, this.scale.width - 85, y + 18, 'Renvoyer', () => this.commit(congedierHeros(this.state, h.id)), 13);
      const pret = blocageEvolution(s, h) === null;
      const evo = button(this, this.scale.width - 185, y + 18, pret ? '★ Évoluer' : 'Évoluer',
        () => this.scene.start('Evolution', { heroId: h.id }), 13);
      if (pret) evo.setBackgroundColor('#5a6a2a');
      if (!evolutionsPossibles(h).length) evo.setAlpha(0.4);

      // Passifs : ceux qu'il a, et un bouton quand un choix l'attend.
      const noms = (h.passifs ?? []).map((id) => passifById(id).nom);
      const ligne = this.text(col2, y + 43, `Passifs ${noms.length}/${emplacements(h)} : ${noms.length ? noms.join(', ') : 'aucun'}`, 13, COLORS.sableTexte);
      if (h.choixPassif?.length) {
        // Petit bouton sur la ligne des passifs, sous le texte du héros et à l'écart des boutons Évoluer et Renvoyer.
        const choisir = button(this, 0, y + 51, '★ Choisir un passif', () => this.scene.start('Passif', { heroId: h.id }), 12)
          .setBackgroundColor('#5a6a2a')
          .setPadding(8, 3, 8, 3);
        choisir.setX(ligne.x + ligne.width + 14 + choisir.width / 2);
      }
    });
  }
}
