// Classes reprises de la Bible de l'univers (onglet « Classes »).
// Le palier fixe la rareté. Les arbres d'évolution du jeu sont dans evolutions.ts.

import { ROLE_BASE, scaleStats, TIER_MULT, type Role, type Stats } from './stats';

export type Tier = 1 | 2 | 3 | 4 | 5;

export type Nation = 'SOH' | 'Alpheim' | 'Empire' | 'ComptesDores' | 'Wasteland' | 'Partout';

export interface ClassDef {
  id: string;
  name: string;
  tier: Tier;
  role: Role;
  nations: Nation[];
  /**
   * Forces et faiblesses de la classe, en proportion des stats de son rôle
   * (0.25 = +25 %, -0.3 = −30 %). Certaines classes sont plus fortes que d'autres de leur palier.
   */
  mods?: Partial<Record<keyof Stats, number>>;
}

export const TIER_LABEL: Record<Tier, string> = {
  1: 'Commun',
  2: 'Peu commun',
  3: 'Rare',
  4: 'Légendaire',
  5: 'Mythique',
};

export const TIER_COLOR: Record<Tier, string> = {
  1: '#c9bfae',
  2: '#7fc27a',
  3: '#6aa6e0',
  4: '#c58be6',
  5: '#f0b84a',
};

const c = (
  id: string,
  name: string,
  tier: Tier,
  role: Role,
  nations: Nation[] = ['Partout'],
): ClassDef => ({ id, name, tier, role, nations, mods: MODS[id] });

/** Forces et faiblesses de chaque classe (voir ClassDef.mods). En gras dans la liste validée : Paladin, Warlord, Spellblade, Ranger. */
const MODS: Record<string, ClassDef['mods']> = {
  farmer: { pv: 0.1, volonte: 0.1, attaque: -0.1 },
  lumberjack: { attaque: 0.2, pv: 0.1, vitesse: -0.15 },
  hunter: { vitesse: 0.15, attaque: 0.05, pv: -0.1 },
  herbGatherer: { comprehension: 0.2, pv: -0.1 },
  miner: { pv: 0.15, defense: 0.1, vitesse: -0.2 },
  soldier: { defense: 0.15, pv: 0.05, comprehension: -0.3 },
  apprentice: { comprehension: 0.1, volonte: -0.2 },
  bard: { volonte: 0.3, attaque: -0.2 },
  scout: { vitesse: 0.3, pv: -0.15 },
  tracker: { attaque: 0.15, vitesse: 0.1, defense: -0.15 },
  healer: { comprehension: 0.25, defense: -0.15 },
  guard: { defense: 0.15, volonte: 0.1, attaque: -0.15 },
  brawler: { pv: 0.2, attaque: 0.1, defense: -0.2 },
  scholar: { comprehension: 0.3, pv: -0.1, volonte: -0.1 },
  mercenary: { attaque: 0.1, vitesse: 0.1, volonte: -0.2 },
  shieldbearer: { defense: 0.3, pv: 0.1, vitesse: -0.15 },
  warden: { volonte: 0.25, pv: 0.1, vitesse: -0.1 },
  exorcist: { volonte: 0.25, comprehension: -0.1 },
  alchemist: { attaque: 0.2, volonte: -0.15 },
  mageblade: { comprehension: 0.3, attaque: 0.05, pv: -0.15 },
  duelist: { vitesse: 0.3, attaque: 0.1, pv: -0.15 },
  sharpshooter: { attaque: 0.25, vitesse: -0.1 },
  skald: { volonte: 0.4, pv: 0.1, comprehension: -0.1 },
  berserker: { attaque: 0.25, volonte: 0.4, defense: -0.3 },
  elementalist: { comprehension: 0.25, attaque: 0.1, pv: -0.15 },
  cleric: { volonte: 0.3, vitesse: -0.1 },
  knight: { defense: 0.2, volonte: 0.2, vitesse: -0.15 },
  juggernaut: { pv: 0.35, vitesse: -0.25 },
  sage: { comprehension: 0.35, vitesse: -0.15 },
  ranger: { attaque: 0.1, vitesse: 0.1, pv: 0.1 },
  marksman: { attaque: 0.35, vitesse: -0.2 },
  warlord: { volonte: 0.35, attaque: 0.15, pv: 0.1, vitesse: -0.1 },
  paladin: { volonte: 0.3, defense: 0.15, pv: 0.1, vitesse: -0.1 },
  gladiator: { pv: 0.15, volonte: 0.1, attaque: -0.1 },
  inquisitor: { volonte: 0.35, attaque: 0.1, defense: -0.15 },
  runesmith: { defense: 0.25, comprehension: 0.2, vitesse: -0.2 },
  spellblade: { comprehension: 0.3, attaque: 0.15, vitesse: 0.1, pv: -0.1 },
  assassin: { attaque: 0.3, vitesse: 0.25, pv: -0.3 },
  beastmaster: { volonte: 0.4, comprehension: -0.2 },
  ravager: { attaque: 0.4, volonte: 0.6, defense: -0.3 },
  archmage: { comprehension: 0.5, volonte: 0.3, pv: -0.1 },
  saint: { volonte: 0.5, comprehension: 0.3 },
};

