// La forge : fabriquer des pièces, les confier aux héros, et ce qu'elles deviennent à leur mort.
//
// Règles (décidées avec Gabriel) : une pièce qui change de porteur s'abîme et perd un quart de son avantage
// (jamais de son défaut) ; à la mort d'un héros, elle est récupérée si le combat est gagné, perdue sinon.

import { classById } from '../data/classes';
import { PIECES, pieceById, type Emplacement, type PieceDef } from '../data/equipement';
import { ajouter, peutPayer } from '../data/resources';
import type { Stats } from '../data/stats';
import type { GameState } from './state';
import { estAbsent } from './sorties';
import type { Resultat } from './tavern';
import type { Hero } from './units';

export interface Equipement {
  id: number;
  type: string;
  /** Part de l'avantage qui reste (1 = neuve). */
  etat: number;
  /** Le dernier héros à l'avoir portée. */
  porteur?: number;
  /** Rangée à la réserve : son dernier porteur peut la reprendre sans l'abîmer. */
  rangee?: boolean;
}

export const USURE = 0.75;

const echec = (raison: string): Resultat => ({ ok: false, raison });

export const peutPorter = (h: Hero, def: PieceDef): boolean => !def.roles || def.roles.includes(classById(h.classId).role);

/** Le héros qui porte vraiment la pièce : il est encore là, et sa classe le permet toujours. */
export const porteurDe = (s: GameState, e: Equipement): Hero | undefined => {
  if (e.rangee) return undefined;
  const h = s.heros.find((x) => x.id === e.porteur);
  return h && peutPorter(h, pieceById(e.type)) ? h : undefined;
};

export const piecesDe = (s: GameState, heroId: number): Equipement[] => s.equipements.filter((e) => porteurDe(s, e)?.id === heroId);

export const pieceEn = (s: GameState, heroId: number, emplacement: Emplacement): Equipement | undefined =>
  piecesDe(s, heroId).find((e) => pieceById(e.type).emplacement === emplacement);

/** Effets réels : l'usure réduit les avantages, pas les défauts. */
export const effetsDe = (e: Pick<Equipement, 'type' | 'etat'>): Partial<Record<keyof Stats, number>> =>
  Object.fromEntries(Object.entries(pieceById(e.type).effets).map(([k, v]) => [k, v > 0 ? v * e.etat : v]));

export const soifDe = (pieces: Pick<Equipement, 'type' | 'etat'>[]): number =>
  pieces.reduce((n, e) => n + (pieceById(e.type).soif ?? 0) * e.etat, 0);

/** Stats d'un héros avec ses pièces ; les effets s'additionnent. */
export const equiper = (st: Stats, pieces: Pick<Equipement, 'type' | 'etat'>[]): Stats => {
  const out = { ...st };
  for (const k of Object.keys(st) as (keyof Stats)[]) {
    const total = pieces.reduce((n, e) => n + (effetsDe(e)[k] ?? 0), 0);
    if (total) out[k] = k === 'pv' ? Math.round(st[k] * (1 + total)) : Math.round(st[k] * (1 + total) * 10) / 10;
  }
  return out;
};

// --- Forger ---

export const forgeOccupee = (s: GameState): boolean => s.derniereForge === s.jour;

/** Ce qui empêche de forger cette pièce, ou null. */
export const blocageForge = (s: GameState, type: string): string | null => {
  const def = pieceById(type);
  if (!def.niveauForge) return 'Pièce unique.';
  if (s.batiments.forge < def.niveauForge) return `Forge niveau ${def.niveauForge}`;
  if (forgeOccupee(s)) return 'Une pièce par jour';
  return peutPayer(s.ressources, def.cout!) ? null : 'Ressources insuffisantes';
};

const creer = (s: GameState, type: string): GameState => ({
  ...s, equipements: [...s.equipements, { id: s.prochainId, type, etat: 1 }], prochainId: s.prochainId + 1,
});

export const forger = (s: GameState, type: string): Resultat => {
  const raison = blocageForge(s, type);
  if (raison) return echec(raison);
  return { ok: true, state: creer({ ...s, ressources: ajouter(s.ressources, pieceById(type).cout!, -1), derniereForge: s.jour }, type) };
};

// --- Confier et ranger ---

/** La pièce s'abîmerait-elle en passant à ce héros ? */
export const abimeraitEnPassantA = (e: Equipement, heroId: number): boolean => e.porteur !== undefined && e.porteur !== heroId;

export const confier = (s: GameState, pieceId: number, heroId: number): Resultat => {
  const e = s.equipements.find((x) => x.id === pieceId);
  const h = s.heros.find((x) => x.id === heroId);
  if (!e || !h) return echec('Introuvable.');
  const def = pieceById(e.type);
  if (!peutPorter(h, def)) return echec('Son rôle ne le permet pas.');
  const actuel = porteurDe(s, e);
  if (actuel?.id === heroId) return { ok: true, state: s };
  if (estAbsent(h, s.jour) || (actuel && estAbsent(actuel, s.jour))) return echec('Héros en sortie.');
  const remplacee = pieceEn(s, heroId, def.emplacement);
  return {
    ok: true,
    state: {
      ...s,
      equipements: s.equipements.map((x) => {
        if (x.id === remplacee?.id) return { ...x, rangee: true };
        if (x.id !== pieceId) return x;
        return { ...x, porteur: heroId, rangee: false, etat: abimeraitEnPassantA(x, heroId) ? x.etat * USURE : x.etat };
      }),
    },
  };
};

export const ranger = (s: GameState, pieceId: number): Resultat => {
  const e = s.equipements.find((x) => x.id === pieceId);
  const h = e && porteurDe(s, e);
  if (!e || !h) return echec('Personne ne la porte.');
  if (estAbsent(h, s.jour)) return echec('Héros en sortie.');
  return { ok: true, state: { ...s, equipements: s.equipements.map((x) => (x.id === pieceId ? { ...x, rangee: true } : x)) } };
};

// --- Pièces uniques ---

/** La pièce que laisse le chef de ce chapitre (index), une seule fois par partie. */
export const recevoirUnique = (s: GameState, chapitre: number): { state: GameState; nom?: string } => {
  const def = PIECES.find((p) => p.chapitre === chapitre);
  if (!def || s.uniquesRecues.includes(def.id)) return { state: s };
  return { state: { ...creer(s, def.id), uniquesRecues: [...s.uniquesRecues, def.id] }, nom: def.nom };
};
