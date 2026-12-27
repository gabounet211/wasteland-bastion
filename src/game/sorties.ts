// Sorties dans le Wasteland : une par jour, vers une destination au choix.
// Ceux qui partent sont absents quelques jours et ne défendent pas le mur pendant ce temps.

import { CHAPITRES, NIVEAUX_PAR_CHAPITRE, NIVEAUX_TOTAL, type Chapitre } from '../data/chapitres';
import type { Faction } from '../data/monsters';
import type { Resources } from '../data/resources';
import { budgetHorde, genererHordeDetail, renfortTardif } from './horde';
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
  /** Pour l'histoire : « Chapitre 2 · La légion du Fossoyeur ». */
  chapitre?: string;
  /** Renfort d'une horde aguerrie (1 = aucun). */
  force?: number;
}

export const TYPE_LABEL: Record<TypeDestination, string> = {
  histoire: 'Histoire',
  camp: 'Camp ennemi',
  ruines: 'Ruines de l\'époque divine',
  chasse: 'Chasse',
};

/** Le chapitre en cours (index, définition, niveau 0-9), ou null quand toute l'histoire est jouée. */
export const chapitreCourant = (s: GameState): { index: number; def: Chapitre; niveau: number } | null => {
  const index = Math.floor(s.chapitre / NIVEAUX_PAR_CHAPITRE);
  return index < CHAPITRES.length ? { index, def: CHAPITRES[index], niveau: s.chapitre % NIVEAUX_PAR_CHAPITRE } : null;
};

export const histoireTerminee = (s: GameState): boolean => s.chapitre >= NIVEAUX_TOTAL;
/** Le chef gobelin est mort dans sa tente (fin du chapitre 1). */
export const chefGobelinMort = (s: GameState): boolean => s.chapitre >= NIVEAUX_PAR_CHAPITRE;
/** Le phylactère du Fossoyeur est brisé (fin du chapitre 2). */
export const licheDetruite = (s: GameState): boolean => s.chapitre >= 2 * NIVEAUX_PAR_CHAPITRE;

/** Le Maître du sceau est mort dans son domaine (fin du chapitre 3). */
export const maitreSceauMort = (s: GameState): boolean => s.chapitre >= 3 * NIVEAUX_PAR_CHAPITRE;

/** Qui attaque le mur : la faction du chapitre en cours, puis n'importe laquelle une fois l'histoire finie. */
export const factionDesHordes = (s: GameState, rng: Rng = Math.random): Faction => {
  const c = chapitreCourant(s);
  if (c) return c.def.faction;
  return CHAPITRES[Math.floor(rng() * CHAPITRES.length)].faction;
};

export const sortieFaiteAujourdhui = (s: GameState): boolean => s.derniereSortie === s.jour;

const estAbsent = (u: Hero | Troop, jour: number): boolean => (u.absentJusquAu ?? 0) >= jour;

/** Un héros peut combattre s'il n'est ni blessé ni parti en sortie. */
export const herosDisponible = (h: Hero, jour: number): boolean => !estBlesse(h, jour) && !estAbsent(h, jour);
export const troupeDisponible = (t: Troop, jour: number): boolean => t.effectif > 0 && !estAbsent(t, jour);
export { estAbsent };

const destinationHistoire = (s: GameState, id: number): Destination => {
  const c = chapitreCourant(s)!;
  const n = c.def.niveaux[c.niveau];
  return {
    id,
    type: 'histoire',
    chapitre: `Chapitre ${c.index + 1} · ${c.def.titre}`,
    nom: `${c.niveau + 1}/10 · ${n.titre}`,
    description: n.recit,
    horde: [...n.horde],
    recompense: n.recompense,
    duree: n.duree,
    // Au chapitre 3, la cour se renforce avec les jours comme les hordes : attendre ne la rend pas plus facile.
    ...(n.force ? { force: Math.round(n.force * renfortTardif(s.jour) * 100) / 100 } : {}),
  };
};

/**
 * Or d'une sortie : proportionnel à la horde affrontée (sa difficulté) et au temps d'absence.
 * L'or est ce qui fait choisir une destination : il suit donc le risque pris.
 */
