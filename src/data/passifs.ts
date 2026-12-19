// Capacités passives des héros.
// Un héros en débloque aux niveaux impairs de chaque classe (1, 3, 5…), dans la limite de sa rareté,
// en choisissant un passif parmi trois. Certains ne sont proposés qu'après un exploit en combat.

import type { Tier } from './classes';
import type { Role } from './stats';

/** Ce que l'on compte pour chaque héros, combat après combat. */
export type Compteur =
  | 'combatsPeurGagnes' // combats gagnés contre des monstres qui font peur
  | 'tombeSurvecu' // fois où il est tombé et a survécu
  | 'gobelinsAbattus' // gobelins abattus en sa présence
  | 'mortsVivantsAbattus' // morts-vivants abattus en sa présence
  | 'vaguesRepoussees'
  | 'sortiesGagnees'
  | 'survieSous10' // combats terminés debout après être passé sous 10 % de PV
  | 'recordAbattusCombat' // le plus d'ennemis qu'il a abattus lui-même en un combat
  | 'abattusTotal' // ennemis qu'il a abattus lui-même, en tout
  | 'grandsEnnemisAbattus' // gardiens ou chefs abattus en sa présence
  | 'ruinesGagnees' // sorties gagnées dans les ruines de l'époque divine
  | 'chefGobelinVaincu' // présent quand le chef gobelin est mort dans sa tente
  | 'soinsDonnes'; // PV soignés en tout

export interface Exploit {
  compteur: Compteur;
  seuil: number;
  texte: string;
}

export interface PassifDef {
  id: string;
  nom: string;
  effet: string;
  /** 'commun' = proposé à tous les rôles. */
  role: Role | 'commun';
  /** Sans exploit, le passif est proposé dès le départ. */
  exploit?: Exploit;
}

const ex = (compteur: Compteur, seuil: number, texte: string): Exploit => ({ compteur, seuil, texte });

