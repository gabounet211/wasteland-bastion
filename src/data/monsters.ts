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
  /** N'apparaît jamais dans une horde tirée au hasard (monstres de l'histoire). */
  horsHorde?: boolean;
  /** Volonté rendue aux alliés quand il soutient (tambour). */
  inspiration?: number;
  /** Ses coups touchent aussi tous les ennemis à cette distance de sa cible (le feu vert du chef). */
  rayon?: number;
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
    stats: { pv: 260, attaque: 18, defense: 6, vitesse: 5, volonte: 16, comprehension: 18 },
    peur: 3,
    valeur: 40,
    rayon: 6,
    chef: true,
    horsHorde: true,
  },
  {
    // Le tambour qui donne l'alerte au camp gobelin (Bible, chapitre 1).
    id: 'tambourGobelin',
    name: 'Tambour gobelin',
    role: 'soutien',
    stats: { pv: 32, attaque: 3, defense: 2, vitesse: 4, volonte: 9, comprehension: 6 },
    peur: 0,
    valeur: 8,
    horsHorde: true,
    inspiration: 3,
  },
];

export const monsterById = (id: string): MonsterDef => {
  const m = MONSTERS.find((x) => x.id === id);
  if (!m) throw new Error(`Monstre inconnu : ${id}`);
  return m;
};
