// Les ordres de bataille disponibles selon l'avancement de l'histoire.

import { NIVEAUX_PAR_CHAPITRE } from '../data/chapitres';
import { ORDRES, type Ordre, type OrdreDef } from '../data/ordres';
import type { GameState } from './state';

/** Les ordres s'apprennent en battant le chef gobelin, à la fin du chapitre 1. */
export const ordresDebloques = (s: GameState): boolean => s.chapitre >= NIVEAUX_PAR_CHAPITRE;

export const ordresPossibles = (s: GameState, vague: boolean): OrdreDef[] =>
  (ordresDebloques(s) ? ORDRES.filter((o) => vague || !o.vagueSeulement) : []);

/** L'ordre retenu du dernier combat, s'il est possible ici. */
export const ordreActuel = (s: GameState, vague: boolean): Ordre | undefined =>
  ordresPossibles(s, vague).find((o) => o.id === s.ordre)?.id;
