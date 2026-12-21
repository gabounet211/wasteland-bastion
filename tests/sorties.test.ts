import { describe, expect, it } from 'vitest';
import { CHAPITRE_1 } from '../src/data/chapitre1';
import { appliquerCombat } from '../src/game/aftermath';
import { creerCombat } from '../src/game/battle';
import { finirJournee } from '../src/game/economy';
import { genererHorde } from '../src/game/horde';
import { CHAPITRE_2 } from '../src/data/chapitre2';
import { NIVEAUX_TOTAL } from '../src/data/chapitres';
import {
  chefGobelinMort,
  histoireTerminee,
  genererDestinations,
  herosDisponible,
  sortieFaiteAujourdhui,
  troupeDisponible,
} from '../src/game/sorties';
import { createInitialState } from '../src/game/state';
import type { Hero } from '../src/game/units';

const knight: Hero = { id: 50, nom: 'Aldwin', classId: 'knight', niveau: 1, xp: 0 };

/** Combat gagné d'avance : tous les monstres sont à terre. */
const victoire = (s: ReturnType<typeof createInitialState>, horde: string[]) => {
  const b = creerCombat({ heros: s.heros.map((hero) => ({ hero, rang: 'avant' as const })), troupes: s.troupes.map((troop) => ({ troop, rang: 'avant' as const })) }, horde);
  for (const u of b.unites) if (u.side === 'ennemi') u.pv = 0;
  return { ...b, fini: true, vainqueur: 'joueur' as const };
};

describe('destinations', () => {
  it('la suite du chapitre 1 et deux autres destinations', () => {
    const s = genererDestinations(createInitialState(), () => 0);
    expect(s.destinations).toHaveLength(3);
    expect(s.destinations[0].type).toBe('histoire');
    expect(s.destinations[0].nom).toContain(CHAPITRE_1.niveaux[0].titre);
    expect(new Set(s.destinations.map((d) => d.type)).size).toBe(3);
  });

  it('après le chapitre 1, le chapitre 2 commence', () => {
    const s = genererDestinations({ ...createInitialState(), chapitre: 10 }, () => 0);
    expect(s.destinations[0].chapitre).toContain('Chapitre 2');
    expect(s.destinations[0].nom).toContain(CHAPITRE_2.niveaux[0].titre);
  });

  it('plus de destination d\'histoire une fois toute l\'histoire jouée', () => {
    const s = genererDestinations({ ...createInitialState(), chapitre: NIVEAUX_TOTAL });
    expect(histoireTerminee(s)).toBe(true);
    expect(s.destinations.some((d) => d.type === 'histoire')).toBe(false);
    expect(s.destinations).toHaveLength(2);
  });

  it('le tambour et le chef ne viennent jamais dans une horde au hasard', () => {
    for (let i = 0; i < 100; i++) {
      const h = genererHorde(25);
      expect(h).not.toContain('tambourGobelin');
      expect(h).not.toContain('chefGobelin');
    }
  });

  it('une chasse n\'oppose que des loups', () => {
    const h = genererHorde(10, Math.random, false, ['loupWasteland']);
    expect(h.every((id) => id === 'loupWasteland')).toBe(true);
  });
});

