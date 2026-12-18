// Ce que le combat laisse derrière lui : pertes, expérience, dégâts au mur, butin.

import { effectifRestant, type Battle, type Combatant } from './battle';
import { murPvMax, type GameState } from './state';
import type { Hero } from './units';

export type Mode = 'vague' | 'sortie';

export interface Rapport {
  victoire: boolean;
  lignes: string[];
}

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

const mort = (c: Combatant) => c.pv <= 0;

export const appliquerCombat = (s: GameState, b: Battle, mode: Mode): { state: GameState; rapport: Rapport } => {
  const victoire = b.vainqueur === 'joueur';
  const lignes: string[] = [];
  const ennemis = b.unites.filter((u) => u.side === 'ennemi');
  const xpGagnee = ennemis.filter(mort).reduce((n, u) => n + u.valeur, 0);
  lignes.push(`${ennemis.filter(mort).length}/${ennemis.length} monstres abattus.`);

  // Troupes : l'effectif suit les PV restants du bloc.
  const troupes = s.troupes.map((t) => {
    const c = b.unites.find((u) => u.kind === 'troupe' && u.refId === t.id);
    if (!c) return t;
    const restant = effectifRestant(c);
    if (restant < t.effectif) lignes.push(`Troupe de ${c.nom.replace('Troupe de ', '')} : ${t.effectif - restant} soldat(s) perdu(s).`);
    return { ...t, effectif: restant };
  });

  // Héros : ils survivent toujours pour l'instant ; un héros à terre gagne moitié moins d'XP.
  const heros = s.heros.map((h) => {
    const c = b.unites.find((u) => u.kind === 'heros' && u.refId === h.id);
    if (!c) return h;
    const xp = mort(c) ? Math.floor(xpGagnee / 2) : xpGagnee;
    const apres = gagnerXp(h, xp);
    if (mort(c)) lignes.push(`${h.nom} est tombé au combat, mais survit à ses blessures.`);
    if (apres.niveau > h.niveau) lignes.push(`${h.nom} passe au niveau ${apres.niveau} !`);
    return apres;
  });

  let next: GameState = { ...s, troupes, heros, phase: 'ville' };

  if (mode === 'vague' && !victoire) {
    // Les monstres survivants s'en prennent au mur.
    const survivants = ennemis.filter((u) => !mort(u));
    const degats = survivants.reduce((n, u) => n + u.stats.attaque * 3, 0);
    next = { ...next, murPv: Math.max(0, s.murPv - degats) };
    lignes.push(`Les monstres atteignent le mur : -${degats} PV (${next.murPv}/${murPvMax(next)}).`);
  }
  if (mode === 'sortie' && victoire) {
    const or = xpGagnee * 2;
    next = { ...next, ressources: { ...next.ressources, or: next.ressources.or + or } };
    lignes.push(`Butin de la sortie : ${or} or.`);
  }
  if (xpGagnee && heros.length) lignes.push(`Expérience gagnée : ${xpGagnee} XP par héros.`);

  return { state: next, rapport: { victoire, lignes } };
};
