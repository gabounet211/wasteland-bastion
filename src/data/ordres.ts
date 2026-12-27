// Les ordres de bataille : une consigne pour toute l'armée. Chacun a un avantage et un défaut.

export type Ordre = 'tenir' | 'proteger' | 'focus' | 'charge';

/** Réglages, équilibrés par simulation. */
export const REGLAGES_ORDRES = {
  /** Tenir : part de chaque coup reçu que le mur encaisse en plus. */
  murPartage: 0.3,
  /** Protéger : dégâts infligés par l'armée. */
  attaqueProteger: 0.85,
  /** Concentrer : dégâts des tireurs et des mages. */
  tirsFocus: 0.9,
  /** Charger : dégâts infligés pendant l'élan (seulement si l'ordre est donné avant le combat), durée de l'élan (ticks), dégâts reçus pendant tout l'ordre. */
  elan: 1.3,
  dureeElan: 120,
  recuCharge: 1.15,
  /** Changer d'ordre en plein combat : ticks pendant lesquels l'armée se réorganise sans agir (sauf pour se replier au mur). */
  reorganisation: 10,
};

export interface OrdreDef {
  id: Ordre;
  nom: string;
  avantage: string;
  defaut: string;
  /** Il faut un mur : impossible en sortie. */
  vagueSeulement?: boolean;
}

const pct = (v: number): number => Math.round(Math.abs(v) * 100);

export const ORDRES: OrdreDef[] = [
  { id: 'tenir', nom: 'Tenir le mur', vagueSeulement: true,
    avantage: 'L\'armée se bat au pied du mur, couverte par la tour et l\'huile.',
    defaut: `Le mur encaisse ${pct(REGLAGES_ORDRES.murPartage)} % de chaque coup reçu, en plus. On ne quitte plus le mur.` },
  { id: 'proteger', nom: 'Protéger l\'arrière',
    avantage: 'La ligne avant reste près des tireurs, mages et soigneurs, et arrête ceux qui les visent.',
    defaut: `−${pct(1 - REGLAGES_ORDRES.attaqueProteger)} % de dégâts infligés.` },
  { id: 'focus', nom: 'Concentrer les tirs',
    avantage: 'Tireurs et mages achèvent l\'ennemi qui a le moins de PV.',
    defaut: `Ils tirent dans la mêlée : −${pct(1 - REGLAGES_ORDRES.tirsFocus)} % de dégâts, et ils ignorent ceux qui foncent sur eux.` },
  { id: 'charge', nom: 'Charger',
    avantage: `L'armée part de plus loin. +${pct(REGLAGES_ORDRES.elan - 1)} % de dégâts au début du combat.`,
    defaut: `+${pct(REGLAGES_ORDRES.recuCharge - 1)} % de dégâts reçus.` },
];

export const ordreById = (id: Ordre): OrdreDef => ORDRES.find((o) => o.id === id)!;
