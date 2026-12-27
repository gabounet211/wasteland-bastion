import { describe, expect, it } from 'vitest';
import { appliquerCombat } from '../src/game/aftermath';
import { creerCombat, type Battle } from '../src/game/battle';
import { finirJournee, productionJournaliere } from '../src/game/economy';
import {
  choisir, choixDuJour, EVENEMENTS, evenementById, JOURS_ENTRE_EVENEMENTS, PREMIER_JOUR, tirerEvenement,
} from '../src/game/evenements';
import { createInitialState, estJourDeVague, murPvMax, type GameState } from '../src/game/state';
import type { Hero } from '../src/game/units';
import { annonceHorde, hordeDeVague, prochainJourDeVague } from '../src/game/vague';

const seeded = (seed: number) => () => ((seed = (seed * 1664525 + 1013904223) % 4294967296) / 4294967296);
const H = (id: number, nom: string, classId: string): Hero => ({ id, nom, classId, niveau: 5, xp: 0 });
const colonie = (plus: Partial<GameState> = {}): GameState => ({
  ...createInitialState(),
  jour: 26,
  ressources: { or: 5000, bois: 500, pierre: 500, nourriture: 500, os: 50, vestiges: 10 },
  heros: [H(11, 'Aldwin', 'knight'), H(12, 'Odile', 'healer'), H(13, 'Brokk', 'duelist')],
  troupes: [{ id: 1, classId: 'farmer', niveau: 1, effectif: 6, effectifMax: 10 }],
  prochainId: 50,
  ...plus,
});
const avec = (id: string, plus: Partial<GameState> = {}): GameState => {
  const s = colonie(plus);
  return { ...s, evenement: { id, ...evenementById(id).cibler?.(s, seeded(3)) } };
};
const prendre = (s: GameState, i: number, rng = seeded(1)): GameState => {
  const r = choisir(s, i, rng);
  if (!r.ok) throw new Error(r.raison);
  return r.state;
};
const CHAPITRE_DE: Record<string, number> = { prisonnier: 3, tombes: 12, marque: 22 };

describe('quand un événement arrive', () => {
  it('jamais un jour de vague, jamais avant le jour 5, et espacés d\'au moins 4 jours', () => {
    for (let g = 1; g <= 20; g++) {
      const rng = seeded(g);
      let s = colonie({ jour: 1 });
      let dernier = 0;
      let n = 0;
      while (s.jour < 100) {
        s = finirJournee({ ...s, ressources: { ...s.ressources, or: 5000, nourriture: 5000 } }, rng);
        if (!s.evenement) continue;
        expect(estJourDeVague(s.jour)).toBe(false);
        expect(s.jour).toBeGreaterThanOrEqual(PREMIER_JOUR);
        if (!evenementById(s.evenement.id).suite) {
          expect(s.jour - dernier).toBeGreaterThanOrEqual(dernier ? JOURS_ENTRE_EVENEMENTS : 0);
          n++;
        }
        dernier = s.jour;
        s = prendre(s, choixDuJour(s).length - 1, rng);
      }
      expect(n).toBeGreaterThan(12);
      expect(n).toBeLessThan(26);
    }
  });

  it('les événements d\'un chapitre ne sortent que pendant ce chapitre', () => {
    for (const [id, chapitre] of Object.entries(CHAPITRE_DE)) {
      const possible = evenementById(id).possible!;
      expect(possible(colonie({ chapitre }))).toBe(true);
      for (const autre of [3, 12, 22, 30].filter((c) => c !== chapitre)) expect(possible(colonie({ chapitre: autre }))).toBe(false);
    }
  });

  it('ne se répète pas aussitôt', () => {
    const s = tirerEvenement(colonie(), seeded(1));
    expect(s.evenement).toBeDefined();
    expect(s.evenementsVus).toEqual([s.evenement!.id]);
    for (let g = 1; g < 60; g++) {
      const t = tirerEvenement({ ...s, evenement: undefined, jour: 31 }, seeded(g));
      expect(t.evenement!.id).not.toBe(s.evenement!.id);
    }
  });
});

describe('règles de tous les événements', () => {
  for (const def of EVENEMENTS) {
    it(`${def.id} : toujours un choix gratuit, jamais d'or donné, aucun héros tué`, () => {
      const s = avec(def.id, { chapitre: CHAPITRE_DE[def.id] ?? 3 });
      const choix = choixDuJour(s);
      expect(choix.some((c) => !c.cout)).toBe(true);
      expect(def.recit(s, s.evenement!)).not.toContain('Un héros');
      choix.forEach((c, i) => {
        for (let g = 1; g <= 10; g++) {
          const apres = prendre(s, i, seeded(g));
          expect(apres.evenement).toBeUndefined();
          expect(apres.ressources.or).toBe(s.ressources.or - (c.cout?.or ?? 0));
          expect(apres.heros).toHaveLength(s.heros.length);
          expect(apres.murPv).toBeGreaterThan(0);
        }
      });
    });
  }

  it('un choix trop cher est refusé', () => {
    const s = avec('fievre');
    expect(choisir({ ...s, ressources: { ...s.ressources, or: 0 } }, 0).ok).toBe(false);
  });
});

