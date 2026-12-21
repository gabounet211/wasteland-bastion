import { describe, expect, it } from 'vitest';
import { CHAPITRE_2 } from '../src/data/chapitre2';
import { MONSTERS } from '../src/data/monsters';
import { appliquerCombat } from '../src/game/aftermath';
import { chanceHesiter, creerCombat, resoudre, tick, type Battle } from '../src/game/battle';
import { genererHorde } from '../src/game/horde';
import { factionDesHordes, genererDestinations } from '../src/game/sorties';
import { createInitialState } from '../src/game/state';
import type { Hero } from '../src/game/units';

const seeded = (seed: number) => () => ((seed = (seed * 1664525 + 1013904223) % 4294967296) / 4294967296);
const knight: Hero = { id: 1, nom: 'Aldwin', classId: 'knight', niveau: 6, xp: 0 };
const exorcist: Hero = { id: 2, nom: 'Odile', classId: 'exorcist', niveau: 1, xp: 0 };
const scholar: Hero = { id: 3, nom: 'Sabine', classId: 'scholar', niveau: 1, xp: 0 };

const jouer = (b: Battle, n: number, rng = seeded(1)) => {
  const events = [];
  for (let i = 0; i < n && !b.fini; i++) {
    const r = tick(b, rng);
    b = r.battle;
    events.push(...r.events);
  }
  return { b, events };
};

describe('la légion du Fossoyeur', () => {
  it('les morts-vivants n\'ont aucun doute', () => {
    for (const m of MONSTERS.filter((x) => x.mortVivant)) expect(chanceHesiter(m.stats.volonte)).toBe(0);
  });

  it('un exorcist frappe un mort-vivant plus fort qu\'un scholar de même palier', () => {
    const moyenne = (hero: Hero) => {
      let total = 0;
      let n = 0;
      for (let k = 0; k < 40; k++) {
        const { events } = jouer(creerCombat({ heros: [{ hero, rang: 'avant' }], troupes: [] }, ['zombie']), 300, seeded(k + 1));
        for (const e of events) if (e.type === 'attaque' && e.de === 1) { total += e.degats; n++; }
      }
      return total / n;
    };
    expect(moyenne(exorcist)).toBeGreaterThan(moyenne(scholar) * 1.3);
  });

  it('la liche relève les morts de sa légion', () => {
    const veteran = { ...knight, niveau: 20 };
    const b = creerCombat({ heros: [{ hero: veteran, rang: 'avant' }], troupes: [] }, ['liche', 'squelette', 'squelette']);
    const { events } = jouer(b, 1500);
    expect(events.some((e) => e.type === 'releve')).toBe(true);
    const liche = b.unites.find((u) => u.refId === 'liche')!;
    expect(liche.releve).toBeLessThan(6);
  });

  it('tant que le phylactère existe, la liche ne tombe pas sous 1 PV', () => {
    const b = creerCombat({ heros: [{ hero: knight, rang: 'avant' }], troupes: [] }, ['liche', 'phylactere']);
    const liche = b.unites.find((u) => u.refId === 'liche')!;
    const phyl = b.unites.find((u) => u.phylactere)!;
    liche.pv = 2;
    jouer(b, 200);
    if (phyl.pv > 0) expect(liche.pv).toBeGreaterThanOrEqual(1);
    // Le phylactère brisé, la liche redevient mortelle.
    phyl.pv = 0;
    liche.pv = 1;
    const k = b.unites[0];
    k.pv = k.pvMax; // le knight a pu tomber face à une liche immortelle
    b.fini = false;
    b.vainqueur = undefined;
    const fin = resoudre(b, seeded(3));
    expect(liche.pv).toBeLessThanOrEqual(0);
    expect(fin.vainqueur).toBe('joueur');
  });

  it('le phylactère ne bouge pas et n\'attaque pas', () => {
    const b = creerCombat({ heros: [{ hero: knight, rang: 'avant' }], troupes: [] }, ['phylactere']);
    const x0 = b.unites[1].x;
    const { events } = jouer(b, 100);
    expect(b.unites[1].x).toBe(x0);
    expect(events.some((e) => e.type === 'attaque' && e.de === b.unites[1].uid)).toBe(false);
  });

  it('en vague, la liche abattue se replie au lieu de mourir pour de bon', () => {
    const s0 = { ...createInitialState(), heros: [knight] };
    const b = creerCombat({ heros: [{ hero: knight, rang: 'avant' }], troupes: [] }, ['liche']);
    b.unites[1].pv = 0;
    const { rapport } = appliquerCombat(s0, { ...b, fini: true, vainqueur: 'joueur' }, 'vague');
    expect(rapport.lignes.some((l) => l.includes('Fossoyeur'))).toBe(true);
  });
});

