// Évolution des héros : l'expérience gagnée au combat (niveau minimum)
// plus le Sanctuaire d'ascension (qui limite le palier atteignable et fait payer l'ascension).

import { classById, type Tier } from '../data/classes';
import { EVOLUTIONS } from '../data/evolutions';
import { ajouter, peutPayer, type Resources } from '../data/resources';
import type { GameState } from './state';
import type { Resultat } from './tavern';
import { estBlesse, type Hero } from './units';

/** Niveau minimum pour évoluer depuis chaque palier. */
export const NIVEAU_REQUIS: Record<Tier, number> = { 1: 3, 2: 5, 3: 7, 4: Infinity, 5: Infinity };

/** Coût de l'ascension depuis chaque palier. Les classes guerrières paient aussi en os. */
const COUT: Record<Tier, Partial<Resources>> = {
  1: { or: 40, vestiges: 0 },
  2: { or: 90, vestiges: 1 },
  3: { or: 180, vestiges: 3 },
  4: {},
  5: {},
};
const OS_GUERRIERS: Record<Tier, number> = { 1: 2, 2: 5, 3: 10, 4: 0, 5: 0 };

/** Palier maximum qu'on peut atteindre avec le sanctuaire : niv. 1 → palier 2, … niv. 3 → palier 4. */
export const palierMaxSanctuaire = (s: GameState): number => (s.batiments.sanctuaire > 0 ? s.batiments.sanctuaire + 1 : 1);

export const evolutionsPossibles = (h: Hero): string[] => EVOLUTIONS[h.classId] ?? [];

export const coutEvolution = (h: Hero): Partial<Resources> => {
  const k = classById(h.classId);
  const cout = { ...COUT[k.tier] };
  if (k.role !== 'mage' && k.role !== 'soutien') cout.os = OS_GUERRIERS[k.tier];
  return Object.fromEntries(Object.entries(cout).filter(([, v]) => v)) as Partial<Resources>;
};

/** Pourquoi le héros ne peut pas évoluer (ou null s'il le peut). */
export const blocageEvolution = (s: GameState, h: Hero): string | null => {
  const k = classById(h.classId);
  if (!evolutionsPossibles(h).length) return k.tier >= 4 ? 'Sommet de son art' : 'Aucune évolution';
  if (s.batiments.sanctuaire === 0) return 'Construire le Sanctuaire';
  if (k.tier + 1 > palierMaxSanctuaire(s)) return `Sanctuaire niv. ${k.tier} requis`;
  if (h.niveau < NIVEAU_REQUIS[k.tier]) return `Niveau ${NIVEAU_REQUIS[k.tier]} requis`;
  if (estBlesse(h, s.jour)) return 'Blessé';
  if (!peutPayer(s.ressources, coutEvolution(h))) return 'Ressources insuffisantes';
  return null;
};

/** Le héros change de classe et repart au niveau 1 de son nouveau palier. */
export const evoluer = (s: GameState, heroId: number, versClassId: string): Resultat => {
  const h = s.heros.find((x) => x.id === heroId);
  if (!h) return { ok: false, raison: 'Héros introuvable.' };
  if (!evolutionsPossibles(h).includes(versClassId)) return { ok: false, raison: 'Évolution impossible.' };
  const blocage = blocageEvolution(s, h);
  if (blocage) return { ok: false, raison: blocage };
  return {
    ok: true,
    state: {
      ...s,
      ressources: ajouter(s.ressources, coutEvolution(h), -1),
      heros: s.heros.map((x) => (x.id === heroId ? { ...x, classId: versClassId, niveau: 1, xp: 0 } : x)),
    },
  };
};
