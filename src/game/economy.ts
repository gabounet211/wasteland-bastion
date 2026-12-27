// Économie de la colonie : améliorations, production et entretien quotidiens.

import { BUILDINGS, buildingById, type BuildingId } from '../data/buildings';
import { ajouter, peutPayer, RESOURCE_IDS, type Resources } from '../data/resources';
import { murPvMax, vagueAujourdhui, type GameState } from './state';
import { tirerEvenement } from './evenements';
import { genererDestinations } from './sorties';
import { genererOffres, type Rng } from './tavern';
import { heroSalaire, RATION_PAR_SOLDAT, type Troop } from './units';

export type ResultatAmelioration =
  | { ok: true; state: GameState }
  | { ok: false; raison: 'niveau-max' | 'ressources' };

export const coutAmelioration = (s: GameState, id: BuildingId): Partial<Resources> | null => {
  const def = buildingById(id);
  const niveau = s.batiments[id];
  return niveau >= def.niveauMax ? null : def.cout(niveau);
};

export const ameliorer = (s: GameState, id: BuildingId): ResultatAmelioration => {
  const cout = coutAmelioration(s, id);
  if (!cout) return { ok: false, raison: 'niveau-max' };
  if (!peutPayer(s.ressources, cout)) return { ok: false, raison: 'ressources' };

  const next: GameState = {
    ...s,
    ressources: ajouter(s.ressources, cout, -1),
    batiments: { ...s.batiments, [id]: s.batiments[id] + 1 },
  };
  // Améliorer le mur ajoute aussi les PV gagnés.
  if (id === 'mur') next.murPv = s.murPv + (murPvMax(next) - murPvMax(s));
  return { ok: true, state: next };
};

/** Production totale d'une journée, tous bâtiments confondus. */
export const productionJournaliere = (s: GameState): Resources => {
  let total = Object.fromEntries(RESOURCE_IDS.map((id) => [id, 0])) as Resources;
  for (const b of BUILDINGS) {
    if (b.id === 'comptoir' && (s.comptoirFermeJusquAu ?? 0) >= s.jour) continue; // aucune caravane
    const niveau = s.batiments[b.id];
    if (b.production && niveau > 0) total = ajouter(total, b.production(niveau));
  }
  return total;
};

const rations = (troupes: Troop[]): number =>
  Math.ceil(troupes.reduce((n, t) => n + t.effectif, 0) * RATION_PAR_SOLDAT);

/** Entretien d'une journée : salaires des héros (or) et rations des troupes (nourriture). */
export const entretienJournalier = (s: GameState): { or: number; nourriture: number } => ({
  or: s.heros.reduce((n, h) => n + heroSalaire(h), 0),
  nourriture: rations(s.troupes),
});

/**
 * Paie l'entretien. Un héros qu'on ne peut pas payer quitte la colonie ;
 * si la nourriture manque, des soldats désertent.
 */
const payerEntretien = (s: GameState): GameState => {
  const journal: string[] = [];
  let or = s.ressources.or;
  const heros = s.heros.filter((h) => {
    const salaire = heroSalaire(h);
    if (or >= salaire) {
      or -= salaire;
      return true;
    }
    journal.push(`${h.nom} n'a pas été payé et quitte la colonie.`);
    return false;
  });

  let nourriture = s.ressources.nourriture - rations(s.troupes);
  let troupes = s.troupes;
  if (nourriture < 0) {
    let deserteurs = Math.ceil(-nourriture / RATION_PAR_SOLDAT);
    nourriture = 0;
    journal.push(`Faute de nourriture, ${deserteurs} soldat(s) désertent.`);
    troupes = [...s.troupes].reverse().map((t) => {
      const perte = Math.min(t.effectif, deserteurs);
      deserteurs -= perte;
      return { ...t, effectif: t.effectif - perte };
    }).reverse();
  }

  return { ...s, heros, troupes, ressources: { ...s.ressources, or, nourriture }, journal };
};

/** Fin de journée : production, entretien, réparation du mur, nouvelles recrues, événement éventuel, puis jour suivant. */
export const finirJournee = (s: GameState, rng: Rng = Math.random): GameState => {
  const reparation = Math.ceil(murPvMax(s) * 0.1);
  let next: GameState = {
    ...s,
    jour: s.jour + 1,
    ressources: ajouter(s.ressources, productionJournaliere(s)),
    murPv: Math.min(murPvMax(s), s.murPv + reparation),
  };
  next = payerEntretien(next);
  next = genererOffres(next, rng);
  next = genererDestinations(next, rng);
  next = tirerEvenement(next, rng);
  return { ...next, phase: vagueAujourdhui(next) ? 'vague' : 'ville' };
};
