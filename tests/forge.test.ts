import { describe, expect, it } from 'vitest';
import { NIVEAUX_PAR_CHAPITRE } from '../src/data/chapitres';
import { PIECES, pieceById } from '../src/data/equipement';
import { appliquerCombat } from '../src/game/aftermath';
import { creerCombat, type Battle } from '../src/game/battle';
import { blocageForge, confier, equiper, forger, pieceEn, piecesDe, porteurDe, ranger, recevoirUnique, soifDe, USURE, type Equipement } from '../src/game/forge';
import { completer } from '../src/game/save';
import type { Destination } from '../src/game/sorties';
import { createInitialState, type GameState } from '../src/game/state';
import { congedierHeros, type Resultat } from '../src/game/tavern';
import { heroStats, type Hero } from '../src/game/units';

const H = (id: number, nom: string, classId: string): Hero => ({ id, nom, classId, niveau: 5, xp: 0 });
const base = createInitialState();
const colonie = (plus: Partial<GameState> = {}): GameState => ({
  ...base,
  jour: 26,
  ressources: { or: 500, bois: 500, pierre: 500, nourriture: 500, os: 200, vestiges: 20 },
  batiments: { ...base.batiments, forge: 3 },
  heros: [H(1, 'Aldwin', 'knight'), H(2, 'Odile', 'healer'), H(3, 'Brokk', 'duelist')],
  prochainId: 50,
  ...plus,
});
const ok = (r: Resultat): GameState => {
  if (!r.ok) throw new Error(r.raison);
  return r.state;
};
const E = (id: number, type: string, porteur?: number, etat = 1): Equipement => ({ id, type, etat, porteur });

describe('forger', () => {
  it('paie le coût et ajoute la pièce à la réserve, une seule fois par jour', () => {
    const s = ok(forger(colonie(), 'lameOs'));
    expect(s.ressources.os).toBe(180);
    expect(s.equipements).toHaveLength(1);
    expect(porteurDe(s, s.equipements[0])).toBeUndefined();
    expect(forger(s, 'lameOs').ok).toBe(false);
    expect(forger({ ...s, jour: 27 }, 'lameOs').ok).toBe(true);
  });

  it('demande le bon niveau de forge et assez de ressources', () => {
    const s = colonie({ batiments: { ...base.batiments, forge: 1 } });
    expect(blocageForge(s, 'lameOs')).toBeNull();
    expect(blocageForge(s, 'cuirasseAncienne')).toContain('niveau 3');
    expect(blocageForge(colonie({ ressources: { ...s.ressources, os: 0 } }), 'lameOs')).toBe('Ressources insuffisantes');
  });

  it('ne fabrique pas les pièces uniques', () => {
    for (const p of PIECES.filter((x) => x.chapitre !== undefined)) expect(forger(colonie(), p.id).ok).toBe(false);
  });
});

describe('confier une pièce', () => {
  it('le premier porteur la reçoit neuve, le suivant la reçoit abîmée', () => {
    const s1 = ok(confier(colonie({ equipements: [E(10, 'lameOs')] }), 10, 1));
    expect(pieceEn(s1, 1, 'arme')).toMatchObject({ id: 10, etat: 1 });
    const s2 = ok(confier(s1, 10, 3));
    expect(piecesDe(s2, 1)).toHaveLength(0);
    expect(pieceEn(s2, 3, 'arme')!.etat).toBe(USURE);
  });

  it('la ranger ne l\'abîme pas pour son porteur, mais ne permet pas de contourner l\'usure', () => {
    const s = ok(ranger(colonie({ equipements: [E(10, 'lameOs', 1)] }), 10));
    expect(piecesDe(s, 1)).toHaveLength(0);
    expect(ok(confier(s, 10, 1)).equipements[0].etat).toBe(1);
    expect(ok(confier(s, 10, 3)).equipements[0].etat).toBe(USURE);
  });

  it('remplace la pièce du même emplacement et garde l\'autre', () => {
    const s = ok(confier(colonie({ equipements: [E(10, 'lameOs', 1), E(11, 'reliqueFelee', 1), E(12, 'hacheLourde')] }), 12, 1));
    expect(piecesDe(s, 1).map((e) => e.id)).toEqual([11, 12]);
  });

  it('respecte le rôle et l\'absence', () => {
    const s = colonie({ equipements: [E(10, 'hacheLourde'), E(11, 'lameOs', 1)] });
    expect(confier(s, 10, 2).ok).toBe(false);
    const parti = { ...s, heros: s.heros.map((h) => (h.id === 1 ? { ...h, absentJusquAu: 27 } : h)) };
    expect(confier(parti, 10, 1).ok).toBe(false);
    expect(confier(parti, 11, 3).ok).toBe(false);
    expect(ranger(parti, 11).ok).toBe(false);
  });

  it('un héros renvoyé laisse sa pièce en réserve', () => {
    const s = congedierHeros(colonie({ equipements: [E(10, 'lameOs', 1)] }), 1);
    expect(s.equipements).toHaveLength(1);
    expect(porteurDe(s, s.equipements[0])).toBeUndefined();
  });
});

