// Chargement et affichage des sprites pixel art (public/sprites/, créés par tools/sprites.mjs).

import Phaser from 'phaser';
import { classById, TIER_COLOR } from '../data/classes';
import { monsterById } from '../data/monsters';
import { effectifRestant, type Combatant } from '../game/battle';
import { COLORS, FONT } from './ui';

const PERSONNAGES = [
  'hero-tank', 'hero-melee', 'hero-distance', 'hero-mage', 'hero-soutien',
  'troop-farmer', 'troop-lumberjack', 'troop-hunter', 'troop-herbGatherer', 'troop-miner',
  'gobelinEclaireur', 'gobelinGuerrier', 'chamanGobelin', 'tambourGobelin', 'chefGobelin', 'loupWasteland',
  'squelette', 'squeletteArcher', 'loupSquelette', 'zombie', 'goule', 'gardienAncien', 'liche', 'phylactere',
  'serviteurAsservi', 'chauveSouris', 'maitreSceau',
];
const CAPES = PERSONNAGES.filter((k) => k.startsWith('hero-')).map((k) => `${k}-cape`);
const FIXES = ['mur', 'tour', 'huile', 'sol'];
const DECORS = ['decor'];

/** Agrandissement des pixels (32 px → 96 px à l'écran). */
export const ECHELLE = 3;

/** Hauteur réelle (en pixels du dessin) de chaque silhouette, pour placer la barre de PV au-dessus. */
const hauteurDessin = (cle: string): number =>
  cle.startsWith('hero-') || cle.startsWith('troop-') || ['squelette', 'squeletteArcher', 'zombie', 'gardienAncien', 'serviteurAsservi', 'maitreSceau'].includes(cle) ? 22
    : cle === 'liche' ? 24 : cle === 'loupWasteland' || cle === 'loupSquelette' ? 14 : cle === 'chefGobelin' ? 20 : cle === 'chamanGobelin' ? 19 : cle === 'chauveSouris' ? 23 : 16;

export const chargerSprites = (scene: Phaser.Scene): void => {
  for (const k of [...PERSONNAGES, ...CAPES]) scene.load.spritesheet(k, `sprites/${k}.png`, { frameWidth: 32, frameHeight: 32 });
  for (const k of FIXES) scene.load.image(k, `sprites/${k}.png`);
  for (const k of DECORS) scene.load.spritesheet(k, `sprites/${k}.png`, { frameWidth: 32, frameHeight: 32 });
};

/** Pixels nets (pas de flou à l'agrandissement) et animations d'attente et d'attaque. */
export const preparerSprites = (scene: Phaser.Scene): void => {
  for (const k of [...PERSONNAGES, ...CAPES, ...FIXES, ...DECORS]) {
    if (scene.textures.exists(k)) scene.textures.get(k).setFilter(Phaser.Textures.FilterMode.NEAREST);
  }
  for (const k of [...PERSONNAGES, ...CAPES]) {
    if (!scene.textures.exists(k) || scene.anims.exists(`${k}-attente`)) continue;
    scene.anims.create({ key: `${k}-attente`, frames: scene.anims.generateFrameNumbers(k, { frames: [0, 1] }), frameRate: 2, repeat: -1 });
    scene.anims.create({ key: `${k}-attaque`, frames: scene.anims.generateFrameNumbers(k, { frames: [2, 3, 3] }), frameRate: 9 });
  }
};

/** Quel sprite pour quelle unité. */
export const cleSprite = (u: Combatant): string => {
  if (u.kind === 'heros') return `hero-${u.role}`;
  if (u.kind === 'troupe') return `troop-${u.classId}`;
  return String(u.refId);
};

const estChef = (u: Combatant): boolean => u.kind === 'monstre' && !!monsterById(String(u.refId)).chef;

export interface Visuel {
  root: Phaser.GameObjects.Container;
  bar: Phaser.GameObjects.Rectangle;
  info: Phaser.GameObjects.Text;
  /** Silhouettes animées (plusieurs pour une troupe). */
  corps: Phaser.GameObjects.Sprite[];
  capes: Phaser.GameObjects.Sprite[];
  /** Le mur et les défenses ne bougent pas. */
  fixe?: boolean;
  tombe?: boolean;
}

/** Positions des silhouettes d'une troupe : un petit groupe serré. */
const GROUPE = [[0, 0], [-20, -12], [18, -13], [-33, 6], [30, 5]];

/** Figures affichées pour une troupe : une silhouette pour deux soldats. */
export const figuresTroupe = (u: Combatant): number => Math.min(GROUPE.length, Math.ceil(effectifRestant(u) / 2));

