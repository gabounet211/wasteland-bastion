// Classes reprises de la Bible de l'univers (onglet « Classes »).
// Le palier fixe la rareté ; les évolutions relient un palier au suivant.

export type Tier = 1 | 2 | 3 | 4 | 5;

export type Nation = 'SOH' | 'Alpheim' | 'Empire' | 'ComptesDores' | 'Wasteland' | 'Partout';

export interface ClassDef {
  id: string;
  name: string;
  tier: Tier;
  nations: Nation[];
  /** Classes de palier supérieur vers lesquelles celle-ci peut évoluer (à définir). */
  evolvesTo?: string[];
}

export const TIER_LABEL: Record<Tier, string> = {
  1: 'Commun',
  2: 'Peu commun',
  3: 'Rare',
  4: 'Légendaire',
  5: 'Mythique',
};

const c = (id: string, name: string, tier: Tier, nations: Nation[] = ['Partout'], evolvesTo?: string[]): ClassDef => ({
  id,
  name,
  tier,
  nations,
  evolvesTo,
});

export const CLASSES: ClassDef[] = [
  // Palier 1 : communs
  c('farmer', 'Farmer', 1),
  c('lumberjack', 'Lumberjack', 1),
  c('hunter', 'Hunter', 1),
  c('herbGatherer', 'Herb Gatherer', 1),
  c('miner', 'Miner', 1),

  // Palier 2 : peu communs
  c('soldier', 'Soldier', 2, ['Empire', 'SOH']),
  c('apprentice', 'Apprentice', 2, ['Alpheim', 'Empire']),
  c('bard', 'Bard', 2, ['Partout'], ['skald']),
  c('scout', 'Scout', 2),
  c('tracker', 'Tracker', 2),

  // Palier 3 : rares
  c('healer', 'Healer', 3, ['Alpheim', 'SOH']),
  c('guard', 'Guard', 3, ['SOH']),
  c('brawler', 'Brawler', 3, ['Empire']),
  c('scholar', 'Scholar', 3, ['Alpheim']),
  c('mercenary', 'Mercenary', 3, ['ComptesDores', 'Empire']),
  c('shieldbearer', 'Shieldbearer', 3, ['SOH']),
  c('warden', 'Warden', 3, ['Alpheim']),
  c('exorcist', 'Exorcist', 3, ['SOH']),
  c('alchemist', 'Alchemist', 3, ['ComptesDores']),
  c('mageblade', 'Mageblade', 3),
  c('duelist', 'Duelist', 3, ['SOH']),
  c('sharpshooter', 'Sharpshooter', 3, ['Empire', 'ComptesDores']),
  c('skald', 'Skald', 3),

  // Palier 4 : légendaires
  c('berserker', 'Berserker', 4, ['Empire']),
  c('elementalist', 'Elementalist', 4, ['Alpheim']),
  c('cleric', 'Cleric', 4),
  c('knight', 'Knight', 4, ['SOH']),
  c('juggernaut', 'Juggernaut', 4, ['Wasteland', 'ComptesDores']),
  c('sage', 'Sage', 4, ['Alpheim']),
  c('ranger', 'Ranger', 4),
  c('marksman', 'Marksman', 4),
  c('warlord', 'Warlord', 4, ['Empire']),
  c('paladin', 'Paladin', 4, ['SOH']),
  c('gladiator', 'Gladiator', 4, ['Empire']),
  c('inquisitor', 'Inquisitor', 4),
  c('runesmith', 'Runesmith', 4, ['Alpheim']),
  c('spellblade', 'Spellblade', 4, ['Alpheim']),
  c('assassin', 'Assassin', 4, ['Empire']),
  c('beastmaster', 'Beastmaster', 4, ['Wasteland', 'Alpheim']),

  // Palier 5 : évolutions des légendaires
  c('ravager', 'Ravager', 5),
  c('archmage', 'Archmage', 5, ['Alpheim']),
  c('saint', 'Saint', 5),
];

export const classById = (id: string): ClassDef => {
  const found = CLASSES.find((k) => k.id === id);
  if (!found) throw new Error(`Classe inconnue : ${id}`);
  return found;
};
