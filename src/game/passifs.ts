// Déblocage des passifs : un choix parmi trois à chaque niveau impair de chaque classe,
// dans la limite des emplacements de la rareté. Les exploits ajoutent des passifs au tirage.

import { classById } from '../data/classes';
import { EMPLACEMENTS, PASSIFS, type Compteur, type PassifDef } from '../data/passifs';
import type { GameState } from './state';
import type { Resultat, Rng } from './tavern';
import type { Hero } from './units';

export const emplacements = (h: Hero): number => EMPLACEMENTS[classById(h.classId).tier];

export const exploitAccompli = (h: Hero, p: PassifDef): boolean =>
  !p.exploit || (h.exploits?.[p.exploit.compteur] ?? 0) >= p.exploit.seuil;

/** Passifs que ce héros pourrait se voir proposer maintenant. */
export const passifsProposables = (h: Hero): PassifDef[] => {
  const role = classById(h.classId).role;
  return PASSIFS.filter((p) => (p.role === 'commun' || p.role === role) && exploitAccompli(h, p) && !(h.passifs ?? []).includes(p.id));
};

/** Premier niveau impair atteint dans sa classe actuelle et pas encore récompensé. */
const prochainJalon = (h: Hero): string | undefined => {
  for (let n = 1; n <= h.niveau; n += 2) {
    const cle = `${h.classId}:${n}`;
    if (!(h.jalons ?? []).includes(cle)) return cle;
  }
  return undefined;
};

/** Ouvre un choix de passif si le héros y a droit (appelé après un combat et après chaque choix). */
export const ouvrirChoix = (h: Hero, rng: Rng = Math.random): Hero => {
  if (h.choixPassif?.length) return h;
  if ((h.passifs ?? []).length >= emplacements(h)) return h;
  const jalon = prochainJalon(h);
  if (!jalon) return h;
  const pool = [...passifsProposables(h)];
  if (!pool.length) return h;
  const choix: string[] = [];
  while (choix.length < 3 && pool.length) choix.push(pool.splice(Math.floor(rng() * pool.length), 1)[0].id);
  return { ...h, choixPassif: choix, jalons: [...(h.jalons ?? []), jalon] };
};

/** Le joueur garde un des trois passifs proposés, pour toujours. */
export const choisirPassif = (s: GameState, heroId: number, passifId: string, rng: Rng = Math.random): Resultat => {
  const h = s.heros.find((x) => x.id === heroId);
  if (!h?.choixPassif?.includes(passifId)) return { ok: false, raison: 'Ce passif n\'est pas proposé.' };
  const apres = ouvrirChoix({ ...h, passifs: [...(h.passifs ?? []), passifId], choixPassif: undefined }, rng);
  return { ok: true, state: { ...s, heros: s.heros.map((x) => (x.id === heroId ? apres : x)) } };
};

/** Ajoute des valeurs aux compteurs d'exploit d'un héros (« record » garde le maximum). */
export const compter = (h: Hero, ajouts: Partial<Record<Compteur, number>>): Hero => {
  const exploits = { ...(h.exploits ?? {}) };
  for (const [k, v] of Object.entries(ajouts) as [Compteur, number][]) {
    if (!v) continue;
    exploits[k] = k === 'recordAbattusCombat' ? Math.max(exploits[k] ?? 0, v) : (exploits[k] ?? 0) + v;
  }
  return { ...h, exploits };
};
