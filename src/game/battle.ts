// Moteur d'auto battler, en TypeScript pur.
//
// Le terrain est une ligne de 0 (camp du joueur) à 100 (camp ennemi).
// À chaque tick, chaque unité avance vers l'ennemi le plus proche ou, si elle est à portée,
// remplit sa jauge d'action avec sa Vitesse ; jauge pleine = elle agit.
// Une troupe est un seul bloc : ses PV sont ceux de tous ses soldats, et elle frappe
// plus fort tant qu'il lui reste du monde.

import { classById } from '../data/classes';
import { monsterById, type Faction } from '../data/monsters';
import { REGLAGES_ORDRES, type Ordre } from '../data/ordres';
import type { Role, Stats } from '../data/stats';
import type { Rng } from './tavern';
import { equiper, soifDe, type Equipement } from './forge';
import { heroStats, troopStats, type Hero, type Troop } from './units';

export type Side = 'joueur' | 'ennemi';
export type Rang = 'avant' | 'arriere';

export interface Combatant {
  uid: number;
  side: Side;
  /** Ligne choisie au placement. */
  rang?: Rang;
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
  /** Passifs du héros (vide pour les autres). */
  passifs: string[];
  faction?: Faction;
  /** Contourne la ligne avant pour viser la ligne arrière. */
  plonge?: boolean;
  /** Part des dégâts infligés qu'il récupère en PV. */
  soif?: number;
  /** Se déplace deux fois plus vite, sous forme de brume. */
  brume?: boolean;
  /** Est en ce moment sous forme de brume (pour l'affichage). */
  enBrume?: boolean;
  /** Durée de la marque de sang qu'il pose. */
  marque?: number;
  /** Ticks restants pendant lesquels il reçoit moitié moins de soins. */
  marqueRestante?: number;
  // --- Suivi pendant le combat (exploits et passifs « une fois par combat ») ---
  pvMin: number;
  /** Ennemis qu'il a lui-même achevés. */
  abattus: number;
  soinsDonnes: number;
  attaques: number;
  /** Passifs « une fois par combat » déjà utilisés. */
  utilises: string[];
}

export type BattleEvent =
  | { type: 'attaque'; de: number; vers: number; degats: number }
  | { type: 'soin'; de: number; vers: number; montant: number }
  | { type: 'hesite'; qui: number }
  | { type: 'releve'; de: number; vers: number }
  | { type: 'marque'; qui: number }
  | { type: 'passif'; qui: number; nom: string }
  | { type: 'mort'; qui: number };

export interface Battle {
  tick: number;
  unites: Combatant[];
  fini: boolean;
  vainqueur?: Side | 'aucun';
  /** L'ordre donné à toute l'armée du joueur. */
  ordre?: Ordre;
  /** Vrai quand l'unique changement d'ordre du combat a servi. */
  ordreChange?: boolean;
  /** L'armée se réorganise jusqu'à ce tick : elle n'agit pas. */
  repriseAu?: number;
}

// --- Réglages (provisoires) ---
/** Classes qui frappent les morts-vivants plus fort (×1,5). */
export const EXORCISTES = ['exorcist', 'cleric', 'inquisitor'];
export const BONUS_EXORCISTE = 1.5;

export const PORTEE: Record<Role, number> = { tank: 4, melee: 4, distance: 35, mage: 30, soutien: 25 };
const JAUGE_ACTION = 30;
const TICKS_MAX = 1500;
/** Part des soins reçus sous la marque de sang. */
export const SOINS_SOUS_MARQUE = 0.5;
/** En dessous de ce seuil de Volonté, une unité risque d'hésiter. */
export const SEUIL_VOLONTE = 4;
/** Force des monstres (PV et Attaque), pour garder le jeu difficile face aux classes. */
export const FORCE_MONSTRES = 1.15;

const POSITIONS: Record<Side, Record<Rang, number>> = {
  joueur: { avant: 30, arriere: 14 },
  ennemi: { avant: 70, arriere: 86 },
};

