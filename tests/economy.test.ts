import { describe, expect, it } from 'vitest';
import { ameliorer, entretienJournalier, finirJournee } from '../src/game/economy';
import { abandonner, createInitialState, murPvMax } from '../src/game/state';
import {
  genererOffres,
  leverTroupe,
  nombreOffres,
  recruterHeros,
  regarnirTroupe,
} from '../src/game/tavern';
import { classById } from '../src/data/classes';

const rng0 = () => 0; // tire toujours le premier élément / le palier 1
/** Colonie sans la troupe de colons de départ. */
const vide = () => ({ ...createInitialState(), troupes: [] });

describe('bâtiments', () => {
  it('améliorer le mur augmente les PV max et actuels', () => {
    const s = { ...createInitialState(), ressources: { or: 999, bois: 999, pierre: 999, nourriture: 999, os: 0, vestiges: 0 } };
    const r = ameliorer(s, 'mur');
    expect(r.ok).toBe(true);
    if (r.ok) {
      expect(murPvMax(r.state)).toBe(murPvMax(s) + 100);
      expect(r.state.murPv).toBe(s.murPv + 100);
    }
  });
});

describe('taverne', () => {
  it('propose 1 + niveau de taverne recrues, jamais de palier 5', () => {
    const s = genererOffres(createInitialState(), Math.random);
    expect(s.offres).toHaveLength(nombreOffres(s));
    for (let i = 0; i < 200; i++) {
      for (const o of genererOffres(s).offres) expect(classById(o.classId).tier).toBeLessThan(5);
    }
  });

  it('recruter un héros coûte de l\'or et retire l\'offre', () => {
    const s = genererOffres(createInitialState(), rng0);
    const offre = s.offres[0];
    const r = recruterHeros(s, offre.id);
    expect(r.ok).toBe(true);
    if (r.ok) {
      expect(r.state.heros[0].nom).toBe(offre.nom);
      expect(r.state.offres.find((o) => o.id === offre.id)).toBeUndefined();
      expect(r.state.ressources.or).toBeLessThan(s.ressources.or);
    }
  });
});

describe('troupes', () => {
  it('la partie commence avec une troupe de colons', () => {
    expect(createInitialState().troupes[0]).toMatchObject({ classId: 'farmer', effectif: 10 });
  });

  it('refuse une classe non commune et respecte la caserne', () => {
    const s = vide();
    expect(leverTroupe(s, 'knight').ok).toBe(false);
    const r = leverTroupe(s, 'farmer');
    expect(r.ok).toBe(true);
    if (r.ok) expect(leverTroupe(r.state, 'miner').ok).toBe(false); // caserne niv. 1 = 1 troupe
  });

  it('se regarnit avec de l\'or et de la nourriture', () => {
    const r = leverTroupe(vide(), 'farmer');
    if (!r.ok) throw new Error();
    const blessee = { ...r.state, troupes: [{ ...r.state.troupes[0], effectif: 6 }] };
    const r2 = regarnirTroupe(blessee, blessee.troupes[0].id);
    expect(r2.ok).toBe(true);
    if (r2.ok) {
      expect(r2.state.troupes[0].effectif).toBe(10);
      expect(r2.state.ressources.or).toBe(blessee.ressources.or - 16);
      expect(r2.state.ressources.nourriture).toBe(blessee.ressources.nourriture - 8);
    }
  });
});

describe('fin de journée', () => {
  it('paie salaires et rations', () => {
    const r = leverTroupe(vide(), 'farmer');
    if (!r.ok) throw new Error();
    expect(entretienJournalier(r.state)).toEqual({ or: 0, nourriture: 5 });
  });

  it('un héros impayé part, la faim fait déserter des soldats', () => {
    const r = leverTroupe(vide(), 'farmer');
    if (!r.ok) throw new Error();
    const s = {
      ...r.state,
      batiments: { ...r.state.batiments, ferme: 0, scierie: 0, comptoir: 0 },
      ressources: { or: 0, bois: 0, pierre: 0, nourriture: 2, os: 0, vestiges: 0 },
      heros: [{ id: 99, nom: 'Aldwin', classId: 'knight', niveau: 1, xp: 0 }],
    };
    const next = finirJournee(s, rng0);
    expect(next.heros).toHaveLength(0);
    expect(next.troupes[0].effectif).toBe(4); // 3 rations manquantes = 6 déserteurs
    expect(next.ressources.nourriture).toBe(0);
    expect(next.journal).toHaveLength(2);
  });
});

describe('abandon', () => {
  it('abandonner met fin à la partie sans toucher au reste', () => {
    const s = { ...createInitialState(), jour: 8 };
    const fin = abandonner(s);
    expect(fin.perdu).toBe(true);
    expect(fin.abandon).toBe(true);
    expect(fin.jour).toBe(8);
  });
});
