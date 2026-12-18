// État du jeu, en TypeScript pur (aucune dépendance à Phaser).
// Les scènes lisent et modifient cet état ; la logique reste testable seule.

import { BUILDINGS, type BuildingId } from '../data/buildings';
import { startingResources, type Resources } from '../data/resources';
import type { Rang } from './battle';
import type { Hero, Offer, Troop } from './units';

export type Phase = 'ville' | 'vague' | 'sortie';

export interface GameState {
  jour: number;
  phase: Phase;
  ressources: Resources;
  /** Niveau de chaque bâtiment (0 = pas construit). */
  batiments: Record<BuildingId, number>;
  /** Points de vie actuels du mur ; le maximum dépend du niveau du mur. */
  murPv: number;
  heros: Hero[];
  troupes: Troop[];
  /** Recrues proposées aujourd'hui à la taverne. */
  offres: Offer[];
  /** Événements de la dernière fin de journée (départs, désertions…). */
  journal: string[];
  /** Dernier placement choisi par le joueur (clé « h12 » pour un héros, « t3 » pour une troupe). */
  rangs: Record<string, Rang>;
  /** Compteur pour donner un identifiant unique aux héros, troupes et offres. */
  prochainId: number;
}

export const murPvMax = (s: GameState): number => 50 + 50 * s.batiments.mur;

export const troupesMax = (s: GameState): number => s.batiments.caserne;

export const createInitialState = (): GameState => {
  const batiments = Object.fromEntries(BUILDINGS.map((b) => [b.id, b.niveauDepart])) as Record<BuildingId, number>;
  const s: GameState = {
    jour: 1,
    phase: 'ville',
    ressources: startingResources(),
    batiments,
    murPv: 0,
    heros: [],
    troupes: [],
    offres: [],
    journal: [],
    rangs: {},
    prochainId: 1,
  };
  return { ...s, murPv: murPvMax(s) };
};

/** Une vague attaque la colonie tous les N jours (provisoire). */
export const JOURS_ENTRE_VAGUES = 3;

export const vagueAujourdhui = (s: GameState): boolean => s.jour % JOURS_ENTRE_VAGUES === 0;