describe('effets', () => {
  it('l\'usure réduit l\'avantage, jamais le défaut', () => {
    const st = { pv: 1000, attaque: 100, defense: 100, vitesse: 100, volonte: 100, comprehension: 100 };
    expect(equiper(st, [E(1, 'hacheLourde')])).toMatchObject({ attaque: 125, vitesse: 85 });
    expect(equiper(st, [E(1, 'hacheLourde', 1, 0.75)])).toMatchObject({ attaque: 118.8, vitesse: 85 });
  });

  it('le combat utilise les pièces, soif comprise', () => {
    const h = H(1, 'Aldwin', 'knight');
    const place = (pieces: Equipement[]) => creerCombat({ heros: [{ hero: h, rang: 'avant', pieces }], troupes: [] }, ['gobelinGuerrier']).unites[0];
    expect(place([E(1, 'reliqueFelee', 1)]).pvMax).toBeGreaterThan(place([]).pvMax);
    expect(place([]).soif).toBeUndefined();
    expect(place([E(1, 'sceauVoronth', 1)]).soif).toBeCloseTo(0.2);
    expect(soifDe([E(1, 'sceauVoronth', 1, 0.75)])).toBeCloseTo(0.15);
    expect(equiper(heroStats(h), [])).toEqual(heroStats(h));
  });
});

describe('à la mort du porteur', () => {
  const issue = (vainqueur: 'joueur' | 'ennemi'): GameState => {
    const s = colonie({ equipements: [E(10, 'lameOs', 1), E(11, 'lameOs', 3), E(12, 'reliqueFelee')] });
    const b = creerCombat({ heros: [{ hero: s.heros[0], rang: 'avant' }], troupes: [] }, ['gobelinGuerrier']);
    b.unites[0].pv = 0;
    const fini: Battle = { ...b, fini: true, vainqueur };
    return appliquerCombat(s, fini, 'vague', () => 0).state; // tirage 0 : le héros tombé meurt
  };
  it('récupérée après une victoire', () => {
    const s = issue('joueur');
    expect(s.heros.some((h) => h.id === 1)).toBe(false);
    expect(s.equipements.map((e) => e.id)).toEqual([10, 11, 12]);
    expect(ok(confier(s, 10, 3)).equipements[0].etat).toBe(USURE);
  });
  it('perdue après une défaite, sans toucher aux autres', () => {
    const s = issue('ennemi');
    expect(s.heros.some((h) => h.id === 1)).toBe(false);
    expect(s.equipements.map((e) => e.id)).toEqual([11, 12]);
  });
});

describe('pièces uniques', () => {
  it('une ancienne sauvegarde reçoit celles des chefs déjà vaincus, une seule fois', () => {
    const { equipements: _e, uniquesRecues: _u, ...ancienne } = colonie({ chapitre: 13 });
    const s = completer(ancienne);
    expect(s.equipements.map((e) => e.type)).toEqual(['batonFeuVert']);
    expect(completer(s).equipements).toHaveLength(1);
    expect(completer({ ...ancienne, chapitre: 3 }).equipements).toEqual([]);
  });

  it('gagner le dernier niveau d\'un chapitre donne la pièce du chef', () => {
    const s = colonie({ chapitre: NIVEAUX_PAR_CHAPITRE - 1 });
    const b = creerCombat({ heros: [{ hero: s.heros[0], rang: 'avant' }], troupes: [] }, ['gobelinGuerrier']);
    const destination = { type: 'histoire', nom: 'x', jours: 1, recompense: {} } as unknown as Destination;
    const r = appliquerCombat(s, { ...b, fini: true, vainqueur: 'joueur' }, 'sortie', () => 0.5, destination);
    expect(r.state.uniquesRecues).toEqual(['batonFeuVert']);
  });

  it('chaque chef laisse la sienne une seule fois', () => {
    for (const c of [0, 1, 2]) {
      const r = recevoirUnique(colonie(), c);
      expect(pieceById(r.state.equipements[0].type).chapitre).toBe(c);
      expect(recevoirUnique(r.state, c).nom).toBeUndefined();
      expect(recevoirUnique(r.state, c).state.equipements).toHaveLength(1);
    }
  });
});
