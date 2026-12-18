// Classes reprises de la Bible de l'univers (onglet « Classes »).
// Le palier fixe la rareté ; les évolutions relient un palier au suivant.

import { ROLE_BASE, scaleStats, TIER_MULT, type Role, type Stats } from './stats';

export type Tier = 1 | 2 | 3 | 4 | 5;

export type Nation = 'SOH' | 'Alpheim' | 'Empire' | 'ComptesDores' | 'Wasteland' | 'Partout';

export interface ClassDef {
  id: string;
  name: string;
  tier: Tier;
  role: Role;
  nations: Nation[];
  /** Classes de palier supérieur vers lesquelles celle-ci peut évoluer (à compléter à l'étape 7). */
  evolvesTo?: string[];
  /** Ajustement facultatif des stats, si une classe doit sortir de son archétype. */
  statsBonus?: Partial<Stats>;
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
  evolvesTo?: string[],
): ClassDef => ({ id, name, tier, role, nations, evolvesTo });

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
  c('bard', 'Bard', 2, 'soutien', ['Partout'], ['skald']),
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

/** Stats de base d'une classe : archétype du rôle × multiplicateur du palier. */
export const classStats = (k: ClassDef): Stats => {
  const s = scaleStats(ROLE_BASE[k.role], TIER_MULT[k.tier]);
  if (k.statsBonus) for (const [key, v] of Object.entries(k.statsBonus)) s[key as keyof Stats] += v ?? 0;
  return s;
};
