// Moteur d'auto battler, en TypeScript pur.
//
// Le terrain est une ligne de 0 (camp du joueur) à 100 (camp ennemi).
// À chaque tick, chaque unité avance vers l'ennemi le plus proche ou, si elle est à portée,
// remplit sa jauge d'action avec sa Vitesse ; jauge pleine = elle agit.
// Une troupe est un seul bloc : ses PV sont ceux de tous ses soldats, et elle frappe
// plus fort tant qu'il lui reste du monde.

import { classById } from '../data/classes';
import { monsterById } from '../data/monsters';
import type { Role, Stats } from '../data/stats';
import type { Rng } from './tavern';
import { heroStats, troopStats, type Hero, type Troop } from './units';

export type Side = 'joueur' | 'ennemi';
export type Rang = 'avant' | 'arriere';

export interface Combatant {
  uid: number;
  side: Side;
  kind: 'heros' | 'troupe' | 'monstre' | 'mur' | 'defense';
  /** Faux pour les défenses du mur : les monstres ne peuvent pas les viser. */
  ciblable: boolean;
  /** Portée propre (défenses) ; sinon celle du rôle. */
  portee?: number;
  /** Frappe tous les ennemis à portée (huile bouillante). */
  zone?: boolean;
  /** Frappe aussi les ennemis proches de sa cible (feu vert du chef). */
  rayon?: number;
  /** Mort-vivant : les exorcists, clerics et inquisitors le frappent plus fort. */
  mortVivant?: boolean;
  /** Morts qu'il peut encore relever (la liche). */
  releve?: number;
  /** Objet immobile qui n'agit pas (phylactère). */
  phylactere?: boolean;
  /** Ne peut pas tomber sous 1 PV tant qu'un phylactère de son camp existe (la liche). */
  lieAuPhylactere?: boolean;
  /** Identifiant du héros ou de la troupe dans la colonie, ou du monstre. */
  refId: number | string;
  /** Classe du héros ou de la troupe (pour l'affichage). */
  classId?: string;
  nom: string;
  role: Role;
  stats: Stats;
  pv: number;
  pvMax: number;
  /** Pour une troupe : PV d'un soldat (sert à compter les survivants). */
  pvSoldat?: number;
  x: number;
  jauge: number;
  volonte: number;
  peur: number;
  valeur: number;
  /** Bonus de Volonté donné aux alliés quand l'unité soutient (bards, skalds). */
  inspiration: number;
}

export type BattleEvent =
  | { type: 'attaque'; de: number; vers: number; degats: number }
  | { type: 'soin'; de: number; vers: number; montant: number }
  | { type: 'hesite'; qui: number }
  | { type: 'releve'; de: number; vers: number }
  | { type: 'mort'; qui: number };

export interface Battle {
  tick: number;
  unites: Combatant[];
  fini: boolean;
  vainqueur?: Side | 'aucun';
}

// --- Réglages (provisoires) ---
/** Classes qui frappent les morts-vivants plus fort (×1,5). */
export const EXORCISTES = ['exorcist', 'cleric', 'inquisitor'];
export const BONUS_EXORCISTE = 1.5;

export const PORTEE: Record<Role, number> = { tank: 4, melee: 4, distance: 35, mage: 30, soutien: 25 };
const JAUGE_ACTION = 30;
const TICKS_MAX = 1500;
/** En dessous de ce seuil de Volonté, une unité risque d'hésiter. */
export const SEUIL_VOLONTE = 4;
const POSITIONS: Record<Side, Record<Rang, number>> = {
  joueur: { avant: 30, arriere: 14 },
  ennemi: { avant: 70, arriere: 86 },
};

/** Le mur et ses défenses, pour les vagues. */
export interface Rempart {
  murPv: number;
  murPvMax: number;
  murNiveau: number;
  tour: number;
  huile: number;
  /** Volonté ajoutée aux défenseurs au début du combat (glyphes). */
  volonteBonus: number;
}

