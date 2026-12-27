// Générateur des sprites pixel art 32×32 de Wasteland Bastion.
//
//   npm run sprites          → crée les PNG manquants dans public/sprites/
//   npm run sprites -- --force → les recrée TOUS (écrase vos retouches !)
//
// Sans --force, un PNG qui existe déjà n'est jamais réécrit : vous pouvez retoucher
// les images dans n'importe quel logiciel de dessin sans perdre votre travail.
//
// Chaque personnage est une bande de 4 images de 32×32 (128×32) :
//   0-1 : attente (respiration)   2 : préparation   3 : frappe
// Tous les personnages regardent vers la droite ; le jeu retourne les monstres.
// Les capes des héros sont une image à part, en blanc, teintée en jeu selon la rareté.

import { existsSync, mkdirSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { PNG } from 'pngjs';

const RACINE = join(dirname(fileURLToPath(import.meta.url)), '..');
const SORTIE = join(RACINE, 'public', 'sprites');
const FORCE = process.argv.includes('--force');
const APERCU = process.argv.find((a) => a.startsWith('--apercu='))?.slice('--apercu='.length);

const T = 32; // taille d'une image
const FRAMES = 4;

// --- Couleurs communes (chaque personnage peut en remplacer) ---
const BASE = {
  o: '#1a120c', // contour
  s: '#e0b48a', S: '#b8865e', e: '#1a120c', // peau, ombre, œil
  h: '#5b3a24', // cheveux
  c: '#8a7458', C: '#6a5840', // vêtement
  p: '#4a4a52', b: '#2e2622', l: '#6b4a2b', // pantalon, bottes, ceinture
  m: '#c2c6ce', M: '#7d828c', // métal
  w: '#8a5a2b', W: '#5e3c1c', // bois
  y: '#f0b84a', // or, paille
  x: '#e8dcc0', X: '#b9ad92', // os, corde
  g: '#6fae3c', G: '#4b7d27', r: '#ff3b2f', // gobelin
  n: '#8a7f72', N: '#5d554c', // fourrure
  f: '#7cff4a', F: '#e0ffd0', // feu vert
  q: '#7fb8ff', Q: '#e2f0ff', // orbe magique
  v: '#5fae4a', V: '#3d7a2e', // feuilles
  R: '#a8322b', // plumes, cape du chef
  k: '#ffffff', K: '#cfcfcf', // cape (teintée en jeu)
};

// ---------------------------------------------------------------------------
// Gabarits de corps. « main » = où se tient l'arme, « jambes » = première ligne
// qui ne respire pas.

const HUMAIN = {
  main: [12, 11],
  jambes: 14,
  lignes: [
    '......oooo',
    '.....ohhhho',
    '....ohhhhhho',
    '....ohhsssso',
    '....ohsssseo',
    '....ohssssso',
    '.....oSsssSo',
    '......oSSo',
    '....ooccccoo',
    '...occcccccco',
    '...ocCcccccso',
    '...osCcccccCso',
    '...osCccccCCso',
    '....oCccccCo',
    '....olllllo',
    '....opppppo',
    '....oppoppo',
    '....oppoppo',
    '....oppoppo',
    '....obbobbo',
    '...obbbobbbo',
    '...ooooooooo',
  ],
};

const ROBE = {
  ...HUMAIN,
  lignes: [
    ...HUMAIN.lignes.slice(0, 14),
    '....olllllo',
    '....occcccco',
    '...occccccco',
    '...oCccccCco',
    '...oCcccccCo',
    '..oCCcccccCCo',
    '..occcccccccco',
    '..oooooooooooo',
  ],
};

const GOBELIN = {
  main: [9, 9],
  jambes: 12,
  lignes: [
    '....oooooo',
    'o..oggggggo..o',
    'ogoggggggrgogo',
    '.oogggggggggoo',
    '...oggGgggggo',
    '....oGgxxgo',
    '.....oGGGo',
    '....occccco',
    '...occcccco',
    '...ogccccgo',
    '...ogcCCcgo',
    '....occcco',
    '....oGooGo',
    '....oGooGo',
    '...oGGooGGo',
    '...oooo.ooo',
  ],
};

const SQUELETTE = {
  main: [12, 11],
  jambes: 14,
  lignes: [
    '......oooo',
    '.....oxxxxo',
    '....oxxxxxxo',
    '....oxxxxxxo',
    '....oxxxoxoo',
    '....oxxxxxxo',
    '.....oxoxoxo',
    '......oxxo',
    '....oo.xx.oo',
    '...ox.xxxx.xo',
    '...ox.x..x.xo',
    '...ox.xxxx.xo',
    '...ox.x..x.xo',
    '....o.xxxx.o',
    '....oxxxxxo',
    '....ox.o.xo',
    '....ox...xo',
    '....ox...xo',
    '....ox...xo',
    '....ox...xo',
    '...oxx..oxxo',
    '...ooo..oooo',
  ],
};

const LOUP = {
  main: [22, 4],
  jambes: 10,
  lignes: [
    '...................oo',
    '..................onno',
    '.................onnnno',
    '................onnnnrno',
    '..o.....oooooooonnnnnnxo',
    '.onoooooonnnnnnnnnnnnoo',
    'onnnnnnnnnnnnnnnnnnno',
    '.oonnnnnnnnnnnnnnNNo',
    '...oNnnnnnnnnnnnnNo',
    '...oNNnnnoooonnNNo',
    '...oNo.oNo..oNo.oNo',
    '...oNo.oNo..oNo.oNo',
    '..oNNo.oNo.oNNo.oNo',
    '..ooo..ooo.ooo..ooo',
  ],
};

// Un loup relevé par le Fossoyeur : la même silhouette, côtes à nu.
const LOUP_OS = {
  main: [22, 4],
  jambes: 10,
  lignes: [
    '...................oo',
    '..................onno',
    '.................onnnno',
    '................onnnnrno',
    '..o.....oooooooonnnnnnxo',
    '.onoooooono.no.nonnnnoo',
    'onnnnnnnono.no.nonnno',
    '.oonnnnnono.no.nonNNo',
    '...oNnnnnnnnnnnnnNo',
    '...oNNnnnoooonnNNo',
    '...oNo.oNo..oNo.oNo',
    '...oNo.oNo..oNo.oNo',
    '..oNNo.oNo.oNNo.oNo',
    '..ooo..ooo.ooo..ooo',
  ],
};

// Une chauve-souris géante en vol, de face, ailes déployées.
const CHAUVE_SOURIS = {
  main: [14, 8],
  jambes: 24, // tout le corps « respire » : elle bat des ailes au-dessus du sol
  lignes: [
    '...........o....o...........',
    '..........ono..ono..........',
    '..oo......onnoonno......oo..',
    '.oNNo.....onnnnnno.....oNNo.',
    'oNnnNo...onnnnnnnno...oNnnNo',
    'oNnnnNoooonrnnnnrnooooNnnnNo',
    'oNnnnnNNNonnnnnnnnoNNNnnnnNo',
    'oNnNnnnnNnonknnknonNnnnnNnNo',
    'oNnoNnnNnnnonnnnonnnNnnNonNo',
    'oNo.oNnoNnnnnnnnnnnNonNo.oNo',
    'oo...oNo.oNnnnnnnNo.oNo...oo',
    '......o...oNnnnnNo...o......',
    '...........oxooxo...........',
    '............o..o............',
    '', '', '', '', '', '', '', '',
  ],
};

// ---------------------------------------------------------------------------
// Armes : « prise » = le pixel tenu dans la main.

const ARMES = {
  epee: { prise: [1, 8], lignes: ['.o.', 'omo', 'omo', 'omo', 'omo', 'omo', 'MMM', '.w.', '.w.'] },
  hache: { prise: [2, 8], lignes: ['..woo', '..wmmo', '..wmmMo', '..wmmo', '..woo', '..w', '..w', '..w', '..w'] },
  fourche: { prise: [2, 9], lignes: ['m.m.m', 'm.m.m', 'mmmmm', '..w', '..w', '..w', '..w', '..w', '..w', '..w', '..w'] },
  pioche: { prise: [3, 6], lignes: ['mmmmmm', 'M..w.mm', '...w', '...w', '...w', '...w', '...w'] },
  arc: { prise: [3, 4], lignes: ['Xw', 'X.w', 'X..w', 'X..w', 'X..w', 'X..w', 'X.w', 'Xw'] },
  baton: { prise: [1, 8], lignes: ['.qq', 'qQQq', 'qQQq', '.qq', '.w', '.w', '.w', '.w', '.w', '.w', '.w', '.w'] },
  batonVert: { prise: [1, 8], lignes: ['.ff', 'fFFf', 'fFFf', '.ff', '.W', '.W', '.W', '.W', '.W', '.W', '.W', '.W'] },
  branche: { prise: [1, 8], lignes: ['.vv', 'vVv', '.wv', '.w', '.w', '.w', '.w', '.w', '.w', '.w'] },
  massue: { prise: [1, 5], lignes: ['.ww', 'wWWw', 'wWWw', '.ww', '.w', '.w'] },
  baguette: { prise: [0, 3], lignes: ['..x', '.w', 'w', 'w'] },
  griffes: { prise: [0, 2], lignes: ['.x.x', 'x.x', 'xx'] },
  hallebarde: { prise: [2, 11], lignes: ['..m', '.mmy', 'mmmyo', '.mmy', '..w', '..w', '..w', '..w', '..w', '..w', '..w', '..w', '..w', '..w'] },
  griffesSang: { prise: [0, 2], lignes: ['.r.r', 'r.r', 'ss'] },
  batonLiche: { prise: [1, 9], lignes: ['x.x', 'xqx', 'qQq', 'xqx', '.x', '.W', '.W', '.W', '.W', '.W', '.W', '.W', '.W'] },
};

// Accessoires dessinés devant (ou derrière) le corps, en coordonnées du gabarit.
const ACC = {
  casque: { x: 0, y: 0, lignes: ['......oooo', '.....ommmmo', '....ommmmmmo', '....oMMMMMMo'] },
  capuche: { x: 0, y: 0, lignes: ['......oooo', '.....occcco', '....occcccco', '....occ', '....oc', '....oc'] },
  chapeauPaille: { x: 0, y: 0, lignes: ['......oooo', '.....oyyyyo', '..oyyyyyyyyyyo'] },
  casqueMineur: { x: 0, y: 0, lignes: ['......oooo', '.....oyyyyo', '....oyyyyyyoF'] },
  bouclier: { x: 10, y: 8, lignes: ['.oooo.', 'ommmmo', 'omyymo', 'omyymo', 'ommmmo', 'ommmmo', '.ommo.', '..oo..'] },
  panier: { x: 1, y: 9, derriere: true, lignes: ['oooo', 'oyXyo', 'oXyXo', 'oyXyo', '.ooo'] },
  plumes: { x: 4, y: -3, lignes: ['R.y.R', 'R.y.R', '.RyR.'] },
  coiffeOs: { x: 3, y: -4, lignes: ['x..x..x', 'x..x..x', 'xx.x.xx', '.xxxxx.'] },
  plastron: { x: 5, y: 7, lignes: ['.xx.', 'xXXx', '.xx.'] },
  tambour: { x: 8, y: 7, lignes: ['.oooo.', 'oxxxxo', 'owwwwo', 'oWwwWo', '.oooo.'] },
  capeChef: { x: 0, y: 7, derriere: true, lignes: ['..RR', '.RRR', '.RRR', 'RRRR', 'RRRR', 'RRR.'] },
  brasTendus: { x: 11, y: 9, lignes: ['osSSo', 'ossssSo', '.ooooo'] },
  haillons: { x: 4, y: 13, lignes: ['c.c.cc', '.c..c'] },
  casqueAncien: { x: 0, y: -1, lignes: ['......oyo', '.....oyyyo', '....oyyyyyyo', '....oWyyyyWo', '....oW', '....oW'] },
  couronne: { x: 4, y: -2, lignes: ['y.y.y', 'yqyqy', 'yyyyy'] },
  collier: { x: 6, y: 8, lignes: ['rrrr'] },
  chaines: { x: 4, y: 13, lignes: ['M.M', '.M.M'] },
  // Le Maître du sceau : cheveux tirés, haut col rouge, longue cape et sceau de cire noire sur la poitrine.
  capeVampire: { x: 0, y: 6, derriere: true, lignes: ['..RR', '.zRRR', '.zzRR', '.zzRR', 'zzzRR', 'zzzRR', 'zzzRR', 'zzzRR', 'zzzRR', 'zzzRR', 'zzzRR', 'zzRRR', 'zzRRR', 'zzRRR', 'zRRR'] },
  colVampire: { x: 3, y: 5, lignes: ['R', 'RR', '.RR....R', '..RR..RR'] },
  sceau: { x: 7, y: 10, lignes: ['.y.', 'yzy', '.y.'] },
  crocs: { x: 9, y: 6, lignes: ['k'] },
  capuchonLiche: { x: 0, y: 0, lignes: ['......oooo', '.....occcco', '....occ....', '....oc', '....oc', '....oc'] },
};

// Forme de la cape des héros, derrière le dos (gabarit humain).
const CAPE = {
  x: 0, y: 8, lignes: ['...kk', '..kkk', '..kkk', '.kkkk', '.kkkK', '.kkkk', 'kkkkK', 'kkkkk', 'kkkKk', 'kkkk', 'Kkk'],
};

// ---------------------------------------------------------------------------
// Personnages. style : 'melee' (l'arme pivote vers l'avant), 'tir', 'sort', 'morsure'.

const PERSONNAGES = {
  // Héros : un sprite par rôle, avec une cape teintée selon la rareté.
  'hero-tank': { corps: HUMAIN, style: 'melee', arme: 'epee', acc: ['casque', 'bouclier'], cape: true,
    pal: { c: '#4f6d8a', C: '#3b5269' } },
  'hero-melee': { corps: HUMAIN, style: 'melee', arme: 'epee', cape: true,
    pal: { c: '#8a3b2e', C: '#6a2b22', h: '#2e1f14' } },
  'hero-distance': { corps: HUMAIN, style: 'tir', arme: 'arc', acc: ['capuche'], cape: true,
    pal: { c: '#4b6b3a', C: '#36502a' } },
  'hero-mage': { corps: ROBE, style: 'sort', arme: 'baton', acc: ['capuche'], cape: true,
    pal: { c: '#4b3a7a', C: '#36295c' } },
  'hero-soutien': { corps: ROBE, style: 'sort', arme: 'branche', cape: true,
    pal: { c: '#d8cfb8', C: '#a89f88', h: '#c9a04a' } },

  // Troupes : les cinq classes communes.
  'troop-farmer': { corps: HUMAIN, style: 'melee', arme: 'fourche', acc: ['chapeauPaille'],
    pal: { c: '#9a7b4f', C: '#7a5f3a', p: '#5a6b8a' } },
  'troop-lumberjack': { corps: HUMAIN, style: 'melee', arme: 'hache',
    pal: { c: '#a8322b', C: '#7f2420', h: '#7a3a1a' } },
  'troop-hunter': { corps: HUMAIN, style: 'tir', arme: 'arc', acc: ['capuche'],
    pal: { c: '#6b5a3a', C: '#4f4228' } },
  'troop-herbGatherer': { corps: HUMAIN, style: 'sort', arme: 'branche', acc: ['panier'],
    pal: { c: '#5f7d4a', C: '#465d36', h: '#a87a3a' } },
  'troop-miner': { corps: HUMAIN, style: 'melee', arme: 'pioche', acc: ['casqueMineur'],
    pal: { c: '#5a5550', C: '#3f3b38' } },

  // Monstres du Wasteland
  gobelinEclaireur: { corps: GOBELIN, style: 'tir', arme: 'arc', pal: { c: '#5a4a30', C: '#433722' } },
  gobelinGuerrier: { corps: GOBELIN, style: 'melee', arme: 'massue', acc: ['plastron'], pal: { c: '#6b4a2b', C: '#4f3520' } },
  chamanGobelin: { corps: GOBELIN, style: 'sort', arme: 'batonVert', acc: ['plumes'], pal: { c: '#3e4a2a', C: '#2c351e' } },
  tambourGobelin: { corps: GOBELIN, style: 'melee', arme: 'baguette', acc: ['tambour'], pal: { c: '#6b4a2b', C: '#4f3520' } },
  chefGobelin: { corps: GOBELIN, style: 'sort', arme: 'batonVert', acc: ['capeChef', 'coiffeOs'],
    pal: { c: '#3a2a4a', C: '#2a1e36', g: '#5f9e32', G: '#3f6d20' } },
  loupWasteland: { corps: LOUP, style: 'morsure', pal: {} },

  // La légion du Fossoyeur
  squelette: { corps: SQUELETTE, style: 'melee', arme: 'epee', pal: { m: '#9a8a7a', M: '#6e6052', x: '#e8dcc0' } },
  squeletteArcher: { corps: SQUELETTE, style: 'tir', arme: 'arc', pal: { m: '#9a8a7a', M: '#6e6052', x: '#e8dcc0', w: '#6a3a1a', X: '#d8ccb0' } },
  loupSquelette: { corps: LOUP_OS, style: 'morsure', pal: { n: '#e8dcc0', N: '#a89c80', r: '#c070ff', x: '#e8dcc0' } },
  zombie: { corps: HUMAIN, style: 'melee', acc: ['brasTendus', 'haillons'],
    pal: { s: '#8fa07a', S: '#6d7d5a', h: '#3a3a2a', c: '#5a5040', C: '#423a2e', p: '#3d3a35', e: '#d8e860' } },
  goule: { corps: GOBELIN, style: 'melee', arme: 'griffes',
    pal: { g: '#a8a898', G: '#7d7d70', c: '#3a3530', C: '#2a2622', x: '#e8e0c8' } },
  gardienAncien: { corps: HUMAIN, style: 'melee', arme: 'hallebarde', acc: ['casqueAncien'],
    pal: { s: '#9aa0a8', S: '#747a82', e: '#7cd6ff', c: '#8a6a3a', C: '#6a4f2a', p: '#5a4a32', b: '#3a3024', l: '#c9a04a', y: '#b8893a', W: '#6a4f2a' } },
  liche: { corps: ROBE, style: 'sort', arme: 'batonLiche', acc: ['capuchonLiche', 'couronne'],
    pal: { s: '#d8d0c0', S: '#aaa090', h: '#2e2438', e: '#c070ff', c: '#2e2438', C: '#1f1828', l: '#5a3a7a', q: '#b06aff', Q: '#f0dcff' } },

  // La cour du Maître du sceau
  serviteurAsservi: { corps: HUMAIN, style: 'melee', arme: 'epee', acc: ['collier', 'chaines'],
    pal: { s: '#cdb8a8', S: '#a08a7c', h: '#4a4038', e: '#ff3b4a', c: '#54404a', C: '#3c2d35', p: '#3a343c', r: '#a01830' } },
  chauveSouris: { corps: CHAUVE_SOURIS, style: 'morsure', pal: { n: '#6a4a58', N: '#46303c', r: '#ff3b4a' } },
  maitreSceau: { corps: HUMAIN, style: 'melee', arme: 'griffesSang', acc: ['capeVampire', 'colVampire', 'sceau', 'crocs'],
    pal: { s: '#ece4e6', S: '#bdaeb6', h: '#15101a', e: '#ff2038', c: '#2a2230', C: '#1b1520', p: '#1e1824', b: '#120e16', l: '#c9a04a',
      R: '#9c1a30', z: '#1a1218', r: '#ff3048' } },
};

// ---------------------------------------------------------------------------
// Dessin

const hex = (h) => [parseInt(h.slice(1, 3), 16), parseInt(h.slice(3, 5), 16), parseInt(h.slice(5, 7), 16)];

/** Une image vide : un tableau de couleurs (ou null). */
const image = (w = T, h = T) => Array.from({ length: h }, () => Array(w).fill(null));

const tamponner = (img, lignes, x, y, pal, filtre = () => true) => {
  lignes.forEach((ligne, j) => {
    [...ligne].forEach((ch, i) => {
      if (ch === '.' || ch === ' ' || !filtre(j)) return;
      const px = x + i;
      const py = y + j;
      if (py < 0 || py >= img.length || px < 0 || px >= img[0].length) return;
      img[py][px] = pal[ch] ?? BASE[ch] ?? '#ff00ff';
    });
  });
};

/** Rotation d'un quart de tour horaire : une arme dressée pointe alors vers l'avant. */
const pivoter = (arme) => {
  const h = arme.lignes.length;
  const w = Math.max(...arme.lignes.map((l) => l.length));
  const grille = arme.lignes.map((l) => l.padEnd(w, '.'));
  const lignes = Array.from({ length: w }, (_, i) => Array.from({ length: h }, (_, j) => grille[h - 1 - j][i]).join(''));
  const [px, py] = arme.prise;
  return { lignes, prise: [h - 1 - py, px] };
};

/** Décalages de chaque image selon le style d'attaque. */
const pose = (style, frame) => {
  const respire = frame === 1 ? 1 : 0;
  switch (frame) {
    case 2: return { dx: -1, respire: 0, arme: { dx: -2, dy: -1, pivot: false } };
    case 3: return {
      dx: style === 'melee' || style === 'morsure' ? 2 : 0,
      respire: 0,
      arme: { dx: style === 'sort' ? 0 : 1, dy: style === 'sort' ? -2 : 0, pivot: style === 'melee' },
    };
    default: return { dx: 0, respire, arme: { dx: 0, dy: 0, pivot: false } };
  }
};

const origine = (corps) => {
  const w = Math.max(...corps.lignes.map((l) => l.length));
  return [Math.floor((T - w) / 2), T - 1 - corps.lignes.length];
};

/** Une image d'un personnage (ou de sa cape seule). */
const dessinerImage = (def, frame, capeSeule = false) => {
  const img = image();
  const pal = { ...BASE, ...def.pal };
  const { corps } = def;
  const p = pose(def.style, frame);
  const [ox0, oy] = origine(corps);
  const ox = ox0 + p.dx;
  const haut = (j) => j < corps.jambes; // le haut du corps respire
  const accs = (def.acc ?? []).map((k) => ACC[k]);

  if (capeSeule) {
    tamponner(img, CAPE.lignes, ox + CAPE.x, oy + CAPE.y + p.respire, pal);
    return img;
  }

  for (const a of accs.filter((a) => a.derriere)) tamponner(img, a.lignes, ox + a.x, oy + a.y + p.respire, pal);
  // Le corps : jambes fixes, haut du corps qui respire.
  tamponner(img, corps.lignes, ox, oy, pal, (j) => !haut(j));
  tamponner(img, corps.lignes, ox, oy + p.respire, pal, haut);

  if (def.arme) {
    const brute = ARMES[def.arme];
    const arme = p.arme.pivot ? pivoter(brute) : brute;
    const [mx, my] = corps.main;
    tamponner(img, arme.lignes, ox + mx - arme.prise[0] + p.arme.dx, oy + my - arme.prise[1] + p.respire + p.arme.dy, pal);
  }
  for (const a of accs.filter((a) => !a.derriere)) tamponner(img, a.lignes, ox + a.x, oy + a.y + p.respire, pal);
  return img;
};

const bande = (images) => {
  const out = image(T * images.length, T);
  images.forEach((img, k) => img.forEach((ligne, y) => ligne.forEach((c, x) => (out[y][k * T + x] = c))));
  return out;
};

// --- Éléments fixes : mur, tour, huile ---

const aleatoire = (graine) => () => ((graine = (graine * 1664525 + 1013904223) % 4294967296) / 4294967296);

const murTuile = () => {
  const img = image();
  const rnd = aleatoire(7);
  const pierres = ['#7a6a55', '#6e5f4b', '#857461', '#6a5c4a'];
  for (let y = 0; y < T; y++) {
    const rang = Math.floor(y / 8);
    const decal = rang % 2 ? 8 : 0;
    for (let x = 0; x < T; x++) {
      const joint = y % 8 === 0 || (x + decal) % 16 === 0;
      const bloc = Math.floor((x + decal) / 16) + rang * 3;
      img[y][x] = joint ? '#3e342a' : pierres[(bloc * 7 + rang) % pierres.length];
      if (!joint && rnd() < 0.06) img[y][x] = '#5b4e3e';
      if (!joint && y % 8 === 1) img[y][x] = '#94826d';
    }
  }
  return img;
};

const tour = () => {
  const img = image();
  const pal = { a: '#857461', A: '#6a5c4a', d: '#2a221a' };
  tamponner(img, [
    '........oo..oo..oo..oo',
    '........oaa.oaa.oaa.oo',
    '........oaaooaaooaaoao',
    '.......oaaaaaaaaaaaaaao',
    '.......oAAAAAAAAAAAAAAo',
    '........oaaaaaaaaaaaao',
    '........oaaaaaaaaaaaao',
    '........oaaaaaodaaaaao',
    '........oaaaaaodaaaaao',
    '........oAaaaaodaaaaAo',
    '........oaaaaaaaaaaaao',
    '........oaAaaaaaaaAaao',
    '........oaaaaaaaaaaaao',
    '........oaaaaaodaaaaao',
    '........oaaaaaodaaaaao',
    '........oAaaaaaaaaaaAo',
    '........oaaaaaaaaaaaao',
    '........oaaAaaaaaAaaao',
    '........oaaaaaaaaaaaao',
    '.......oaaaaaaaaaaaaaao',
    '.......oAAAAAAAAAAAAAAo',
    '.......oooooooooooooooo',
  ], -3, 9, { ...BASE, ...pal });
  return img;
};

const huile = () => {
  const img = image();
  const pal = { a: '#2a2a2e', A: '#44444c', h: '#ff9a3a', H: '#ffd36b', i: '#ff5a1f', u: '#6b6b6b' };
  tamponner(img, [
    '..........u...u',
    '...........u.u',
    '.......ooooooooooo',
    '......oHhhhhhhhhhHo',
    '......oAaaaaaaaaaAo',
    '.....oaaaaaaaaaaaaao',
    '.....oaAaaaaaaaaaAao',
    '.....oaaaaaaaaaaaaao',
    '......oaaaaaaaaaaao',
    '......oaAaaaaaaaAao',
    '.......oaaaaaaaaao',
    '........ooooooooo',
    '.......i..h.i..h.i',
    '......iHi.hHi.ihHi',
    '.....iHHhihHHihHHHi',
    '....oooooooooooooooo',
  ], 0, 15, { ...BASE, ...pal });
  return img;
};

/** Le phylactère : une gemme violette sur un socle d'os, qui pulse. */
const phylactere = (frame) => {
  const img = image();
  const lueur = frame % 2 ? { q: '#c88aff', Q: '#ffffff', z: '#7a3ac0' } : { q: '#a060f0', Q: '#f0dcff', z: '#5a2a90' };
  tamponner(img, [
    '.......z....z',
    '.........z',
    '.......oooo',
    '......oqQqqo',
    '.....oqQQqqqo',
    '.....oqqqqqzo',
    '......oqqqzo',
    '.......oqzo',
    '........oo',
    '......oxxxxo',
    '.....oxXxxXxo',
    '......oxxxxo',
    '......oXxxXo',
    '.....oxxxxxxo',
    '....oXxxXXxxXo',
    '....oooooooooo',
  ], 9, 15, { ...BASE, ...lueur });
  return img;
};

// --- Décor du champ de bataille ---

/** Tuile de sol du Wasteland (se répète sans couture). */
const solTuile = () => {
  const img = image();
  const rnd = aleatoire(21);
  const tons = ['#4a3d2c', '#463a2a', '#4f412f', '#4a3d2c', '#433728'];
  for (let y = 0; y < T; y++) for (let x = 0; x < T; x++) {
    const r = rnd();
    img[y][x] = r < 0.04 ? '#5c4d38' : r < 0.07 ? '#3a3024' : tons[Math.floor(rnd() * tons.length)];
  }
  // une fissure
  [[4, 20], [5, 20], [6, 21], [7, 21], [8, 22], [9, 22], [10, 23], [8, 21]].forEach(([x, y]) => (img[y][x] = '#2e261c'));
  // touffes d'herbe sèche
  for (const [x, y] of [[22, 8], [24, 7], [23, 9], [14, 28], [16, 27]]) {
    img[y][x] = '#7a6a3a';
    img[y - 1][x] = '#8f7d45';
  }
  return img;
};

/** Éléments posés sur le terrain : arbre mort, rocher, ossements, buisson sec. */
const DECOR = [
  { // arbre mort
    pal: { t: '#3a2c1e', T: '#2a2016' },
    lignes: [
      '..........o.........o',
      '.........ot.......ot',
      '...o.....ot.o....ot',
      '...oto...ottto..ot',
      '.....oto.otto..oto',
      '......otottto.ot',
      '.......otttttoto',
      '........otTtto',
      '.........otTto',
      '.........otTto',
      '.........otTto',
      '.........otTto',
      '........otTTto',
      '.......ottTTtto',
      '......ootttttoo',
    ],
    x: 6, y: 16,
  },
  { // rocher
    pal: { a: '#6a5c4a', A: '#54493a', d: '#857461' },
    lignes: ['....oooooo', '..ooddaaaoo', '.odaaaaaaAAo', 'odaaaaaaaAAAo', 'oaaaaaaaAAAAo', '.ooAAAAAAAoo', '...oooooooo'],
    x: 9, y: 24,
  },
  { // ossements
    pal: {},
    lignes: ['...oo', '..oxxo.....o.o', '.oxXxxo...oxoxo', '.oxooxo..oxxxxxo', '..oxxo....oXxXo', 'oxxxxxxxxxo.oo', '.ooooooooo'],
    x: 8, y: 24,
  },
  { // buisson sec
    pal: { u: '#6b5a33', U: '#54462a' },
    lignes: ['...o..o.o', '.o.uo.uou.o', '..uuo.uuo.u', '.ouuuouuuuo', 'ouuUuuuUuuo', '.ouUUUUUuo', '..ooooooo'],
    x: 10, y: 24,
  },
];

const decor = (d) => {
  const img = image();
  tamponner(img, d.lignes, d.x, d.y, { ...BASE, ...d.pal });
  return img;
};

// ---------------------------------------------------------------------------
// Écriture

const ecrirePng = (chemin, img, echelle = 1) => {
  const h = img.length * echelle;
  const w = img[0].length * echelle;
  const png = new PNG({ width: w, height: h });
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const c = img[Math.floor(y / echelle)][Math.floor(x / echelle)];
      const i = (y * w + x) * 4;
      if (c) {
        const [r, g, b] = hex(c);
        png.data[i] = r; png.data[i + 1] = g; png.data[i + 2] = b; png.data[i + 3] = 255;
      } else {
        png.data[i + 3] = 0;
      }
    }
  }
  mkdirSync(dirname(chemin), { recursive: true });
  writeFileSync(chemin, PNG.sync.write(png));
};

