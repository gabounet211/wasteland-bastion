// Monstres du Wasteland : la tribu gobeline (chapitre 1 de la Bible)
// la légion du Fossoyeur, une liche au service des vampires (chapitre 2, propre au jeu),
// et la cour du Maître du sceau, le vampire qu'il servait (chapitre 3, propre au jeu).

import type { Role, Stats } from './stats';

export type Faction = 'gobelins' | 'legion' | 'cour';

export interface MonsterDef {
  id: string;
  faction: Faction;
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
  /** Mort-vivant : aucun doute (n'hésite jamais, insensible à la peur), vulnérable aux exorcists. */
  mortVivant?: boolean;
  /** Nombre de morts qu'il peut relever pendant un combat (la liche). */
  releve?: number;
  /** Objet immobile qui n'attaque pas (le phylactère). Tant qu'il existe, la liche ne peut pas mourir. */
  phylactere?: boolean;
  /** Ce que fait le chef quand il tombe lors d'une vague (il ne meurt que dans son repaire). */
  repli?: string;
  /** Portée propre, si elle diffère de celle de son rôle. */
  portee?: number;
  /** Contourne la ligne avant pour aller chercher la ligne arrière (tireurs, mages, soigneurs). */
  plonge?: boolean;
  /** Soif : part des dégâts infligés aux vivants qu'il récupère en PV. */
  soif?: number;
  /** Forme de brume : il plonge vers la ligne arrière, et se déplace deux fois plus vite. */
  brume?: boolean;
  /** Marque de sang : pendant ce nombre de ticks, sa victime reçoit moitié moins de soins. */
  marque?: number;
}

