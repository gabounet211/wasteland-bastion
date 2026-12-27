// Événements de colonie : certains matins, un choix sans bonne réponse.
//
// Règles (décidées avec Gabriel) : environ un tous les 4 jours, jamais un jour de vague, rien avant le jour 5 ;
// un événement ne tue jamais un héros ; il peut coûter de l'or, mais n'en donne jamais.
// Les effets sûrs et l'existence d'un risque sont affichés, pas l'issue.

import { ajouter, peutPayer, type Resources } from '../data/resources';
import { gagnerXp, xpPourNiveau } from './aftermath';
import { budgetHorde } from './horde';
import { ouvrirChoix } from './passifs';
import { chapitreCourant, herosDisponible, jourDeRecompense, troupeDisponible } from './sorties';
import { estJourDeVague, murPvMax, troupesMax, type EvenementEnCours, type GameState } from './state';
import type { Rng } from './tavern';
import { EFFECTIF_TROUPE, type Hero, type Troop } from './units';
import { annonceHorde, prevoirHorde, prochainJourDeVague } from './vague';

// --- Réglages ---
export const PREMIER_JOUR = 5;
export const JOURS_ENTRE_EVENEMENTS = 4;
/** Un événement ne revient pas tant que ce nombre d'autres n'est pas passé. */
const MEMOIRE = 4;
/** Un sabotage ne fait jamais tomber le mur sous cette part de ses PV. */
const PLANCHER_MUR = 0.25;

interface Issue {
  state: GameState;
  texte: string;
}

export interface Choix {
  titre: string;
  /** Ce que le joueur sait avant de choisir. */
  effet: string;
  risque?: string;
  cout?: Partial<Resources>;
  appliquer: (s: GameState, rng: Rng) => Issue;
}

export interface EvenementDef {
  id: string;
  titre: string;
  /** Sprite qui l'illustre. */
  image: string;
  /** Une suite n'est jamais tirée au hasard : un choix passé la provoque. */
  suite?: boolean;
  possible?: (s: GameState) => boolean;
  /** Choisit les héros et la troupe concernés. */
  cibler?: (s: GameState, rng: Rng) => Pick<EvenementEnCours, 'heros' | 'troupe'>;
  recit: (s: GameState, e: EvenementEnCours) => string;
  choix: (s: GameState, e: EvenementEnCours) => Choix[];
}

// --- Outils ---

/** L'or demandé suit les moyens de la colonie : une part de la difficulté du jour, plafonnée par le chapitre. */
const prix = (s: GameState, part: number): number => Math.max(10, Math.round((budgetHorde(jourDeRecompense(s)) * part) / 5) * 5);

const dispos = (s: GameState): Hero[] => s.heros.filter((h) => herosDisponible(h, s.jour));
const troupesDispos = (s: GameState, min = 1): Troop[] => s.troupes.filter((t) => troupeDisponible(t, s.jour) && t.effectif >= min);

const melanger = <T>(xs: T[], rng: Rng): T[] => {
  const out = [...xs];
  for (let i = out.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [out[i], out[j]] = [out[j], out[i]];
  }
  return out;
};
const ciblerHeros = (n: number) => (s: GameState, rng: Rng) => ({ heros: melanger(dispos(s), rng).slice(0, n).map((h) => h.id) });
const ciblerTroupe = (min: number) => (s: GameState, rng: Rng) => ({ troupe: melanger(troupesDispos(s, min), rng)[0]?.id });

const nom = (s: GameState, id: number | undefined): string => s.heros.find((h) => h.id === id)?.nom ?? 'Un héros';
const modifierHeros = (s: GameState, id: number | undefined, f: (h: Hero) => Hero): GameState =>
  ({ ...s, heros: s.heros.map((h) => (h.id === id ? f(h) : h)) });
const perdreSoldats = (s: GameState, id: number | undefined, n: number): GameState =>
  ({ ...s, troupes: s.troupes.map((t) => (t.id === id ? { ...t, effectif: Math.max(0, t.effectif - n) } : t)) });

/** Volonté en moins (part de la Volonté) au prochain combat du héros ; les baisses ne se cumulent pas. */
const demoraliser = (h: Hero, part: number): Hero => ({ ...h, moral: Math.min(h.moral ?? 0, -part) });
const demoraliserTous = (s: GameState, part: number): GameState => ({ ...s, heros: s.heros.map((h) => demoraliser(h, part)) });

/** Un demi-niveau d'expérience. */
const instruire = (h: Hero, rng: Rng): Hero => ouvrirChoix(gagnerXp(h, Math.round(xpPourNiveau(h.niveau) / 2)), rng);

