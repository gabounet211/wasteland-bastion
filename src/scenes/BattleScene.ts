import Phaser from 'phaser';
import { classById, TIER_COLOR } from '../data/classes';
import { monsterById, type MonsterDef } from '../data/monsters';
import { ordreById } from '../data/ordres';
import { ROLE_LABEL, type Role } from '../data/stats';
import { appliquerCombat, type Mode } from '../game/aftermath';
import { changerOrdre, creerCombat, effectifRestant, peutChangerOrdre, tick, type Battle, type BattleEvent, type Combatant, type Placement, type Rang, type Rempart } from '../game/battle';
import { estJourMajeur, murPvMax, type GameState } from '../game/state';
import { herosDisponible, troupeDisponible, type Destination } from '../game/sorties';
import { piecesDe } from '../game/forge';
import { ordreActuel, ordresPossibles } from '../game/ordres';
import { hordeDeVague } from '../game/vague';
import { ajusterGroupe, animerAttaque, animerMort, animerReleve, creerVisuel, dessinerDecor, ECHELLE, flasher, tirer, type Visuel } from './sprites';
import { button, COLORS, FONT, getState, pagination, setState } from './ui';

const RANG_PAR_DEFAUT: Record<Role, Rang> = { tank: 'avant', melee: 'avant', distance: 'arriere', mage: 'arriere', soutien: 'arriere' };

// Terrain
const X0 = 110;
const X1 = 1190;
const LANE_Y0 = 230;
const LANE_H = 50;
const toPx = (x: number) => X0 + (x / 100) * (X1 - X0);

const TICK_MS = 70;


/**
 * Combat automatique, en trois temps : placement (Avant / Arrière),
 * combat animé, puis rapport appliqué à la colonie.
 * Le même écran sert aux vagues sur le mur et aux sorties dans le Wasteland.
 */
/** Les pouvoirs des monstres, annoncés avant le combat pour que le joueur puisse s'y préparer. */
const pouvoirs = (m: MonsterDef): string => [
  m.soif ? 'boit le sang (se soigne)' : '',
  m.brume ? 'brume (vise l\'arrière)' : m.plonge ? 'vise l\'arrière' : '',
  m.marque ? 'marque (soins ÷2)' : '',
].filter(Boolean).map((t) => ` · ${t}`).join('');

export class BattleScene extends Phaser.Scene {
  private mode: Mode = 'vague';
  private majeure = false;
  private horde: string[] = [];
  /** Renfort d'une horde aguerrie (1 = aucun). */
  private force = 1;
  private battle?: Battle;
  private destination?: Destination;
  /** Clés des unités qui restent à la colonie pendant une sortie. */
  private restent = new Set<string>();
  private sprites = new Map<number, Visuel>();
  private vitesse = 1;
  private accumulateur = 0;
  /** Page de la liste de nos unités, au placement. */
  private page = 0;
  /** Ligne des ordres pendant le combat (redessinée quand elle change). */
  private barreOrdres: Phaser.GameObjects.Text[] = [];
  private etatOrdres = '';

  constructor() {
    super('Battle');
  }

  create(data: { destinationId?: number }): void {
    const s = getState(this);
    this.destination = s.destinations.find((d) => d.id === data?.destinationId);
    this.mode = this.destination ? 'sortie' : 'vague';
    this.majeure = this.mode === 'vague' && estJourMajeur(s.jour);
    this.restent.clear();
    if (this.destination) {
      this.horde = [...this.destination.horde];
      this.force = this.destination.force ?? 1;
    } else {
      const h = hordeDeVague(s, s.jour);
      this.horde = h.ids;
      this.force = h.force;
    }
    this.battle = undefined;
    this.sprites.clear();
    this.vitesse = 1;
    this.accumulateur = 0;
    this.page = 0;
    this.barreOrdres = [];
    this.etatOrdres = '';
    this.drawPlacement(s);
  }

  private txt(x: number, y: number, t: string, size = 18, color: string = COLORS.texte) {
    return this.add.text(x, y, t, { fontFamily: FONT, fontSize: `${size}px`, color });
  }

