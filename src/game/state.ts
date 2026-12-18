// État du jeu, en TypeScript pur (aucune dépendance à Phaser).
// Les scènes lisent et modifient cet état ; la logique reste testable seule.

import { BUILDINGS, type BuildingId } from '../data/buildings';
import { startingResources, type Resources } from '../data/resources';

export type Phase = 'ville' | 'vague' | 'sortie';

export interface GameState {
  jour: number;
  phase: Phase;
  ressources: Resources;
  /** Niveau de chaque bâtiment (0 = pas construit). */
  batiments: Record<BuildingId, number>;
  /** Points de vie actuels du mur ; le maximum dépend du niveau du mur. */
  murPv: number;
}

export const murPvMax = (s: GameState): number => 50 + 50 * s.batiments.mur;

export const createInitialState = (): GameState => {
  const batiments = Object.fromEntries(BUILDINGS.map((b) => [b.id, b.niveauDepart])) as Record<BuildingId, number>;
  const s: GameState = { jour: 1, phase: 'ville', ressources: startingResources(), batiments, murPv: 0 };
  return { ...s, murPv: murPvMax(s) };
};

/** Une vague attaque la colonie tous les N jours (provisoire). */
export const JOURS_ENTRE_VAGUES = 3;

export const vagueAujourdhui = (s: GameState): boolean => s.jour % JOURS_ENTRE_VAGUES === 0;
