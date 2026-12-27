import { classById, TIER_COLOR } from '../data/classes';
import { PIECES, pieceById, type Emplacement, type PieceDef } from '../data/equipement';
import { formatCout } from '../data/resources';
import { ROLE_LABEL, type Stats } from '../data/stats';
import {
  abimeraitEnPassantA, blocageForge, confier, effetsDe, forger, peutPorter, pieceEn, porteurDe, ranger, soifDe, USURE, type Equipement,
} from '../game/forge';
import { estAbsent } from '../game/sorties';
import type { GameState } from '../game/state';
import type { Hero } from '../game/units';
import { ColonyScene, CONTENT_TOP } from './ColonyScene';
import { button, COLORS } from './ui';

const NOM_STAT: Record<keyof Stats, string> = {
  pv: 'PV', attaque: 'Attaque', defense: 'Défense', vitesse: 'Vitesse', volonte: 'Volonté', comprehension: 'Compréhension',
};
const PAR_PAGE = 6;
const H_LIGNE = 58;

const pourcent = (v: number): string => `${v > 0 ? '+' : '−'}${Math.round(Math.abs(v) * 100)} %`;

/** « +25 % Attaque · −15 % Vitesse » */
const decrire = (e: Pick<Equipement, 'type' | 'etat'>): string => {
  const effets = Object.entries(effetsDe(e)).map(([k, v]) => `${pourcent(v)} ${NOM_STAT[k as keyof Stats]}`);
  const soif = soifDe([e]);
  return [...(soif ? [`rend ${Math.round(soif * 100)} % des dégâts en PV`] : []), ...effets].join(' · ');
};
const quiPorte = (def: PieceDef): string => (def.roles ? def.roles.map((r) => ROLE_LABEL[r]).join(', ') : 'Tous');
const nomPiece = (e: Equipement): string => `${pieceById(e.type).nom}${e.etat < 1 ? ` (abîmée, ${Math.round(e.etat * 100)} %)` : ''}`;

type Vue = { mode: 'forger' } | { mode: 'heros' } | { mode: 'choisir'; hero: number; emplacement: Emplacement };

/** Onglet Forge : fabriquer des pièces, puis les confier aux héros. */
export class ForgeScene extends ColonyScene {
  private vue: Vue = { mode: 'forger' };
  private page = 0;

  constructor() {
    super('Forge');
  }

  private voir(vue: Vue): void {
    this.vue = vue;
    this.page = 0;
    this.scene.restart();
  }

  private paginer(total: number): number {
    this.page = this.pagination(this.scale.width - 40, CONTENT_TOP - 4, this.page, total, PAR_PAGE, (p) => {
      this.page = p;
      this.scene.restart();
    });
    return this.page * PAR_PAGE;
  }

  protected drawContent(s: GameState): void {
    if (!s.batiments.forge && !s.equipements.length) {
      this.text(40, CONTENT_TOP + 10, 'Pas encore de forge.', 22, COLORS.sableTexte);
      this.text(40, CONTENT_TOP + 48, 'Construisez-la dans l\'onglet Défenses. Elle transforme les os de monstres en armes et les vestiges en armures.', 16, COLORS.texteDoux);
      return;
    }
    (['forger', 'heros'] as const).forEach((mode, i) => {
      const actif = this.vue.mode === mode || (mode === 'heros' && this.vue.mode === 'choisir');
      const b = button(this, 95 + i * 150, CONTENT_TOP + 12, mode === 'forger' ? 'Forger' : 'Équiper', () => this.voir({ mode }), 16);
      if (actif) b.setBackgroundColor('#8a6a3a');
      else b.setAlpha(0.7);
    });
    if (this.vue.mode === 'forger') this.dessinerForger(s);
    else if (this.vue.mode === 'heros') this.dessinerHeros(s);
    else this.dessinerChoix(s, this.vue.hero, this.vue.emplacement);
  }