  // --- 1. Placement ---

  private rangDe(s: GameState, cle: string, role: Role): Rang {
    return s.rangs[cle] ?? RANG_PAR_DEFAUT[role];
  }

  private drawPlacement(s: GameState): void {
    this.children.removeAll(true);
    const { width, height } = this.scale;
    const titre = this.destination
      ? this.destination.nom
      : this.majeure
        ? this.horde.includes('chefGobelin') ? 'Horde majeure ! Le chef gobelin mène l\'assaut'
          : this.horde.includes('liche') ? 'Horde majeure ! Le Fossoyeur lève sa légion'
          : this.horde.includes('maitreSceau') ? 'Horde majeure ! Le Maître du sceau a soif' : 'Horde majeure !'
        : 'Une horde attaque le mur !';
    this.txt(40, 24, titre, 32, this.mode === 'vague' ? COLORS.danger : COLORS.texte);
    this.txt(40, 70, this.mode === 'sortie'
      ? `Qui part ? Ceux qui partent ne défendront pas le mur et rentreront au jour ${s.jour + this.destination!.duree + 1}.`
      : 'Choisissez qui tient la ligne avant et qui reste en arrière.', 17, COLORS.texteDoux);

    // Nos unités
    const unites = [
      ...s.heros
        .filter((h) => herosDisponible(h, s.jour))
        .map((h) => ({ cle: `h${h.id}`, nom: h.nom, k: classById(h.classId), detail: `niv. ${h.niveau}${h.moral ? ` · Volonté −${Math.round(-h.moral * 100)} %` : ''}` })),
      ...s.troupes
        .filter((t) => troupeDisponible(t, s.jour))
        .map((t) => ({ cle: `t${t.id}`, nom: `Troupe de ${classById(t.classId).name}s`, k: classById(t.classId), detail: `${t.effectif} soldats` })),
    ];
    const indispo = [
      ...s.heros.filter((h) => !herosDisponible(h, s.jour)).map((h) => h.nom),
      ...s.troupes.filter((t) => t.effectif > 0 && !troupeDisponible(t, s.jour)).map((t) => `${classById(t.classId).name}s`),
    ];
    this.txt(40, 115, `Vos forces (${unites.length})`, 20, COLORS.sableTexte);
    if (indispo.length) {
      this.txt(190, 119, `Blessés ou en sortie : ${indispo.join(', ')}`, 14, COLORS.danger).setWordWrapWidth(300);
    }
    if (this.mode === 'vague') {
      const d = [`Mur ${s.murPv}/${murPvMax(s)}`];
      if (s.batiments.tour) d.push(`Tour d'archers niv. ${s.batiments.tour}`);
      if (s.batiments.huile) d.push(`Huile bouillante niv. ${s.batiments.huile}`);
      if (s.batiments.glyphes) d.push(`Glyphes +${2 * s.batiments.glyphes} Volonté`);
      this.txt(40, height - 100, d.join('   ·   '), 15, COLORS.sableTexte);
    }
    if (!unites.length) this.txt(40, 150, 'Personne pour combattre… les monstres iront droit au mur.', 16, COLORS.danger);
    const ordres = ordresPossibles(s, this.mode === 'vague');
    // Les ordres prennent le bas de l'écran : la liste passe alors de 9 à 7 lignes par page.
    const parPage = ordres.length ? 7 : 9;
    this.page = pagination(this, 620, 111, this.page, unites.length, parPage, (p) => {
      this.page = p;
      this.drawPlacement(getState(this));
    });
    if (ordres.length) this.dessinerChoixOrdre(s);
    unites.slice(this.page * parPage, (this.page + 1) * parPage).forEach((u, i) => {
      const y = 152 + i * 50;
      const rang = this.rangDe(s, u.cle, u.k.role);
      this.txt(40, y, u.nom, 18);
      this.txt(40, y + 23, `${u.k.name} · ${ROLE_LABEL[u.k.role]} · ${u.detail}`, 13, TIER_COLOR[u.k.tier]);
      const reste = this.restent.has(u.cle);
      (['avant', 'arriere'] as Rang[]).forEach((r, j) => {
        const b = button(this, 420 + j * 100, y + 18, r === 'avant' ? 'Avant' : 'Arrière', () => {
          const cur = getState(this);
          this.restent.delete(u.cle);
          setState(this, { ...cur, rangs: { ...cur.rangs, [u.cle]: r } });
          this.drawPlacement(getState(this));
        }, 15);
        if (r === rang && !reste) b.setBackgroundColor('#8a6a3a');
        else b.setAlpha(0.6);
      });
      if (this.mode === 'sortie') {
        const b = button(this, 320, y + 18, 'Reste', () => {
          this.restent.add(u.cle);
          this.drawPlacement(getState(this));
        }, 15);
        if (reste) b.setBackgroundColor('#8a6a3a');
        else b.setAlpha(0.6);
      }
    });

    // Ennemis
    this.add.rectangle(640, ordres.length ? 320 : 400, 1, ordres.length ? 350 : 500, COLORS.sable, 0.3);
    this.txt(680, 115, `En face (${this.horde.length})`, 20, COLORS.sableTexte);
    if (this.force > 1.005) {
      this.txt(840, 119, `Horde aguerrie : +${Math.round((this.force - 1) * 100)} % PV et Attaque`, 14, COLORS.danger);
    }
    const compte = new Map<string, number>();
    for (const id of this.horde) compte.set(id, (compte.get(id) ?? 0) + 1);
    const pas = Math.min(50, (ordres.length ? 360 : 440) / compte.size);
    [...compte].forEach(([id, n], i) => {
      const m = monsterById(id);
      this.txt(680, 152 + i * pas, `${n} × ${m.name}`, 18);
      this.txt(680, 175 + i * pas, `${ROLE_LABEL[m.role]}${m.peur ? ` · inspire la peur (−${m.peur} Volonté)` : ''}${pouvoirs(m)}`, 13, COLORS.texteDoux);
    });

    const combattre = button(this, width / 2 + (this.mode === 'sortie' ? 120 : 0), height - 45,
      this.mode === 'sortie' ? 'Partir !' : 'Combattre !', () => this.lancerCombat());
    if (this.mode === 'sortie') {
      if (unites.every((u) => this.restent.has(u.cle))) combattre.setAlpha(0.4).disableInteractive();
      button(this, width / 2 - 120, height - 45, 'Annuler', () => this.scene.start('Sortie'));
    }
  }