const programmer = (s: GameState, id: string, dans: number, cible: Pick<EvenementEnCours, 'heros' | 'troupe'> = {}): GameState =>
  ({ ...s, suites: [...(s.suites ?? []), { id, jour: s.jour + dans, ...cible }] });

const dansChapitre = (index: number) => (s: GameState): boolean => chapitreCourant(s)?.index === index;

const REFUGIES = 4;
/** Où loger des réfugiés : la troupe la plus dégarnie, sinon une nouvelle si la caserne a de la place. */
const loger = (s: GameState): GameState | null => {
  const t = [...s.troupes].filter((x) => x.effectifMax - x.effectif >= REFUGIES).sort((a, b) => a.effectif - b.effectif)[0];
  if (t) return { ...s, troupes: s.troupes.map((x) => (x.id === t.id ? { ...x, effectif: x.effectif + REFUGIES } : x)) };
  if (s.troupes.length >= troupesMax(s)) return null;
  return {
    ...s,
    troupes: [...s.troupes, { id: s.prochainId, classId: 'farmer', niveau: 1, effectif: REFUGIES, effectifMax: EFFECTIF_TROUPE }],
    prochainId: s.prochainId + 1,
  };
};

const reveler = (s: GameState, rng: Rng, debut: string): Issue => {
  const state = prevoirHorde(s, rng);
  return { state, texte: `${debut} ${annonceHorde(state)}.` };
};

// --- Les événements ---