export const effectifRestant = (c: Combatant): number =>
  c.pvSoldat ? Math.max(0, Math.ceil(c.pv / c.pvSoldat)) : c.pv > 0 ? 1 : 0;

const puissance = (c: Combatant): number =>
  c.kind === 'troupe' ? c.stats.attaque * (1 + 0.15 * (effectifRestant(c) - 1)) : c.stats.attaque;

const vivant = (c: Combatant) => c.pv > 0;

// --- Création ---

export interface Placement {
  heros: { hero: Hero; rang: Rang }[];
  troupes: { troop: Troop; rang: Rang }[];
}

const base = (uid: number, side: Side, rang: Rang) => ({ uid, side, x: POSITIONS[side][rang], jauge: 0, ciblable: true });

const statsFixes = (attaque: number, defense: number, vitesse: number): Stats =>
  ({ pv: 1, attaque, defense, vitesse, volonte: 99, comprehension: 0 });

export const creerCombat = (placement: Placement, horde: string[], rempart?: Rempart): Battle => {
  let uid = 1;
  const unites: Combatant[] = [];

  for (const { hero, rang } of placement.heros) {
    const st = heroStats(hero);
    const k = classById(hero.classId);
    unites.push({
      ...base(uid++, 'joueur', rang),
      kind: 'heros', refId: hero.id, classId: hero.classId, nom: hero.nom, role: k.role, stats: st,
      pv: st.pv, pvMax: st.pv, volonte: st.volonte, peur: 0, valeur: 0,
      inspiration: k.id === 'skald' ? 4 : k.id === 'bard' ? 2 : 1,
    });
  }
  for (const { troop, rang } of placement.troupes) {
    if (troop.effectif <= 0) continue;
    const st = troopStats(troop);
    const k = classById(troop.classId);
    unites.push({
      ...base(uid++, 'joueur', rang),
      kind: 'troupe', refId: troop.id, classId: troop.classId, nom: `Troupe de ${k.name}s`, role: k.role, stats: st,
      pv: st.pv * troop.effectif, pvMax: st.pv * troop.effectifMax, pvSoldat: st.pv,
      volonte: st.volonte, peur: 0, valeur: 0, inspiration: 1,
    });
  }
  if (rempart) {
    const commun = { side: 'joueur' as Side, jauge: 0, peur: 0, valeur: 0, inspiration: 0, volonte: 99 };
    unites.push({
      ...commun, uid: uid++, x: 0, kind: 'mur', refId: 'mur', nom: 'Mur', role: 'tank', ciblable: true,
      stats: statsFixes(0, 4 + 2 * rempart.murNiveau, 0), pv: rempart.murPv, pvMax: rempart.murPvMax,
    });
    if (rempart.tour > 0) {
      unites.push({
        ...commun, uid: uid++, x: 1, kind: 'defense', refId: 'tour', nom: `Tour d'archers ${rempart.tour}`, role: 'distance',
        ciblable: false, portee: 45, stats: statsFixes(5 + 4 * rempart.tour, 0, 5), pv: 1, pvMax: 1,
      });
    }
    if (rempart.huile > 0) {
      unites.push({
        ...commun, uid: uid++, x: 1, kind: 'defense', refId: 'huile', nom: `Huile bouillante ${rempart.huile}`, role: 'distance',
        ciblable: false, portee: 10, zone: true, stats: statsFixes(8 + 6 * rempart.huile, 0, 2), pv: 1, pvMax: 1,
      });
    }
    for (const u of unites) {
      if (u.kind === 'heros' || u.kind === 'troupe') u.volonte += rempart.volonteBonus;
    }
  }

  for (const id of horde) {
    const m = monsterById(id);
    const rang: Rang = m.role === 'melee' || m.role === 'tank' ? 'avant' : 'arriere';
    const pose = base(uid++, 'ennemi', rang);
    if (m.phylactere) pose.x = 97; // tout au fond, derrière la liche
    unites.push({
      ...pose,
      mortVivant: m.mortVivant, releve: m.releve, phylactere: m.phylactere, lieAuPhylactere: m.releve !== undefined,
      kind: 'monstre', refId: id, nom: m.name, role: m.role, stats: { ...m.stats },
      pv: m.stats.pv, pvMax: m.stats.pv, volonte: m.stats.volonte, peur: m.peur, valeur: m.valeur, inspiration: m.inspiration ?? 1, rayon: m.rayon,
    });
  }
  return verifierFin({ tick: 0, unites, fini: false });
};

