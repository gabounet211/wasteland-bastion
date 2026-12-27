import { describe, expect, it } from 'vitest';
import { CHAPITRES, NIVEAUX_TOTAL } from '../src/data/chapitres';
import { CHAPITRE_3 } from '../src/data/chapitre3';
import { MONSTERS, monsterById } from '../src/data/monsters';
import { appliquerCombat } from '../src/game/aftermath';
import { creerCombat, tick, type Battle, type BattleEvent, type Rempart } from '../src/game/battle';
import { genererHorde, MAX_ENNEMIS, RESTES_DE_LEGION } from '../src/game/horde';
import { factionDesHordes, genererDestinations, histoireTerminee, maitreSceauMort } from '../src/game/sorties';
import { createInitialState } from '../src/game/state';
import type { Hero } from '../src/game/units';

const seeded = (seed: number) => () => ((seed = (seed * 1664525 + 1013904223) % 4294967296) / 4294967296);
const knight: Hero = { id: 1, nom: 'Aldwin', classId: 'knight', niveau: 20, xp: 0 };
const healer: Hero = { id: 2, nom: 'Odile', classId: 'healer', niveau: 10, xp: 0 };
const mur: Rempart = { murPv: 5000, murPvMax: 5000, murNiveau: 1, tour: 0, huile: 0, volonteBonus: 0 };

const jouer = (b: Battle, n: number, rng = seeded(1)) => {
  const events: BattleEvent[] = [];
  for (let i = 0; i < n && !b.fini; i++) {
    const r = tick(b, rng);
    b = r.battle;
    events.push(...r.events);
  }
  return { b, events };
};
const maitre = (b: Battle) => b.unites.find((u) => u.refId === 'maitreSceau')!;

describe('le Maître du sceau', () => {
  it('n\'est pas un mort-vivant, ni aucun membre de sa cour', () => {
    for (const m of MONSTERS.filter((x) => x.faction === 'cour')) expect(m.mortVivant).toBeFalsy();
  });

  it('Soif : ses coups lui rendent des PV, sans dépasser son maximum', () => {
    const b = creerCombat({ heros: [{ hero: knight, rang: 'avant' }], troupes: [] }, ['maitreSceau']);
    const m = maitre(b);
    m.pv = Math.round(m.pvMax / 2);
    const { events } = jouer(b, 80);
    expect(events.some((e) => e.type === 'soin' && e.de === m.uid && e.vers === m.uid)).toBe(true);
    expect(m.pv).toBeLessThanOrEqual(m.pvMax);
  });

  it('Soif : le mur n\'a pas de sang', () => {
    const b = creerCombat({ heros: [], troupes: [] }, ['maitreSceau'], mur);
    maitre(b).pv = 100;
    const { events } = jouer(b, 200);
    expect(events.some((e) => e.type === 'attaque')).toBe(true);
    expect(maitre(b).pv).toBe(100);
  });

  it('Forme de brume : il passe la ligne avant et frappe d\'abord la ligne arrière', () => {
    const b = creerCombat({ heros: [{ hero: knight, rang: 'avant' }, { hero: healer, rang: 'arriere' }], troupes: [] }, ['maitreSceau']);
    const m = maitre(b);
    const { events } = jouer(b, 150);
    const premier = events.find((e) => e.type === 'attaque' && e.de === m.uid);
    expect(premier && 'vers' in premier && premier.vers).toBe(b.unites.find((u) => u.refId === healer.id)!.uid);
  });

  it('Marque de sang : la victime reçoit moitié moins de soins, puis la marque s\'efface', () => {
    const soinSur = (marque: number) => {
      const b = creerCombat({ heros: [{ hero: knight, rang: 'arriere' }, { hero: healer, rang: 'arriere' }], troupes: [] }, ['gobelinEclaireur']);
      const k = b.unites.find((u) => u.refId === knight.id)!;
      k.pv = 1;
      k.marqueRestante = marque;
      for (let i = 0; i < 200; i++) {
        const soin = tick(b, seeded(1)).events.find((e) => e.type === 'soin');
        if (soin && soin.type === 'soin') return soin.montant;
      }
      return 0;
    };
    const plein = soinSur(0);
    expect(plein).toBeGreaterThan(0);
    expect(Math.abs(soinSur(1000) - plein / 2)).toBeLessThanOrEqual(1);
    expect(soinSur(1)).toBe(plein);
  });

  it('pose sa marque en frappant', () => {
    const b = creerCombat({ heros: [{ hero: knight, rang: 'avant' }], troupes: [] }, ['maitreSceau']);
    expect(jouer(b, 80).events.some((e) => e.type === 'marque')).toBe(true);
  });

  it('se replie quand il tombe au mur, mais pas dans son domaine', () => {
    const s = { ...createInitialState(), heros: [knight], chapitre: 29 };
    const b = creerCombat({ heros: [{ hero: knight, rang: 'avant' }], troupes: [] }, ['maitreSceau']);
    maitre(b).pv = 0;
    const fini: Battle = { ...b, fini: true, vainqueur: 'joueur' };
    const repli = monsterById('maitreSceau').repli!;
    expect(appliquerCombat(s, fini, 'vague', seeded(1)).rapport.lignes).toContain(repli);
    const dest = genererDestinations(s, seeded(1)).destinations.find((d) => d.type === 'histoire')!;
    const { state, rapport } = appliquerCombat(s, fini, 'sortie', seeded(1), dest);
    expect(rapport.lignes).not.toContain(repli);
    expect(rapport.recit).toBe(CHAPITRE_3.fin);
    expect(maitreSceauMort(state)).toBe(true);
    expect(histoireTerminee(state)).toBe(true);
  });
});

describe('la cour et le chapitre 3', () => {
  it('une partie qui avait fini le chapitre 2 voit s\'ouvrir le chapitre 3', () => {
    const s = genererDestinations({ ...createInitialState(), jour: 96, chapitre: 20 }, seeded(1));
    expect(factionDesHordes(s)).toBe('cour');
    expect(s.destinations[0].chapitre).toContain('Chapitre 3');
    expect(NIVEAUX_TOTAL).toBe(30);
  });

  it('dix niveaux valides, le Maître seulement au dernier', () => {
    expect(CHAPITRES[2].niveaux).toHaveLength(10);
    CHAPITRES[2].niveaux.forEach((n, i) => {
      expect(n.horde.length).toBeLessThanOrEqual(MAX_ENNEMIS);
      n.horde.forEach(monsterById);
      expect(n.horde.includes('maitreSceau')).toBe(i === 9);
    });
  });

  it('ses niveaux se renforcent avec les jours ; ceux des chapitres 1 et 2 ne changent pas', () => {
    const force = (jour: number, chapitre: number) => genererDestinations({ ...createInitialState(), jour, chapitre }, seeded(1)).destinations[0].force;
    expect(force(100, 20)!).toBeGreaterThan(force(60, 20)!);
    expect(force(100, 5)).toBeUndefined();
    expect(force(100, 15)).toBeUndefined();
  });

  it('le Maître mène les hordes majeures, avec sa cour et les restes de la légion', () => {
    for (let k = 1; k <= 30; k++) {
      const h = genererHorde(100, seeded(k), true, undefined, 'cour');
      expect(h.filter((id) => id === 'maitreSceau')).toHaveLength(1);
      expect(h[0]).toBe('maitreSceau');
      for (const id of h) expect(monsterById(id).faction === 'cour' || RESTES_DE_LEGION.includes(id)).toBe(true);
      expect(genererHorde(100, seeded(k), false, undefined, 'cour')).not.toContain('maitreSceau');
    }
  });
});
