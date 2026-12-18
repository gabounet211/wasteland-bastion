import Phaser from 'phaser';
import { createInitialState, type GameState } from '../game/state';
import { charger, effacerSauvegarde, sauvegarder } from '../game/save';
import { genererDestinations } from '../game/sorties';
import { genererOffres } from '../game/tavern';
import { STAT_KEYS, STAT_LABEL, type Stats } from '../data/stats';

export const FONT = 'Georgia, serif';

export const COLORS = {
  fond: 0x14110d,
  sable: 0xd9b36c,
  texte: '#f1e6cf',
  texteDoux: '#a8987a',
  sableTexte: '#d9b36c',
  danger: '#e0644f',
} as const;

const STATE_KEY = 'state';

/** L'état partagé entre les scènes vit dans le registre de Phaser. */
export const getState = (scene: Phaser.Scene): GameState => {
  let s = scene.registry.get(STATE_KEY) as GameState | undefined;
  if (!s) {
    s = charger() ?? genererDestinations(genererOffres(createInitialState()));
    scene.registry.set(STATE_KEY, s);
  }
  return s;
};

/** Remplace l'état et sauvegarde la partie. */
export const setState = (scene: Phaser.Scene, s: GameState): void => {
  scene.registry.set(STATE_KEY, s);
  sauvegarder(s);
};

/** Efface la partie en cours (nouvelle partie). */
export const nouvellePartie = (scene: Phaser.Scene): void => {
  effacerSauvegarde();
  scene.registry.remove(STATE_KEY);
};

/** Bouton texte simple, en attendant de vrais visuels. */
export const button = (
  scene: Phaser.Scene,
  x: number,
  y: number,
  label: string,
  onClick: () => void,
  fontSize = 22,
): Phaser.GameObjects.Text => {
  const t = scene.add
    .text(x, y, label, {
      fontFamily: 'Georgia, serif',
      fontSize: `${fontSize}px`,
      color: COLORS.texte,
      backgroundColor: '#3a2f22',
      padding: { x: 18, y: 10 },
    })
    .setOrigin(0.5)
    .setInteractive({ useHandCursor: true });
  t.on('pointerover', () => t.setBackgroundColor('#5a4630'));
  t.on('pointerout', () => t.setBackgroundColor('#3a2f22'));
  t.on('pointerup', onClick);
  return t;
};

/** « PV 45  Att 10  Déf 4 … » */
export const statsLine = (st: Stats): string => STAT_KEYS.map((k) => `${STAT_LABEL[k]} ${st[k]}`).join('  ');