describe('hordes et chapitres', () => {
  it('les gobelins attaquent pendant le chapitre 1, la légion pendant le chapitre 2', () => {
    expect(factionDesHordes({ ...createInitialState(), chapitre: 3 })).toBe('gobelins');
    expect(factionDesHordes({ ...createInitialState(), chapitre: 12 })).toBe('legion');
  });

  it('une horde de la légion ne contient que des morts-vivants, menés par la liche si elle est majeure', () => {
    const h = genererHorde(25, seeded(4), true, undefined, 'legion');
    expect(h[0]).toBe('liche');
    for (const id of h) expect(MONSTERS.find((m) => m.id === id)!.faction).toBe('legion');
    expect(genererHorde(25, seeded(5), false, undefined, 'legion')).not.toContain('phylactere');
  });

  it('le dernier niveau du chapitre 2 oppose la liche et son phylactère', () => {
    const s = genererDestinations({ ...createInitialState(), chapitre: 19 }, () => 0);
    expect(s.destinations[0].horde).toEqual(expect.arrayContaining(['liche', 'phylactere']));
    expect(CHAPITRE_2.niveaux).toHaveLength(10);
  });
});

describe('Le Fossoyeur menace la ligne arrière', () => {
  it('tire de plus loin que des hunters et frappe tout un groupe', () => {
    const liche = MONSTERS.find((m) => m.id === 'liche')!;
    expect(liche.portee).toBeGreaterThan(35); // portée d'un arc
    let b = creerCombat({
      heros: [],
      troupes: [
        { troop: { id: 1, classId: 'hunter', niveau: 4, effectif: 10, effectifMax: 10 }, rang: 'arriere' },
        { troop: { id: 2, classId: 'hunter', niveau: 4, effectif: 10, effectifMax: 10 }, rang: 'arriere' },
      ],
    }, ['liche']);
    const uidLiche = b.unites.find((u) => u.refId === 'liche')!.uid;
    const touches = new Set<number>();
    for (let i = 0; i < 200 && !b.fini; i++) {
      const r = tick(b, seeded(3));
      b = r.battle;
      for (const e of r.events) if (e.type === 'attaque' && e.de === uidLiche) touches.add(e.vers);
    }
    expect(touches.size).toBe(2); // ses sorts touchent les deux troupes groupées
  });
});

describe('Loups squelettes et squelettes archers', () => {
  it('le loup squelette contourne la ligne avant pour mordre la ligne arrière', () => {
    let b = creerCombat({
      heros: [{ hero: { ...knight, id: 10 }, rang: 'avant' }, { hero: { ...scholar, id: 11, classId: 'healer' }, rang: 'arriere' }],
      troupes: [],
    }, ['loupSquelette']);
    const loup = b.unites.find((u) => u.refId === 'loupSquelette')!.uid;
    const soigneur = b.unites.find((u) => u.nom === 'Sabine')!.uid;
    const cibles: number[] = [];
    for (let i = 0; i < 300 && !b.fini; i++) {
      const r = tick(b, seeded(5));
      b = r.battle;
      for (const e of r.events) if (e.type === 'attaque' && e.de === loup) cibles.push(e.vers);
    }
    expect(cibles.length).toBeGreaterThan(0);
    expect(cibles[0]).toBe(soigneur);
  });

  it('apparaissent dans les hordes de la légion', () => {
    const vus = new Set<string>();
    for (let k = 0; k < 50; k++) for (const id of genererHorde(40, seeded(k + 1), false, undefined, 'legion')) vus.add(id);
    expect(vus.has('squeletteArcher')).toBe(true);
    expect(vus.has('loupSquelette')).toBe(true);
  });
});