export const EVENEMENTS: EvenementDef[] = [
  {
    id: 'refugies',
    titre: 'Des réfugiés à la porte',
    image: 'troop-farmer',
    possible: (s) => s.heros.length > 0 && loger(s) !== null,
    recit: () => 'Une poignée de voyageurs épuisés frappe à la porte. Ils disent avoir tout perdu dans le Wasteland, et demandent à se battre pour vous en échange d\'un repas.',
    choix: (s) => [
      {
        titre: 'Les accueillir',
        effet: `+${REFUGIES} soldats`,
        risque: 'l\'un d\'eux ment peut-être',
        cout: { nourriture: 10 + 2 * Math.min(20, Math.floor(s.jour / 5)) },
        appliquer: (x, rng) => {
          const loge = loger(x) ?? x;
          return {
            state: rng() < 0.3 ? programmer(loge, 'traitre', 3 + Math.floor(rng() * 3)) : loge,
            texte: 'Ils mangent en silence, puis prennent des armes. Un seul d\'entre eux regarde longuement le mur.',
          };
        },
      },
      {
        titre: 'Refuser',
        effet: 'Tous vos héros : −25 % de Volonté au prochain combat',
        appliquer: (x) => ({ state: demoraliserTous(x, 0.25), texte: 'La porte reste close. Vos héros les regardent s\'éloigner, et personne ne parle au souper.' }),
      },
    ],
  },
  {
    id: 'traitre',
    titre: 'Le traître',
    image: 'troop-farmer',
    suite: true,
    recit: () => 'Au matin, un des réfugiés a disparu. Au pied du mur, des pierres ont été descellées pendant la nuit.',
    choix: () => [{
      titre: 'Constater les dégâts',
      effet: 'Le mur perd jusqu\'à 20 % de ses PV',
      appliquer: (s) => {
        const max = murPvMax(s);
        const murPv = Math.min(s.murPv, Math.max(Math.round(max * PLANCHER_MUR), s.murPv - Math.round(max * 0.2)));
        return { state: { ...s, murPv }, texte: `Le mur a perdu ${s.murPv - murPv} PV. Les autres réfugiés baissent les yeux : ils ne savaient pas.` };
      },
    }],
  },
  {
    id: 'caravane',
    titre: 'La caravane en retard',
    image: 'troop-lumberjack',
    possible: (s) => dispos(s).length >= 2 && s.batiments.comptoir > 0 && (s.comptoirFermeJusquAu ?? 0) < s.jour,
    cibler: ciblerHeros(1),
    recit: () => 'La caravane des Comptes dorés devait arriver hier. Un cavalier rapporte qu\'elle s\'est arrêtée à deux jours d\'ici et n\'ose plus avancer sans escorte.',
    choix: (s, e) => {
      const h = nom(s, e.heros?.[0]);
      return [
        {
          titre: `Envoyer ${h}`,
          effet: `${h} est absent 2 jours et gagne un demi-niveau d'expérience`,
          appliquer: (x, rng) => ({
            state: modifierHeros(x, e.heros?.[0], (y) => ({ ...instruire(y, rng), absentJusquAu: x.jour + 1 })),
            texte: `${h} prend la route avant midi. La caravane passera.`,
          }),
        },
        {
          titre: 'La laisser se débrouiller',
          effet: 'Le comptoir ne rapporte plus d\'or pendant 4 jours',
          appliquer: (x) => ({ state: { ...x, comptoirFermeJusquAu: x.jour + 3 }, texte: 'La caravane fait demi-tour. Les marchands ont la mémoire longue.' }),
        },
      ];
    },
  },
  {
    id: 'breche',
    titre: 'Une brèche dans le mur',
    image: 'troop-miner',
    possible: (s) => !s.breche,
    recit: () => 'Un pan du mur s\'est affaissé pendant la nuit. Rien ne l\'a frappé : le sol du Wasteland bouge, tout simplement.',
    choix: (s) => [
      {
        titre: 'Réparer tout de suite',
        effet: 'Le mur reste intact',
        cout: { pierre: 20 + 15 * s.batiments.mur },
        appliquer: (x) => ({ state: x, texte: 'Toute la colonie porte des pierres jusqu\'au soir. Le mur tient.' }),
      },
      {
        titre: 'Attendre',
        effet: 'PV maximum du mur −25 % jusqu\'à la fin de la prochaine vague',
        appliquer: (x) => {
          const y = { ...x, breche: true };
          return { state: { ...y, murPv: Math.min(y.murPv, murPvMax(y)) }, texte: 'On bouche le trou avec des planches. De loin, ça ressemble encore à un mur.' };
        },
      },
    ],
  },
  {
    id: 'fievre',
    titre: 'La fièvre',
    image: 'troop-herbGatherer',
    possible: (s) => dispos(s).length > 0,
    cibler: ciblerHeros(1),
    recit: (s, e) => `${nom(s, e.heros?.[0])} s'est réveillé brûlant de fièvre. Les cueilleurs connaissent un remède, mais il faut en acheter les herbes à prix fort.`,
    choix: (s, e) => {
      const h = nom(s, e.heros?.[0]);
      return [
        {
          titre: 'Payer le remède',
          effet: `${h} guérit aussitôt`,
          cout: { or: prix(s, 0.5) },
          appliquer: (x) => ({ state: x, texte: `Le soir même, la fièvre tombe. ${h} réclame à manger.` }),
        },
        {
          titre: 'Laisser passer la fièvre',
          effet: `${h} se repose 3 jours`,
          appliquer: (x) => ({
            state: modifierHeros(x, e.heros?.[0], (y) => ({ ...y, blesseJusquAu: x.jour + 3 })),
            texte: `${h} gardera le lit. La fièvre passera, avec le temps.`,
          }),
        },
      ];
    },
  },
  {
    id: 'deserteur',
    titre: 'Le déserteur',
    image: 'troop-hunter',
    possible: (s) => troupesDispos(s, 5).length > 0,
    cibler: ciblerTroupe(5),
    recit: () => 'On a rattrapé un soldat à une heure de marche, un sac de vivres sur le dos. Il pleure. Les autres attendent de voir ce que vous ferez.',
    choix: (_s, e) => [
      {
        titre: 'Lui pardonner',
        effet: 'Il reprend sa place',
        risque: 'd\'autres pourraient l\'imiter',
        appliquer: (x, rng) => ({
          state: rng() < 0.5 ? programmer(x, 'imitateurs', 2 + Math.floor(rng() * 3), { troupe: e.troupe }) : x,
          texte: 'Il retourne à son poste sans oser lever la tête. Quelques soldats échangent un regard.',
        }),
      },
      {
        titre: 'Le bannir',
        effet: 'Un soldat perdu, la discipline est sauve',
        appliquer: (x) => ({ state: perdreSoldats(x, e.troupe, 1), texte: 'La porte se referme derrière lui. Personne d\'autre ne songera à partir.' }),
      },
    ],
  },
  {
    id: 'imitateurs',
    titre: 'Ils sont partis',
    image: 'troop-hunter',
    suite: true,
    recit: () => 'Trois paillasses vides ce matin. Vous aviez pardonné au premier ; ceux-là n\'ont pas attendu d\'être rattrapés.',
    choix: (_s, e) => [{
      titre: 'Reprendre l\'appel',
      effet: 'Jusqu\'à 3 soldats perdus',
      appliquer: (x) => ({ state: perdreSoldats(x, e.troupe, 3), texte: 'Leurs noms sont rayés du registre. Le vent a déjà effacé leurs traces.' }),
    }],
  },
  {
    id: 'prisonnier',
    titre: 'Un gobelin prisonnier',
    image: 'gobelinEclaireur',
    possible: dansChapitre(0),
    recit: () => 'Un jeune éclaireur gobelin s\'est pris dans un piège. Il jure qu\'il sait ce que la tribu prépare, et qu\'il parlera si on le laisse partir.',
    choix: () => [
      {
        titre: 'Le libérer contre ses secrets',
        effet: 'Vous saurez de quoi sera faite la prochaine horde',
        appliquer: (x, rng) => reveler(x, rng, 'Il parle vite, puis détale vers le sud.'),
      },
      {
        titre: 'Le garder enfermé',
        effet: 'Prochaine horde : +15 % PV et Attaque, mais deux fois plus d\'os',
        appliquer: (x) => ({ state: { ...x, hordeFurieuse: true }, texte: 'La nuit, des tambours répondent à ses cris. La tribu viendra le chercher.' }),
      },
    ],
  },
  {
    id: 'dispute',
    titre: 'Deux héros se disputent',
    image: 'hero-melee',
    possible: (s) => dispos(s).length >= 2,
    cibler: ciblerHeros(2),
    recit: (s, e) => `${nom(s, e.heros?.[0])} et ${nom(s, e.heros?.[1])} en sont venus aux mains devant toute la colonie. Chacun accuse l'autre d'avoir quitté son poste. On attend votre jugement.`,
    choix: (s, e) => {
      const [a, b] = e.heros ?? [];
      const raison = (gagnant: number | undefined, perdant: number | undefined): Choix => ({
        titre: `Donner raison à ${nom(s, gagnant)}`,
        effet: `${nom(s, gagnant)} : un demi-niveau d'expérience · ${nom(s, perdant)} : −40 % de Volonté au prochain combat`,
        appliquer: (x, rng) => ({
          state: modifierHeros(modifierHeros(x, gagnant, (h) => instruire(h, rng)), perdant, (h) => demoraliser(h, 0.4)),
          texte: `${nom(s, gagnant)} se tient plus droit. ${nom(s, perdant)} quitte la place sans un mot.`,
        }),
      });
      return [raison(a, b), raison(b, a), {
        titre: 'Les punir tous les deux',
        effet: 'Chacun : −15 % de Volonté au prochain combat',
        appliquer: (x) => ({
          state: [a, b].reduce((y, id) => modifierHeros(y, id, (h) => demoraliser(h, 0.15)), x),
          texte: 'Corvée de latrines pour les deux. Ils sont au moins d\'accord sur un point : c\'est votre faute.',
        }),
      }];
    },
  },
  {
    id: 'stele',
    titre: 'La stèle ancienne',
    image: 'gardienAncien',
    possible: (s) => s.jour >= 25 && !s.gardienReveille,
    recit: () => 'En creusant un puits, on a mis au jour une stèle couverte de runes, plus vieille que la catastrophe. La pierre est tiède.',
    choix: (s) => {
      const vestiges = 2 + Math.floor(jourDeRecompense(s) / 25);
      return [
        {
          titre: 'L\'étudier',
          effet: `+${vestiges} vestiges`,
          risque: 'quelque chose dort peut-être dessous',
          appliquer: (x, rng) => {
            const y = { ...x, ressources: ajouter(x.ressources, { vestiges }) };
            return rng() < 0.35
              ? { state: { ...y, gardienReveille: true }, texte: 'Les runes s\'éteignent une à une. Dans la nuit, des pas lourds s\'éloignent : un gardien marchera avec la prochaine horde.' }
              : { state: y, texte: 'Les runes s\'éteignent une à une. Rien ne bouge. Vous respirez de nouveau.' };
          },
        },
        {
          titre: 'La recouvrir de terre',
          effet: 'Rien ne change',
          appliquer: (x) => ({ state: x, texte: 'On creusera le puits ailleurs. Certains évitent désormais cet endroit.' }),
        },
      ];
    },
  },
  {
    id: 'tombes',
    titre: 'Les tombes remuées',
    image: 'zombie',
    possible: (s) => dansChapitre(1)(s) && s.heros.length > 0 && troupesDispos(s).length > 0,
    cibler: ciblerTroupe(1),
    recit: () => 'La terre a bougé au cimetière de la colonie. Rien n\'est encore sorti, mais on entend gratter. Ce sont les vôtres, là-dessous.',
    choix: (s, e) => {
      const jour = prochainJourDeVague(s.jour);
      return [
        {
          titre: 'Brûler les morts',
          effet: 'Tous vos héros : −25 % de Volonté au prochain combat',
          appliquer: (x) => ({ state: demoraliserTous(x, 0.25), texte: 'Le feu dure toute la nuit. Chacun y reconnaît quelqu\'un.' }),
        },
        {
          titre: 'Monter la garde',
          effet: `Une troupe veille sur les tombes et manquera la vague du jour ${jour}`,
          appliquer: (x) => ({
            state: { ...x, troupes: x.troupes.map((t) => (t.id === e.troupe ? { ...t, absentJusquAu: jour } : t)) },
            texte: 'Les soldats s\'installent entre les pierres, dos à dos, et ne dorment pas.',
          }),
        },
      ];
    },
  },
  {
    id: 'marque',
    titre: 'La marque au cou',
    image: 'serviteurAsservi',
    possible: (s) => dansChapitre(2)(s) && s.heros.length > 0 && troupesDispos(s, 2).length > 0,
    cibler: ciblerTroupe(2),
    recit: () => 'Un colon porte au cou la marque de la cour. Il ne se souvient de rien, mais il parle la nuit, d\'une voix qui n\'est pas la sienne.',
    choix: (s, e) => [
      {
        titre: 'L\'exiler',
        effet: 'Un soldat perdu · tous vos héros : −15 % de Volonté au prochain combat',
        appliquer: (x) => ({
          state: demoraliserTous(perdreSoldats(x, e.troupe, 1), 0.15),
          texte: 'Il part sans protester, vers le sud, comme s\'il connaissait la route.',
        }),
      },
      {
        titre: 'Le soigner',
        effet: 'Il garde sa place, et pourrait révéler un secret de la cour',
        cout: { or: prix(s, 0.7) },
        appliquer: (x, rng) => (rng() < 0.5
          ? reveler(x, rng, 'La marque pâlit. Avant de s\'endormir, il répète un ordre qu\'il a entendu.')
          : { state: x, texte: 'La marque pâlit, puis disparaît. Il dort enfin, et ne se souvient toujours de rien.' }),
      },
    ],
  },
];