/** Où l'armée se poste au départ quand l'ordre le demande. */
const POSTES: Partial<Record<Ordre, Record<Rang, number>>> = {
  tenir: { avant: 8, arriere: 2 },
  charge: { avant: 45, arriere: 20 },
};
/** Protéger : la ligne avant attend ici tant qu'aucun ennemi n'a passé la limite. */
const LIGNE_GARDE = 26;
const LIMITE_GARDE = 40;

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
/** Un héros ou une troupe : ceux qui suivent les ordres. */
const combattant = (c: Combatant): boolean => c.side === 'joueur' && (c.kind === 'heros' || c.kind === 'troupe');
const fragile = (c: Combatant): boolean => c.role === 'distance' || c.role === 'mage' || c.role === 'soutien';
const a = (c: Combatant, passif: string): boolean => c.passifs.includes(passif);

// --- Création ---

export interface Placement {
  heros: { hero: Hero; rang: Rang; pieces?: Equipement[] }[];
  troupes: { troop: Troop; rang: Rang }[];
}

const base = (uid: number, side: Side, rang: Rang) => ({ uid, side, rang, x: POSITIONS[side][rang], jauge: 0, ciblable: true });

const statsFixes = (attaque: number, defense: number, vitesse: number): Stats =>
  ({ pv: 1, attaque, defense, vitesse, volonte: 99, comprehension: 0 });

export const creerCombat = (
  placement: Placement,
  horde: string[],
  rempart?: Rempart,
  /** Renfort des hordes aguerries (PV et Attaque des monstres). */
  forceHorde = 1,
  ordre?: Ordre,
): Battle => {
  let uid = 1;
  const unites: Combatant[] = [];

  for (const { hero, rang, pieces = [] } of placement.heros) {
    const st = equiper(heroStats(hero), pieces);
    const k = classById(hero.classId);
    const passifs = hero.passifs ?? [];
    // Passifs qui changent les stats dès le départ
    if (passifs.includes('veteran')) st.pv = Math.round(st.pv * 1.15);
    if (passifs.includes('rapide')) st.vitesse += 2;
    if (passifs.includes('savoirAncien')) st.comprehension = Math.round(st.comprehension * 1.3);
    unites.push({
      ...base(uid++, 'joueur', rang),
      kind: 'heros', refId: hero.id, classId: hero.classId, nom: hero.nom, role: k.role, stats: st,
      pv: st.pv, pvMax: st.pv, volonte: Math.round(st.volonte * (1 + (hero.moral ?? 0))) + (passifs.includes('sangFroid') ? 4 : 0), peur: 0, valeur: 0,
      inspiration: (k.id === 'skald' ? 4 : k.id === 'bard' ? 2 : 1) + (passifs.includes('inspiration') ? 2 : 0),
      passifs, soif: soifDe(pieces) || undefined,
    } as Combatant);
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
    } as Combatant);
  }
  // Chant de guerre : chaque héros qui le connaît donne +3 Volonté à tous ses alliés.
  const chants = unites.filter((u) => u.passifs?.includes('chantDeGuerre')).length;
  for (const u of unites) u.volonte += 3 * chants;
  if (rempart) {
    const commun = { side: 'joueur' as Side, jauge: 0, peur: 0, valeur: 0, inspiration: 0, volonte: 99 };
    unites.push({
      ...commun, uid: uid++, x: 0, kind: 'mur', refId: 'mur', nom: 'Mur', role: 'tank', ciblable: true,
      stats: statsFixes(0, 4 + 2 * rempart.murNiveau, 0), pv: rempart.murPv, pvMax: rempart.murPvMax,
    } as Combatant);
    if (rempart.tour > 0) {
      unites.push({
        ...commun, uid: uid++, x: 1, kind: 'defense', refId: 'tour', nom: `Tour d'archers ${rempart.tour}`, role: 'distance',
        ciblable: false, portee: 45, stats: statsFixes(5 + 4 * rempart.tour, 0, 5), pv: 1, pvMax: 1,
      } as Combatant);
    }
    if (rempart.huile > 0) {
      unites.push({
        ...commun, uid: uid++, x: 1, kind: 'defense', refId: 'huile', nom: `Huile bouillante ${rempart.huile}`, role: 'distance',
        ciblable: false, portee: 10, zone: true, stats: statsFixes(8 + 6 * rempart.huile, 0, 2), pv: 1, pvMax: 1,
      } as Combatant);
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
    // Un chef profite moins du renfort des hordes aguerries : ses pouvoirs pèsent déjà lourd.
    const f = FORCE_MONSTRES * (m.chef ? Math.sqrt(forceHorde) : forceHorde);
    unites.push({
      ...pose,
      mortVivant: m.mortVivant, releve: m.releve, phylactere: m.phylactere, lieAuPhylactere: m.releve !== undefined,
      kind: 'monstre', refId: id, nom: m.name, role: m.role,
      stats: { ...m.stats, pv: Math.round(m.stats.pv * f), attaque: Math.round(m.stats.attaque * f) },
      pv: Math.round(m.stats.pv * f), pvMax: Math.round(m.stats.pv * f), volonte: m.stats.volonte, peur: m.peur, valeur: m.valeur, inspiration: m.inspiration ?? 1, rayon: m.rayon,
      faction: m.faction, portee: m.portee, plonge: m.plonge, soif: m.soif, brume: m.brume, marque: m.marque,
    } as Combatant);
  }
  const poste = ordre && POSTES[ordre];
  if (poste) for (const u of unites) if (combattant(u)) u.x = poste[u.rang!];
  // Suivi du combat, identique pour tous
  for (const u of unites) Object.assign(u, { passifs: u.passifs ?? [], pvMin: u.pv, abattus: 0, soinsDonnes: 0, attaques: 0, utilises: [] });
  return verifierFin({ tick: 0, unites, fini: false, ordre });
};