// --- Déroulement ---

const plusProche = (c: Combatant, cibles: Combatant[]): Combatant | undefined =>
  cibles.reduce<Combatant | undefined>((best, u) => (!best || Math.abs(u.x - c.x) < Math.abs(best.x - c.x) ? u : best), undefined);

const degats = (a: Combatant, d: Combatant, rng: Rng): number => {
  const mage = a.role === 'mage';
  const brut = puissance(a) + (mage ? a.stats.comprehension * 0.5 : 0);
  const reduit = brut - d.stats.defense * (mage ? 0.25 : 0.5);
  const exorcisme = d.mortVivant && a.classId && EXORCISTES.includes(a.classId) ? BONUS_EXORCISTE : 1;
  return Math.max(1, Math.round(reduit * exorcisme * (0.85 + rng() * 0.3)));
};

/** Un phylactère de ce camp est-il encore intact ? */
const phylactereIntact = (unites: Combatant[], side: Side): boolean =>
  unites.some((u) => u.side === side && u.phylactere && vivant(u));

/** Chance d'hésiter : nulle au-dessus du seuil, jusqu'à 60 % quand la Volonté est à 0. */
export const chanceHesiter = (volonte: number): number =>
  Math.min(0.6, Math.max(0, (SEUIL_VOLONTE - volonte) / SEUIL_VOLONTE) * 0.6);

const verifierFin = (b: Battle): Battle => {
  const mur = b.unites.find((u) => u.kind === 'mur');
  if (mur && !vivant(mur)) return { ...b, fini: true, vainqueur: 'ennemi' };
  const j = b.unites.some((u) => u.side === 'joueur' && u.ciblable && vivant(u));
  const e = b.unites.some((u) => u.side === 'ennemi' && vivant(u));
  if (j && e && b.tick < TICKS_MAX) return b;
  return { ...b, fini: true, vainqueur: j && !e ? 'joueur' : e && !j ? 'ennemi' : 'aucun' };
};

