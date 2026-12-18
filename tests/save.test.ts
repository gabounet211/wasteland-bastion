import { beforeEach, describe, expect, it } from 'vitest';
import { charger, completer, effacerSauvegarde, sauvegarder } from '../src/game/save';
import { createInitialState } from '../src/game/state';

// localStorage minimal pour les tests
const memoire = new Map<string, string>();
globalThis.localStorage = {
  getItem: (k: string) => memoire.get(k) ?? null,
  setItem: (k: string, v: string) => void memoire.set(k, v),
  removeItem: (k: string) => void memoire.delete(k),
  clear: () => memoire.clear(),
  key: () => null,
  length: 0,
} as Storage;

describe('sauvegarde', () => {
  beforeEach(() => memoire.clear());

  it('sauvegarde puis recharge la partie', () => {
    const s = { ...createInitialState(), jour: 7, chapitre: 3 };
    sauvegarder(s);
    expect(charger()).toEqual(s);
  });

  it('rien à charger après une nouvelle partie', () => {
    sauvegarder(createInitialState());
    effacerSauvegarde();
    expect(charger()).toBeNull();
  });

  it('une vieille sauvegarde reçoit les nouveaux bâtiments et ressources', () => {
    const vieille = createInitialState() as any;
    delete vieille.batiments.sanctuaire;
    delete vieille.ressources.vestiges;
    delete vieille.chapitre;
    const s = completer(vieille);
    expect(s.batiments.sanctuaire).toBe(0);
    expect(s.ressources.vestiges).toBe(0);
    expect(s.chapitre).toBe(0);
  });

  it('une sauvegarde illisible est ignorée', () => {
    memoire.set('wasteland-bastion:partie', '{pas du json');
    expect(charger()).toBeNull();
  });
});