  /** Une ligne de boutons, et ce que l'ordre choisi apporte et coûte. */
  private dessinerChoixOrdre(s: GameState): void {
    const vague = this.mode === 'vague';
    const choisi = ordreActuel(s, vague);
    this.txt(40, 529, 'Ordre', 18, COLORS.sableTexte);
    let x = 110;
    for (const o of [undefined, ...ordresPossibles(s, vague)]) {
      const b = button(this, 0, 541, o ? o.nom : 'Aucun', () => {
        setState(this, { ...getState(this), ordre: o?.id });
        this.drawPlacement(getState(this));
      }, 15);
      b.setX(x + b.width / 2);
      x += b.width + 10;
      if (o?.id === choisi) b.setBackgroundColor('#8a6a3a');
      else b.setAlpha(0.6);
    }
    const def = choisi && ordreById(choisi);
    this.txt(110, 566, def ? def.avantage : 'Chacun avance et frappe l\'ennemi le plus proche.', 14, COLORS.texte);
    if (def) this.txt(110, 586, def.defaut, 14, COLORS.danger);
  }

  // --- 2. Combat animé ---

  private lancerCombat(): void {
    // Une sortie compte dès le départ : recharger la page ne permet pas d'en refaire une.
    if (this.destination) setState(this, { ...getState(this), derniereSortie: getState(this).jour });
    const s = getState(this);
    const placement: Placement = {
      heros: s.heros
        .filter((hero) => herosDisponible(hero, s.jour) && !this.restent.has(`h${hero.id}`))
        .map((hero) => ({ hero, rang: this.rangDe(s, `h${hero.id}`, classById(hero.classId).role), pieces: piecesDe(s, hero.id) })),
      troupes: s.troupes
        .filter((troop) => troupeDisponible(troop, s.jour) && !this.restent.has(`t${troop.id}`))
        .map((troop) => ({ troop, rang: this.rangDe(s, `t${troop.id}`, classById(troop.classId).role) })),
    };
    const rempart: Rempart | undefined = this.mode === 'vague'
      ? {
          murPv: s.murPv, murPvMax: murPvMax(s), murNiveau: s.batiments.mur,
          tour: s.batiments.tour, huile: s.batiments.huile, volonteBonus: 2 * s.batiments.glyphes,
        }
      : undefined;
    this.battle = creerCombat(placement, this.horde, rempart, this.force, ordreActuel(s, this.mode === 'vague'));
    this.drawTerrain();
    if (this.battle.fini) this.time.delayedCall(600, () => this.finir());
  }

