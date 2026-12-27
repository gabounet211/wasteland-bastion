// Les pièces d'équipement : des armes en os de monstres et des armures en vestiges.
// Chaque pièce forte a un défaut. Les pièces uniques sont laissées par les chefs, une fois par partie.

import type { Resources } from './resources';
import type { Role, Stats } from './stats';

export type Emplacement = 'arme' | 'armure';

export interface PieceDef {
  id: string;
  nom: string;
  emplacement: Emplacement;
  /** Rôles qui peuvent la porter (tous si absent). */
  roles?: Role[];
  /** Effet sur les stats, en part de la stat (0,12 = +12 %). Une valeur négative est un défaut. */
  effets: Partial<Record<keyof Stats, number>>;
  /** Part des dégâts infligés rendue en PV. */
  soif?: number;
  /** Niveau de forge requis et coût. Absents pour une pièce unique. */
  niveauForge?: number;
  cout?: Partial<Resources>;
  /** Pièce unique : index du chapitre dont le chef la laisse en mourant dans son repaire. */
  chapitre?: number;
}

const GUERRIERS: Role[] = ['tank', 'melee'];
const ARMES_PHYSIQUES: Role[] = ['tank', 'melee', 'distance'];
const LANCEURS: Role[] = ['mage', 'soutien'];

export const PIECES: PieceDef[] = [
  { id: 'lameOs', nom: 'Lame d\'os', emplacement: 'arme', roles: ARMES_PHYSIQUES, effets: { attaque: 0.12 },
    niveauForge: 1, cout: { os: 20, bois: 20 } },
  { id: 'crocsLoup', nom: 'Crocs de loup', emplacement: 'arme', roles: ARMES_PHYSIQUES, effets: { vitesse: 0.15, pv: -0.1 },
    niveauForge: 1, cout: { os: 30, or: 30 } },
  { id: 'manteauRunique', nom: 'Manteau runique', emplacement: 'armure', effets: { volonte: 0.3 },
    niveauForge: 1, cout: { vestiges: 2, or: 30 } },
  { id: 'hacheLourde', nom: 'Hache lourde', emplacement: 'arme', roles: GUERRIERS, effets: { attaque: 0.25, vitesse: -0.15 },
    niveauForge: 2, cout: { os: 50, bois: 40 } },
  { id: 'batonGrave', nom: 'Bâton gravé', emplacement: 'arme', roles: LANCEURS, effets: { comprehension: 0.25, defense: -0.1 },
    niveauForge: 2, cout: { os: 40, vestiges: 2 } },
  { id: 'reliqueFelee', nom: 'Relique fêlée', emplacement: 'armure', effets: { pv: 0.2, volonte: -0.2 },
    niveauForge: 2, cout: { vestiges: 4, or: 60 } },
  { id: 'cuirasseAncienne', nom: 'Cuirasse ancienne', emplacement: 'armure', effets: { defense: 0.35, pv: 0.2, vitesse: -0.1 },
    niveauForge: 3, cout: { vestiges: 6, pierre: 60, or: 60 } },

  // Pièces uniques (noms provisoires, à confirmer par Gabriel)
  { id: 'batonFeuVert', nom: 'Bâton au feu vert', emplacement: 'arme', roles: LANCEURS, effets: { comprehension: 0.3, volonte: -0.1 }, chapitre: 0 },
  { id: 'couronneFossoyeur', nom: 'Couronne du Fossoyeur', emplacement: 'armure', effets: { pv: 0.2, volonte: 0.2, vitesse: -0.1 }, chapitre: 1 },
  { id: 'sceauVoronth', nom: 'Sceau de cire noire', emplacement: 'arme', roles: ARMES_PHYSIQUES, effets: { attaque: 0.15, pv: -0.1 }, soif: 0.2, chapitre: 2 },
];

export const pieceById = (id: string): PieceDef => {
  const p = PIECES.find((x) => x.id === id);
  if (!p) throw new Error(`Pièce inconnue : ${id}`);
  return p;
};