const fichiers = [];
for (const [cle, def] of Object.entries(PERSONNAGES)) {
  fichiers.push([`${cle}.png`, bande(Array.from({ length: FRAMES }, (_, f) => dessinerImage(def, f)))]);
  if (def.cape) fichiers.push([`${cle}-cape.png`, bande(Array.from({ length: FRAMES }, (_, f) => dessinerImage(def, f, true)))]);
}
fichiers.push(['mur.png', murTuile()], ['tour.png', tour()], ['huile.png', huile()]);
fichiers.push(['phylactere.png', bande([0, 1, 0, 1].map(phylactere))]);
fichiers.push(['sol.png', solTuile()], ['decor.png', bande(DECOR.map(decor))]);
// Icône de l'onglet du navigateur : le chef gobelin.
fichiers.push(['../favicon.png', dessinerImage(PERSONNAGES.chefGobelin, 0)]);

let crees = 0;
for (const [nom, img] of fichiers) {
  const chemin = join(SORTIE, nom);
  if (existsSync(chemin) && !FORCE) continue;
  ecrirePng(chemin, img);
  crees++;
}
console.log(`${crees} sprite(s) créé(s), ${fichiers.length - crees} déjà présent(s) laissé(s) tel(s) quel(s) dans public/sprites/.`);

// Planche d'aperçu (agrandie ×4) : chaque personnage avec ses 4 images.
if (APERCU) {
  const persos = Object.entries(PERSONNAGES);
  const planche = image(T * FRAMES + T, T * persos.length + T);
  persos.forEach(([, def], k) => {
    for (let f = 0; f < FRAMES; f++) {
      const cape = def.cape ? dessinerImage(def, f, true) : null;
      const img = dessinerImage(def, f);
      for (let y = 0; y < T; y++) for (let x = 0; x < T; x++) {
        const c = img[y][x] ?? (cape?.[y][x] ? '#b03a8a' : null);
        if (c) planche[k * T + y][f * T + x] = c;
      }
    }
  });
  [murTuile(), tour(), huile()].forEach((img, k) => img.forEach((l, y) => l.forEach((c, x) => {
    if (c) planche[k * T + y][FRAMES * T + x] = c;
  })));
  const fond = planche.map((l) => l.map((c) => c ?? '#241d16'));
  ecrirePng(APERCU, fond, 4);
  console.log(`Aperçu : ${APERCU}`);
}
