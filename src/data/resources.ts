// Ressources de la colonie.
// Pour ajouter une ressource (os de monstres, vestiges de l'époque divine…),
// il suffit d'ajouter une entrée ici : le reste du jeu suit automatiquement.

export const RESOURCES = {
  or: { name: 'Or', depart: 100 },
  bois: { name: 'Bois', depart: 60 },
  pierre: { name: 'Pierre', depart: 40 },
  nourriture: { name: 'Nourriture', depart: 40 },
  os: { name: 'Os', depart: 0 }, // laissés par les monstres abattus : armes (à venir)
  vestiges: { name: 'Vestiges', depart: 0 }, // trouvés en sortie : défenses avancées, armures (à venir)
} as const;

export type ResourceId = keyof typeof RESOURCES;

export type Resources = Record<ResourceId, number>;

export const RESOURCE_IDS = Object.keys(RESOURCES) as ResourceId[];

export const startingResources = (): Resources =>
  Object.fromEntries(RESOURCE_IDS.map((id) => [id, RESOURCES[id].depart])) as Resources;

export const peutPayer = (r: Resources, cout: Partial<Resources>): boolean =>
  RESOURCE_IDS.every((id) => r[id] >= (cout[id] ?? 0));

/** Ajoute (signe = 1) ou retire (signe = -1) un ensemble de ressources. */
export const ajouter = (r: Resources, delta: Partial<Resources>, signe = 1): Resources => {
  const out = { ...r };
  for (const id of RESOURCE_IDS) out[id] += signe * (delta[id] ?? 0);
  return out;
};

export const formatCout = (cout: Partial<Resources>): string =>
  RESOURCE_IDS.filter((id) => cout[id])
    .map((id) => `${cout[id]} ${RESOURCES[id].name.toLowerCase()}`)
    .join(', ');
