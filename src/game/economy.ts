// Économie de la colonie : coûts, améliorations et production quotidienne.

import { BUILDINGS, buildingById, type BuildingId } from '../data/buildings';
import { RESOURCE_IDS, type Resources } from '../data/resources';
import { murPvMax, vagueAujourdhui, type GameState } from './state';

export const peutPayer = (r: Resources, cout: Partial<Resources>): boolean =>
  RESOURCE_IDS.every((id) => r[id] >= (cout[id] ?? 0));

const ajouter = (r: Resources, delta: Partial<Resources>, signe = 1): Resources => {
  const out = { ...r };
  for (const id of RESOURCE_IDS) out[id] += signe * (delta[id] ?? 0);
  return out;
};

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
    const niveau = s.batiments[b.id];
    if (b.production && niveau > 0) total = ajouter(total, b.production(niveau));
  }
  return total;
};

/** Fin de journée : production, réparation légère du mur, puis jour suivant. */
export const finirJournee = (s: GameState): GameState => {
  const reparation = Math.ceil(murPvMax(s) * 0.1);
  const next: GameState = {
    ...s,
    jour: s.jour + 1,
    ressources: ajouter(s.ressources, productionJournaliere(s)),
    murPv: Math.min(murPvMax(s), s.murPv + reparation),
  };
  return { ...next, phase: vagueAujourdhui(next) ? 'vague' : 'ville' };
};

export const formatCout = (cout: Partial<Resources>, noms: Record<string, { name: string }>): string =>
  RESOURCE_IDS.filter((id) => cout[id])
    .map((id) => `${cout[id]} ${noms[id].name.toLowerCase()}`)
    .join(', ');
