// Composition des hordes : un budget qui grandit avec les jours, dépensé en monstres.

import { MONSTERS, type Faction } from '../data/monsters';
import type { Rng } from './tavern';

export const MAX_ENNEMIS = 10;

/** Qui mène les hordes majeures de chaque faction. */
export const CHEFS: Record<Faction, string> = { gobelins: 'chefGobelin', legion: 'liche', cour: 'maitreSceau' };

/** Les restes de la légion que le Maître du sceau a repris à son service. */
export const RESTES_DE_LEGION = ['squeletteArcher', 'goule', 'gardienAncien'];
/** Ils accompagnent la cour sans la remplacer : tirés moins souvent que ses propres monstres. */
const POIDS_RESTES = 0.3;

const estDeLaFaction = (m: { id: string; faction: Faction }, faction: Faction): boolean =>
  m.faction === faction || (faction === 'cour' && RESTES_DE_LEGION.includes(m.id));

export const budgetHorde = (jour: number): number => 6 + jour * 4;

/** Renfort de fin de partie : après le jour 40, les monstres gagnent PV et Attaque chaque jour. */
export const RENFORT_PAR_JOUR = 0.035;
/** Une horde majeure n'en reçoit qu'une partie (renfort ^ 0,7). */
export const EXPOSANT_MAJEURE = 0.7;
export const renfortTardif = (jour: number): number => 1 + RENFORT_PAR_JOUR * Math.max(0, jour - 40);

export interface Horde {
  ids: string[];
  /**
   * Hordes aguerries : quand la horde atteint le plafond de monstres, la taille prévue en trop
   * renforce les monstres (PV et Attaque multipliés par `force`) au lieu de disparaître.
   * Ainsi la difficulté ne plafonne jamais.
   */
  force: number;
}

export const genererHordeDetail = (
  jour: number,
  rng: Rng = Math.random,
  majeure = false,
  /** Limite la horde à certains monstres (ex. : des loups pour une chasse). */
  pool?: string[],
  /** La faction qui attaque (les gobelins par défaut). */
  faction: Faction = 'gobelins',
): Horde => {
  // Horde majeure : une escorte plus nombreuse autour du chef.
  const prevu = Math.round(budgetHorde(jour) * (majeure ? 1.4 : 1)) - (majeure ? 25 : 0);
  let budget = prevu;
  // Une horde majeure est menée par le chef de sa faction.
  const horde: string[] = majeure ? [CHEFS[faction]] : [];
  while (horde.length < MAX_ENNEMIS) {
    // Le chaman ne mène que les hordes assez grandes.
    const possibles = MONSTERS.filter((m) => !m.horsHorde && (pool ? pool.includes(m.id) : estDeLaFaction(m, faction)) && m.valeur <= budget && (m.id !== 'chamanGobelin' || budgetHorde(jour) >= 40));
    if (!possibles.length) break;
    // Avec un gros budget, la horde remplit ses places avec des monstres plus forts
    // plutôt qu'avec des éclaireurs : sa composition s'améliore avec les jours.
    const parPlace = budget / (MAX_ENNEMIS - horde.length);
    const p = Math.min(2, Math.max(0, (parPlace - 6) / 6));
    const poids = possibles.map((m) => Math.pow(m.valeur, p) * (faction === 'cour' && m.faction !== faction ? POIDS_RESTES : 1));
    let tirage = rng() * poids.reduce((a, b) => a + b, 0);
    let i = 0;
    while (i < possibles.length - 1 && tirage >= poids[i]) tirage -= poids[i++];
    const m = possibles[i];
    horde.push(m.id);
    budget -= m.valeur;
  }
  if (!horde.length) return { ids: ['gobelinEclaireur'], force: 1 };
  // Au plafond : la puissance en trop passe dans les monstres. PV et Attaque × √(prévu / dépensé),
  // soit une puissance (PV × Attaque) multipliée par prévu / dépensé.
  const depense = prevu - budget;
  const force = horde.length >= MAX_ENNEMIS && depense > 0 ? Math.max(1, Math.sqrt(prevu / depense)) : 1;
  // Une horde majeure profite moins du renfort tardif : son chef pèse déjà lourd.
  const tardif = Math.pow(renfortTardif(jour), majeure ? EXPOSANT_MAJEURE : 1);
  return { ids: horde, force: Math.round(force * tardif * 100) / 100 };
};

/** Liste des identifiants de monstres d'une horde (sans le renfort des hordes aguerries). */
export const genererHorde = (...args: Parameters<typeof genererHordeDetail>): string[] => genererHordeDetail(...args).ids;
