// Sauvegarde automatique dans le navigateur (localStorage).
// Une partie sauvegardée par une version plus ancienne du jeu est complétée avec les valeurs
// par défaut : ajouter une ressource ou un bâtiment ne casse pas les sauvegardes existantes.

import { NIVEAUX_PAR_CHAPITRE } from '../data/chapitres';
import { recevoirUnique } from './forge';
import { createInitialState, type GameState } from './state';

const CLE = 'wasteland-bastion:partie';
const VERSION = 1;

interface Sauvegarde {
  version: number;
  state: GameState;
}

/** Le stockage du navigateur peut être absent ou refusé (navigation privée…) : on n'échoue jamais. */
const stockage = (): Storage | null => {
  try {
    return typeof localStorage === 'undefined' ? null : localStorage;
  } catch {
    return null;
  }
};

export const sauvegarder = (s: GameState): void => {
  try {
    stockage()?.setItem(CLE, JSON.stringify({ version: VERSION, state: s } satisfies Sauvegarde));
  } catch {
    // stockage plein ou refusé : la partie continue sans sauvegarde
  }
};

/** Complète une sauvegarde avec les champs ajoutés depuis. */
export const completer = (saved: Partial<GameState>): GameState => {
  const base = createInitialState();
  let s: GameState = {
    ...base,
    ...saved,
    ressources: { ...base.ressources, ...saved.ressources },
    batiments: { ...base.batiments, ...saved.batiments },
  };
  // Partie d'avant la forge : les chefs déjà vaincus ont eux aussi laissé leur pièce unique.
  if (!saved.uniquesRecues) {
    for (let c = 0; c < Math.floor(s.chapitre / NIVEAUX_PAR_CHAPITRE); c++) s = recevoirUnique(s, c).state;
  }
  return s;
};

export const charger = (): GameState | null => {
  try {
    const brut = stockage()?.getItem(CLE);
    if (!brut) return null;
    const data = JSON.parse(brut) as Sauvegarde;
    if (!data?.state || data.version > VERSION) return null;
    return completer(data.state);
  } catch {
    return null;
  }
};

export const effacerSauvegarde = (): void => {
  try {
    stockage()?.removeItem(CLE);
  } catch {
    // rien à faire
  }
};
