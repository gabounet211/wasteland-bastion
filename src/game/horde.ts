// Composition des hordes : un budget qui grandit avec les jours, dépensé en monstres.

import { MONSTERS, type Faction } from '../data/monsters';
import type { Rng } from './tavern';

export const MAX_ENNEMIS = 10;

/** Qui mène les hordes majeures de chaque faction. */
export const CHEFS: Record<Faction, string> = { gobelins: 'chefGobelin', legion: 'liche' };

export const budgetHorde = (jour: number): number => 6 + jour * 4;

/** Liste des identifiants de monstres d'une horde. */
export const genererHorde = (
  jour: number,
  rng: Rng = Math.random,
  majeure = false,
  /** Limite la horde à certains monstres (ex. : des loups pour une chasse). */
  pool?: string[],
  /** La faction qui attaque (les gobelins par défaut). */
  faction: Faction = 'gobelins',
): string[] => {
  // Horde majeure : une escorte plus nombreuse autour du chef.
  let budget = Math.round(budgetHorde(jour) * (majeure ? 1.4 : 1)) - (majeure ? 25 : 0);
  // Une horde majeure est menée par le chef de sa faction.
  const horde: string[] = majeure ? [CHEFS[faction]] : [];
  while (horde.length < MAX_ENNEMIS) {
    // Le chaman ne mène que les hordes assez grandes.
    const possibles = MONSTERS.filter((m) => !m.horsHorde && (pool ? pool.includes(m.id) : m.faction === faction) && m.valeur <= budget && (m.id !== 'chamanGobelin' || budgetHorde(jour) >= 40));
    if (!possibles.length) break;
    const m = possibles[Math.floor(rng() * possibles.length)];
    horde.push(m.id);
    budget -= m.valeur;
  }
  return horde.length ? horde : ['gobelinEclaireur'];
};
