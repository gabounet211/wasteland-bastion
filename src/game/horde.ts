// Composition des hordes : un budget qui grandit avec les jours, dépensé en monstres.

import { MONSTERS } from '../data/monsters';
import type { Rng } from './tavern';

export const MAX_ENNEMIS = 8;

export const budgetHorde = (jour: number): number => 6 + jour * 4;

/** Liste des identifiants de monstres d'une horde. */
export const genererHorde = (jour: number, rng: Rng = Math.random): string[] => {
  let budget = budgetHorde(jour);
  const horde: string[] = [];
  while (horde.length < MAX_ENNEMIS) {
    // Le chaman ne mène que les hordes assez grandes.
    const possibles = MONSTERS.filter((m) => m.valeur <= budget && (m.id !== 'chamanGobelin' || budgetHorde(jour) >= 40));
    if (!possibles.length) break;
    const m = possibles[Math.floor(rng() * possibles.length)];
    horde.push(m.id);
    budget -= m.valeur;
  }
  return horde.length ? horde : ['gobelinEclaireur'];
};