  private drawTerrain(): void {
    this.children.removeAll(true);
    const { width } = this.scale;
    dessinerDecor(this, getState(this).jour * 2 + (this.destination ? 1 : 0), this.mode === 'vague');
    this.txt(40, 24, this.destination ? this.destination.nom : 'Défense du mur', 28).setDepth(4000);

    // Une ligne par unité de chaque camp, centrées verticalement sur le terrain.
    const unites = this.battle!.unites.filter((u) => u.kind !== 'mur' && u.kind !== 'defense');
    this.dessinerRempart();
    const max = Math.max(...(['joueur', 'ennemi'] as const).map((side) => unites.filter((u) => u.side === side).length));
    // Lignes resserrées quand il y a beaucoup d'unités (jusqu'à 10 monstres).
    const laneH = Math.min(LANE_H, 400 / Math.max(1, max));
    const y0 = LANE_Y0 + 10 + (400 - max * laneH) / 2;
    const lanes: Record<string, number> = { joueur: 0, ennemi: 0 };
    for (const u of unites) {
      const lane = lanes[u.side]++;
      const decalage = u.side === 'ennemi' ? laneH / 2 : 0; // évite que deux adversaires se superposent
      this.sprites.set(u.uid, this.creerSprite(u, y0 + lane * laneH + decalage));
    }

    const vitesseBtn = button(this, width - 260, 40, 'Vitesse ×1', () => {
      this.vitesse = this.vitesse === 1 ? 3 : this.vitesse === 3 ? 8 : 1;
      vitesseBtn.setText(`Vitesse ×${this.vitesse}`);
    }, 16).setDepth(4000);
    button(this, width - 100, 40, 'Passer', () => (this.vitesse = 1000), 16).setDepth(4000);
    this.dessinerOrdres();
  }

  /** L'ordre en cours et, tant que c'est permis, les boutons pour en changer (une fois par combat). */
  private dessinerOrdres(): void {
    const b = this.battle!;
    const possibles = ordresPossibles(getState(this), this.mode === 'vague');
    if (!possibles.length) return;
    const pause = b.tick < (b.repriseAu ?? 0);
    const etat = `${b.ordre}|${peutChangerOrdre(b)}|${pause}`;
    if (etat === this.etatOrdres) return;
    this.etatOrdres = etat;
    this.barreOrdres.forEach((t) => t.destroy());
    const nom = b.ordre ? ordreById(b.ordre).nom : 'aucun';
    const titre = this.txt(40, 84, `Ordre : ${nom}${pause ? ' · l\'armée se réorganise…' : ''}`, 16, COLORS.sableTexte).setDepth(4000);
    this.barreOrdres = [titre];
    if (!peutChangerOrdre(b)) return;
    let x = titre.x + titre.width + 30;
    const aide = this.txt(x, 86, 'Changer (une seule fois) :', 14, COLORS.texteDoux).setDepth(4000);
    this.barreOrdres.push(aide);
    x += aide.width + 12;
    for (const o of possibles.filter((p) => p.id !== b.ordre)) {
      const t = button(this, 0, 94, o.nom, () => {
        if (!this.battle) return;
        this.battle = changerOrdre(this.battle, o.id);
        this.dessinerOrdres();
      }, 14).setPadding(12, 6, 12, 6).setDepth(4000);
      t.setX(x + t.width / 2);
      x += t.width + 8;
      this.barreOrdres.push(t);
    }
  }

