// Chapitre 1 de la Bible : les raids gobelins et leur chef.
// Trame des sorties pour la première partie du jeu, en 10 niveaux.
// La narration raconte l'événement tel qu'il s'est déroulé.

import type { Resources } from './resources';

export interface NiveauHistoire {
  titre: string;
  recit: string;
  horde: string[];
  recompense: Partial<Resources>;
  /** Jours d'absence de ceux qui partent. */
  duree: number;
  /**
   * Force de la horde (PV et Attaque), multipliée par le renfort tardif du jour.
   * Absente (chapitres 1 et 2) : la horde garde sa force de base.
   */
  force?: number;
}

export const CHAPITRE_1 = {
  titre: 'Les raids gobelins',
  fin: 'À la mort du chef, son feu vert s\'éteint avec lui. La tribu se disperse et repart vers le sud ; '
    + 'les abords de la colonie retrouvent un peu de paix.',
  niveaux: [
    {
      titre: 'Les jeunes éclaireurs',
      recit: 'De jeunes gobelins rôdent autour de la colonie. La tribu envoie d\'abord ses plus jeunes en éclaireurs.',
      horde: ['gobelinEclaireur', 'gobelinEclaireur', 'gobelinEclaireur'],
      recompense: { or: 30 },
      duree: 1,
    },
    {
      titre: 'Des traces de loups',
      recit: 'Les éclaireurs reviennent, accompagnés des loups du Wasteland qui suivent la tribu.',
      horde: ['gobelinEclaireur', 'gobelinEclaireur', 'loupWasteland', 'loupWasteland'],
      recompense: { or: 40, nourriture: 20 },
      duree: 1,
    },
    {
      titre: 'La carte au charbon',
      recit: 'Sur un éclaireur abattu, une carte de la région où la colonie est entourée au charbon. On les a repérés.',
      horde: ['gobelinEclaireur', 'gobelinEclaireur', 'gobelinGuerrier', 'gobelinGuerrier'],
      recompense: { or: 50 },
      duree: 1,
    },
    {
      titre: 'Les guerriers plus vieux',
      recit: 'Après les jeunes, la tribu envoie ses guerriers plus vieux, plus lourds et mieux armés.',
      horde: ['gobelinGuerrier', 'gobelinGuerrier', 'gobelinGuerrier', 'gobelinEclaireur', 'gobelinEclaireur'],
      recompense: { or: 60, pierre: 30 },
      duree: 1,
    },
    {
      titre: 'Le premier avant-poste',
      recit: 'La carte mène à un avant-poste qui garde la route du camp, au fond des bois tordus.',
      horde: ['gobelinGuerrier', 'gobelinGuerrier', 'gobelinGuerrier', 'loupWasteland', 'gobelinEclaireur', 'gobelinEclaireur'],
      recompense: { or: 70, bois: 40 },
      duree: 2,
    },
    {
      titre: 'Le tambour d\'alerte',
      recit: 'Un tambour donne l\'alerte au camp à chaque approche. Il faut le faire taire avant d\'aller plus loin.',
      horde: ['tambourGobelin', 'gobelinGuerrier', 'gobelinGuerrier', 'gobelinGuerrier', 'gobelinEclaireur', 'gobelinEclaireur'],
      recompense: { or: 80, vestiges: 1 },
      duree: 1,
    },
    {
      titre: 'Le second avant-poste',
      recit: 'Plus près du camp, un chaman au feu vert garde le second avant-poste.',
      horde: ['chamanGobelin', 'gobelinGuerrier', 'gobelinGuerrier', 'gobelinGuerrier', 'gobelinGuerrier', 'loupWasteland', 'loupWasteland'],
      recompense: { or: 90 },
      duree: 2,
    },
    {
      titre: 'La lisière du camp',
      recit: 'Les feux du camp sont en vue. Loups et guerriers en gardent la lisière.',
      horde: ['loupWasteland', 'loupWasteland', 'loupWasteland', 'loupWasteland', 'gobelinGuerrier', 'gobelinGuerrier', 'gobelinGuerrier', 'chamanGobelin'],
      recompense: { or: 100, nourriture: 40 },
      duree: 1,
    },
    {
      titre: 'Le cercle des tentes',
      recit: 'Au cœur du camp, la tribu se rassemble autour de son tambour pour défendre les tentes.',
      horde: ['tambourGobelin', 'chamanGobelin', 'gobelinGuerrier', 'gobelinGuerrier', 'gobelinGuerrier', 'gobelinGuerrier', 'loupWasteland', 'loupWasteland'],
      recompense: { or: 120, vestiges: 1 },
      duree: 2,
    },
    {
      titre: 'La tente au feu vert',
      recit: 'La tente du chef brille d\'un feu vert. Les gobelins le disent capable de voir à travers le feu et la fumée.',
      horde: ['chefGobelin', 'chamanGobelin', 'tambourGobelin', 'gobelinGuerrier', 'gobelinGuerrier', 'gobelinGuerrier', 'gobelinGuerrier', 'loupWasteland', 'loupWasteland'],
      recompense: { or: 250, vestiges: 3 },
      duree: 2,
    },
  ] satisfies NiveauHistoire[],
};
