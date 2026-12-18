// Sorties dans le Wasteland : une par jour, vers une destination au choix.
// Ceux qui partent sont absents quelques jours et ne défendent pas le mur pendant ce temps.

import { CHAPITRE_1 } from '../data/chapitre1';
import type { Resources } from '../data/resources';
import { genererHorde } from './horde';
import type { GameState } from './state';
import type { Rng } from './tavern';
import { estBlesse, type Hero, type Troop } from './units';

export type TypeDestination = 'histoire' | 'camp' | 'ruines' | 'chasse';

export interface Destination {
  id: number;
  type: TypeDestination;
  nom: string;
  description: string;
  horde: string[];
  recompense: Partial<Resources>;
  /** Jours d'absence : les participants reviennent le jour `jour + duree + 1`. */
  duree: number;
}

export const TYPE_LABEL: Record<TypeDestination, string> = {
  histoire: `Chapitre 1 · ${CHAPITRE_1.titre}`,
  camp: 'Camp gobelin',
  ruines: 'Ruines de l\'époque divine',
  chasse: 'Chasse',
};

export const chapitreTermine = (s: GameState): boolean => s.chapitre >= CHAPITRE_1.niveaux.length;

export const sortieFaiteAujourdhui = (s: GameState): boolean => s.derniereSortie === s.jour;

const estAbsent = (u: Hero | Troop, jour: number): boolean => (u.absentJusquAu ?? 0) >= jour;

/** Un héros peut combattre s'il n'est ni blessé ni parti en sortie. */
export const herosDisponible = (h: Hero, jour: number): boolean => !estBlesse(h, jour) && !estAbsent(h, jour);
export const troupeDisponible = (t: Troop, jour: number): boolean => t.effectif > 0 && !estAbsent(t, jour);
export { estAbsent };

const destinationHistoire = (s: GameState, id: number): Destination => {
  const n = CHAPITRE_1.niveaux[s.chapitre];
  return {
    id,
    type: 'histoire',
    nom: `${s.chapitre + 1}/10 · ${n.titre}`,
    description: n.recit,
    horde: [...n.horde],
    recompense: n.recompense,
    duree: n.duree,
  };
};

const destinationAleatoire = (s: GameState, id: number, type: Exclude<TypeDestination, 'histoire'>, rng: Rng): Destination => {
  const j = s.jour;
  switch (type) {
    case 'camp':
      return {
        id, type, nom: 'Un camp de pillards',
        description: 'Un petit camp gobelin plein de butin volé aux caravanes.',
        horde: genererHorde(j + 2, rng), recompense: { or: 30 + 6 * j }, duree: 1,
      };
    case 'chasse':
      return {
        id, type, nom: 'Une meute affamée',
        description: 'Des loups du Wasteland rôdent près des troupeaux. Viande et os à la clé.',
        horde: genererHorde(j + 1, rng, false, ['loupWasteland']), recompense: { nourriture: 25 + 4 * j, os: 3 }, duree: 1,
      };
    case 'ruines':
      return {
        id, type, nom: 'Des ruines oubliées',
        description: 'Des vestiges intacts de l\'époque des dieux, gardés par des monstres plus coriaces.',
        horde: genererHorde(j + 6, rng), recompense: { vestiges: 2 + Math.floor(rng() * 2), or: 20 }, duree: 2,
      };
  }
};

/** Propose les destinations du jour : la suite du chapitre 1 (s'il reste des niveaux) et deux autres. */
export const genererDestinations = (s: GameState, rng: Rng = Math.random): GameState => {
  let id = s.prochainId;
  const destinations: Destination[] = [];
  if (!chapitreTermine(s)) destinations.push(destinationHistoire(s, id++));
  const types: Exclude<TypeDestination, 'histoire'>[] = ['camp', 'chasse', 'ruines'];
  // On retire un type au hasard : deux destinations libres par jour.
  types.splice(Math.floor(rng() * types.length), 1);
  for (const t of types) destinations.push(destinationAleatoire(s, id++, t, rng));
  return { ...s, destinations, prochainId: id };
};