/**
 * Peut-on encore changer d'ordre ? Une seule fois par combat, et jamais pour quitter le mur :
 * sinon on y attirerait la horde sous l'huile, puis on repartirait sans en payer le prix.
 */
export const peutChangerOrdre = (b: Battle): boolean => !b.fini && !b.ordreChange && b.ordre !== 'tenir';

export const changerOrdre = (b: Battle, ordre: Ordre): Battle =>
  (!peutChangerOrdre(b) || b.ordre === ordre ? b : { ...b, ordre, ordreChange: true, repriseAu: ordre === 'tenir' ? undefined : b.tick + REGLAGES_ORDRES.reorganisation });

// --- Déroulement ---

const plusProche = (c: Combatant, cibles: Combatant[]): Combatant | undefined =>
  cibles.reduce<Combatant | undefined>((best, u) => (!best || Math.abs(u.x - c.x) < Math.abs(best.x - c.x) ? u : best), undefined);

/** Ce que l'ordre en cours change aux dégâts d'un coup. */
const effetOrdre = (b: Battle, at: Combatant, d: Combatant): number => {
  const R = REGLAGES_ORDRES;
  if (b.ordre === 'proteger' && combattant(at)) return R.attaqueProteger;
  if (b.ordre === 'focus' && combattant(at) && (at.role === 'distance' || at.role === 'mage')) return R.tirsFocus;
  if (b.ordre !== 'charge') return 1;
  if (combattant(d)) return R.recuCharge;
  return combattant(at) && !b.ordreChange && b.tick < R.dureeElan ? R.elan : 1;
};

const degats = (at: Combatant, d: Combatant, rng: Rng, vague: boolean): number => {
  const mage = at.role === 'mage';
  // Frappes enchantées : comprendre le monde rend chaque coup plus fort (les mages en tirent le plus).
  const brut = puissance(at) + at.stats.comprehension * (mage ? 0.5 : 0.3);
  const percant = a(at, 'tirPercant') ? 0.5 : 1;
  const reduit = brut - d.stats.defense * (mage ? 0.25 : 0.5) * percant;
  let mult = d.mortVivant && at.classId && EXORCISTES.includes(at.classId) ? BONUS_EXORCISTE : 1;
  // Passifs de l'attaquant
  if (a(at, 'frenesie')) mult *= 1 + 0.05 * at.abattus;
  if (a(at, 'imageClaire') && at.volonte >= at.stats.volonte) mult *= 1.2;
  if (a(at, 'chasseurGobelins') && d.faction === 'gobelins') mult *= 1.25;
  if (a(at, 'fleauMorts') && d.mortVivant) mult *= 1.25;
  if (a(at, 'gardienMur') && vague) mult *= 1.2;
  if (a(at, 'coureurWasteland') && !vague) mult *= 1.2;
  // Passifs du défenseur
  if (a(d, 'peauDePierre') && mage) mult *= 0.75;
  return Math.max(1, Math.round(reduit * mult * (0.85 + rng() * 0.3)));
};