describe('sortie', () => {
  it('donne la récompense, fait avancer le chapitre et rend les participants absents', () => {
    const s0 = genererDestinations({ ...createInitialState(), jour: 2, heros: [knight] }, () => 0);
    const d = s0.destinations[0];
    const { state, rapport } = appliquerCombat(s0, victoire(s0, d.horde), 'sortie', () => 0.9, d);
    expect(rapport.victoire).toBe(true);
    expect(state.chapitre).toBe(1);
    expect(state.ressources.or).toBe(s0.ressources.or + (d.recompense.or ?? 0));
    expect(sortieFaiteAujourdhui(state)).toBe(true);
    // Absents le jour de la sortie et le(s) jour(s) suivant(s), de retour ensuite.
    expect(herosDisponible(state.heros[0], 2 + d.duree)).toBe(false);
    expect(herosDisponible(state.heros[0], 3 + d.duree)).toBe(true);
    expect(troupeDisponible(state.troupes[0], 2 + d.duree)).toBe(false);
  });

  it('une troupe restée à la colonie reste disponible', () => {
    const s0 = genererDestinations({ ...createInitialState(), heros: [knight] }, () => 0);
    const d = s0.destinations[0];
    // seul le héros part
    const b = creerCombat({ heros: [{ hero: knight, rang: 'avant' }], troupes: [] }, d.horde);
    for (const u of b.unites) if (u.side === 'ennemi') u.pv = 0;
    const { state } = appliquerCombat(s0, { ...b, fini: true, vainqueur: 'joueur' }, 'sortie', () => 0.9, d);
    expect(troupeDisponible(state.troupes[0], s0.jour + 1)).toBe(true);
    expect(herosDisponible(state.heros[0], s0.jour + 1)).toBe(false);
  });

  it('une sortie perdue ne rapporte rien et ne fait pas avancer le chapitre', () => {
    const s0 = genererDestinations(createInitialState(), () => 0);
    const d = s0.destinations[0];
    const b = creerCombat({ heros: [], troupes: [] }, d.horde);
    const { state } = appliquerCombat(s0, b, 'sortie', () => 0.9, d);
    expect(state.chapitre).toBe(0);
    expect(state.ressources.or).toBe(s0.ressources.or);
  });

  it('le dernier niveau termine le chapitre 1', () => {
    const s0 = genererDestinations({ ...createInitialState(), chapitre: 9, heros: [knight] }, () => 0);
    const d = s0.destinations[0];
    expect(d.horde).toContain('chefGobelin');
    const { state, rapport } = appliquerCombat(s0, victoire(s0, d.horde), 'sortie', () => 0.9, d);
    expect(chefGobelinMort(state)).toBe(true);
    expect(rapport.recit).toBe(CHAPITRE_1.fin);
  });

  it('de nouvelles destinations chaque matin, et une sortie possible à nouveau', () => {
    const s0 = { ...genererDestinations(createInitialState()), derniereSortie: 1 };
    const s1 = finirJournee(s0);
    expect(sortieFaiteAujourdhui(s1)).toBe(false);
    expect(s1.destinations[0].id).not.toBe(s0.destinations[0].id);
  });
});

describe('récompenses des sorties', () => {
  const destinations = (jour: number, chapitre = 0) => {
    // On tire jusqu'à obtenir un camp et des ruines le même jour.
    for (let k = 0; k < 50; k++) {
      const s = genererDestinations({ ...createInitialState(), jour, chapitre }, Math.random);
      const camp = s.destinations.find((d) => d.type === 'camp');
      const ruines = s.destinations.find((d) => d.type === 'ruines');
      if (camp && ruines) return { camp, ruines };
    }
    throw new Error('jamais de camp et de ruines le même jour');
  };

  it('les ruines, plus dures et plus longues, rapportent plus d\'or qu\'un camp', () => {
    for (const jour of [3, 15, 37]) {
      const { camp, ruines } = destinations(jour);
      expect(ruines.recompense.or!).toBeGreaterThan(camp.recompense.or! * 1.5);
    }
  });

  it('l\'or, les vestiges et les os des ruines grandissent avec les jours', () => {
    // Au chapitre 2 : le jour 37 est sous son plafond de récompenses (jour 50).
    const tot = destinations(3, 12).ruines.recompense;
    const tard = destinations(37, 12).ruines.recompense;
    expect(tard.or!).toBeGreaterThan(tot.or! * 3);
    expect(tard.vestiges!).toBeGreaterThanOrEqual(5);
    expect(tard.os!).toBeGreaterThan(tot.os!);
  });
});

describe('récompenses plafonnées par le chapitre', () => {
  const orRuines = (jour: number, chapitre: number) => {
    for (let k = 0; k < 50; k++) {
      const d = genererDestinations({ ...createInitialState(), jour, chapitre }, Math.random).destinations.find((x) => x.type === 'ruines');
      if (d) return d.recompense.or!;
    }
    throw new Error('jamais de ruines');
  };

  it('rester au chapitre 1 ne rapporte pas plus après le jour 25', () => {
    expect(orRuines(80, 3)).toBe(orRuines(25, 3));
    expect(orRuines(20, 3)).toBeLessThan(orRuines(25, 3));
  });

  it('avancer dans l\'histoire relève le plafond', () => {
    expect(orRuines(80, 12)).toBeGreaterThan(orRuines(80, 3));
    expect(orRuines(80, 12)).toBe(orRuines(50, 12));
    expect(orRuines(80, NIVEAUX_TOTAL)).toBeGreaterThan(orRuines(50, NIVEAUX_TOTAL));
  });
});
