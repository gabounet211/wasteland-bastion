// Taverne et caserne : offres de recrues, recrutement des héros, levée et entretien des troupes.

import { classById, classesOfTier, type Tier } from '../data/classes';
import { HERO_NAMES } from '../data/names';
import { ajouter, peutPayer } from '../data/resources';
import { troupesMax, type GameState } from './state';
import {
  COUT_LEVEE,
  COUT_RECRUTEMENT,
  coutAmeliorationTroupe,
  coutRegarnir,
  EFFECTIF_TROUPE,
  type Offer,
} from './units';

export type Rng = () => number;

export type Resultat = { ok: true; state: GameState } | { ok: false; raison: string };

const echec = (raison: string): Resultat => ({ ok: false, raison });

const pick = <T>(arr: readonly T[], rng: Rng): T => arr[Math.floor(rng() * arr.length)];

/** Nombre d'offres par jour selon le niveau de la taverne. */
export const nombreOffres = (s: GameState): number => 1 + s.batiments.taverne;

/**
 * Poids de chaque palier (1 à 4) pour une offre. Le palier 5 n'est jamais proposé :
 * on ne l'atteint que par évolution.
 */
export const poidsPaliers = (s: GameState): [number, number, number, number] => {
  const l = s.batiments.taverne - 1;
  return [55 - 6 * l, 30, 12 + 4 * l, 3 + 2 * l];
};

const tirerPalier = (s: GameState, rng: Rng): Tier => {
  const poids = poidsPaliers(s);
  let r = rng() * poids.reduce((a, b) => a + b, 0);
  for (let i = 0; i < poids.length; i++) {
    r -= poids[i];
    if (r < 0) return (i + 1) as Tier;
  }
  return 1;
};

/** Renouvelle les offres de la taverne (appelé chaque matin). */
export const genererOffres = (s: GameState, rng: Rng = Math.random): GameState => {
  const pris = new Set(s.heros.map((h) => h.nom));
  let id = s.prochainId;
  const offres: Offer[] = [];
  for (let i = 0; i < nombreOffres(s); i++) {
    const libres = HERO_NAMES.filter((n) => !pris.has(n));
    const nom = libres.length ? pick(libres, rng) : `Recrue ${id}`;
    pris.add(nom);
    offres.push({ id: id++, nom, classId: pick(classesOfTier(tirerPalier(s, rng)), rng).id });
  }
  return { ...s, offres, prochainId: id };
};

export const coutOffre = (o: Offer): number => COUT_RECRUTEMENT[classById(o.classId).tier];

export const recruterHeros = (s: GameState, offreId: number): Resultat => {
  const o = s.offres.find((x) => x.id === offreId);
  if (!o) return echec('Offre introuvable.');
  const cout = { or: coutOffre(o) };
  if (!peutPayer(s.ressources, cout)) return echec('Pas assez d\'or.');
  return {
    ok: true,
    state: {
      ...s,
      ressources: ajouter(s.ressources, cout, -1),
      heros: [...s.heros, { id: o.id, nom: o.nom, classId: o.classId, niveau: 1, xp: 0 }],
      offres: s.offres.filter((x) => x.id !== offreId),
    },
  };
};

export const congedierHeros = (s: GameState, heroId: number): GameState => ({
  ...s,
  heros: s.heros.filter((h) => h.id !== heroId),
});

export const leverTroupe = (s: GameState, classId: string): Resultat => {
  if (classById(classId).tier !== 1) return echec('Les troupes sont faites de classes communes.');
  if (s.troupes.length >= troupesMax(s)) return echec('La caserne est pleine.');
  if (!peutPayer(s.ressources, COUT_LEVEE)) return echec('Ressources insuffisantes.');
  return {
    ok: true,
    state: {
      ...s,
      ressources: ajouter(s.ressources, COUT_LEVEE, -1),
      troupes: [
        ...s.troupes,
        { id: s.prochainId, classId, niveau: 1, effectif: EFFECTIF_TROUPE, effectifMax: EFFECTIF_TROUPE },
      ],
      prochainId: s.prochainId + 1,
    },
  };
};

export const regarnirTroupe = (s: GameState, troopId: number): Resultat => {
  const t = s.troupes.find((x) => x.id === troopId);
  if (!t) return echec('Troupe introuvable.');
  if (t.effectif >= t.effectifMax) return echec('La troupe est déjà au complet.');
  const cout = coutRegarnir(t);
  if (!peutPayer(s.ressources, cout)) return echec('Ressources insuffisantes.');
  return {
    ok: true,
    state: {
      ...s,
      ressources: ajouter(s.ressources, cout, -1),
      troupes: s.troupes.map((x) => (x.id === troopId ? { ...x, effectif: x.effectifMax } : x)),
    },
  };
};

export const ameliorerTroupe = (s: GameState, troopId: number): Resultat => {
  const t = s.troupes.find((x) => x.id === troopId);
  if (!t) return echec('Troupe introuvable.');
  const cout = coutAmeliorationTroupe(t);
  if (!peutPayer(s.ressources, cout)) return echec('Ressources insuffisantes.');
  return {
    ok: true,
    state: {
      ...s,
      ressources: ajouter(s.ressources, cout, -1),
      troupes: s.troupes.map((x) => (x.id === troopId ? { ...x, niveau: x.niveau + 1 } : x)),
    },
  };
};

export const dissoudreTroupe = (s: GameState, troopId: number): GameState => ({
  ...s,
  troupes: s.troupes.filter((t) => t.id !== troopId),
});
