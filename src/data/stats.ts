// Statistiques des personnages.
// La Volonté et la Compréhension viennent des deux pouvoirs de la Bible :
// la Volonté protège du doute (peur, distractions), la Compréhension nourrit les sorts.

export interface Stats {
  pv: number;
  attaque: number;
  defense: number;
  vitesse: number;
  volonte: number;
  comprehension: number;
}

export const STAT_LABEL: Record<keyof Stats, string> = {
  pv: 'PV',
  attaque: 'Att',
  defense: 'Déf',
  vitesse: 'Vit',
  volonte: 'Vol',
  comprehension: 'Comp',
};

export const STAT_KEYS = Object.keys(STAT_LABEL) as (keyof Stats)[];

export type Role = 'tank' | 'melee' | 'distance' | 'mage' | 'soutien';

export const ROLE_LABEL: Record<Role, string> = {
  tank: 'Tank',
  melee: 'Mêlée',
  distance: 'Distance',
  mage: 'Mage',
  soutien: 'Soutien',
};

/** Stats de base d'un personnage de palier 1, selon son rôle. */
export const ROLE_BASE: Record<Role, Stats> = {
  tank: { pv: 60, attaque: 6, defense: 8, vitesse: 3, volonte: 6, comprehension: 2 },
  melee: { pv: 45, attaque: 10, defense: 4, vitesse: 5, volonte: 5, comprehension: 2 },
  distance: { pv: 35, attaque: 7, defense: 2, vitesse: 5, volonte: 4, comprehension: 3 },
  mage: { pv: 30, attaque: 11, defense: 2, vitesse: 4, volonte: 4, comprehension: 8 },
  soutien: { pv: 35, attaque: 4, defense: 3, vitesse: 5, volonte: 7, comprehension: 6 },
};

/** Multiplicateur de stats par palier de rareté. */
export const TIER_MULT = [0, 1, 1.5, 2.2, 3.2, 4.5] as const;

/**
 * Applique un multiplicateur (palier, niveau). La Vitesse grandit moins vite (racine carrée) :
 * sinon un héros rare agirait beaucoup plus souvent ET plus fort, et la puissance exploserait.
 */
export const scaleStats = (s: Stats, mult: number): Stats => {
  const out = { ...s };
  for (const k of STAT_KEYS) out[k] = Math.round(s[k] * (k === 'vitesse' ? Math.sqrt(mult) : mult));
  return out;
};