  /** Le mur (avec sa barre de PV) et ses défenses, à gauche du terrain. */
  private dessinerRempart(): void {
    let ydef = 330;
    for (const u of this.battle!.unites) {
      if (u.kind === 'mur') {
        const pierre = this.add.tileSprite(0, 0, 36, 420, 'mur');
        const fond = this.add.rectangle(-23, -225, 46, 6, 0x2a2018).setOrigin(0, 0.5);
        const bar = this.add.rectangle(-23, -225, 46, 6, 0x7fc27a).setOrigin(0, 0.5);
        const nom = this.add.text(0, -245, 'Mur', { fontFamily: FONT, fontSize: '14px', color: COLORS.texteDoux }).setOrigin(0.5);
        const info = this.add.text(0, 222, `${u.pv}`, { fontFamily: FONT, fontSize: '13px', color: COLORS.texte }).setOrigin(0.5, 0);
        const root = this.add.container(60, 425, [pierre, fond, bar, nom, info]);
        this.sprites.set(u.uid, { root, bar, info, corps: [], capes: [], fixe: true });
      } else if (u.kind === 'defense') {
        const img = this.add.image(0, 0, u.zone ? 'huile' : 'tour').setScale(ECHELLE).setOrigin(0.5, 1);
        const nom = this.add.text(0, 4, u.nom, {
          fontFamily: FONT, fontSize: '11px', color: COLORS.texteDoux, stroke: '#14110d', strokeThickness: 3,
        }).setOrigin(0.5, 0);
        const bar = this.add.rectangle(0, 0, 0, 0, 0);
        const info = this.add.text(0, 0, '');
        this.sprites.set(u.uid, { root: this.add.container(108, ydef, [img, nom]).setDepth(ydef), bar, info, corps: [], capes: [], fixe: true });
        ydef += 230;
      }
    }
  }

  private creerSprite(u: Combatant, y: number): Visuel {
    return creerVisuel(this, u, toPx(u.x), y);
  }

  update(_t: number, dt: number): void {
    if (!this.battle || this.battle.fini) return;
    this.accumulateur += dt * this.vitesse;
    let events: BattleEvent[] = [];
    let n = 0;
    while (this.accumulateur >= TICK_MS && !this.battle.fini && n++ < 2000) {
      this.accumulateur -= TICK_MS;
      const r = tick(this.battle);
      this.battle = r.battle;
      events = events.concat(r.events);
    }
    this.rafraichir(events.length > 30 ? [] : events);
    this.dessinerOrdres();
    if (this.battle.fini) this.time.delayedCall(800, () => this.finir());
  }