export const PASSIFS: PassifDef[] = [
  // Communs
  { id: 'veteran', nom: 'Vétéran', role: 'commun', effet: '+15 % de PV max' },
  { id: 'rapide', nom: 'Rapide', role: 'commun', effet: '+2 Vitesse' },
  { id: 'sangFroid', nom: 'Sang-froid', role: 'commun', effet: '+4 Volonté au début du combat' },
  { id: 'sansPeur', nom: 'Sans peur', role: 'commun', effet: 'La peur ne lui retire plus de Volonté',
    exploit: ex('combatsPeurGagnes', 3, 'Gagner 3 combats contre des monstres qui font peur') },
  { id: 'secondSouffle', nom: 'Second souffle', role: 'commun', effet: 'Une fois par combat, sous 25 % de PV, il récupère 20 % de ses PV',
    exploit: ex('tombeSurvecu', 1, 'Être tombé au combat et avoir survécu') },
  { id: 'chasseurGobelins', nom: 'Chasseur de gobelins', role: 'commun', effet: '+25 % de dégâts contre les gobelins',
    exploit: ex('gobelinsAbattus', 15, '15 gobelins abattus en sa présence') },
  { id: 'fleauMorts', nom: 'Fléau des morts', role: 'commun', effet: '+25 % de dégâts contre les morts-vivants',
    exploit: ex('mortsVivantsAbattus', 15, '15 morts-vivants abattus en sa présence') },
  { id: 'gardienMur', nom: 'Gardien du mur', role: 'commun', effet: '+20 % de dégâts pendant les vagues',
    exploit: ex('vaguesRepoussees', 5, '5 vagues repoussées') },
  { id: 'coureurWasteland', nom: 'Coureur du Wasteland', role: 'commun', effet: '+20 % de dégâts en sortie',
    exploit: ex('sortiesGagnees', 5, '5 sorties gagnées') },

  // Tank
  { id: 'provocation', nom: 'Provocation', role: 'tank', effet: 'Les ennemis au contact le visent en priorité' },
  { id: 'rempart', nom: 'Rempart', role: 'tank', effet: 'Encaisse 30 % des dégâts reçus par l\'allié collé à lui' },
  { id: 'peauDePierre', nom: 'Peau de pierre', role: 'tank', effet: '−25 % de dégâts des sorts' },
  { id: 'inebranlable', nom: 'Inébranlable', role: 'tank', effet: 'La première fois qu\'il devrait tomber dans un combat, il reste à 1 PV',
    exploit: ex('survieSous10', 1, 'Survivre à un combat sous 10 % de PV') },

  // Mêlée
  { id: 'riposte', nom: 'Riposte', role: 'melee', effet: 'Renvoie 25 % des dégâts de mêlée reçus' },
  { id: 'coupPuissant', nom: 'Coup puissant', role: 'melee', effet: 'Une attaque sur quatre fait double dégâts' },
  { id: 'frenesie', nom: 'Frénésie', role: 'melee', effet: '+5 % de dégâts par ennemi abattu dans le combat',
    exploit: ex('recordAbattusCombat', 4, 'Abattre 4 ennemis en un seul combat') },
  { id: 'fendre', nom: 'Fendre', role: 'melee', effet: 'Ses coups touchent aussi un ennemi collé à la cible, à 50 %',
    exploit: ex('abattusTotal', 30, '30 ennemis abattus') },

  // Distance
  { id: 'tirPrecis', nom: 'Tir précis', role: 'distance', effet: 'Vise l\'ennemi le plus blessé à sa portée' },
  { id: 'volee', nom: 'Volée', role: 'distance', effet: '20 % de chances de tirer deux fois' },
  { id: 'oeilDeFaucon', nom: 'Œil de faucon', role: 'distance', effet: '+25 % de portée' },
  { id: 'tirPercant', nom: 'Tir perçant', role: 'distance', effet: 'Ignore la moitié de la défense',
    exploit: ex('grandsEnnemisAbattus', 1, 'Avoir aidé à abattre un gardien ou un chef') },

  // Mage
  { id: 'imageClaire', nom: 'Image claire', role: 'mage', effet: '+20 % de dégâts tant que sa Volonté est intacte' },
  { id: 'espritCalme', nom: 'Esprit calme', role: 'mage', effet: 'La peur lui retire deux fois moins de Volonté' },
  { id: 'savoirAncien', nom: 'Savoir ancien', role: 'mage', effet: '+30 % de Compréhension',
    exploit: ex('ruinesGagnees', 3, '3 sorties gagnées dans les ruines de l\'époque divine') },
  { id: 'embrasement', nom: 'Embrasement', role: 'mage', effet: 'Ses sorts brûlent aussi les ennemis collés à la cible',
    exploit: ex('chefGobelinVaincu', 1, 'Avoir vaincu le chef gobelin dans sa tente') },

  // Soutien
  { id: 'chantDeGuerre', nom: 'Chant de guerre', role: 'soutien', effet: '+3 Volonté à tous les alliés au début du combat' },
  { id: 'mainsBenies', nom: 'Mains bénies', role: 'soutien', effet: 'Soins +25 %' },
  { id: 'inspiration', nom: 'Inspiration', role: 'soutien', effet: 'Son soutien rend 2 Volonté de plus' },
  { id: 'priereProtection', nom: 'Prière de protection', role: 'soutien', effet: 'Une fois par combat, l\'allié qui devrait tomber reste à 1 PV',
    exploit: ex('soinsDonnes', 500, 'Avoir soigné 500 PV au total') },
];

export const passifById = (id: string): PassifDef => {
  const p = PASSIFS.find((x) => x.id === id);
  if (!p) throw new Error(`Passif inconnu : ${id}`);
  return p;
};

/** Emplacements de passif selon la rareté. */
export const EMPLACEMENTS: Record<Tier, number> = { 1: 1, 2: 2, 3: 3, 4: 4, 5: 5 };
