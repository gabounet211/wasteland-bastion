// Chapitre 3 : la cour du Maître du sceau (propre au jeu, ne modifie pas la Bible).
// Le vampire que servait le Fossoyeur vient se servir lui-même : la colonie est sa réserve de sang.
// Il s'appelle Casimir Voronth (nom choisi par Gabriel). La colonie ne connaît que son titre,
// « le Maître du sceau », jusqu'au niveau 7 où son nom est révélé.

import type { NiveauHistoire } from './chapitre1';

export const CHAPITRE_3 = {
  titre: 'La cour du Maître du sceau',
  fin: 'Casimir Voronth tombe dans sa propre salle, et cette fois la brume ne se reforme pas. Ses serviteurs clignent '
    + 'des yeux, comme au sortir d\'un long sommeil. Dans la cire noire de son sceau, la colonie grave une seule marque : '
    + 'celle de son mur.',
  niveaux: [
    {
      titre: 'La lettre cachetée',
      recit: 'Une lettre est clouée à la porte, fermée par un sceau de cire noire. Le Maître réclame le prix de son fossoyeur, en sang.',
      horde: ['serviteurAsservi', 'serviteurAsservi', 'serviteurAsservi', 'serviteurAsservi', 'chauveSouris', 'chauveSouris'],
      recompense: { or: 200, os: 12 },
      duree: 1,
      force: 1.3,
    },
    {
      titre: 'Des ailes dans la nuit',
      recit: 'Des chauves-souris grandes comme des loups tournent au-dessus des troupeaux. Au matin, les bêtes sont vides de sang.',
      horde: ['chauveSouris', 'chauveSouris', 'chauveSouris', 'chauveSouris', 'chauveSouris', 'chauveSouris', 'chauveSouris'],
      recompense: { or: 220, nourriture: 60 },
      duree: 1,
      force: 1.3,
    },
    {
      titre: 'Ceux qui ne répondent plus',
      recit: 'Une caravane disparue marche en rang dans le sable. Les voyageurs ont le regard vide et portent tous la même marque au cou.',
      horde: ['serviteurAsservi', 'serviteurAsservi', 'serviteurAsservi', 'serviteurAsservi', 'serviteurAsservi', 'serviteurAsservi', 'serviteurAsservi', 'serviteurAsservi'],
      recompense: { or: 240, os: 14 },
      duree: 1,
      force: 1.3,
    },
    {
      titre: 'La légion sans maître',
      recit: 'Les morts du Fossoyeur erraient sans but. Quelqu\'un les a rassemblés, et ils marchent de nouveau au pas.',
      horde: ['gardienAncien', 'goule', 'goule', 'goule', 'squeletteArcher', 'squeletteArcher', 'serviteurAsservi', 'serviteurAsservi'],
      recompense: { or: 260, vestiges: 3 },
      duree: 2,
      force: 1.2,
    },
    {
      titre: 'Le relais de sang',
      recit: 'Dans un relais abandonné, des dizaines de fioles scellées attendent, chacune avec un nom. Certains sont ceux de vos colons.',
      horde: ['serviteurAsservi', 'serviteurAsservi', 'serviteurAsservi', 'serviteurAsservi', 'chauveSouris', 'chauveSouris', 'chauveSouris', 'goule', 'goule'],
      recompense: { or: 280, os: 16 },
      duree: 1,
      force: 1.3,
    },
    {
      titre: 'La route du Whorag',
      recit: 'Un serviteur parle dans son sommeil. Il ne dit jamais « le Wasteland », mais « le Whorag », et il connaît le chemin.',
      horde: ['gardienAncien', 'gardienAncien', 'chauveSouris', 'chauveSouris', 'chauveSouris', 'serviteurAsservi', 'serviteurAsservi', 'serviteurAsservi', 'squeletteArcher'],
      recompense: { or: 300, vestiges: 3 },
      duree: 2,
      force: 1.35,
    },
    {
      titre: 'La galerie des ancêtres',
      recit: 'Des cierges brûlent aux pieds d\'ancêtres de pierre. Le dernier socle est vide, mais le nom y est déjà gravé : Casimir Voronth.',
      horde: ['gardienAncien', 'gardienAncien', 'goule', 'goule', 'goule', 'chauveSouris', 'chauveSouris', 'squeletteArcher', 'squeletteArcher'],
      recompense: { or: 320, vestiges: 4 },
      duree: 2,
      force: 1.2,
    },
    {
      titre: 'Le banquet',
      recit: 'La table est mise pour cent convives, mais une seule chaise a servi. Les serviteurs se lèvent tous en même temps.',
      horde: ['serviteurAsservi', 'serviteurAsservi', 'serviteurAsservi', 'serviteurAsservi', 'serviteurAsservi', 'serviteurAsservi', 'goule', 'goule', 'chauveSouris', 'chauveSouris'],
      recompense: { or: 340, os: 20 },
      duree: 1,
      force: 1.35,
    },
    {
      titre: 'Les portes noires',
      recit: 'Le sceau est gravé sur des portes hautes comme le mur de la colonie. Toute la cour est rangée devant, sans un mot.',
      horde: ['gardienAncien', 'gardienAncien', 'gardienAncien', 'serviteurAsservi', 'serviteurAsservi', 'serviteurAsservi', 'chauveSouris', 'chauveSouris', 'squeletteArcher', 'squeletteArcher'],
      recompense: { or: 370, vestiges: 4 },
      duree: 1,
      force: 1.2,
    },
    {
      titre: 'Casimir Voronth, le Maître du sceau',
      recit: 'Il vous attend au fond de la salle, un verre à la main. Dans son domaine, la brume n\'a plus nulle part où fuir.',
      horde: ['maitreSceau', 'gardienAncien', 'gardienAncien', 'serviteurAsservi', 'serviteurAsservi', 'serviteurAsservi', 'chauveSouris', 'chauveSouris', 'chauveSouris', 'goule'],
      recompense: { or: 600, vestiges: 8 },
      duree: 2,
      force: 1.1,
    },
  ] satisfies NiveauHistoire[] as NiveauHistoire[],
};
