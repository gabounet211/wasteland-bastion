import { describe, expect, it } from 'vitest';
import { bonusNiveau } from '../src/game/units';
import { genererHordeDetail, renfortTardif } from '../src/game/horde';
import { MONSTERS } from '../src/data/monsters';

const seeded = (seed: number) => () => ((seed = (seed * 1664525 + 1013904223) % 4294967296) / 4294967296);
const valeurMoyenne = (jour: number) => {
  let total = 0;
  let n = 0;
  for (let k = 0; k < 40; k++) for (const id of genererHordeDetail(jour, seeded(k + 1), false, undefined, 'legion').ids) {
    total += MONSTERS.find((m) => m.id === id)!.valeur;
    n++;
  }
  return total / n;
};

describe('Progression de fin de partie', () => {
  it('+10 % par niveau jusqu\'au niveau 10, puis +3 %', () => {
    expect(bonusNiveau(1)).toBeCloseTo(1);
    expect(bonusNiveau(10)).toBeCloseTo(1.9);
    expect(bonusNiveau(20)).toBeCloseTo(2.2);
  });

  it('les hordes choisissent des monstres plus forts avec les jours', () => {
    expect(valeurMoyenne(80)).toBeGreaterThan(valeurMoyenne(30) + 5);
  });

  it('après le jour 40, le renfort tardif grandit chaque jour, moins pour une horde majeure', () => {
    expect(renfortTardif(40)).toBe(1);
    expect(renfortTardif(90)).toBeGreaterThan(2.5);
    const normale = genererHordeDetail(90, seeded(2), false, undefined, 'legion').force;
    const majeure = genererHordeDetail(90, seeded(2), true, undefined, 'legion').force;
    expect(normale).toBeGreaterThan(2.5);
    expect(majeure).toBeLessThan(normale);
  });

  it('le début de partie ne change pas', () => {
    expect(genererHordeDetail(9, seeded(1)).force).toBe(1);
  });
});
