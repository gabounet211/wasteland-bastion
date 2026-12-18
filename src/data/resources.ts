// Ressources de la colonie.
// Pour ajouter une ressource (os de monstres, vestiges de l'époque divine…),
// il suffit d'ajouter une entrée ici : le reste du jeu suit automatiquement.

export const RESOURCES = {
  or: { name: 'Or', depart: 100 },
  bois: { name: 'Bois', depart: 60 },
  pierre: { name: 'Pierre', depart: 40 },
  nourriture: { name: 'Nourriture', depart: 40 },
  // À venir :
  // os: { name: 'Os de monstre', depart: 0 },        // armes
  // vestiges: { name: 'Vestiges divins', depart: 0 }, // armures, défenses avancées
} as const;

export type ResourceId = keyof typeof RESOURCES;

export type Resources = Record<ResourceId, number>;

export const RESOURCE_IDS = Object.keys(RESOURCES) as ResourceId[];

export const startingResources = (): Resources =>
  Object.fromEntries(RESOURCE_IDS.map((id) => [id, RESOURCES[id].depart])) as Resources;