export const orDeSortie = (jourDifficulte: number, duree: number): number =>
  Math.round((1.6 * budgetHorde(jourDifficulte) * duree) / 5) * 5;

/**
 * Jusqu'à quel jour les récompenses des sorties peuvent grandir, selon le chapitre en cours.
 * Rester longtemps dans un chapitre ne rapporte donc pas plus : seule l'avancée de l'histoire
 * relève le plafond (les hordes, elles, continuent de grandir avec les vrais jours).
 */
export const PLAFOND_RECOMPENSES = [25, 50];

/** Le jour qui sert à calculer les récompenses : le vrai jour, plafonné par le chapitre en cours. */
export const jourDeRecompense = (s: GameState): number => {
  const c = chapitreCourant(s);
  return c ? Math.min(s.jour, PLAFOND_RECOMPENSES[c.index] ?? Infinity) : s.jour;
};

/** Les récompenses de ce jour sont-elles plafonnées par le chapitre ? */
export const recompensesPlafonnees = (s: GameState): boolean => jourDeRecompense(s) < s.jour;

/** +1 tous les 10 jours : les butins rares suivent aussi la progression. */
const parDizaine = (j: number) => Math.floor(j / 10);

const hordeDe = (h: { ids: string[]; force: number }) => ({ horde: h.ids, force: h.force });

const destinationAleatoire = (s: GameState, id: number, type: Exclude<TypeDestination, 'histoire'>, rng: Rng): Destination => {
  const j = s.jour; // la difficulté suit les vrais jours
  const r = jourDeRecompense(s); // les récompenses, le jour plafonné par le chapitre
  const faction = factionDesHordes(s, rng);
  switch (type) {
    case 'camp':
      return faction === 'gobelins'
        ? {
            id, type, nom: 'Un camp de pillards',
            description: 'Un petit camp gobelin plein de butin volé aux caravanes.',
            ...hordeDe(genererHordeDetail(j + 2, rng, false, undefined, faction)), recompense: { or: orDeSortie(r + 2, 1) }, duree: 1,
          }
        : {
            id, type,
            ...(faction === 'cour'
              ? { nom: 'Un relais de la cour', description: 'Des serviteurs du Maître du sceau y entassent les biens des voyageurs qu\'ils ont livrés.' }
              : { nom: 'Un charnier', description: 'Des morts gardent un charnier où gisent les biens des voyageurs tombés dans le Wasteland.' }),
            ...hordeDe(genererHordeDetail(j + 2, rng, false, undefined, faction)),
            recompense: { or: orDeSortie(r + 2, 1), os: 4 + parDizaine(r) }, duree: 1,
          };
    case 'chasse':
      return {
        id, type, nom: 'Une meute affamée',
        description: 'Des loups du Wasteland rôdent près des troupeaux. Viande et os à la clé.',
        ...hordeDe(genererHordeDetail(j + 1, rng, false, ['loupWasteland'])), recompense: { nourriture: 25 + 4 * r, os: 3 }, duree: 1,
      };
    case 'ruines':
      return {
        id, type, nom: 'Des ruines oubliées',
        description: 'Des vestiges intacts de l\'époque des dieux, gardés par des monstres plus coriaces.',
        ...hordeDe(genererHordeDetail(j + 6, rng, false, undefined, faction)),
        recompense: {
          or: orDeSortie(r + 6, 2),
          vestiges: 2 + parDizaine(r) + Math.floor(rng() * 2),
          os: 2 + parDizaine(r),
        },
        duree: 2,
      };
  }
};

/** Propose les destinations du jour : la suite de l'histoire (s'il reste des niveaux) et deux autres. */
export const genererDestinations = (s: GameState, rng: Rng = Math.random): GameState => {
  let id = s.prochainId;
  const destinations: Destination[] = [];
  if (!histoireTerminee(s)) destinations.push(destinationHistoire(s, id++));
  const types: Exclude<TypeDestination, 'histoire'>[] = ['camp', 'chasse', 'ruines'];
  // On retire un type au hasard : deux destinations libres par jour.
  types.splice(Math.floor(rng() * types.length), 1);
  for (const t of types) destinations.push(destinationAleatoire(s, id++, t, rng));
  return { ...s, destinations, prochainId: id };
};