export const creerVisuel = (scene: Phaser.Scene, u: Combatant, x: number, y: number): Visuel => {
  const joueur = u.side === 'joueur';
  const cle = cleSprite(u);
  const chef = estChef(u);
  const echelle = chef ? ECHELLE * 1.5 : ECHELLE;
  const enfants: Phaser.GameObjects.GameObject[] = [];
  const corps: Phaser.GameObjects.Sprite[] = [];
  const capes: Phaser.GameObjects.Sprite[] = [];

  const n = u.kind === 'troupe' ? figuresTroupe(u) : 1;
  const ordre = GROUPE.slice(0, n).map((p, i) => ({ p, i })).sort((a, b) => a.p[1] - b.p[1]); // les plus hauts derrière
  for (const { p } of ordre) {
    const [dx, dy] = p;
    if (u.kind === 'heros') {
      const cape = scene.add.sprite(dx, 22 + dy, `${cle}-cape`).setOrigin(0.5, 1).setScale(echelle)
        .setTint(Phaser.Display.Color.HexStringToColor(TIER_COLOR[classById(String(u.classId)).tier]).color);
      capes.push(cape);
      enfants.push(cape);
    }
    const s = scene.add.sprite(dx, 22 + dy, cle).setOrigin(0.5, 1).setScale(echelle).setFlipX(!joueur);
    corps.push(s);
    enfants.push(s);
  }
  // Désynchronise les respirations
  [...corps, ...capes].forEach((s) => s.play({ key: `${s.texture.key}-attente`, startFrame: Math.random() < 0.5 ? 0 : 1 }));

  // Au-dessus des têtes (le rang arrière d'une troupe est plus haut).
  const haut = 22 - hauteurDessin(cle) * echelle - (u.kind === 'troupe' ? 26 : 12);
  const fond = scene.add.rectangle(-23, haut, 46, 5, 0x2a2018).setOrigin(0, 0.5);
  const bar = scene.add.rectangle(-23, haut, 46, 5, joueur ? 0x7fc27a : 0xe0644f).setOrigin(0, 0.5);
  const nom = scene.add.text(0, 22, u.nom.replace('Troupe de ', ''), {
    fontFamily: FONT, fontSize: '12px', color: COLORS.texte, stroke: '#14110d', strokeThickness: 3,
  }).setOrigin(0.5, 0);
  const info = scene.add.text(26, haut, u.kind === 'troupe' ? `${effectifRestant(u)}` : '', {
    fontFamily: FONT, fontSize: '13px', color: '#ffffff', stroke: '#14110d', strokeThickness: 3,
  }).setOrigin(0, 0.5);
  const root = scene.add.container(x, y, [...enfants, fond, bar, nom, info]).setDepth(y);
  return { root, bar, info, corps, capes };
};

/** Joue l'attaque puis revient à l'attente. */
export const animerAttaque = (v: Visuel): void => {
  [...v.corps, ...v.capes].forEach((s, i) => {
    if (!s.visible) return;
    const go = () => {
      s.play(`${s.texture.key}-attaque`);
      s.once(Phaser.Animations.Events.ANIMATION_COMPLETE, () => s.play(`${s.texture.key}-attente`));
    };
    if (i === 0) go();
    else s.scene.time.delayedCall(40 * (i % GROUPE.length), go);
  });
};

/** Bref reflet rouge quand l'unité est touchée (pas plus d'un toutes les 150 ms). */
export const flasher = (v: Visuel): void => {
  const scene = v.root.scene;
  if (!scene || scene.time.now - ((v.root.getData('flash') as number) ?? -1e9) < 150) return;
  v.root.setData('flash', scene.time.now);
  for (const s of v.corps) {
    s.setTint(0xff8a7a);
    scene.time.delayedCall(90, () => s.clearTint());
  }
};

/** Une troupe perd des silhouettes à mesure qu'elle perd des soldats (celles de devant d'abord). */
export const ajusterGroupe = (scene: Phaser.Scene, v: Visuel, u: Combatant): void => {
  const debout = v.corps.filter((s) => s.getData('debout') !== false);
  for (let i = debout.length - 1; i >= Math.max(1, figuresTroupe(u)); i--) {
    const s = debout[i];
    s.setData('debout', false);
    s.stop();
    scene.tweens.add({ targets: s, angle: u.side === 'joueur' ? -85 : 85, alpha: 0, y: s.y + 6, duration: 350,
      onComplete: () => s.setVisible(false) });
  }
};

/** L'unité tombe. */
export const animerMort = (scene: Phaser.Scene, v: Visuel, u: Combatant): void => {
  if (v.tombe) return;
  v.tombe = true;
  for (const s of [...v.corps, ...v.capes]) s.stop();
  scene.tweens.add({ targets: [...v.corps, ...v.capes], angle: u.side === 'joueur' ? -85 : 85, y: '+=6', duration: 400 });
  scene.tweens.add({ targets: v.root, alpha: 0.35, duration: 400 });
};