export const evenementById = (id: string): EvenementDef => {
  const e = EVENEMENTS.find((x) => x.id === id);
  if (!e) throw new Error(`Événement inconnu : ${id}`);
  return e;
};

// --- Déroulement ---

/** Le matin : une suite arrivée à échéance passe d'abord, sinon un nouvel événement si le moment est venu. */
export const tirerEvenement = (s: GameState, rng: Rng = Math.random): GameState => {
  if (s.evenement || estJourDeVague(s.jour)) return s;
  const suite = (s.suites ?? []).find((x) => x.jour <= s.jour);
  if (suite) {
    return {
      ...s, suites: s.suites!.filter((x) => x !== suite),
      evenement: { id: suite.id, heros: suite.heros, troupe: suite.troupe }, dernierEvenement: s.jour,
    };
  }
  if (s.jour < PREMIER_JOUR || s.jour - (s.dernierEvenement ?? 0) < JOURS_ENTRE_EVENEMENTS) return s;
  const vus = s.evenementsVus ?? [];
  const possibles = EVENEMENTS.filter((e) => !e.suite && !vus.includes(e.id) && (e.possible?.(s) ?? true));
  if (!possibles.length) return s;
  const e = possibles[Math.floor(rng() * possibles.length)];
  return {
    ...s, evenement: { id: e.id, ...e.cibler?.(s, rng) }, dernierEvenement: s.jour,
    evenementsVus: [...vus, e.id].slice(-MEMOIRE),
  };
};

/** Les choix offerts par l'événement du jour. */
export const choixDuJour = (s: GameState): Choix[] => (s.evenement ? evenementById(s.evenement.id).choix(s, s.evenement) : []);

export type ResultatChoix = { ok: true; state: GameState; texte: string } | { ok: false; raison: string };

/** Applique un choix : son coût, puis ses effets. L'événement est alors clos. */
export const choisir = (s: GameState, index: number, rng: Rng = Math.random): ResultatChoix => {
  const c = choixDuJour(s)[index];
  if (!c) return { ok: false, raison: 'Choix introuvable.' };
  if (c.cout && !peutPayer(s.ressources, c.cout)) return { ok: false, raison: 'Ressources insuffisantes.' };
  const paye = { ...s, ressources: c.cout ? ajouter(s.ressources, c.cout, -1) : s.ressources, evenement: undefined };
  const { state, texte } = c.appliquer(paye, rng);
  return { ok: true, state, texte };
};
