// Bâtiments de la colonie, présentés en liste et améliorés niveau par niveau.
// Pour passer plus tard à une carte, on ajoutera une position à chaque bâtiment
// construit : ces définitions ne changent pas.

import type { Resources } from './resources';

export type BuildingId =
  | 'mur' | 'ferme' | 'scierie' | 'carriere' | 'comptoir' | 'taverne' | 'caserne'
  | 'tour' | 'huile' | 'glyphes' | 'sanctuaire' | 'forge';

export type Categorie = 'colonie' | 'defense';

export interface BuildingDef {
  id: BuildingId;
  categorie: Categorie;
  name: string;
  description: string;
  niveauMax: number;
  /** Niveau au début de la partie (0 = pas encore construit). */
  niveauDepart: number;
  /** Coût pour passer du niveau `niveau` à `niveau + 1`. */
  cout: (niveau: number) => Partial<Resources>;
  /** Production par jour au niveau donné. */
  production?: (niveau: number) => Partial<Resources>;
}

/** Coût qui grandit de 60 % par niveau, arrondi à 5. */
const croissance = (base: number, niveau: number) => Math.round((base * Math.pow(1.6, niveau)) / 5) * 5;

export const BUILDINGS: BuildingDef[] = [
  {
    id: 'mur',
    categorie: 'defense',
    name: 'Mur',
    description: 'Protège la colonie des hordes : s\'il tombe, la partie est finie. +100 PV max par niveau.',
    niveauMax: 10,
    niveauDepart: 1,
    cout: (n) => ({ pierre: croissance(30, n), bois: croissance(15, n) }),
  },
  {
    id: 'ferme',
    categorie: 'colonie',
    name: 'Ferme',
    description: 'Des cultures qui survivent tant bien que mal au sol du Wasteland.',
    niveauMax: 10,
    niveauDepart: 1,
    cout: (n) => ({ bois: croissance(20, n), or: croissance(10, n) }),
    production: (n) => ({ nourriture: 8 * n }),
  },
  {
    id: 'scierie',
    categorie: 'colonie',
    name: 'Scierie',
    description: 'Exploite les rares bois tordus autour de la colonie.',
    niveauMax: 10,
    niveauDepart: 1,
    cout: (n) => ({ bois: croissance(15, n), pierre: croissance(10, n) }),
    production: (n) => ({ bois: 6 * n }),
  },
  {
    id: 'carriere',
    categorie: 'colonie',
    name: 'Carrière',
    description: 'Taille la pierre des ruines et des falaises.',
    niveauMax: 10,
    niveauDepart: 0,
    cout: (n) => ({ bois: croissance(30, n), or: croissance(20, n) }),
    production: (n) => ({ pierre: 5 * n }),
  },
  {
    id: 'comptoir',
    categorie: 'colonie',
    name: 'Comptoir marchand',
    description: 'Les caravanes des Comptes dorés osent venir commercer jusqu\'ici.',
    niveauMax: 10,
    niveauDepart: 1,
    cout: (n) => ({ bois: croissance(40, n), pierre: croissance(25, n) }),
    production: (n) => ({ or: 10 * n }),
  },
  {
    id: 'taverne',
    categorie: 'colonie',
    name: 'Taverne',
    description: 'Attire les recrues : +1 recrue proposée par jour et plus de recrues rares par niveau.',
    niveauMax: 5,
    niveauDepart: 1,
    cout: (n) => ({ bois: croissance(40, n), or: croissance(30, n) }),
  },
  {
    id: 'caserne',
    categorie: 'colonie',
    name: 'Caserne',
    description: 'Loge les troupes : +1 troupe maximum par niveau.',
    niveauMax: 6,
    niveauDepart: 1,
    cout: (n) => ({ bois: croissance(35, n), pierre: croissance(30, n) }),
  },
  {
    id: 'sanctuaire',
    categorie: 'colonie',
    name: 'Sanctuaire d\'ascension',
    description: 'Les héros expérimentés y changent de classe. Chaque niveau ouvre le palier suivant (max. légendaire).',
    niveauMax: 3,
    niveauDepart: 0,
    cout: (n) => ({ pierre: croissance(50, n), or: croissance(60, n), vestiges: n * 2 }),
  },
  {
    id: 'tour',
    categorie: 'defense',
    name: 'Tour d\'archers',
    description: 'Tire sur les monstres qui approchent du mur pendant les vagues.',
    niveauMax: 5,
    niveauDepart: 0,
    cout: (n) => ({ bois: croissance(40, n), pierre: croissance(30, n) }),
  },
  {
    id: 'huile',
    categorie: 'defense',
    name: 'Huile bouillante',
    description: 'Brûle tous les monstres collés au mur. Lente, mais frappe en zone.',
    niveauMax: 5,
    niveauDepart: 0,
    cout: (n) => ({ pierre: croissance(40, n), or: croissance(30, n) }),
  },
  {
    id: 'glyphes',
    categorie: 'defense',
    name: 'Glyphes de garde',
    description: 'Runes gravées avec des vestiges divins : +2 Volonté aux défenseurs par niveau.',
    niveauMax: 5,
    niveauDepart: 0,
    cout: (n) => ({ vestiges: n + 1, or: croissance(40, n) }),
  },
  {
    id: 'forge',
    categorie: 'defense',
    name: 'Forge',
    description: 'Des os et des vestiges, elle tire des armes et des armures pour vos héros. Une pièce par jour.',
    niveauMax: 3,
    niveauDepart: 0,
    cout: (n) => ({ pierre: croissance(60, n), bois: croissance(40, n), os: croissance(15, n) }),
  },
];

export const buildingById = (id: BuildingId): BuildingDef => {
  const b = BUILDINGS.find((x) => x.id === id);
  if (!b) throw new Error(`Bâtiment inconnu : ${id}`);
  return b;
};
