import { describe, expect, it } from 'vitest';
import { chanceHesiter, creerCombat, effectifRestant, resoudre, SEUIL_VOLONTE, tick } from '../src/game/battle';
import { appliquerCombat } from '../src/game/aftermath';
import { genererHorde, MAX_ENNEMIS } from '../src/game/horde';
import { createInitialState } from '../src/game/state';
import type { Hero, Troop } from '../src/game/units';

// Générateur pseudo-aléatoire reproductible
const seeded = (seed: number) => () => {
  seed = (seed * 1664525 + 1013904223) % 4294967296;
  return seed / 4294967296;
};

const knight: Hero = { id: 1, nom: 'Aldwin', classId: 'knight', niveau: 1, xp: 0 };
const farmers = (effectif = 10): Troop => ({ id: 2, classId: 'farmer', niveau: 1, effectif, effectifMax: 10 });

describe('moteur de combat', () => {
  it('un knight légendaire bat un éclaireur gobelin', () => {
    const b = resoudre(creerCombat({ heros: [{ hero: knight, rang: 'avant' }], troupes: [] }, ['gobelinEclaireur']), seeded(1));
    expect(b.fini).toBe(true);
    expect(b.vainqueur).toBe('joueur');
  });

  it('sans unité, le combat est perdu tout de suite', () => {
    const b = creerCombat({ heros: [], troupes: [] }, ['gobelinGuerrier']);
    expect(b.fini).toBe(true);
    expect(b.vainqueur).toBe('ennemi');
  });

  it('une troupe est un bloc : ses PV valent tous ses soldats', () => {
    const b = creerCombat({ heros: [], troupes: [{ troop: farmers(6), rang: 'avant' }] }, ['gobelinGuerrier']);
    const t = b.unites.find((u) => u.kind === 'troupe')!;
    expect(t.pv).toBe(45 * 6);
    expect(effectifRestant(t)).toBe(6);
    t.pv = 46; // un soldat entier + 1 PV d'un autre
    expect(effectifRestant(t)).toBe(2);
  });

  it('les unités avancent l\'une vers l\'autre', () => {
    const b = creerCombat({ heros: [{ hero: knight, rang: 'avant' }], troupes: [] }, ['gobelinGuerrier']);
    const x0 = b.unites[0].x;
    tick(b, seeded(2));
    expect(b.unites[0].x).toBeGreaterThan(x0);
  });

  it('on hésite seulement sous le seuil de Volonté', () => {
    expect(chanceHesiter(SEUIL_VOLONTE)).toBe(0);
    expect(chanceHesiter(10)).toBe(0);
    expect(chanceHesiter(0)).toBeCloseTo(0.6);
  });

  it('la peur du chaman fait baisser la Volonté', () => {
    let b = creerCombat({ heros: [{ hero: knight, rang: 'avant' }], troupes: [] }, ['chamanGobelin']);
    const k = b.unites[0];
    const v0 = k.volonte;
    for (let i = 0; i < 200 && !b.fini; i++) b = tick(b, seeded(3)).battle;
    expect(k.volonte).toBeLessThan(v0);
  });
});

describe('après le combat', () => {
  it('les pertes de la troupe et l\'XP sont appliquées', () => {
    const s0 = { ...createInitialState(), heros: [knight], troupes: [farmers()] };
    const b = resoudre(
      creerCombat({ heros: [{ hero: knight, rang: 'avant' }], troupes: [{ troop: s0.troupes[0], rang: 'avant' }] },
        ['gobelinGuerrier', 'gobelinGuerrier', 'loupWasteland']),
      seeded(4),
    );
    const { state, rapport } = appliquerCombat(s0, b, 'vague');
    expect(rapport.victoire).toBe(true);
    expect(state.troupes[0].effectif).toBeLessThanOrEqual(10);
    expect(state.heros[0].xp + state.heros[0].niveau * 20).toBeGreaterThan(20);
  });

  it('une vague perdue abîme le mur', () => {
    const s0 = createInitialState();
    const b = creerCombat({ heros: [], troupes: [] }, ['gobelinGuerrier']);
    const { state } = appliquerCombat(s0, b, 'vague');
    expect(state.murPv).toBe(s0.murPv - 27);
  });
});

describe('hordes', () => {
  it('grandissent avec les jours, sans dépasser la limite', () => {
    const rng = seeded(5);
    expect(genererHorde(30, rng).length).toBeLessThanOrEqual(MAX_ENNEMIS);
    const petit = genererHorde(3, seeded(6)).length;
    const grand = genererHorde(15, seeded(6)).length;
    expect(grand).toBeGreaterThanOrEqual(petit);
  });
});