  private dessinerForger(s: GameState): void {
    const { width } = this.scale;
    const recettes = PIECES.filter((p) => p.niveauForge);
    const debut = this.paginer(recettes.length);
    recettes.slice(debut, debut + PAR_PAGE).forEach((p, i) => {
      const y = CONTENT_TOP + 48 + i * H_LIGNE;
      const raison = blocageForge(s, p.id);
      const n = s.equipements.filter((e) => e.type === p.id).length;
      this.text(40, y, p.nom, 19);
      this.text(230, y + 3, `${p.emplacement === 'arme' ? 'Arme' : 'Armure'} · ${quiPorte(p)}${n ? ` · ${n} dans la colonie` : ''}`, 14, COLORS.texteDoux);
      this.text(40, y + 26, decrire({ type: p.id, etat: 1 }), 14, COLORS.sableTexte);
      this.text(width - 230, y + 2, formatCout(p.cout!), 15, raison === 'Ressources insuffisantes' ? COLORS.danger : COLORS.texte).setOrigin(1, 0);
      if (raison) this.text(width - 230, y + 24, raison, 13, COLORS.danger).setOrigin(1, 0);
      const b = button(this, width - 120, y + 20, 'Forger', () => {
        const r = forger(this.state, p.id);
        if (r.ok) this.commit(r.state);
      }, 16);
      if (raison) b.setAlpha(0.4).disableInteractive();
    });
  }

  private dessinerHeros(s: GameState): void {
    const { width } = this.scale;
    if (!s.heros.length) this.text(40, CONTENT_TOP + 56, 'Aucun héros à équiper.', 16, COLORS.texteDoux);
    const debut = this.paginer(s.heros.length);
    s.heros.slice(debut, debut + PAR_PAGE).forEach((h, i) => {
      const y = CONTENT_TOP + 48 + i * H_LIGNE;
      const k = classById(h.classId);
      this.text(40, y, h.nom, 19);
      this.text(40, y + 25, `${k.name} · niv. ${h.niveau}${estAbsent(h, s.jour) ? ' · en sortie' : ''}`, 14, TIER_COLOR[k.tier]);
      (['arme', 'armure'] as Emplacement[]).forEach((emp, j) => {
        const x = 270 + j * 480;
        const e = pieceEn(s, h.id, emp);
        this.text(x, y, e ? nomPiece(e) : `Pas d'${emp}`, 16, e ? COLORS.texte : COLORS.texteDoux);
        if (e) this.text(x, y + 25, decrire(e), 12, COLORS.sableTexte);
        const b = button(this, j === 0 ? 690 : width - 90, y + 18, 'Changer', () => this.voir({ mode: 'choisir', hero: h.id, emplacement: emp }), 13);
        if (estAbsent(h, s.jour)) b.setAlpha(0.4).disableInteractive();
      });
    });
  }

  private dessinerChoix(s: GameState, heroId: number, emplacement: Emplacement): void {
    const { width } = this.scale;
    const h: Hero | undefined = s.heros.find((x) => x.id === heroId);
    if (!h) return;
    this.text(340, CONTENT_TOP, `${emplacement === 'arme' ? 'Une arme' : 'Une armure'} pour ${h.nom}`, 20, COLORS.sableTexte);
    const actuelle = pieceEn(s, h.id, emplacement);
    const pieces = s.equipements.filter((e) => pieceById(e.type).emplacement === emplacement && peutPorter(h, pieceById(e.type)));
    if (!pieces.length) this.text(40, CONTENT_TOP + 60, 'Aucune pièce ne lui convient. Forgez-en une.', 16, COLORS.texteDoux);
    const debut = this.paginer(pieces.length);
    pieces.slice(debut, debut + PAR_PAGE).forEach((e, i) => {
      const y = CONTENT_TOP + 48 + i * H_LIGNE;
      const porteur = porteurDe(s, e);
      const sienne = e.id === actuelle?.id;
      const abime = !sienne && abimeraitEnPassantA(e, h.id);
      const occupe = porteur !== undefined && !sienne && estAbsent(porteur, s.jour);
      this.text(40, y, nomPiece(e), 19);
      this.text(340, y + 3, sienne ? `Portée par ${h.nom}` : porteur ? `Portée par ${porteur.nom}${occupe ? ' (en sortie)' : ''}` : 'En réserve', 14, COLORS.texteDoux);
      this.text(40, y + 26, decrire(e), 14, COLORS.sableTexte);
      if (abime) {
        this.text(width - 230, y + 12, `S'abîmera : ${decrire({ type: e.type, etat: e.etat * USURE })}`, 13, COLORS.danger).setOrigin(1, 0);
      }
      const b = button(this, width - 120, y + 20, sienne ? 'Ranger' : 'Confier', () => {
        const r = sienne ? ranger(this.state, e.id) : confier(this.state, e.id, h.id);
        if (!r.ok) return;
        this.vue = { mode: 'heros' };
        this.page = 0;
        this.commit(r.state);
      }, 16);
      if (occupe) b.setAlpha(0.4).disableInteractive();
    });
  }
}
