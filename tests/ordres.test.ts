import { describe, expect, it } from 'vitest';
import { REGLAGES_ORDRES } from '../src/data/ordres';
import { changerOrdre, creerCombat, peutChangerOrdre, resoudre, tick, type Battle, type Rempart } from '../src/game/battle';
import { ordreActuel, ordresPossibles } from '../src/game/ordres';
import { createInitialState } from '../src/game/state';
import type { Hero } from '../src/game/units';
import type { Ordre } from '../src/data/ordres';

const seeded = (seed: number) => () => ((seed = (seed * 1664525 + 1013904223) % 4294967296) / 4294967296);
const H = (id: number, classId: string): Hero => ({ id, nom: classId, classId, niveau: 6, xp: 0 });
const mur: Rempart = { murPv: 350, murPvMax: 350, murNiveau: 2, tour: 1, huile: 1, volonteBonus: 0 };
const combat = (ordre?: Ordre, rempart: Rempart | undefined = mur, horde = ['gobelinGuerrier', 'gobelinGuerrier', 'gobelinEclaireur'], force = 1): Battle =>
  creerCombat({ heros: [{ hero: H(1, 'knight'), rang: 'avant' }, { hero: H(2, 'marksman'), rang: 'arriere' }, { hero: H(3, 'healer'), rang: 'arriere' }], troupes: [] }, horde, rempart, force, ordre);
const avancer = (b: Battle, n: number, rng = seeded(1)): Battle => {
  for (let i = 0; i < n && !b.fini; i++) b = tick(b, rng).battle;
  return b;
};
const heros = (b: Battle) => b.unites.filter((u) => u.kind === 'heros');

describe('ordres de bataille', () => {
  it('se débloquent après le chapitre 1 ; « Tenir » n\'existe pas en sortie', () => {
    const s = createInitialState();
    expect(ordresPossibles({ ...s, chapitre: 9 }, true)).toHaveLength(0);
    expect(ordreActuel({ ...s, chapitre: 9, ordre: 'charge' }, true)).toBeUndefined();
    const apres = { ...s, chapitre: 10, ordre: 'tenir' as Ordre };
    expect(ordresPossibles(apres, true).map((o) => o.id)).toEqual(['tenir', 'proteger', 'focus', 'charge']);
    expect(ordresPossibles(apres, false).map((o) => o.id)).toEqual(['proteger', 'focus', 'charge']);
    expect(ordreActuel(apres, true)).toBe('tenir');
    expect(ordreActuel(apres, false)).toBeUndefined();
  });

  it('chaque ordre mène le combat à son terme, au mur comme en sortie', () => {
    for (const o of ['tenir', 'proteger', 'focus', 'charge'] as Ordre[]) {
      expect(resoudre(combat(o), seeded(4)).vainqueur).toBe('joueur');
      if (o !== 'tenir') expect(resoudre(combat(o, undefined), seeded(4)).vainqueur).toBe('joueur');
    }
  });

  it('tenir : personne ne quitte son poste, et le mur encaisse une part des coups', () => {
    const horde = Array(8).fill('gobelinGuerrier') as string[];
    let b = combat('tenir', mur, horde, 4); // assez forts pour survivre à la tour et à l'huile
    const rng = seeded(2);
    let recus = 0;
    while (!b.fini) {
      const r = tick(b, rng);
      b = r.battle;
      const siens = heros(b).map((u) => u.uid);
      for (const e of r.events) if (e.type === 'attaque' && siens.includes(e.vers)) recus += Math.round(e.degats * REGLAGES_ORDRES.murPartage);
      for (const u of heros(b)) expect(u.x).toBeLessThanOrEqual(8);
    }
    expect(recus).toBeGreaterThan(0);
    expect(b.unites.find((u) => u.kind === 'mur')!.pv).toBeLessThanOrEqual(350 - recus);
  });

  it('un seul changement par combat, et on ne quitte jamais le mur', () => {
    const b = changerOrdre(combat('proteger'), 'focus');
    expect(b.ordre).toBe('focus');
    expect(peutChangerOrdre(b)).toBe(false);
    expect(changerOrdre(b, 'charge')).toBe(b);
    expect(changerOrdre(combat('tenir'), 'charge').ordre).toBe('tenir');
    const pareil = combat('focus');
    expect(changerOrdre(pareil, 'focus')).toBe(pareil); // redonner le même ordre ne compte pas
  });

  it('changer d\'ordre immobilise l\'armée un instant', () => {
    const b = changerOrdre(avancer(combat('proteger'), 5), 'focus');
    const avant = heros(b).map((u) => [u.x, u.jauge]);
    expect(heros(avancer(b, REGLAGES_ORDRES.reorganisation - 1)).map((u) => [u.x, u.jauge])).toEqual(avant);
  });

  it('se replier au mur en plein combat ramène l\'armée à son poste', () => {
    const loin = avancer(combat('charge'), 15);
    expect(Math.max(...heros(loin).map((u) => u.x))).toBeGreaterThan(30);
    const b = avancer(changerOrdre(loin, 'tenir'), 80);
    for (const u of heros(b).filter((x) => x.pv > 0)) expect(u.x).toBeLessThanOrEqual(8);
  });

  it('charger part de plus loin que sans ordre', () => {
    expect(heros(combat('charge'))[0].x).toBeGreaterThan(heros(combat())[0].x);
  });
});