  private rafraichir(events: BattleEvent[]): void {
    const unites = this.battle!.unites;
    for (const u of unites) {
      const sp = this.sprites.get(u.uid)!;
      if (u.kind === 'defense') continue;
      if (!sp.fixe) sp.root.x = toPx(u.x);
      if (u.brume && u.pv > 0) sp.root.setAlpha(u.enBrume ? 0.45 : 1); // forme de brume
      sp.bar.width = 46 * Math.max(0, u.pv / u.pvMax);
      if (u.kind === 'troupe') {
        sp.info.setText(`${effectifRestant(u)}`);
        ajusterGroupe(this, sp, u);
      }
      if (u.kind === 'mur') sp.info.setText(`${Math.max(0, u.pv)}`);
      else if (u.pv <= 0) animerMort(this, sp, u);
    }
    for (const e of events) {
      if (e.type === 'attaque') {
        const a = unites.find((u) => u.uid === e.de)!;
        const de = this.sprites.get(e.de)!;
        const vers = this.sprites.get(e.vers)!;
        if (a.kind === 'defense') {
          if (!a.zone) tirer(this, de, vers, a);
        } else {
          animerAttaque(de);
          if (a.role === 'distance' || a.role === 'mage') tirer(this, de, vers, a);
        }
        flasher(vers);
        this.flotter(e.vers, `-${e.degats}`, COLORS.danger);
      } else if (e.type === 'soin') {
        if (e.de !== e.vers) animerAttaque(this.sprites.get(e.de)!); // la soif accompagne déjà une attaque
        this.flotter(e.vers, `+${e.montant}`, '#7fc27a');
      } else if (e.type === 'hesite') this.flotter(e.qui, 'hésite…', COLORS.texteDoux);
      else if (e.type === 'passif') this.flotter(e.qui, e.nom, COLORS.sableTexte);
      else if (e.type === 'marque') this.flotter(e.qui, 'marque de sang', '#e0405a');
      else if (e.type === 'releve') {
        animerAttaque(this.sprites.get(e.de)!);
        animerReleve(this, this.sprites.get(e.vers)!);
        this.flotter(e.vers, 'se relève !', '#c088ff');
      }
    }
  }

  private flotter(uid: number, texte: string, color: string): void {
    const sp = this.sprites.get(uid);
    if (!sp) return;
    const t = this.add.text(sp.root.x + Phaser.Math.Between(-10, 10), sp.root.y - 44, texte, {
      fontFamily: FONT, fontSize: '15px', color, stroke: '#14110d', strokeThickness: 3,
    }).setOrigin(0.5).setDepth(2000);
    this.tweens.add({ targets: t, y: t.y - 28, alpha: 0, duration: 700, onComplete: () => t.destroy() });
  }

  // --- 3. Rapport ---

  private finir(): void {
    if (!this.battle) return;
    const b = this.battle;
    this.battle = undefined; // une seule application du résultat
    const { state, rapport } = appliquerCombat(getState(this), b, this.mode, Math.random, this.destination);
    setState(this, state);

    const { width, height } = this.scale;
    const DESSUS = 3000; // le rapport passe devant les sprites
    const fond = this.add.rectangle(width / 2, height / 2, 860, 640, 0x1e1912, 0.97).setStrokeStyle(2, COLORS.sable).setDepth(DESSUS);
    const haut = height / 2 - 300;
    this.txt(width / 2, haut + 30, rapport.victoire ? 'Victoire' : rapport.murTombe ? 'Le mur est tombé' : 'Défaite', 34,
      rapport.victoire ? COLORS.sableTexte : COLORS.danger).setOrigin(0.5).setDepth(DESSUS);
    const corps = this.txt(width / 2, haut + 68, rapport.lignes.join('\n'), 15, COLORS.texte).setOrigin(0.5, 0).setAlign('center')
      .setLineSpacing(4).setWordWrapWidth(780).setDepth(DESSUS);
    let bas = corps.y + corps.height;
    if (rapport.recit) {
      const recit = this.txt(width / 2, bas + 16, rapport.recit, 16, COLORS.sableTexte).setOrigin(0.5, 0).setAlign('center')
        .setLineSpacing(4).setWordWrapWidth(760).setFontStyle('italic').setDepth(DESSUS);
      bas = recit.y + recit.height;
    }
    // Le cadre s'ajuste au texte ; le bouton vient dessous.
    const hauteur = Math.min(height - 20, bas - haut + 90);
    fond.setSize(860, hauteur).setPosition(width / 2, haut + hauteur / 2);
    fond.setDisplaySize(860, hauteur);
    const yBouton = haut + hauteur - 40;
    const retour = rapport.murTombe
      ? button(this, width / 2, yBouton, 'Fin de la partie', () => this.scene.start('GameOver'))
      : button(this, width / 2, yBouton, 'Retour à la colonie', () => this.scene.start('City'));
    retour.setDepth(DESSUS);
  }
}
