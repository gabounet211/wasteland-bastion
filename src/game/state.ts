// État du jeu, en TypeScript pur (aucune dépendance à Phaser).
// Les scènes lisent et modifient cet état ; la logique reste testable seule.

export type Phase = 'ville' | 'vague' | 'sortie';

export interface Resources {
  or: number;
  bois: number;
  pierre: number;
  nourriture: number;
}

export interface GameState {
  jour: number;
  phase: Phase;
  ressources: Resources;
  /** Points de vie du mur de la colonie. */
  murPv: number;
  murPvMax: number;
}

export const createInitialState = (): GameState => ({
  jour: 1,
  phase: 'ville',
  ressources: { or: 100, bois: 50, pierre: 30, nourriture: 40 },
  murPv: 100,
  murPvMax: 100,
});

/** Une vague attaque la colonie tous les N jours (provisoire). */
export const JOURS_ENTRE_VAGUES = 3;

export const vagueAujourdhui = (s: GameState): boolean => s.jour % JOURS_ENTRE_VAGUES === 0;

/** Passe au jour suivant ; la phase dépend du calendrier des vagues. */
export const finirJournee = (s: GameState): GameState => {
  const jour = s.jour + 1;
  const next = { ...s, jour };
  return { ...next, phase: vagueAujourdhui(next) ? 'vague' : 'ville' };
};
