import Phaser from 'phaser';
import { classById, TIER_COLOR } from '../data/classes';
import { monsterById } from '../data/monsters';
import { ROLE_LABEL, type Role } from '../data/stats';
import { appliquerCombat, type Mode } from '../game/aftermath';
import { creerCombat, effectifRestant, tick, type Battle, type BattleEvent, type Combatant, type Placement, type Rang, type Rempart } from '../game/battle';
import { genererHorde } from '../game/horde';
import { estJourMajeur, murPvMax, type GameState } from '../game/state';
import { chapitreTermine, herosDisponible, troupeDisponible, type Destination } from '../game/sorties';
import { button, COLORS, FONT, getState, setState } from './ui';

const RANG_PAR_DEFAUT: Record<Role, Rang> = { tank: 'avant', melee: 'avant', distance: 'arriere', mage: 'arriere', soutien: 'arriere' };

// Terrain
const X0 = 110;
const X1 = 1190;
const LANE_Y0 = 230;
const LANE_H = 50;
const toPx = (x: number) => X0 + (x / 100) * (X1 - X0);

const TICK_MS = 70;

interface Sprite {
  root: Phaser.GameObjects.Container;
  bar: Phaser.GameObjects.Rectangle;
  info: Phaser.GameObjects.Text;
  /** Le mur et les défenses ne bougent pas. */
  fixe?: boolean;
}

/**
 * Combat automatique, en trois temps : placement (Avant / Arrière),
 * combat animé, puis rapport appliqué à la colonie.
 * Le même écran sert aux vagues sur le mur et aux sorties dans le Wasteland.
 */
