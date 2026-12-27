// Les chapitres de la trame des sorties, dans l'ordre. Chacun compte 10 niveaux.

import { CHAPITRE_1, type NiveauHistoire } from './chapitre1';
import { CHAPITRE_2 } from './chapitre2';
import { CHAPITRE_3 } from './chapitre3';
import type { Faction } from './monsters';

export interface Chapitre {
  titre: string;
  fin: string;
  niveaux: NiveauHistoire[];
  /** La faction dont les hordes attaquent le mur pendant ce chapitre. */
  faction: Faction;
}

export const CHAPITRES: Chapitre[] = [
  { ...CHAPITRE_1, faction: 'gobelins' },
  { ...CHAPITRE_2, faction: 'legion' },
  { ...CHAPITRE_3, faction: 'cour' },
];

export const NIVEAUX_PAR_CHAPITRE = 10;
export const NIVEAUX_TOTAL = CHAPITRES.length * NIVEAUX_PAR_CHAPITRE;
