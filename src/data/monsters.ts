// Monstres du Wasteland. Pour l'instant : la tribu gobeline du chapitre 1 de la Bible.

import type { Role, Stats } from './stats';

export interface MonsterDef {
  id: string;
  name: string;
  role: Role;
  stats: Stats;
  /** Volonté retirée à la cible à chaque coup (la peur qu'inspire le monstre). */
  peur: number;
  /** Coût dans le budget d'une horde, et XP donnée aux héros qui la battent. */
  valeur: number;
  /** Un chef ne vient qu'avec une horde majeure. */
  chef?: boolean;
}

export const MONSTERS: MonsterDef[] = [
  {
    id: 'gobelinEclaireur',
    name: 'Éclaireur gobelin',
    role: 'distance',
    stats: { pv: 22, attaque: 6, defense: 1, vitesse: 7, volonte: 3, comprehension: 1 },
    peur: 0,
    valeur: 4,
  },
  {
    id: 'gobelinGuerrier',
    name: 'Guerrier gobelin',
    role: 'melee',
    stats: { pv: 40, attaque: 9, defense: 3, vitesse: 5, volonte: 4, comprehension: 1 },
    peur: 0,
    valeur: 6,
  },
  {
    id: 'loupWasteland',
    name: 'Loup du Wasteland',
    role: 'melee',
    stats: { pv: 30, attaque: 8, defense: 2, vitesse: 9, volonte: 5, comprehension: 0 },
    peur: 1,
    valeur: 6,
  },
  {
    id: 'chamanGobelin',
    name: 'Chaman au feu vert',
    role: 'mage',
    stats: { pv: 35, attaque: 12, defense: 2, vitesse: 4, volonte: 8, comprehension: 10 },
    peur: 2,
    valeur: 14,
  },
  {
    // Le chef de la tribu (Bible, chapitre 1) : un mage au feu vert, pas un guerrier.
    // Il ne vient qu'avec les hordes majeures.
    id: 'chefGobelin',
    name: 'Chef gobelin',
    role: 'mage',
    stats: { pv: 140, attaque: 16, defense: 5, vitesse: 5, volonte: 14, comprehension: 16 },
    peur: 3,
    valeur: 40,
    chef: true,
  },
];

export const monsterById = (id: string): MonsterDef => {
  const m = MONSTERS.find((x) => x.id === id);
  if (!m) throw new Error(`Monstre inconnu : ${id}`);
  return m;
};
