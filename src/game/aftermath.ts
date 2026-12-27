// Ce que le combat laisse derrière lui : pertes, morts et blessures, expérience, mur, butin.

import type { Compteur } from '../data/passifs';
import { effectifRestant, type Battle, type Combatant } from './battle';
import { pieceById } from '../data/equipement';
import { piecesDe, recevoirUnique } from './forge';
import { compter, ouvrirChoix } from './passifs';
import { CHAPITRES, NIVEAUX_PAR_CHAPITRE } from '../data/chapitres';
import { monsterById } from '../data/monsters';
import { ajouter, formatCout } from '../data/resources';
import type { Destination } from './sorties';
import { murPvMax, type GameState } from './state';
import type { Rng } from './tavern';
import type { Hero } from './units';
import { oublierEffetsDeVague } from './vague';

export type Mode = 'vague' | 'sortie';

export interface Rapport {
  victoire: boolean;
  lignes: string[];
  /** Le mur est tombé : fin de la partie. */
  murTombe: boolean;
  /** Récit à afficher (niveau du chapitre terminé). */
  recit?: string;
}

// --- Réglages (provisoires) ---
/** Chance qu'un héros tombé au combat meure pour de bon. */
export const CHANCE_MORT = 0.3;
/** Un héros tombé mais vivant est blessé de 2 à 4 jours. */
const BLESSURE_MIN = 2;
const BLESSURE_MAX = 4;

/** XP nécessaire pour passer du niveau n au niveau n + 1. */
export const xpPourNiveau = (n: number): number => 20 * n;

export const gagnerXp = (h: Hero, xp: number): Hero => {
  let { niveau, xp: total } = h;
  total += xp;
  while (total >= xpPourNiveau(niveau)) {
    total -= xpPourNiveau(niveau);
    niveau++;
  }
  return { ...h, niveau, xp: total };
};

const tombe = (c: Combatant) => c.pv <= 0;

