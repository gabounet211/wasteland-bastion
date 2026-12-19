import { describe, expect, it } from 'vitest';
import { CLASSES, classById } from '../src/data/classes';
import { EVOLUTIONS } from '../src/data/evolutions';
import { blocageEvolution, evoluer, palierMaxSanctuaire } from '../src/game/evolution';
import { createInitialState } from '../src/game/state';
import type { Hero } from '../src/game/units';

const riche = { or: 9999, bois: 9999, pierre: 9999, nourriture: 9999, os: 99, vestiges: 99 };
const farmer: Hero = { id: 7, nom: 'Thalion', classId: 'farmer', niveau: 3, xp: 0 };

describe('arbres d\'évolution', () => {
  it('chaque évolution mène au palier suivant, jamais au palier 5', () => {
    for (const [de, vers] of Object.entries(EVOLUTIONS)) {
      for (const v of vers) {
        expect(classById(v).tier).toBe(classById(de).tier + 1);
        expect(classById(v).tier).toBeLessThan(5);
      }
    }
  });

  it('toute classe des paliers 1 à 3 a au moins une évolution', () => {
    for (const k of CLASSES.filter((c) => c.tier <= 3)) expect(EVOLUTIONS[k.id]?.length ?? 0).toBeGreaterThan(0);
  });

  it('un farmer peut étudier la magie et devenir apprentice, et un bard devenir skald', () => {
    expect(EVOLUTIONS.farmer).toContain('apprentice');
    expect(EVOLUTIONS.bard).toContain('skald');
  });
});

describe('ascension', () => {
  const base = () => ({ ...createInitialState(), ressources: riche, heros: [farmer] });

  it('il faut le sanctuaire', () => {
    expect(blocageEvolution(base(), farmer)).toBe('Construire le Sanctuaire');
  });

  it('il faut le niveau requis', () => {
    const s = { ...base(), batiments: { ...base().batiments, sanctuaire: 1 } };
    expect(blocageEvolution(s, { ...farmer, niveau: 2 })).toBe('Niveau 3 requis');
  });

  it('le sanctuaire limite le palier atteignable', () => {
    const soldier: Hero = { ...farmer, classId: 'soldier', niveau: 9 };
    const s = { ...base(), heros: [soldier], batiments: { ...base().batiments, sanctuaire: 1 } };
    expect(palierMaxSanctuaire(s)).toBe(2);
    expect(blocageEvolution(s, soldier)).toBe('Sanctuaire niv. 2 requis');
  });

  it('le héros change de classe, repart au niveau 1 et paie (os pour les guerriers)', () => {
    const s = { ...base(), batiments: { ...base().batiments, sanctuaire: 1 } };
    const r = evoluer(s, farmer.id, 'soldier');
    expect(r.ok).toBe(true);
    if (r.ok) {
      expect(r.state.heros[0]).toMatchObject({ classId: 'soldier', niveau: 1, xp: 0 });
      expect(r.state.ressources.or).toBe(riche.or - 40);
      expect(r.state.ressources.os).toBe(riche.os - 2);
    }
    expect(evoluer(s, farmer.id, 'knight').ok).toBe(false);
  });

  it('les légendaires sont au sommet : le palier 5 est réservé', () => {
    const knight: Hero = { ...farmer, classId: 'knight', niveau: 20 };
    const s = { ...base(), heros: [knight], batiments: { ...base().batiments, sanctuaire: 3 } };
    expect(blocageEvolution(s, knight)).toBe('Sommet de son art');
  });
});

describe('stats propres aux classes', () => {
  it('deux classes du même rôle et du même palier ont des stats différentes', async () => {
    const { classById, classStats } = await import('../src/data/classes');
    const knight = classStats(classById('knight'));
    const juggernaut = classStats(classById('juggernaut'));
    expect(juggernaut.pv).toBeGreaterThan(knight.pv);
    expect(knight.defense).toBeGreaterThan(juggernaut.defense);
  });

  it('chaque classe a ses forces et faiblesses', async () => {
    const { CLASSES } = await import('../src/data/classes');
    for (const k of CLASSES) expect(Object.keys(k.mods ?? {}).length).toBeGreaterThan(0);
  });
});
