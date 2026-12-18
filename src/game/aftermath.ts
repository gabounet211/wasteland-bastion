// Ce que le combat laisse derrière lui : pertes, morts et blessures, expérience, mur, butin.

import { effectifRestant, type Battle, type Combatant } from './battle';
import { murPvMax, type GameState } from './state';
import type { Rng } from './tavern';
import type { Hero } from './units';

export type Mode = 'vague' | 'sortie';

export interface Rapport {
  victoire: boolean;
  lignes: string[];
  /** Le mur est tombé : fin de la partie. */
  murTombe: boolean;
}

// --- Réglages (provisoires) ---
/** Chance qu'un héros tombé au combat meure pour de bon. */
export const CHANCE_MORT = 0.3;
/** Un héros tombé mais vivant est blessé de 2 à 4 jours. */
const BLESSURE_MIN = 2;
const BLESSURE_MAX = 4;
/** Chance de trouver des vestiges divins après une sortie gagnée. */
const CHANCE_VESTIGES = 0.4;

/** XP nécessaire pour passer du niveau n au niveau n + 1. */
export const xpPourNiveau = (n: number): number => 20 * n;

const gagnerXp = (h: Hero, xp: number): Hero => {
  let { niveau, xp: total } = h;
  total += xp;
  while (total >= xpPourNiveau(niveau)) {
    total -= xpPourNiveau(niveau);
    niveau++;
  }
  return { ...h, niveau, xp: total };
};

const tombe = (c: Combatant) => c.pv <= 0;

export const appliquerCombat = (
  s: GameState,
  b: Battle,
  mode: Mode,
  rng: Rng = Math.random,
): { state: GameState; rapport: Rapport } => {
  const victoire = b.vainqueur === 'joueur';
  const lignes: string[] = [];
  const ennemis = b.unites.filter((u) => u.side === 'ennemi');
  const abattus = ennemis.filter(tombe);
  const xpGagnee = abattus.reduce((n, u) => n + u.valeur, 0);
  lignes.push(`${abattus.length}/${ennemis.length} monstres abattus.`);

  // Troupes : l'effectif suit les PV restants du bloc.
  const troupes = s.troupes.map((t) => {
    const c = b.unites.find((u) => u.kind === 'troupe' && u.refId === t.id);
    if (!c) return t;
    const restant = effectifRestant(c);
    if (restant < t.effectif) lignes.push(`${c.nom} : ${t.effectif - restant} soldat(s) perdu(s).`);
    return { ...t, effectif: restant };
  });

  // Héros : un héros tombé meurt pour de bon, ou reste blessé quelques jours.
  const heros: Hero[] = [];
  for (const h of s.heros) {
    const c = b.unites.find((u) => u.kind === 'heros' && u.refId === h.id);
    if (!c) {
      heros.push(h);
      continue;
    }
    if (tombe(c)) {
      if (rng() < CHANCE_MORT) {
        lignes.push(`${h.nom} est mort au combat.`);
        continue;
      }
      const jours = BLESSURE_MIN + Math.floor(rng() * (BLESSURE_MAX - BLESSURE_MIN + 1));
      lignes.push(`${h.nom} est grièvement blessé : ${jours} jours de repos.`);
      const apres = gagnerXp({ ...h, blesseJusquAu: s.jour + jours }, Math.floor(xpGagnee / 2));
      heros.push(apres);
      continue;
    }
    const apres = gagnerXp(h, xpGagnee);
    if (apres.niveau > h.niveau) lignes.push(`${h.nom} passe au niveau ${apres.niveau} !`);
    heros.push(apres);
  }

  let next: GameState = { ...s, troupes, heros, phase: 'ville' };
  const ressources = { ...next.ressources };

  // Les monstres abattus laissent leurs os.
  const os = abattus.reduce((n, u) => n + Math.ceil(u.valeur / 3), 0);
  if (os) {
    ressources.os += os;
    lignes.push(`Os récupérés : ${os}.`);
  }

  // Le mur garde les dégâts subis pendant la vague.
  let murTombe = false;
  const mur = b.unites.find((u) => u.kind === 'mur');
  if (mode === 'vague' && mur) {
    const pv = Math.max(0, mur.pv);
    if (pv < s.murPv) lignes.push(`Le mur a subi ${s.murPv - pv} dégâts (${pv}/${murPvMax(s)}).`);
    next = { ...next, murPv: pv };
    if (pv <= 0) {
      murTombe = true;
      next = { ...next, perdu: true };
      lignes.push('Le mur est tombé. Les monstres envahissent la colonie.');
    }
  }

  if (mode === 'sortie' && victoire) {
    const or = xpGagnee * 2;
    ressources.or += or;
    lignes.push(`Butin de la sortie : ${or} or.`);
    if (rng() < CHANCE_VESTIGES) {
      const v = 1 + Math.floor(rng() * 2);
      ressources.vestiges += v;
      lignes.push(`Vous trouvez ${v} vestige(s) de l'époque divine dans des ruines.`);
    }
  }
  if (xpGagnee && heros.length) lignes.push(`Expérience gagnée : ${xpGagnee} XP par héros debout.`);

  next = { ...next, ressources };
  return { state: next, rapport: { victoire, lignes, murTombe } };
};