const agir = (c: Combatant, unites: Combatant[], rng: Rng, events: BattleEvent[]): void => {
  if (c.kind === 'mur' || c.phylactere) return; // le mur et le phylactère encaissent, ils n'agissent pas
  const allies = unites.filter((u) => u.side === c.side && vivant(u) && u.ciblable && u.kind !== 'mur');
  const ennemis = unites.filter((u) => u.side !== c.side && vivant(u) && u.ciblable);
  // Inutile de frapper une liche que son phylactère protège : on vise le reste, puis le phylactère.
  const utiles = ennemis.filter((u) => !(u.lieAuPhylactere && phylactereIntact(unites, u.side)));
  const cible = plusProche(c, utiles.length ? utiles : ennemis);
  if (!cible) return;
  const portee = c.portee ?? PORTEE[c.role];

  // Un soutien soigne d'abord l'allié le plus blessé à sa portée.
  const blesse = c.role === 'soutien'
    ? allies.filter((u) => u.pv < u.pvMax && Math.abs(u.x - c.x) <= portee).sort((a, b) => a.pv / a.pvMax - b.pv / b.pvMax)[0]
    : undefined;
  const aPortee = blesse !== undefined || Math.abs(cible.x - c.x) <= portee;

  if (!aPortee) {
    if (c.kind === 'defense') return; // les défenses ne bougent pas
    const vitesse = 0.4 + c.stats.vitesse * 0.08;
    const dir = Math.sign(cible.x - c.x);
    let arret = cible.x - dir * portee;
    // Un soutien ne dépasse pas l'allié le plus avancé : il reste derrière la ligne.
    const autres = allies.filter((a) => a !== c && a.role !== 'soutien');
    if (c.role === 'soutien' && autres.length) {
      const front = dir > 0 ? Math.max(...autres.map((a) => a.x)) : Math.min(...autres.map((a) => a.x));
      arret = dir > 0 ? Math.min(arret, front - 3) : Math.max(arret, front + 3);
    }
    c.x = dir > 0 ? Math.max(c.x, Math.min(c.x + vitesse, arret)) : Math.min(c.x, Math.max(c.x - vitesse, arret));
    return;
  }

  // Un soin demande plus de préparation qu'une attaque.
  const jaugeRequise = blesse ? JAUGE_ACTION * 1.6 : JAUGE_ACTION;
  c.jauge += c.stats.vitesse;
  if (c.jauge < jaugeRequise) return;
  c.jauge -= jaugeRequise;

  if (rng() < chanceHesiter(c.volonte)) {
    events.push({ type: 'hesite', qui: c.uid });
    return;
  }

  // La liche relève parfois un mort de sa légion au lieu d'attaquer.
  if (c.releve) {
    const tombe = unites.find((u) => u.side === c.side && !vivant(u) && u.mortVivant && !u.phylactere && !u.lieAuPhylactere);
    if (tombe && rng() < 0.5) {
      tombe.pv = Math.ceil(tombe.pvMax / 2);
      tombe.jauge = 0;
      c.releve--;
      events.push({ type: 'releve', de: c.uid, vers: tombe.uid });
      return;
    }
  }

  if (blesse) {
    const montant = Math.round(c.stats.comprehension * 1.1 + c.stats.attaque * 0.3);
    blesse.pv = Math.min(blesse.pvMax, blesse.pv + montant);
    events.push({ type: 'soin', de: c.uid, vers: blesse.uid, montant });
    // Le soutien chasse aussi le doute autour de lui.
    for (const a of allies) {
      if (Math.abs(a.x - c.x) <= portee) a.volonte = Math.min(a.stats.volonte + 4, a.volonte + c.inspiration);
    }
    return;
  }

  const cibles = c.zone
    ? ennemis.filter((e) => Math.abs(e.x - c.x) <= portee)
    : c.rayon
      ? ennemis.filter((e) => Math.abs(e.x - cible.x) <= c.rayon!)
      : [cible];
  for (const t of cibles) {
    const d = degats(c, t, rng);
    t.pv -= d;
    // Tant que son phylactère existe, la liche ne peut pas mourir.
    if (t.lieAuPhylactere && phylactereIntact(unites, t.side)) t.pv = Math.max(1, t.pv);
    if (c.peur && t.kind !== 'mur') t.volonte = Math.max(0, t.volonte - c.peur);
    events.push({ type: 'attaque', de: c.uid, vers: t.uid, degats: d });
    if (!vivant(t)) events.push({ type: 'mort', qui: t.uid });
  }
};

/** Avance le combat d'un tick. Modifie `b` et renvoie les événements du tick. */
export const tick = (b: Battle, rng: Rng = Math.random): { battle: Battle; events: BattleEvent[] } => {
  if (b.fini) return { battle: b, events: [] };
  const events: BattleEvent[] = [];
  const ordre = b.unites.filter(vivant).sort((a, c) => c.stats.vitesse - a.stats.vitesse);
  for (const c of ordre) if (vivant(c)) agir(c, b.unites, rng, events);
  return { battle: verifierFin({ ...b, tick: b.tick + 1 }), events };
};

/** Joue le combat jusqu'au bout (sans animation). */
export const resoudre = (b: Battle, rng: Rng = Math.random): Battle => {
  let cur = b;
  while (!cur.fini) cur = tick(cur, rng).battle;
  return cur;
};