/**
 * Inflige des PV perdus à une unité, avec tout ce qui peut l'en sauver
 * (phylactère, Inébranlable, Prière de protection, Second souffle), et note qui l'a achevée.
 */
const subir = (t: Combatant, montant: number, de: Combatant | undefined, unites: Combatant[], events: BattleEvent[]): void => {
  if (!vivant(t)) return;
  t.pv -= montant;
  // Tant que son phylactère existe, la liche ne peut pas mourir.
  if (t.lieAuPhylactere && phylactereIntact(unites, t.side)) t.pv = Math.max(1, t.pv);
  if (t.pv <= 0 && a(t, 'inebranlable') && !t.utilises.includes('inebranlable')) {
    t.pv = 1;
    t.utilises.push('inebranlable');
    events.push({ type: 'passif', qui: t.uid, nom: 'Inébranlable !' });
  }
  if (t.pv <= 0 && t.kind !== 'mur') {
    const pretre = unites.find((u) => u.side === t.side && (vivant(u) || u === t) && a(u, 'priereProtection') && !u.utilises.includes('priereProtection'));
    if (pretre) {
      t.pv = 1;
      pretre.utilises.push('priereProtection');
      events.push({ type: 'passif', qui: t.uid, nom: 'Prière de protection !' });
    }
  }
  if (t.pv > 0 && t.pv < t.pvMax * 0.25 && a(t, 'secondSouffle') && !t.utilises.includes('secondSouffle')) {
    t.pv += Math.round(t.pvMax * 0.2);
    t.utilises.push('secondSouffle');
    events.push({ type: 'passif', qui: t.uid, nom: 'Second souffle !' });
  }
  t.pvMin = Math.min(t.pvMin, Math.max(0, t.pv));
  if (!vivant(t)) {
    if (de && de.side !== t.side) de.abattus++;
    events.push({ type: 'mort', qui: t.uid });
  }
};