describe('leurs effets', () => {
  it('réfugiés : 4 soldats de plus, et parfois un traître', () => {
    const traitre = prendre(avec('refugies'), 0, () => 0);
    expect(traitre.troupes[0].effectif).toBe(10);
    expect(traitre.suites).toHaveLength(1);
    expect(prendre(avec('refugies'), 0, () => 0.9).suites ?? []).toHaveLength(0);
    // La suite arrive à son heure, avant tout autre événement.
    const plusTard = tirerEvenement({ ...traitre, jour: 29 }, seeded(1));
    expect(plusTard.evenement?.id).toBe('traitre');
    expect(plusTard.suites).toHaveLength(0);
  });

  it('le traître ne fait jamais tomber le mur', () => {
    const s = avec('traitre');
    expect(prendre({ ...s, murPv: 5 }, 0).murPv).toBe(5);
    expect(prendre(s, 0).murPv).toBeLessThan(s.murPv);
  });

  it('caravane : l\'escorte s\'absente 2 jours, sinon le comptoir ferme 4 jours', () => {
    const s = avec('caravane');
    const escorte = prendre(s, 0).heros.find((h) => h.id === s.evenement!.heros![0])!;
    expect(escorte.absentJusquAu).toBe(s.jour + 1);
    const ferme = prendre(s, 1);
    expect(productionJournaliere(ferme).or).toBe(0);
    expect(productionJournaliere({ ...ferme, jour: s.jour + 3 }).or).toBe(0);
    expect(productionJournaliere({ ...ferme, jour: s.jour + 4 }).or).toBeGreaterThan(0);
  });

  it('la baisse de Volonté dure un seul combat', () => {
    const s = prendre(avec('refugies'), 1);
    const place = (x: GameState) => creerCombat({ heros: [{ hero: x.heros[0], rang: 'avant' }], troupes: [] }, ['gobelinEclaireur']);
    const b = place(s);
    expect(b.unites[0].volonte).toBeLessThan(place(colonie()).unites[0].volonte);
    const fini: Battle = { ...b, fini: true, vainqueur: 'joueur' };
    const apres = appliquerCombat(s, fini, 'vague', seeded(1)).state;
    expect(apres.heros[0].moral).toBeUndefined();
    expect(apres.heros[1].moral).toBe(-0.25); // resté à la colonie : il n'a pas encore combattu
  });

  it('brèche, horde furieuse et gardien réveillé disparaissent après la vague', () => {
    const base = colonie({ chapitre: 3 });
    const s = { ...base, breche: true, hordeFurieuse: true, gardienReveille: true, murPv: 100 };
    expect(murPvMax(s)).toBeLessThan(murPvMax(base));
    const jour = prochainJourDeVague(s.jour);
    expect(hordeDeVague(s, jour, seeded(2)).ids).toContain('gardienAncien');
    expect(hordeDeVague(s, jour, seeded(2)).force).toBeGreaterThan(hordeDeVague(base, jour, seeded(2)).force);
    const b = creerCombat({ heros: [{ hero: s.heros[0], rang: 'avant' }], troupes: [] }, ['gobelinGuerrier']);
    b.unites.find((u) => u.side === 'ennemi')!.pv = 0;
    const fini: Battle = { ...b, fini: true, vainqueur: 'joueur' };
    const apres = appliquerCombat(s, fini, 'vague', seeded(1)).state;
    expect([apres.breche, apres.hordeFurieuse, apres.gardienReveille]).toEqual([undefined, undefined, undefined]);
    const normal = appliquerCombat({ ...s, hordeFurieuse: undefined }, fini, 'vague', seeded(1)).state;
    expect(apres.ressources.os - s.ressources.os).toBe(2 * (normal.ressources.os - s.ressources.os));
  });

  it('la horde révélée est bien celle qui attaque', () => {
    const s = prendre(avec('prisonnier', { chapitre: 3 }), 0);
    const jour = prochainJourDeVague(s.jour);
    expect(annonceHorde(s)).toContain(`jour ${jour}`);
    expect(hordeDeVague(s, jour, seeded(1))).toEqual(hordeDeVague(s, jour, seeded(99)));
    expect(annonceHorde({ ...s, jour })).toBeNull();
  });

  it('monter la garde aux tombes : la troupe manque la prochaine vague, puis revient', () => {
    const s = prendre(avec('tombes', { chapitre: 12 }), 1);
    expect(s.troupes[0].absentJusquAu).toBe(prochainJourDeVague(s.jour));
  });

  it('un événement en attente survit à la sauvegarde', () => {
    const s = avec('dispute');
    const relu = JSON.parse(JSON.stringify(s)) as GameState;
    expect(choixDuJour(relu).map((c) => c.titre)).toEqual(choixDuJour(s).map((c) => c.titre));
  });
});