/** Un mort relevé par la liche se remet debout. */
export const animerReleve = (scene: Phaser.Scene, v: Visuel): void => {
  v.tombe = false;
  scene.tweens.killTweensOf([...v.corps, ...v.capes, v.root]);
  scene.tweens.add({ targets: v.corps, angle: 0, y: 22, duration: 350 });
  scene.tweens.add({ targets: v.root, alpha: 1, duration: 350 });
  for (const s of v.corps) {
    s.setTint(0xc088ff);
    s.play(`${s.texture.key}-attente`);
    scene.time.delayedCall(400, () => s.clearTint());
  }
};

/** Flèche ou boule de feu d'un tireur ou d'un mage vers sa cible. */
export const tirer = (scene: Phaser.Scene, de: Visuel, vers: Visuel, u: Combatant): void => {
  const x0 = de.root.x + (u.side === 'joueur' ? 14 : -14);
  const y0 = de.root.y - 10;
  const x1 = vers.root.x;
  const y1 = vers.root.y - 10;
  const vert = u.side === 'ennemi' && (u.refId === 'chamanGobelin' || u.refId === 'chefGobelin');
  const violet = u.refId === 'liche';
  const [coeur, bord] = vert ? [0x7cff4a, 0xe0ffd0] : violet ? [0xb06aff, 0xf0dcff] : [0x7fb8ff, 0xe2f0ff];
  const projectile = u.role === 'mage' || (u.role === 'soutien' && u.kind === 'monstre')
    ? scene.add.circle(x0, y0, estChef(u) ? 7 : 5, coeur).setStrokeStyle(2, bord)
    : scene.add.rectangle(x0, y0, 12, 2, 0xe8dcc0).setRotation(Math.atan2(y1 - y0, x1 - x0));
  projectile.setDepth(1000);
  const duree = Math.min(380, 60 + Math.abs(x1 - x0) * 0.6);
  scene.tweens.add({ targets: projectile, x: x1, y: y1, duration: duree, onComplete: () => projectile.destroy() });
};

/**
 * Décor du champ de bataille : sol du Wasteland, horizon sombre,
 * arbres morts, rochers, ossements et buissons secs posés au hasard (mais toujours
 * les mêmes pour un même jour).
 */
export const dessinerDecor = (scene: Phaser.Scene, graine: number, avecMur: boolean): void => {
  const { width, height } = scene.scale;
  let g = graine * 9301 + 49297;
  const rnd = () => ((g = (g * 1664525 + 1013904223) % 4294967296) / 4294967296);

  const FOND = -10000; // tout le décor de fond passe derrière les combattants
  // Ciel nocturne et horizon
  scene.add.rectangle(width / 2, 75, width, 150, 0x17120e).setDepth(FOND);
  scene.add.rectangle(width / 2, 140, width, 20, 0x2a2018).setDepth(FOND);
  // Sol
  if (scene.textures.exists('sol')) {
    scene.add.tileSprite(width / 2, 150 + (height - 150) / 2, width, height - 150, 'sol').setTileScale(ECHELLE).setDepth(FOND);
  }
  // Brume au loin : le sol s'assombrit vers l'horizon
  for (let i = 0; i < 6; i++) scene.add.rectangle(width / 2, 150 + i * 12 + 6, width, 12, 0x17120e, 0.75 - i * 0.12).setDepth(FOND + 1);
  // Bas de l'écran un peu plus sombre
  scene.add.rectangle(width / 2, height - 30, width, 60, 0x14110d, 0.45).setDepth(FOND + 1);

  if (!scene.textures.exists('decor')) return;
  const xMin = avecMur ? 170 : 40;
  // Au fond, au-dessus des lignes de combat
  const fond = 4 + Math.floor(rnd() * 3);
  for (let i = 0; i < fond; i++) {
    const x = xMin + ((i + rnd() * 0.8) / fond) * (width - xMin - 40);
    const y = 168 + rnd() * 40;
    scene.add.image(x, y, 'decor', Math.floor(rnd() * 4)).setOrigin(0.5, 1).setScale(ECHELLE).setFlipX(rnd() < 0.5)
      .setAlpha(0.85).setDepth(FOND + 10 + y);
  }
  // Au premier plan, sous les combattants
  const devant = 2 + Math.floor(rnd() * 3);
  for (let i = 0; i < devant; i++) {
    const x = xMin + ((i + rnd() * 0.8) / devant) * (width - xMin - 40);
    const y = 700 + rnd() * 14;
    scene.add.image(x, y, 'decor', 1 + Math.floor(rnd() * 3)).setOrigin(0.5, 1).setScale(ECHELLE).setFlipX(rnd() < 0.5)
      .setDepth(y);
  }
};
