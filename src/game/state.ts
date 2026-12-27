// État du jeu, en TypeScript pur (aucune dépendance à Phaser).
// Les scènes lisent et modifient cet état ; la logique reste testable seule.

import { BUILDINGS, type BuildingId } from '../data/buildings';
import { startingResources, type Resources } from '../data/resources';
import type { Ordre } from '../data/ordres';
import type { Rang } from './battle';
import type { Equipement } from './forge';
import type { Destination } from './sorties';
import type { Hero, Offer, Troop } from './units';

/** Un événement de colonie en attente du choix du joueur, avec les héros et la troupe concernés. */
export interface EvenementEnCours {
  id: string;
  heros?: number[];
  troupe?: number;
}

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
  /** Destinations de sortie proposées aujourd'hui. */
  destinations: Destination[];
  /** Jour de la dernière sortie (une seule par jour). */
  derniereSortie: number;
  /** Niveaux de l'histoire terminés, tous chapitres confondus (10 par chapitre). */
  chapitre: number;
  /** Le mur est tombé (ou la colonie a été abandonnée) : la partie est finie. */
  perdu: boolean;
  /** La partie a été abandonnée par le joueur plutôt que perdue au combat. */
  abandon?: boolean;
  /** Dernier ordre de bataille choisi (repris au combat suivant). */
  ordre?: Ordre;
  // --- Forge ---
  /** Toutes les pièces de la colonie, portées ou en réserve. */
  equipements: Equipement[];
  /** Pièces uniques déjà reçues (une seule fois par partie). */
  uniquesRecues: string[];
  /** Jour de la dernière pièce forgée (une par jour). */
  derniereForge?: number;
  // --- Événements de colonie ---
  /** L'événement du jour, tant que le joueur n'a pas choisi. */
  evenement?: EvenementEnCours;
  dernierEvenement?: number;
  /** Les derniers événements vus, pour ne pas les répéter. */
  evenementsVus?: string[];
  /** Conséquences à venir de choix passés. */
  suites?: (EvenementEnCours & { jour: number })[];
  /** Le comptoir ne rapporte rien jusqu'à ce jour inclus. */
  comptoirFermeJusquAu?: number;
  /** Le mur a une brèche : PV maximum réduits jusqu'à la fin de la prochaine vague. */
  breche?: boolean;
  /** La prochaine horde, si elle est connue d'avance. */
  hordePrevue?: { jour: number; ids: string[]; force: number };
  /** La prochaine horde est plus forte et laisse plus d'os. */
  hordeFurieuse?: boolean;
  /** Un gardien ancien se joindra à la prochaine horde. */
  gardienReveille?: boolean;
  /** Compteur pour donner un identifiant unique aux héros, troupes et offres. */
  prochainId: number;
}

/** Part des PV du mur qui reste quand il a une brèche. */
export const MUR_BRECHE = 0.75;
export const murPvMax = (s: GameState): number => Math.round((150 + 100 * s.batiments.mur) * (s.breche ? MUR_BRECHE : 1));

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
    // Les colons eux-mêmes forment la première troupe.
    troupes: [{ id: 1, classId: 'farmer', niveau: 1, effectif: 10, effectifMax: 10 }],
    offres: [],
    journal: [],
    rangs: {},
    perdu: false,
    destinations: [],
    derniereSortie: 0,
    chapitre: 0,
    equipements: [],
    uniquesRecues: [],
    prochainId: 2,
  };
  return { ...s, murPv: murPvMax(s) };
};

/** Une horde attaque tous les 3 jours, et une horde majeure menée par un chef tous les 10 jours. */
export const JOURS_ENTRE_VAGUES = 3;
export const JOURS_ENTRE_MAJEURES = 10;

export const estJourDeVague = (jour: number): boolean => jour % JOURS_ENTRE_VAGUES === 0 || estJourMajeur(jour);
export const estJourMajeur = (jour: number): boolean => jour % JOURS_ENTRE_MAJEURES === 0;

export const vagueAujourdhui = (s: GameState): boolean => estJourDeVague(s.jour);

/** Nombre de jours avant la prochaine horde (0 = aujourd'hui). */
export const joursAvant = (jour: number, test: (j: number) => boolean): number => {
  let d = 0;
  while (!test(jour + d)) d++;
  return d;
};

/** Le joueur abandonne la colonie : la partie est finie. */
export const abandonner = (s: GameState): GameState => ({ ...s, perdu: true, abandon: true });