export const appliquerCombat = (
  s: GameState,
  b: Battle,
  mode: Mode,
  rng: Rng = Math.random,
  /** La destination, pour une sortie. */
  destination?: Destination,
): { state: GameState; rapport: Rapport } => {
  const victoire = b.vainqueur === 'joueur';
  const lignes: string[] = [];
  const ennemis = b.unites.filter((u) => u.side === 'ennemi');
  const abattus = ennemis.filter(tombe);
  const xpGagnee = abattus.reduce((n, u) => n + u.valeur, 0);
  lignes.push(`${abattus.length}/${ennemis.length} monstres abattus.`);
  // Un chef ne meurt que dans son repaire : ailleurs, il se replie.
  // La liche, elle, revient tant que son phylactère n'est pas brisé.
  const phylactere = b.unites.some((u) => u.phylactere);
  for (const u of abattus) {
    const m = u.kind === 'monstre' ? monsterById(String(u.refId)) : undefined;
    if (m?.repli && !phylactere && (mode === 'vague' || m.releve !== undefined)) lignes.push(m.repli);
  }
  if (phylactere && abattus.some((u) => u.phylactere)) lignes.push('Le phylactère se brise : le Fossoyeur tombe en poussière pour de bon.');

  // Troupes : l'effectif suit les PV restants du bloc.
  const troupes = s.troupes.map((t) => {
    const c = b.unites.find((u) => u.kind === 'troupe' && u.refId === t.id);
    if (!c) return t;
    const restant = effectifRestant(c);
    if (restant < t.effectif) lignes.push(`${c.nom} : ${t.effectif - restant} soldat(s) perdu(s).`);
    return { ...t, effectif: restant };
  });

  // Ce que chaque héros présent a vécu, pour ses exploits.
  const peurPresente = ennemis.some((u) => u.peur > 0);
  const vecuParTous: Partial<Record<Compteur, number>> = {
    gobelinsAbattus: abattus.filter((u) => u.faction === 'gobelins').length,
    mortsVivantsAbattus: abattus.filter((u) => u.mortVivant && !u.phylactere).length,
    grandsEnnemisAbattus: abattus.some((u) => u.refId === 'gardienAncien' || (u.kind === 'monstre' && monsterById(String(u.refId)).chef)) ? 1 : 0,
    combatsPeurGagnes: victoire && peurPresente ? 1 : 0,
    vaguesRepoussees: mode === 'vague' && victoire ? 1 : 0,
    sortiesGagnees: mode === 'sortie' && victoire ? 1 : 0,
    ruinesGagnees: mode === 'sortie' && victoire && destination?.type === 'ruines' ? 1 : 0,
    chefGobelinVaincu: mode === 'sortie' && abattus.some((u) => u.refId === 'chefGobelin') ? 1 : 0,
  };
  const vecu = (c: Combatant): Partial<Record<Compteur, number>> => ({
    ...vecuParTous,
    tombeSurvecu: tombe(c) ? 1 : 0,
    survieSous10: !tombe(c) && c.pvMin < c.pvMax * 0.1 ? 1 : 0,
    recordAbattusCombat: c.abattus,
    abattusTotal: c.abattus,
    soinsDonnes: c.soinsDonnes,
  });

  // Héros : un héros tombé meurt pour de bon, ou reste blessé quelques jours.
  const heros: Hero[] = [];
  let equipements = s.equipements;
  for (const h of s.heros) {
    const c = b.unites.find((u) => u.kind === 'heros' && u.refId === h.id);
    if (!c) {
      heros.push(h);
      continue;
    }
    let apres: Hero;
    // Une baisse de moral ne dure qu'un combat.
    if (tombe(c)) {
      if (rng() < CHANCE_MORT) {
        lignes.push(`${h.nom} est mort au combat.`);
        // Son équipement : ramassé sur le champ de bataille si on l'a gardé, perdu sinon.
        const siennes = piecesDe(s, h.id);
        if (siennes.length) {
          const noms = siennes.map((e) => pieceById(e.type).nom).join(', ');
          lignes.push(victoire ? `Équipement récupéré : ${noms}.` : `Équipement perdu : ${noms}.`);
          if (!victoire) equipements = equipements.filter((e) => !siennes.includes(e));
        }
        continue;
      }
      const jours = BLESSURE_MIN + Math.floor(rng() * (BLESSURE_MAX - BLESSURE_MIN + 1));
      lignes.push(`${h.nom} est grièvement blessé : ${jours} jours de repos.`);
      apres = gagnerXp({ ...h, blesseJusquAu: s.jour + jours }, Math.floor(xpGagnee / 2));
    } else {
      apres = gagnerXp(h, xpGagnee);
      if (apres.niveau > h.niveau) lignes.push(`${h.nom} passe au niveau ${apres.niveau} !`);
    }
    if (apres.moral) apres = { ...apres, moral: undefined };
    // Exploits, puis un éventuel nouveau passif à choisir.
    apres = ouvrirChoix(compter(apres, vecu(c)), rng);
    if (apres.choixPassif?.length && !h.choixPassif?.length) lignes.push(`★ ${h.nom} peut choisir un passif (à la taverne).`);
    heros.push(apres);
  }

  let next: GameState = { ...s, troupes, heros, equipements, phase: 'ville' };
  const ressources = { ...next.ressources };

  // Les monstres abattus laissent leurs os.
  // Peu d'os par monstre : les ressources restent rares dans une zone de guerre.
  const os = abattus.reduce((n, u) => n + Math.max(1, Math.round(u.valeur / 6)), 0) * (mode === 'vague' && s.hordeFurieuse ? 2 : 1);
  if (os) {
    ressources.os += os;
    lignes.push(`Os récupérés : ${os}.`);
  }

  // Le mur garde les dégâts subis pendant la vague.
  let murTombe = false;
  const mur = b.unites.find((u) => u.kind === 'mur');
  if (mode === 'vague' && mur) {
    const pv = Math.max(0, mur.pv);
    if (pv < s.murPv) lignes.push(`Le mur a subi ${s.murPv - pv} dégâts (${pv}/${murPvMax(s)}).`);
    next = { ...next, murPv: pv };
    if (pv <= 0) {
      murTombe = true;
      next = { ...next, perdu: true };
      lignes.push('Le mur est tombé. Les monstres envahissent la colonie.');
    }
  }

  let recit: string | undefined;
  if (mode === 'sortie' && destination) {
    // Ceux qui sont partis restent absents le temps de la sortie.
    const retour = s.jour + destination.duree;
    const partis = (kind: string, id: number) => b.unites.some((u) => u.kind === kind && u.refId === id);
    next = {
      ...next,
      derniereSortie: s.jour,
      heros: next.heros.map((h) => (partis('heros', h.id) ? { ...h, absentJusquAu: retour } : h)),
      troupes: next.troupes.map((t) => (partis('troupe', t.id) ? { ...t, absentJusquAu: retour } : t)),
    };
    lignes.push(`Les participants rentrent au jour ${retour + 1}.`);

    if (victoire) {
      Object.assign(ressources, ajouter(ressources, destination.recompense));
      lignes.push(`Récompense : ${formatCout(destination.recompense)}.`);
      if (destination.type === 'histoire') {
        const chapitre = s.chapitre + 1;
        next = { ...next, chapitre };
        if (chapitre % NIVEAUX_PAR_CHAPITRE === 0) {
          const fini = chapitre / NIVEAUX_PAR_CHAPITRE;
          recit = CHAPITRES[fini - 1].fin;
          lignes.push(`Chapitre ${fini} terminé !`);
          if (fini === 1) lignes.push('★ Vous apprenez les ordres de bataille : choisissez-en un avant chaque combat.');
          const unique = recevoirUnique(next, fini - 1);
          next = unique.state;
          if (unique.nom) lignes.push(`★ Pièce unique : ${unique.nom} (à la forge).`);
        }
      }
    }
  }
  if (xpGagnee && heros.length) lignes.push(`Expérience gagnée : ${xpGagnee} XP par héros debout.`);

  next = { ...next, ressources };
  if (mode === 'vague') next = oublierEffetsDeVague(next);
  return { state: next, rapport: { victoire, lignes, murTombe, recit } };
};
