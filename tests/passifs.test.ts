import { describe, expect, it } from 'vitest';
import { PASSIFS, passifById } from '../src/data/passifs';
import { appliquerCombat } from '../src/game/aftermath';
import { creerCombat, resoudre, tick, type Battle, type BattleEvent } from '../src/game/battle';
import { evoluer } from '../src/game/evolution';
import { choisirPassif, compter, emplacements, ouvrirChoix, passifsProposables } from '../src/game/passifs';
import { createInitialState } from '../src/game/state';
import type { Hero } from '../src/game/units';

const seeded = (seed: number) => () => ((seed = (seed * 1664525 + 1013904223) % 4294967296) / 4294967296);
const farmer: Hero = { id: 1, nom: 'Thalion', classId: 'farmer', niveau: 1, xp: 0 };
const knight: Hero = { id: 2, nom: 'Aldwin', classId: 'knight', niveau: 1, xp: 0 };

/** Victoire d'avance contre un éclaireur, pour tester l'après-combat. */
const victoire = (heros: Hero[], horde = ['gobelinEclaireur']): Battle => {
  const b = creerCombat({ heros: heros.map((hero) => ({ hero, rang: 'avant' as const })), troupes: [] }, horde);
  for (const u of b.unites) if (u.side === 'ennemi') u.pv = 0;
  return { ...b, fini: true, vainqueur: 'joueur' };
};

const jouer = (b: Battle, n = 2000, rng = seeded(1)) => {
  const events: BattleEvent[] = [];
  for (let i = 0; i < n && !b.fini; i++) {
    const r = tick(b, rng);
    b = r.battle;
    events.push(...r.events);
  }
  return { b, events };
};

describe('déblocage des passifs', () => {
  it('un héros commence sans passif ; son premier combat ouvre un choix de 3', () => {
    const s0 = { ...createInitialState(), heros: [farmer] };
    expect(farmer.passifs ?? []).toHaveLength(0);
    const { state, rapport } = appliquerCombat(s0, victoire([farmer]), 'sortie', seeded(2));
    expect(state.heros[0].choixPassif).toHaveLength(3);
    expect(rapport.lignes.some((l) => l.includes('passif'))).toBe(true);
  });

  it('les choix viennent de son rôle et des passifs communs, sans exploit non accompli', () => {
    for (const p of passifsProposables(farmer)) {
      expect(['commun', 'melee']).toContain(p.role);
      expect(p.exploit).toBeUndefined();
    }
  });

  it('un exploit accompli ajoute son passif au tirage', () => {
    const chasseur = compter(farmer, { gobelinsAbattus: 15 });
    expect(passifsProposables(chasseur).map((p) => p.id)).toContain('chasseurGobelins');
    expect(passifsProposables(farmer).map((p) => p.id)).not.toContain('chasseurGobelins');
  });

  it('le choix est définitif et respecte les emplacements de la rareté', () => {
    const h = ouvrirChoix(farmer, seeded(3));
    const s0 = { ...createInitialState(), heros: [h] };
    const r = choisirPassif(s0, h.id, h.choixPassif![0]);
    expect(r.ok).toBe(true);
    if (!r.ok) return;
    const apres = r.state.heros[0];
    expect(apres.passifs).toEqual([h.choixPassif![0]]);
    expect(emplacements(apres)).toBe(1);
    // Commun = 1 emplacement : même au niveau 3, plus rien à choisir
    expect(ouvrirChoix({ ...apres, niveau: 3 }).choixPassif).toBeUndefined();
    expect(choisirPassif(r.state, h.id, 'veteran').ok).toBe(false);
  });

  it('un légendaire a 4 emplacements, ouverts aux niveaux 1, 3, 5, 7', () => {
    let h: Hero = ouvrirChoix({ ...knight, niveau: 7 }, seeded(10));
    for (let i = 0; i < 4; i++) {
      // Chaque choix ouvre aussitôt le suivant, tant qu'il reste un niveau impair et un emplacement.
      expect(h.choixPassif).toHaveLength(3);
      const r = choisirPassif({ ...createInitialState(), heros: [h] }, h.id, h.choixPassif![0], seeded(20 + i));
      if (!r.ok) throw new Error(r.raison);
      h = r.state.heros[0];
    }
    expect(h.passifs).toHaveLength(4);
    expect(ouvrirChoix(h).choixPassif).toBeUndefined();
  });

  it('après une évolution, il garde ses passifs et en débloque un de plus', () => {
    const avec = { ...farmer, niveau: 3, passifs: ['veteran'], jalons: ['farmer:1'] };
    const s0 = {
      ...createInitialState(),
      heros: [avec],
      batiments: { ...createInitialState().batiments, sanctuaire: 1 },
      ressources: { or: 999, bois: 999, pierre: 999, nourriture: 999, os: 99, vestiges: 99 },
    };
    const r = evoluer(s0, avec.id, 'soldier');
    if (!r.ok) throw new Error(r.raison);
    const soldier = r.state.heros[0];
    expect(soldier.passifs).toEqual(['veteran']);
    expect(emplacements(soldier)).toBe(2);
    expect(ouvrirChoix(soldier).choixPassif).toHaveLength(3);
  });

  it('tous les passifs sont décrits et leurs exploits ont un seuil', () => {
    expect(PASSIFS).toHaveLength(29);
    for (const p of PASSIFS) {
      expect(p.effet.length).toBeGreaterThan(5);
      if (p.exploit) expect(p.exploit.seuil).toBeGreaterThan(0);
    }
    expect(passifById('rempart').role).toBe('tank');
  });
});