/** Une attaque complète d'une unité sur une cible : dégâts, Rempart, peur, Riposte. */
const frapper = (c: Combatant, t: Combatant, mult: number, b: Battle, rng: Rng, events: BattleEvent[]): void => {
  if (!vivant(t)) return;
  const { unites } = b;
  const mur = unites.find((u) => u.kind === 'mur');
  let d = Math.max(1, Math.round(degats(c, t, rng, mur !== undefined) * mult * effetOrdre(b, c, t)));
  // Tenir le mur : l'armée est dos au mur, qui encaisse une part de chaque coup.
  if (b.ordre === 'tenir' && mur && c.side === 'ennemi' && combattant(t)) {
    subir(mur, Math.round(d * REGLAGES_ORDRES.murPartage), c, unites, events);
  }
  // Rempart : un tank allié collé à la cible encaisse une partie des coups.
  const rempart = t.kind !== 'mur'
    ? unites.find((u) => u !== t && u.side === t.side && vivant(u) && a(u, 'rempart') && Math.abs(u.x - t.x) <= 4)
    : undefined;
  if (rempart) {
    const part = Math.round(d * 0.3);
    d -= part;
    subir(rempart, part, c, unites, events);
  }
  events.push({ type: 'attaque', de: c.uid, vers: t.uid, degats: d });
  const avant = t.pv;
  subir(t, d, c, unites, events);
  if (t.kind !== 'mur') {
    // Soif : il boit une partie des PV vraiment perdus par sa victime (le mur n'a pas de sang).
    if (c.soif && c.pv < c.pvMax) {
      const bu = Math.min(c.pvMax - c.pv, Math.round(Math.max(0, avant - Math.max(0, t.pv)) * c.soif));
      if (bu > 0) {
        c.pv += bu;
        events.push({ type: 'soin', de: c.uid, vers: c.uid, montant: bu });
      }
    }
    // Marque de sang : les soins reçus par la victime sont réduits pendant un moment.
    if (c.marque && vivant(t)) {
      if (!t.marqueRestante) events.push({ type: 'marque', qui: t.uid });
      t.marqueRestante = c.marque;
    }
  }
  if (c.peur && t.kind !== 'mur') {
    const perte = a(t, 'sansPeur') ? 0 : a(t, 'espritCalme') ? Math.floor(c.peur / 2) : c.peur;
    t.volonte = Math.max(0, t.volonte - perte);
  }
  // Riposte : renvoie une partie des coups de mêlée.
  if (a(t, 'riposte') && (c.role === 'melee' || c.role === 'tank') && c.kind !== 'defense' && vivant(c)) {
    const retour = Math.max(1, Math.round(d * 0.25));
    events.push({ type: 'attaque', de: t.uid, vers: c.uid, degats: retour });
    subir(c, retour, t, unites, events);
  }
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

const agir = (c: Combatant, b: Battle, rng: Rng, events: BattleEvent[]): void => {
  const { unites } = b;
  if (combattant(c) && b.tick < (b.repriseAu ?? 0)) return;
  const ordre = combattant(c) ? b.ordre : undefined;
  if (c.kind === 'mur' || c.phylactere) return; // le mur et le phylactère encaissent, ils n'agissent pas
  const allies = unites.filter((u) => u.side === c.side && vivant(u) && u.ciblable && u.kind !== 'mur');
  const ennemis = unites.filter((u) => u.side !== c.side && vivant(u) && u.ciblable);
  // Inutile de frapper une liche que son phylactère protège : on vise le reste, puis le phylactère.
  const utiles = ennemis.filter((u) => !(u.lieAuPhylactere && phylactereIntact(unites, u.side)));
  const candidats = utiles.length ? utiles : ennemis;
  let cible = plusProche(c, candidats);
  if (!cible) return;
  // Plongée : il vise d'abord les tireurs, mages et soigneurs, en contournant la ligne avant.
  if (c.plonge) {
    const fragiles = candidats.filter((u) => (u.role === 'distance' || u.role === 'mage' || u.role === 'soutien') && u.kind !== 'defense');
    const proie = plusProche(c, fragiles);
    if (proie) cible = proie;
  }
  const portee = (c.portee ?? PORTEE[c.role]) * (a(c, 'oeilDeFaucon') ? 1.25 : 1);
  // Provocation : un tank tout proche attire les coups.
  const dist = Math.abs(cible.x - c.x);
  const provocateur = candidats.find((u) => a(u, 'provocation') && Math.abs(u.x - c.x) <= dist + 6);
  if (provocateur) cible = provocateur;
  // Tir précis : vise le plus blessé à portée.
  if (a(c, 'tirPrecis')) {
    const aPorteeDeTir = candidats.filter((u) => Math.abs(u.x - c.x) <= portee);
    if (aPorteeDeTir.length) cible = aPorteeDeTir.reduce((m, u) => (u.pv / u.pvMax < m.pv / m.pvMax ? u : m));
  }
  // Concentrer les tirs : tireurs et mages achèvent celui qui a le moins de PV.
  else if (ordre === 'focus' && (c.role === 'distance' || c.role === 'mage')) {
    const aPorteeDeTir = candidats.filter((u) => Math.abs(u.x - c.x) <= portee);
    if (aPorteeDeTir.length) cible = aPorteeDeTir.reduce((m, u) => (u.pv < m.pv ? u : m));
  }
  // Protéger l'arrière : la ligne avant va vers l'ennemi le plus proche d'un allié fragile.
  if (ordre === 'proteger' && !fragile(c)) {
    const gardes = allies.filter(fragile);
    if (gardes.length) {
      const menace = (e: Combatant) => Math.min(...gardes.map((g) => Math.abs(g.x - e.x)));
      cible = candidats.reduce((m, u) => (menace(u) < menace(m) ? u : m));
    }
  }
  const viseur = cible;

  // Un soutien soigne d'abord l'allié le plus blessé à sa portée.
  const blesse = c.role === 'soutien'
    ? allies.filter((u) => u.pv < u.pvMax && Math.abs(u.x - c.x) <= portee).sort((a, b) => a.pv / a.pvMax - b.pv / b.pvMax)[0]
    : undefined;
  const aPortee = blesse !== undefined || Math.abs(viseur.x - c.x) <= portee;

  if (c.brume) c.enBrume = !aPortee;
  const pas = (0.4 + c.stats.vitesse * 0.08) * (c.brume ? 2 : 1);
  const reculer = (x: number) => (c.x = Math.max(x, c.x - pas));
  // Tenir le mur : on rejoint son poste avant tout, puis on n'en bouge plus.
  if (ordre === 'tenir') {
    const poste = POSTES.tenir![c.rang ?? 'avant'];
    if (c.x > poste) return void reculer(poste);
    if (!aPortee) return;
  }
  if (!aPortee) {
    if (c.kind === 'defense') return; // les défenses ne bougent pas
    if (ordre === 'proteger' && !fragile(c) && viseur.x > LIMITE_GARDE && c.x >= LIGNE_GARDE) return void reculer(LIGNE_GARDE);
    const dir = Math.sign(viseur.x - c.x);
    let arret = viseur.x - dir * portee;
    // Un soutien ne dépasse pas l'allié le plus avancé : il reste derrière la ligne.
    const autres = allies.filter((a) => a !== c && a.role !== 'soutien');
    if (c.role === 'soutien' && autres.length) {
      const front = dir > 0 ? Math.max(...autres.map((a) => a.x)) : Math.min(...autres.map((a) => a.x));
      arret = dir > 0 ? Math.min(arret, front - 3) : Math.max(arret, front + 3);
    }
    c.x = dir > 0 ? Math.max(c.x, Math.min(c.x + pas, arret)) : Math.min(c.x, Math.max(c.x - pas, arret));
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
    const montant = Math.round((c.stats.comprehension * 1.1 + c.stats.attaque * 0.3) * (a(c, 'mainsBenies') ? 1.25 : 1)
      * (blesse.marqueRestante ? SOINS_SOUS_MARQUE : 1));
    const avant = blesse.pv;
    blesse.pv = Math.min(blesse.pvMax, blesse.pv + montant);
    c.soinsDonnes += blesse.pv - avant;
    events.push({ type: 'soin', de: c.uid, vers: blesse.uid, montant });
    // Le soutien chasse aussi le doute autour de lui.
    for (const a of allies) {
      if (Math.abs(a.x - c.x) <= portee) a.volonte = Math.min(a.stats.volonte + 4, a.volonte + c.inspiration);
    }
    return;
  }

  c.attaques++;
  // Coup puissant : une attaque sur quatre fait double dégâts.
  const mult = a(c, 'coupPuissant') && c.attaques % 4 === 0 ? 2 : 1;
  const rayon = c.rayon ?? (a(c, 'embrasement') ? 3 : undefined);
  const cibles = c.zone
    ? ennemis.filter((e) => Math.abs(e.x - c.x) <= portee)
    : rayon
      ? ennemis.filter((e) => Math.abs(e.x - viseur.x) <= rayon)
      : [viseur];
  for (const t of cibles) frapper(c, t, mult, b, rng, events);
  // Fendre : un second ennemi collé à la cible prend la moitié du coup.
  if (a(c, 'fendre')) {
    const voisin = ennemis.find((e) => e !== viseur && vivant(e) && Math.abs(e.x - viseur.x) <= 3);
    if (voisin) frapper(c, voisin, mult * 0.5, b, rng, events);
  }
  // Volée : parfois une seconde flèche.
  if (a(c, 'volee') && rng() < 0.2 && vivant(viseur)) frapper(c, viseur, 1, b, rng, events);
};

/** Avance le combat d'un tick. Modifie `b` et renvoie les événements du tick. */
export const tick = (b: Battle, rng: Rng = Math.random): { battle: Battle; events: BattleEvent[] } => {
  if (b.fini) return { battle: b, events: [] };
  const events: BattleEvent[] = [];
  const ordre = b.unites.filter(vivant).sort((a, c) => c.stats.vitesse - a.stats.vitesse);
  for (const c of ordre) if (vivant(c)) agir(c, b, rng, events);
  for (const u of b.unites) if (u.marqueRestante) u.marqueRestante--;
  return { battle: verifierFin({ ...b, tick: b.tick + 1 }), events };
};

/** Joue le combat jusqu'au bout (sans animation). */
export const resoudre = (b: Battle, rng: Rng = Math.random): Battle => {
  let cur = b;
  while (!cur.fini) cur = tick(cur, rng).battle;
  return cur;
};