export class BattleScene extends Phaser.Scene {
  private mode: Mode = 'vague';
  private majeure = false;
  private horde: string[] = [];
  private battle?: Battle;
  private destination?: Destination;
  /** Clés des unités qui restent à la colonie pendant une sortie. */
  private restent = new Set<string>();
  private sprites = new Map<number, Sprite>();
  private vitesse = 1;
  private accumulateur = 0;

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
    } else {
      this.horde = genererHorde(s.jour, Math.random, this.majeure);
      // Une fois le chapitre 1 terminé, le chef est mort : la horde majeure vient sans lui.
      if (chapitreTermine(s)) this.horde = this.horde.map((id) => (id === 'chefGobelin' ? 'gobelinGuerrier' : id));
    }
    this.battle = undefined;
    this.sprites.clear();
    this.vitesse = 1;
    this.accumulateur = 0;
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
        ? this.horde.includes('chefGobelin') ? 'Horde majeure ! Le chef gobelin mène l\'assaut' : 'Horde majeure !'
        : 'Une horde attaque le mur !';
    this.txt(40, 24, titre, 32, this.mode === 'vague' ? COLORS.danger : COLORS.texte);
    this.txt(40, 70, this.mode === 'sortie'
      ? `Qui part ? Ceux qui partent ne défendront pas le mur et rentreront au jour ${s.jour + this.destination!.duree + 1}.`
      : 'Choisissez qui tient la ligne avant et qui reste en arrière.', 17, COLORS.texteDoux);

    // Nos unités
    const unites = [
      ...s.heros
        .filter((h) => herosDisponible(h, s.jour))
        .map((h) => ({ cle: `h${h.id}`, nom: h.nom, k: classById(h.classId), detail: `niv. ${h.niveau}` })),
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
      this.txt(250, 119, `Blessés ou en sortie : ${indispo.join(', ')}`, 14, COLORS.danger);
    }
    if (this.mode === 'vague') {
      const d = [`Mur ${s.murPv}/${murPvMax(s)}`];
      if (s.batiments.tour) d.push(`Tour d'archers niv. ${s.batiments.tour}`);
      if (s.batiments.huile) d.push(`Huile bouillante niv. ${s.batiments.huile}`);
      if (s.batiments.glyphes) d.push(`Glyphes +${2 * s.batiments.glyphes} Volonté`);
      this.txt(40, height - 100, d.join('   ·   '), 15, COLORS.sableTexte);
    }
    if (!unites.length) this.txt(40, 150, 'Personne pour combattre… les monstres iront droit au mur.', 16, COLORS.danger);
    unites.slice(0, 9).forEach((u, i) => {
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
    this.add.rectangle(640, 400, 1, 500, COLORS.sable, 0.3);
    this.txt(680, 115, `En face (${this.horde.length})`, 20, COLORS.sableTexte);
    const compte = new Map<string, number>();
    for (const id of this.horde) compte.set(id, (compte.get(id) ?? 0) + 1);
    [...compte].forEach(([id, n], i) => {
      const m = monsterById(id);
      this.txt(680, 152 + i * 50, `${n} × ${m.name}`, 18);
      this.txt(680, 175 + i * 50, `${ROLE_LABEL[m.role]}${m.peur ? ` · inspire la peur (−${m.peur} Volonté)` : ''}`, 13, COLORS.texteDoux);
    });

    const combattre = button(this, width / 2 + (this.mode === 'sortie' ? 120 : 0), height - 45,
      this.mode === 'sortie' ? 'Partir !' : 'Combattre !', () => this.lancerCombat());
    if (this.mode === 'sortie') {
      if (unites.every((u) => this.restent.has(u.cle))) combattre.setAlpha(0.4).disableInteractive();
      button(this, width / 2 - 120, height - 45, 'Annuler', () => this.scene.start('Sortie'));
    }
  }

  // --- 2. Combat animé ---

  private lancerCombat(): void {
    // Une sortie compte dès le départ : recharger la page ne permet pas d'en refaire une.
    if (this.destination) setState(this, { ...getState(this), derniereSortie: getState(this).jour });
    const s = getState(this);
    const placement: Placement = {
      heros: s.heros
        .filter((hero) => herosDisponible(hero, s.jour) && !this.restent.has(`h${hero.id}`))
        .map((hero) => ({ hero, rang: this.rangDe(s, `h${hero.id}`, classById(hero.classId).role) })),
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
    this.battle = creerCombat(placement, this.horde, rempart);
    this.drawTerrain();
    if (this.battle.fini) this.time.delayedCall(600, () => this.finir());
  }

  private drawTerrain(): void {
    this.children.removeAll(true);
    const { width } = this.scale;
    this.txt(40, 24, this.destination ? this.destination.nom : 'Défense du mur', 28);
    this.add.rectangle(width / 2, 640, X1 - X0 + 60, 2, COLORS.sable, 0.4);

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
    }, 16);
    button(this, width - 100, 40, 'Passer', () => (this.vitesse = 1000), 16);
  }

  /** Le mur (avec sa barre de PV) et ses défenses, à gauche du terrain. */
  private dessinerRempart(): void {
    let ydef = 300;
    for (const u of this.battle!.unites) {
      if (u.kind === 'mur') {
        const corps = this.add.rectangle(0, 0, 26, 420, 0x6b5a44).setStrokeStyle(2, 0x9c8463);
        const fond = this.add.rectangle(-23, -225, 46, 6, 0x2a2018).setOrigin(0, 0.5);
        const bar = this.add.rectangle(-23, -225, 46, 6, 0x7fc27a).setOrigin(0, 0.5);
        const nom = this.add.text(0, -245, 'Mur', { fontFamily: FONT, fontSize: '14px', color: COLORS.texteDoux }).setOrigin(0.5);
        const info = this.add.text(0, 222, `${u.pv}`, { fontFamily: FONT, fontSize: '13px', color: COLORS.texte }).setOrigin(0.5, 0);
        this.sprites.set(u.uid, { root: this.add.container(60, 425, [corps, fond, bar, nom, info]), bar, info, fixe: true });
      } else if (u.kind === 'defense') {
        const corps = this.add.triangle(0, 0, 0, 22, 11, 0, 22, 22, u.zone ? 0xd9733a : 0xb8a27a);
        const nom = this.add.text(0, 16, u.nom, { fontFamily: FONT, fontSize: '11px', color: COLORS.texteDoux }).setOrigin(0.5, 0);
        const bar = this.add.rectangle(0, 0, 0, 0, 0);
        const info = this.add.text(0, 0, '');
        this.sprites.set(u.uid, { root: this.add.container(100, ydef, [corps, nom]), bar, info, fixe: true });
        ydef += 260;
      }
    }
  }

  private creerSprite(u: Combatant, y: number): Sprite {
    const joueur = u.side === 'joueur';
    const couleur = joueur ? 0x4f7fa8 : u.peur ? 0x6fae3c : 0x9c7a3c;
    const corps = this.add.rectangle(0, 0, u.kind === 'troupe' ? 46 : 30, 30, couleur).setStrokeStyle(2, 0x14110d);
    const fond = this.add.rectangle(-23, -24, 46, 5, 0x2a2018).setOrigin(0, 0.5);
    const bar = this.add.rectangle(-23, -24, 46, 5, joueur ? 0x7fc27a : 0xe0644f).setOrigin(0, 0.5);
    const nom = this.add.text(0, 18, u.nom.replace('Troupe de ', ''), { fontFamily: FONT, fontSize: '12px', color: COLORS.texte }).setOrigin(0.5, 0);
    const info = this.add.text(0, 0, u.kind === 'troupe' ? `${effectifRestant(u)}` : '', { fontFamily: FONT, fontSize: '14px', color: '#ffffff' }).setOrigin(0.5);
    const root = this.add.container(toPx(u.x), y, [corps, fond, bar, nom, info]);
    return { root, bar, info };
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
    if (this.battle.fini) this.time.delayedCall(800, () => this.finir());
  }

  private rafraichir(events: BattleEvent[]): void {
    for (const u of this.battle!.unites) {
      const sp = this.sprites.get(u.uid)!;
      if (u.kind === 'defense') continue;
      if (!sp.fixe) sp.root.x = toPx(u.x);
      sp.bar.width = 46 * Math.max(0, u.pv / u.pvMax);
      if (u.kind === 'troupe') sp.info.setText(`${effectifRestant(u)}`);
      if (u.kind === 'mur') sp.info.setText(`${Math.max(0, u.pv)}`);
      if (u.pv <= 0) sp.root.setAlpha(0.25);
    }
    for (const e of events) {
      if (e.type === 'attaque') this.flotter(e.vers, `-${e.degats}`, COLORS.danger);
      else if (e.type === 'soin') this.flotter(e.vers, `+${e.montant}`, '#7fc27a');
      else if (e.type === 'hesite') this.flotter(e.qui, 'hésite…', COLORS.texteDoux);
    }
  }

  private flotter(uid: number, texte: string, color: string): void {
    const sp = this.sprites.get(uid);
    if (!sp) return;
    const t = this.add.text(sp.root.x + Phaser.Math.Between(-10, 10), sp.root.y - 30, texte, {
      fontFamily: FONT, fontSize: '15px', color, stroke: '#14110d', strokeThickness: 3,
    }).setOrigin(0.5);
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
    this.add.rectangle(width / 2, height / 2, 800, 440, 0x1e1912, 0.97).setStrokeStyle(2, COLORS.sable);
    this.txt(width / 2, height / 2 - 170, rapport.victoire ? 'Victoire' : rapport.murTombe ? 'Le mur est tombé' : 'Défaite', 36, rapport.victoire ? COLORS.sableTexte : COLORS.danger)
      .setOrigin(0.5);
    const lignes = rapport.recit ? [...rapport.lignes, '', rapport.recit] : rapport.lignes;
    this.txt(width / 2, height / 2 - 120, lignes.join('\n'), 16, COLORS.texte).setOrigin(0.5, 0).setAlign('center')
      .setLineSpacing(6).setWordWrapWidth(720);
    if (rapport.murTombe) button(this, width / 2, height / 2 + 160, 'Fin de la partie', () => this.scene.start('GameOver'));
    else button(this, width / 2, height / 2 + 160, 'Retour à la colonie', () => this.scene.start('City'));
  }
}
