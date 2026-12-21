import { describe, expect, it } from 'vitest';
import { chanceHesiter, creerCombat, effectifRestant, resoudre, SEUIL_VOLONTE, tick } from '../src/game/battle';
import { appliquerCombat } from '../src/game/aftermath';
import { genererHorde, MAX_ENNEMIS } from '../src/game/horde';
import { createInitialState, estJourDeVague, estJourMajeur } from '../src/game/state';
import type { Rempart } from '../src/game/battle';
import type { Hero, Troop } from '../src/game/units';

// Générateur pseudo-aléatoire reproductible
const seeded = (seed: number) => () => {
  seed = (seed * 1664525 + 1013904223) % 4294967296;
  return seed / 4294967296;
};

const rempart = (pv: number): Rempart => ({ murPv: pv, murPvMax: Math.max(pv, 100), murNiveau: 1, tour: 0, huile: 0, volonteBonus: 0 });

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
    expect(t.pv).toBe(t.pvSoldat! * 6);
    expect(effectifRestant(t)).toBe(6);
    t.pv = t.pvSoldat! + 1; // un soldat entier + 1 PV d'un autre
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

  it('sans défenseur, les monstres frappent le mur', () => {
    const s0 = createInitialState();
    const b = resoudre(creerCombat({ heros: [], troupes: [] }, ['gobelinGuerrier'], rempart(s0.murPv)), seeded(7));
    const { state, rapport } = appliquerCombat(s0, b, 'vague', seeded(7));
    expect(state.murPv).toBeLessThan(s0.murPv);
    expect(rapport.murTombe).toBe(state.murPv === 0);
  });

  it('un mur à 0 PV met fin à la partie', () => {
    const s0 = { ...createInitialState(), murPv: 5 };
    const b = resoudre(creerCombat({ heros: [], troupes: [] }, ['gobelinGuerrier', 'gobelinGuerrier'], rempart(5)), seeded(8));
    expect(b.vainqueur).toBe('ennemi');
    const { state, rapport } = appliquerCombat(s0, b, 'vague');
    expect(rapport.murTombe).toBe(true);
    expect(state.perdu).toBe(true);
  });

  it('un héros tombé meurt (30 %) ou reste blessé 2 à 4 jours', () => {
    const s0 = { ...createInitialState(), heros: [knight] };
    const b = creerCombat({ heros: [{ hero: knight, rang: 'avant' }], troupes: [] }, ['gobelinGuerrier']);
    b.unites[0].pv = 0;
    const mort = appliquerCombat(s0, b, 'sortie', () => 0.1);
    expect(mort.state.heros).toHaveLength(0);
    const blesse = appliquerCombat(s0, b, 'sortie', () => 0.9);
    expect(blesse.state.heros).toHaveLength(1);
    expect(blesse.state.heros[0].blesseJusquAu).toBe(s0.jour + 4);
  });

  it('les monstres abattus laissent des os', () => {
    const s0 = { ...createInitialState(), heros: [knight] };
    const b = resoudre(creerCombat({ heros: [{ hero: knight, rang: 'avant' }], troupes: [] }, ['gobelinGuerrier']), seeded(9));
    expect(appliquerCombat(s0, b, 'sortie').state.ressources.os).toBe(1);
  });
});

describe('défenses du mur', () => {
  it('la tour d\'archers abat un éclaireur seule, sans être ciblée', () => {
    const b = resoudre(creerCombat({ heros: [], troupes: [] }, ['gobelinEclaireur'], { ...rempart(100), tour: 3 }), seeded(10));
    expect(b.vainqueur).toBe('joueur');
    expect(b.unites.find((u) => u.kind === 'defense')!.pv).toBe(1);
  });

  it('l\'huile bouillante frappe tous les monstres collés au mur', () => {
    let b = creerCombat({ heros: [], troupes: [] }, ['gobelinGuerrier', 'gobelinGuerrier'], { ...rempart(500), huile: 2 });
    const touches = new Set<number>();
    for (let i = 0; i < 400 && !b.fini; i++) {
      const r = tick(b, seeded(11 + i));
      b = r.battle;
      const huile = b.unites.find((u) => u.zone)!;
      for (const e of r.events) if (e.type === 'attaque' && e.de === huile.uid) touches.add(e.vers);
    }
    expect(touches.size).toBe(2);
  });

  it('les glyphes ajoutent de la Volonté aux défenseurs', () => {
    const b = creerCombat({ heros: [{ hero: knight, rang: 'avant' }], troupes: [] }, ['gobelinGuerrier'], { ...rempart(100), volonteBonus: 6 });
    const k = b.unites.find((u) => u.kind === 'heros')!;
    expect(k.volonte).toBe(k.stats.volonte + 6);
  });
});

describe('hordes', () => {
  it('une horde majeure est menée par le chef gobelin', () => {
    expect(genererHorde(10, seeded(12), true)[0]).toBe('chefGobelin');
    for (let i = 0; i < 50; i++) expect(genererHorde(30, seeded(i))).not.toContain('chefGobelin');
  });

  it('horde tous les 3 jours, horde majeure tous les 10', () => {
    expect([1, 2, 3, 6, 9, 10, 20].map(estJourDeVague)).toEqual([false, false, true, true, true, true, true]);
    expect(estJourMajeur(10)).toBe(true);
    expect(estJourMajeur(9)).toBe(false);
  });

  it('grandissent avec les jours, sans dépasser la limite', () => {
    const rng = seeded(5);
    expect(genererHorde(30, rng).length).toBeLessThanOrEqual(MAX_ENNEMIS);
    const petit = genererHorde(3, seeded(6)).length;
    const grand = genererHorde(15, seeded(6)).length;
    expect(grand).toBeGreaterThanOrEqual(petit);
  });
});

describe('hordes aguerries', () => {
  it('sous le plafond de monstres, aucune horde n\'est aguerrie', async () => {
    const { genererHordeDetail } = await import('../src/game/horde');
    expect(genererHordeDetail(3, seeded(1)).force).toBe(1);
  });

  it('au plafond, la taille en trop renforce les monstres, de plus en plus avec les jours', async () => {
    const { genererHordeDetail, MAX_ENNEMIS } = await import('../src/game/horde');
    const j40 = genererHordeDetail(40, seeded(2));
    const j100 = genererHordeDetail(100, seeded(2));
    expect(j40.ids).toHaveLength(MAX_ENNEMIS);
    expect(j40.force).toBeGreaterThan(1.2);
    expect(j100.force).toBeGreaterThan(j40.force);
  });

  it('le renfort s\'applique aux PV et à l\'Attaque des monstres', () => {
    const normal = creerCombat({ heros: [], troupes: [] }, ['gobelinGuerrier']).unites[0];
    const aguerri = creerCombat({ heros: [], troupes: [] }, ['gobelinGuerrier'], undefined, 2).unites[0];
    expect(aguerri.pvMax).toBeCloseTo(normal.pvMax * 2, -1);
    expect(aguerri.stats.attaque).toBeCloseTo(normal.stats.attaque * 2, -1);
    expect(aguerri.stats.defense).toBe(normal.stats.defense);
  });
});