export const CLASSES: ClassDef[] = [
  // Palier 1 : communs (ce sont aussi les classes des troupes)
  c('farmer', 'Farmer', 1, 'melee'),
  c('lumberjack', 'Lumberjack', 1, 'melee'),
  c('hunter', 'Hunter', 1, 'distance'),
  c('herbGatherer', 'Herb Gatherer', 1, 'soutien'),
  c('miner', 'Miner', 1, 'tank'),

  // Palier 2 : peu communs
  c('soldier', 'Soldier', 2, 'melee', ['Empire', 'SOH']),
  c('apprentice', 'Apprentice', 2, 'mage', ['Alpheim', 'Empire']),
  c('bard', 'Bard', 2, 'soutien'),
  c('scout', 'Scout', 2, 'distance'),
  c('tracker', 'Tracker', 2, 'distance'),

  // Palier 3 : rares
  c('healer', 'Healer', 3, 'soutien', ['Alpheim', 'SOH']),
  c('guard', 'Guard', 3, 'tank', ['SOH']),
  c('brawler', 'Brawler', 3, 'melee', ['Empire']),
  c('scholar', 'Scholar', 3, 'mage', ['Alpheim']),
  c('mercenary', 'Mercenary', 3, 'melee', ['ComptesDores', 'Empire']),
  c('shieldbearer', 'Shieldbearer', 3, 'tank', ['SOH']),
  c('warden', 'Warden', 3, 'tank', ['Alpheim']),
  c('exorcist', 'Exorcist', 3, 'mage', ['SOH']),
  c('alchemist', 'Alchemist', 3, 'mage', ['ComptesDores']),
  c('mageblade', 'Mageblade', 3, 'melee'),
  c('duelist', 'Duelist', 3, 'melee', ['SOH']),
  c('sharpshooter', 'Sharpshooter', 3, 'distance', ['Empire', 'ComptesDores']),
  c('skald', 'Skald', 3, 'soutien'),

  // Palier 4 : légendaires
  c('berserker', 'Berserker', 4, 'melee', ['Empire']),
  c('elementalist', 'Elementalist', 4, 'mage', ['Alpheim']),
  c('cleric', 'Cleric', 4, 'soutien'),
  c('knight', 'Knight', 4, 'tank', ['SOH']),
  c('juggernaut', 'Juggernaut', 4, 'tank', ['Wasteland', 'ComptesDores']),
  c('sage', 'Sage', 4, 'mage', ['Alpheim']),
  c('ranger', 'Ranger', 4, 'distance'),
  c('marksman', 'Marksman', 4, 'distance'),
  c('warlord', 'Warlord', 4, 'melee', ['Empire']),
  c('paladin', 'Paladin', 4, 'tank', ['SOH']),
  c('gladiator', 'Gladiator', 4, 'melee', ['Empire']),
  c('inquisitor', 'Inquisitor', 4, 'melee'),
  c('runesmith', 'Runesmith', 4, 'tank', ['Alpheim']),
  c('spellblade', 'Spellblade', 4, 'melee', ['Alpheim']),
  c('assassin', 'Assassin', 4, 'melee', ['Empire']),
  c('beastmaster', 'Beastmaster', 4, 'soutien', ['Wasteland', 'Alpheim']),

  // Palier 5 : évolutions des légendaires (jamais proposées à la taverne)
  c('ravager', 'Ravager', 5, 'melee'),
  c('archmage', 'Archmage', 5, 'mage', ['Alpheim']),
  c('saint', 'Saint', 5, 'soutien'),
];

export const classById = (id: string): ClassDef => {
  const found = CLASSES.find((k) => k.id === id);
  if (!found) throw new Error(`Classe inconnue : ${id}`);
  return found;
};

export const classesOfTier = (tier: Tier): ClassDef[] => CLASSES.filter((k) => k.tier === tier);

/** Stats de base d'une classe : archétype du rôle × multiplicateur du palier, puis forces et faiblesses de la classe. */
export const classStats = (k: ClassDef): Stats => {
  const s = scaleStats(ROLE_BASE[k.role], TIER_MULT[k.tier]);
  for (const [key, v] of Object.entries(k.mods ?? {})) {
    const stat = key as keyof Stats;
    s[stat] = Math.max(0, Math.round(s[stat] * (1 + (v ?? 0))));
  }
  return s;
};