describe('effets en combat', () => {
  const avec = (h: Hero, ...passifs: string[]): Hero => ({ ...h, passifs });

  it('Vétéran donne +15 % de PV, Rapide +2 Vitesse, Sang-froid +4 Volonté', () => {
    const b = creerCombat({ heros: [{ hero: avec(knight, 'veteran', 'rapide', 'sangFroid'), rang: 'avant' }, { hero: knight, rang: 'avant' }], troupes: [] }, ['gobelinEclaireur']);
    const [p, n] = b.unites;
    expect(p.pvMax).toBe(Math.round(n.pvMax * 1.15));
    expect(p.stats.vitesse).toBe(n.stats.vitesse + 2);
    expect(p.volonte).toBe(n.volonte + 4);
  });

  it('Chant de guerre donne +3 Volonté à tous les alliés', () => {
    const b = creerCombat({ heros: [{ hero: avec(farmer, 'chantDeGuerre'), rang: 'arriere' }, { hero: knight, rang: 'avant' }], troupes: [] }, ['gobelinEclaireur']);
    expect(b.unites[1].volonte).toBe(b.unites[1].stats.volonte + 3);
  });

  it('Sans peur : la peur du chaman ne retire plus de Volonté', () => {
    const b = creerCombat({ heros: [{ hero: avec(knight, 'sansPeur'), rang: 'avant' }], troupes: [] }, ['chamanGobelin']);
    const v0 = b.unites[0].volonte;
    jouer(b, 300);
    expect(b.unites[0].volonte).toBe(v0);
  });

  it('Inébranlable sauve une fois de la mort', () => {
    const b = creerCombat({ heros: [{ hero: avec(knight, 'inebranlable'), rang: 'avant' }], troupes: [] }, ['chefGobelin']);
    b.unites[0].pv = 1;
    const { events } = jouer(b, 400);
    expect(events.some((e) => e.type === 'passif' && e.nom.startsWith('Inébranlable'))).toBe(true);
  });

  it('Riposte renvoie des coups de mêlée', () => {
    const b = creerCombat({ heros: [{ hero: avec({ ...knight, classId: 'berserker' }, 'riposte'), rang: 'avant' }], troupes: [] }, ['gobelinGuerrier']);
    const { events } = jouer(b, 300);
    const g = b.unites[1].uid;
    // le guerrier reçoit des coups « de la part » du berserker aussitôt après l'avoir frappé
    expect(events.some((e, i) => e.type === 'attaque' && e.de === g && events[i + 1]?.type === 'attaque' && (events[i + 1] as { de: number }).de === 1)).toBe(true);
  });

  it('Provocation attire les monstres sur le tank', () => {
    const tank = avec({ ...knight, id: 3 }, 'provocation');
    // Côte à côte : sans Provocation, le guerrier frapperait le premier venu (le farmer).
    const b = creerCombat({ heros: [{ hero: { ...farmer, niveau: 5 }, rang: 'avant' }, { hero: tank, rang: 'avant' }], troupes: [] }, ['gobelinGuerrier']);
    const { events } = jouer(b, 300);
    const coups = events.filter((e) => e.type === 'attaque' && e.de === 3);
    expect(coups.length).toBeGreaterThan(0);
    expect(coups.every((e) => e.type === 'attaque' && e.vers === 2)).toBe(true);
  });

  it('un héros qui achève un ennemi est compté pour ses exploits', () => {
    const b = resoudre(creerCombat({ heros: [{ hero: knight, rang: 'avant' }], troupes: [] }, ['gobelinEclaireur', 'gobelinEclaireur']), seeded(4));
    expect(b.unites[0].abattus).toBe(2);
    const { state } = appliquerCombat({ ...createInitialState(), heros: [knight] }, b, 'vague', seeded(5));
    expect(state.heros[0].exploits?.abattusTotal).toBe(2);
    expect(state.heros[0].exploits?.gobelinsAbattus).toBe(2);
  });
});
