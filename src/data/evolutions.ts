// Arbres d'évolution propres au jeu (ils ne modifient pas la Bible de l'univers).
// Une classe peut mener à plusieurs autres : un farmer peut prendre les armes,
// partir en éclaireur ou se mettre à étudier la magie et devenir apprentice.
// Le palier 5 (Ravager, Archmage, Saint) est réservé à un événement spécial : aucune évolution n'y mène.

export const EVOLUTIONS: Record<string, string[]> = {
  // Palier 1 → 2
  farmer: ['soldier', 'apprentice', 'scout'],
  lumberjack: ['soldier', 'tracker', 'scout'],
  hunter: ['tracker', 'scout', 'soldier'],
  herbGatherer: ['apprentice', 'bard'],
  miner: ['soldier', 'apprentice'],

  // Palier 2 → 3
  soldier: ['guard', 'shieldbearer', 'mercenary', 'brawler', 'duelist'],
  apprentice: ['scholar', 'exorcist', 'alchemist', 'healer', 'mageblade'],
  bard: ['skald', 'healer'], // Bard → Skald vient de la Bible
  scout: ['sharpshooter', 'warden', 'mercenary'],
  tracker: ['sharpshooter', 'warden'],

  // Palier 3 → 4
  guard: ['knight', 'paladin'],
  shieldbearer: ['knight', 'juggernaut'],
  brawler: ['gladiator', 'berserker'],
  mercenary: ['warlord', 'juggernaut', 'assassin'],
  duelist: ['knight', 'spellblade', 'assassin'],
  healer: ['cleric', 'sage'],
  scholar: ['sage', 'elementalist', 'runesmith'],
  exorcist: ['inquisitor', 'cleric', 'paladin'],
  alchemist: ['elementalist', 'runesmith'],
  mageblade: ['spellblade', 'elementalist'],
  sharpshooter: ['ranger', 'marksman'],
  warden: ['ranger', 'beastmaster', 'juggernaut'],
  skald: ['cleric', 'beastmaster'],
};
