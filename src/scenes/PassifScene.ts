import { classById, TIER_COLOR, TIER_LABEL } from '../data/classes';
import { passifById } from '../data/passifs';
import { ROLE_LABEL } from '../data/stats';
import { choisirPassif, emplacements } from '../game/passifs';
import type { GameState } from '../game/state';
import { ColonyScene, CONTENT_TOP } from './ColonyScene';
import { button, COLORS, setState } from './ui';

/** Choix d'un passif parmi trois. Le choix est définitif. */
export class PassifScene extends ColonyScene {
  protected piedDePage = false;
  private heroId = 0;

  constructor() {
    super('Passif');
  }

  init(data: { heroId?: number }): void {
    if (data?.heroId) this.heroId = data.heroId;
  }

  protected drawContent(s: GameState): void {
    const { width, height } = this.scale;
    button(this, width / 2, height - 40, 'Retour à la taverne', () => this.scene.start('Tavern'));
    const h = s.heros.find((x) => x.id === this.heroId);
    if (!h?.choixPassif?.length) {
      this.text(40, CONTENT_TOP, 'Aucun passif à choisir pour ce héros.', 20, COLORS.texteDoux);
      return;
    }
    const k = classById(h.classId);
    this.text(40, CONTENT_TOP, `${h.nom} peut choisir un passif`, 24, COLORS.sableTexte);
    this.text(40, CONTENT_TOP + 34, `${k.name} · ${TIER_LABEL[k.tier]} · ${ROLE_LABEL[k.role]} · niv. ${h.niveau}`, 16, TIER_COLOR[k.tier]);
    const deja = (h.passifs ?? []).map((id) => passifById(id).nom);
    this.text(40, CONTENT_TOP + 58,
      `Emplacements : ${deja.length}/${emplacements(h)}${deja.length ? `   ·   Déjà : ${deja.join(', ')}` : ''}`, 14, COLORS.texteDoux);
    this.text(width - 40, CONTENT_TOP + 6, 'Ce choix est définitif.', 15, COLORS.danger).setOrigin(1, 0);

    h.choixPassif.forEach((id, i) => {
      const p = passifById(id);
      const y = CONTENT_TOP + 100 + i * 100;
      this.add.rectangle(width / 2, y + 40, width - 80, 88, 0x1e1912).setStrokeStyle(1, p.exploit ? 0x8a6a3a : 0x3a2f22);
      this.text(60, y + 10, p.nom, 22, p.exploit ? COLORS.sableTexte : COLORS.texte);
      this.text(60, y + 42, p.effet, 16, COLORS.texte);
      this.text(60, y + 64, p.exploit ? `Débloqué par un exploit : ${p.exploit.texte.toLowerCase()}`
        : p.role === 'commun' ? 'Passif commun' : `Passif de ${ROLE_LABEL[p.role].toLowerCase()}`, 13, COLORS.texteDoux);
      button(this, width - 130, y + 40, 'Choisir', () => {
        const r = choisirPassif(this.state, h.id, id);
        if (!r.ok) return;
        // Un autre choix peut s'ouvrir aussitôt (plusieurs niveaux impairs gagnés d'un coup) : sinon, retour.
        if (r.state.heros.find((x) => x.id === h.id)?.choixPassif?.length) this.commit(r.state);
        else {
          setState(this, r.state);
          this.scene.start('Tavern');
        }
      }, 17);
    });
  }
}
