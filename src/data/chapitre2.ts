// Chapitre 2 : la légion du Fossoyeur (propre au jeu, ne modifie pas la Bible).
// Une liche au service d'un groupe de vampires lève les morts du Wasteland,
// avec le savoir de Tératon : attacher une volonté aux morts pour les faire bouger.

import type { NiveauHistoire } from './chapitre1';

export const CHAPITRE_2 = {
  titre: 'La légion du Fossoyeur',
  fin: 'Le phylactère se brise, et le Fossoyeur tombe en poussière pour de bon. Sur son autel repose un sceau '
    + 'que personne à la colonie ne reconnaît : celui de ses maîtres. Quelque part dans le Wasteland, '
    + 'des vampires viennent de perdre leur fossoyeur.',
  niveaux: [
    {
      titre: 'Des tombes ouvertes',
      recit: 'Les tombes de ceux qui sont tombés en défendant la colonie sont vides. Leurs corps marchent vers le sud.',
      horde: ['zombie', 'zombie', 'zombie'],
      recompense: { or: 60, os: 4 },
      duree: 1,
    },
    {
      titre: 'Les ossements du sable',
      recit: 'Le vent découvre des squelettes très anciens. Ils se lèvent sans un bruit et obéissent à une seule volonté.',
      horde: ['squelette', 'squelette', 'squelette', 'squelette', 'zombie'],
      recompense: { or: 70, os: 6 },
      duree: 1,
    },
    {
      titre: 'Une meute de goules',
      recit: 'Des goules rôdent autour des charniers. Elles sont rapides, affamées, et leur cri glace le sang.',
      horde: ['goule', 'goule', 'squelette', 'squelette', 'squelette'],
      recompense: { or: 80, nourriture: 30 },
      duree: 1,
    },
    {
      titre: 'La piste des morts',
      recit: 'Toutes les traces mènent au sud, vers les ruines d\'avant la catastrophe. Les morts y retournent comme on rentre chez soi.',
      horde: ['zombie', 'zombie', 'goule', 'squelette', 'squelette', 'squelette'],
      recompense: { or: 90, os: 8 },
      duree: 2,
    },
    {
      titre: 'Les ruines du sud',
      recit: 'Dans les ruines, un gardien en armure d\'un autre âge se dresse. Il protégeait ces lieux bien avant que le monde change.',
      horde: ['gardienAncien', 'squelette', 'squelette', 'squelette', 'squelette', 'zombie', 'zombie'],
      recompense: { or: 100, vestiges: 2 },
      duree: 2,
    },
    {
      titre: 'Le Fossoyeur',
      recit: 'Une silhouette en robe relève les morts d\'un geste. On l\'appelle le Fossoyeur. Abattu, il s\'effondre… et se reforme au loin.',
      horde: ['liche', 'squelette', 'squelette', 'zombie'],
      recompense: { or: 120, vestiges: 1 },
      duree: 1,
    },
    {
      titre: 'Le sceau des maîtres',
      recit: 'Sur une goule abattue, un sceau de cire noire. Le Fossoyeur ne lève pas ces morts pour lui : il sert quelqu\'un.',
      horde: ['goule', 'goule', 'goule', 'zombie', 'zombie', 'zombie', 'squelette', 'squelette', 'squelette'],
      recompense: { or: 130, os: 10 },
      duree: 1,
    },
    {
      titre: 'La garde ancienne',
      recit: 'Deux gardiens d\'avant la catastrophe barrent l\'entrée de la crypte, comme ils le faisaient de leur vivant.',
      horde: ['gardienAncien', 'gardienAncien', 'squelette', 'squelette', 'squelette', 'squelette', 'goule', 'goule'],
      recompense: { or: 150, vestiges: 2 },
      duree: 2,
    },
    {
      titre: 'Le seuil de la crypte',
      recit: 'La légion entière se rassemble au seuil de la crypte. Plus loin, une lueur violette pulse dans le noir.',
      horde: ['gardienAncien', 'goule', 'goule', 'zombie', 'zombie', 'squelette', 'squelette', 'squelette', 'squelette'],
      recompense: { or: 170, os: 12 },
      duree: 1,
    },
    {
      titre: 'Le phylactère',
      recit: 'Le cœur du Fossoyeur repose dans un phylactère, derrière lui. Tant qu\'il luit, la liche se relève. Il faut le briser.',
      horde: ['liche', 'phylactere', 'gardienAncien', 'gardienAncien', 'goule', 'goule', 'squelette', 'squelette', 'squelette'],
      recompense: { or: 300, vestiges: 4 },
      duree: 2,
    },
  ] satisfies NiveauHistoire[],
};
