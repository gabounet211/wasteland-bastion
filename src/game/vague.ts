// La horde qui attaque le mur : tirée le jour même, ou connue d'avance grâce à un événement.

import { monsterById } from '../data/monsters';
import { genererHordeDetail, MAX_ENNEMIS, type Horde } from './horde';
import { chefGobelinMort, factionDesHordes, licheDetruite, maitreSceauMort } from './sorties';
import { estJourDeVague, estJourMajeur, joursAvant, type GameState } from './state';
import type { Rng } from './tavern';

/** Une horde provoquée (le gobelin gardé prisonnier) : PV et Attaque multipliés, os doublés. */
export const FORCE_FURIEUSE = 1.15;

export const prochainJourDeVague = (jour: number): number => jour + 1 + joursAvant(jour + 1, estJourDeVague);

const tirer = (s: GameState, jour: number, rng: Rng): Horde =>
  genererHordeDetail(jour, rng, estJourMajeur(jour), undefined, factionDesHordes(s, rng));

/** Un chef vaincu dans son repaire ne revient plus : son meilleur guerrier mène la horde à sa place. */
const remplacerChefs = (s: GameState, ids: string[]): string[] =>
  ids.map((id) => {
    if (id === 'chefGobelin' && chefGobelinMort(s)) return 'gobelinGuerrier';
    if (id === 'liche' && licheDetruite(s)) return 'gardienAncien';
    if (id === 'maitreSceau' && maitreSceauMort(s)) return 'gardienAncien';
    return id;
  });

/** Ajoute un monstre ; au plafond, il prend la place du plus faible. */
const ajouterMonstre = (ids: string[], id: string): string[] => {
  if (ids.length < MAX_ENNEMIS) return [...ids, id];
  const faible = ids.reduce((m, x, i) => (monsterById(x).valeur < monsterById(ids[m]).valeur ? i : m), 0);
  return monsterById(ids[faible]).valeur >= monsterById(id).valeur ? ids : ids.map((x, i) => (i === faible ? id : x));
};

/** La horde du jour `jour`, avec ce que les événements y ont changé. */
export const hordeDeVague = (s: GameState, jour: number, rng: Rng = Math.random): Horde => {
  const h = s.hordePrevue?.jour === jour ? s.hordePrevue : tirer(s, jour, rng);
  let ids = remplacerChefs(s, h.ids);
  if (s.gardienReveille) ids = ajouterMonstre(ids, 'gardienAncien');
  return { ids, force: Math.round(h.force * (s.hordeFurieuse ? FORCE_FURIEUSE : 1) * 100) / 100 };
};

/** Fixe dès maintenant la prochaine horde : le joueur sait ce qui l'attend. */
export const prevoirHorde = (s: GameState, rng: Rng = Math.random): GameState => {
  const jour = prochainJourDeVague(s.jour);
  return s.hordePrevue?.jour === jour ? s : { ...s, hordePrevue: { jour, ...tirer(s, jour, rng) } };
};

/** « 3 × Goule, 1 × Zombie » */
export const resumeHorde = (ids: string[]): string => {
  const compte = new Map<string, number>();
  for (const id of ids) compte.set(id, (compte.get(id) ?? 0) + 1);
  return [...compte].map(([id, n]) => `${n} × ${monsterById(id).name}`).join(', ');
};

/** La prochaine horde si elle est connue, en une ligne. */
export const annonceHorde = (s: GameState): string | null => {
  if (!s.hordePrevue || s.hordePrevue.jour <= s.jour) return null;
  return `Horde du jour ${s.hordePrevue.jour} : ${resumeHorde(hordeDeVague(s, s.hordePrevue.jour).ids)}`;
};

/** Après une vague, les effets qui ne duraient que jusqu'à elle disparaissent. */
export const oublierEffetsDeVague = (s: GameState): GameState => ({
  ...s, breche: undefined, hordePrevue: undefined, hordeFurieuse: undefined, gardienReveille: undefined,
});
