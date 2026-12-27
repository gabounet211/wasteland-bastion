// Héros (uniques, nommés) et troupes (un groupe de soldats communs, amélioré en bloc).

import { classById, classStats, type Tier } from '../data/classes';
import type { Compteur } from '../data/passifs';
import type { Resources } from '../data/resources';
import { scaleStats, type Stats } from '../data/stats';

export interface Hero {
  id: number;
  nom: string;
  classId: string;
  niveau: number;
  /** Gagnée en combat ; avec un bâtiment, elle débloquera l'évolution (étape 7). */
  xp: number;
  /** Blessé : ne peut pas combattre avant ce jour. */
  blesseJusquAu?: number;
  /** En sortie : absent de la colonie jusqu'à ce jour inclus. */
  absentJusquAu?: number;
  /** Part de Volonté en moins à son prochain combat (−0,25 = −25 %). */
  moral?: number;
  /** Passifs choisis, pour toujours. */
  passifs?: string[];
  /** Trois passifs proposés, en attente du choix du joueur. */
  choixPassif?: string[];
  /** Niveaux impairs déjà récompensés, par classe (« farmer:1 », « soldier:3 »…). */
  jalons?: string[];
  /** Compteurs des exploits accomplis en combat. */
  exploits?: Partial<Record<Compteur, number>>;
}

export const estBlesse = (h: Hero, jour: number): boolean => (h.blesseJusquAu ?? 0) > jour;

export interface Troop {
  id: number;
  classId: string; // toujours une classe de palier 1
  niveau: number;
  effectif: number;
  effectifMax: number;
  /** En sortie : absente de la colonie jusqu'à ce jour inclus. */
  absentJusquAu?: number;
}

export interface Offer {
  id: number;
  nom: string;
  classId: string;
}

// --- Réglages (provisoires, à équilibrer) ---

export const COUT_RECRUTEMENT: Record<Tier, number> = { 1: 25, 2: 50, 3: 100, 4: 220, 5: 0 };
export const SALAIRE: Record<Tier, number> = { 1: 1, 2: 2, 3: 4, 4: 8, 5: 15 };

export const EFFECTIF_TROUPE = 10;
export const COUT_LEVEE: Partial<Resources> = { or: 50, nourriture: 20 };
export const COUT_REGARNIR_PAR_SOLDAT: Partial<Resources> = { or: 4, nourriture: 2 };
/** Chaque soldat mange une demi-ration par jour. */
export const RATION_PAR_SOLDAT = 0.5;

/** +10 % de stats par niveau jusqu'au niveau 10, puis +3 % par niveau : l'armée ne s'envole pas. */
export const bonusNiveau = (niveau: number) => 1 + 0.1 * (Math.min(niveau, 10) - 1) + 0.03 * Math.max(0, niveau - 10);

export const heroStats = (h: Hero): Stats => scaleStats(classStats(classById(h.classId)), bonusNiveau(h.niveau));

/** Stats d'un soldat de la troupe (tous les soldats sont identiques). */
export const troopStats = (t: Troop): Stats => scaleStats(classStats(classById(t.classId)), bonusNiveau(t.niveau));

export const heroSalaire = (h: Hero): number => SALAIRE[classById(h.classId).tier];

export const coutAmeliorationTroupe = (t: Troop): Partial<Resources> => ({
  or: Math.round((40 * Math.pow(1.6, t.niveau - 1)) / 5) * 5,
});

export const coutRegarnir = (t: Troop): Partial<Resources> => {
  const manquants = t.effectifMax - t.effectif;
  return {
    or: manquants * (COUT_REGARNIR_PAR_SOLDAT.or ?? 0),
    nourriture: manquants * (COUT_REGARNIR_PAR_SOLDAT.nourriture ?? 0),
  };
};