export const MONSTERS: MonsterDef[] = [
  {
    id: 'gobelinEclaireur',
    faction: 'gobelins',
    name: 'Éclaireur gobelin',
    role: 'distance',
    stats: { pv: 22, attaque: 6, defense: 1, vitesse: 7, volonte: 3, comprehension: 1 },
    peur: 0,
    valeur: 4,
  },
  {
    id: 'gobelinGuerrier',
    faction: 'gobelins',
    name: 'Guerrier gobelin',
    role: 'melee',
    stats: { pv: 40, attaque: 9, defense: 3, vitesse: 5, volonte: 4, comprehension: 1 },
    peur: 0,
    valeur: 6,
  },
  {
    id: 'loupWasteland',
    faction: 'gobelins',
    name: 'Loup du Wasteland',
    role: 'melee',
    stats: { pv: 30, attaque: 8, defense: 2, vitesse: 9, volonte: 5, comprehension: 0 },
    peur: 1,
    valeur: 6,
  },
  {
    id: 'chamanGobelin',
    faction: 'gobelins',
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
    faction: 'gobelins',
    name: 'Chef gobelin',
    role: 'mage',
    stats: { pv: 260, attaque: 18, defense: 6, vitesse: 5, volonte: 16, comprehension: 18 },
    peur: 3,
    valeur: 40,
    rayon: 6,
    // « Capable de voir à travers le feu et la fumée » : il frappe de plus loin que les archers.
    portee: 38,
    chef: true,
    horsHorde: true,
    repli: 'Le chef gobelin, blessé, se replie vers son camp au fond des bois.',
  },
  {
    // Le tambour qui donne l'alerte au camp gobelin (Bible, chapitre 1).
    id: 'tambourGobelin',
    faction: 'gobelins',
    name: 'Tambour gobelin',
    role: 'soutien',
    stats: { pv: 32, attaque: 3, defense: 2, vitesse: 4, volonte: 9, comprehension: 6 },
    peur: 0,
    valeur: 8,
    horsHorde: true,
    inspiration: 3,
  },

  // --- La légion du Fossoyeur ---
  // Les morts n'ont pas de doute (Bible) : leur Volonté est absolue.
  {
    id: 'squelette',
    faction: 'legion',
    name: 'Squelette',
    role: 'melee',
    stats: { pv: 80, attaque: 18, defense: 6, vitesse: 5, volonte: 99, comprehension: 0 },
    peur: 0,
    valeur: 11,
    mortVivant: true,
  },
  {
    id: 'squeletteArcher',
    faction: 'legion',
    name: 'Squelette archer',
    role: 'distance',
    stats: { pv: 70, attaque: 20, defense: 4, vitesse: 6, volonte: 99, comprehension: 0 },
    peur: 0,
    valeur: 14,
    mortVivant: true,
  },
  {
    // Une bête relevée qui chasse les plus faibles, derrière la ligne.
    id: 'loupSquelette',
    faction: 'legion',
    name: 'Loup squelette',
    role: 'melee',
    stats: { pv: 90, attaque: 22, defense: 4, vitesse: 11, volonte: 99, comprehension: 0 },
    peur: 1,
    valeur: 16,
    mortVivant: true,
    plonge: true,
  },
  {
    id: 'zombie',
    faction: 'legion',
    name: 'Zombie',
    role: 'tank',
    stats: { pv: 190, attaque: 17, defense: 5, vitesse: 2, volonte: 99, comprehension: 0 },
    peur: 1,
    valeur: 15,
    mortVivant: true,
  },
  {
    id: 'goule',
    faction: 'legion',
    name: 'Goule',
    role: 'melee',
    stats: { pv: 120, attaque: 26, defense: 6, vitesse: 9, volonte: 99, comprehension: 0 },
    peur: 2,
    valeur: 21,
    mortVivant: true,
  },
  {
    // Un guerrier des peuples qui vivaient au sud avant la catastrophe.
    id: 'gardienAncien',
    faction: 'legion',
    name: 'Gardien d\'avant la catastrophe',
    role: 'tank',
    stats: { pv: 320, attaque: 28, defense: 15, vitesse: 3, volonte: 99, comprehension: 0 },
    peur: 1,
    valeur: 36,
    mortVivant: true,
  },
  {
    // La liche. Elle sert un groupe de vampires et lève leurs armées.
    id: 'liche',
    faction: 'legion',
    name: 'Le Fossoyeur',
    role: 'mage',
    stats: { pv: 650, attaque: 20, defense: 9, vitesse: 5, volonte: 99, comprehension: 30 },
    peur: 3,
    valeur: 80,
    mortVivant: true,
    releve: 6,
    // Ses sorts portent plus loin qu'un arc et frappent un groupe : la ligne arrière n'est pas à l'abri.
    portee: 38,
    rayon: 4,
    chef: true,
    horsHorde: true,
    repli: 'Le Fossoyeur s\'effondre en poussière… qui se reforme au loin. Son phylactère le garde en vie.',
  },
  {
    id: 'phylactere',
    faction: 'legion',
    name: 'Phylactère',
    role: 'tank',
    stats: { pv: 450, attaque: 0, defense: 14, vitesse: 0, volonte: 99, comprehension: 0 },
    peur: 0,
    valeur: 35,
    mortVivant: true,
    phylactere: true,
    horsHorde: true,
  },

  // --- La cour du Maître du sceau ---
  // Des vivants, pas des morts : les exorcists n'ont aucun avantage contre eux.
  {
    // Un humain dont le Maître a pris la volonté.
    id: 'serviteurAsservi',
    faction: 'cour',
    name: 'Serviteur asservi',
    role: 'melee',
    stats: { pv: 115, attaque: 19, defense: 8, vitesse: 5, volonte: 20, comprehension: 0 },
    peur: 0,
    valeur: 18,
  },
  {
    id: 'chauveSouris',
    faction: 'cour',
    name: 'Chauve-souris géante',
    role: 'melee',
    stats: { pv: 68, attaque: 17, defense: 3, vitesse: 12, volonte: 12, comprehension: 0 },
    peur: 1,
    valeur: 17,
    plonge: true,
    soif: 0.3,
  },
  {
    // Le vampire au sceau de cire noire. Une race vivante (Bible) : ce n'est pas un mort-vivant.
    id: 'maitreSceau',
    faction: 'cour',
    name: 'Le Maître du sceau',
    role: 'melee',
    stats: { pv: 890, attaque: 50, defense: 12, vitesse: 8, volonte: 40, comprehension: 20 },
    peur: 3,
    valeur: 100,
    soif: 0.5,
    brume: true,
    plonge: true,
    marque: 40,
    chef: true,
    horsHorde: true,
    repli: 'Le Maître du sceau se défait en brume et se retire vers son domaine. Il reviendra.',
  },
];

export const monsterById = (id: string): MonsterDef => {
  const m = MONSTERS.find((x) => x.id === id);
  if (!m) throw new Error(`Monstre inconnu : ${id}`);
  return m;
};
