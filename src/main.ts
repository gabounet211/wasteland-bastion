import Phaser from 'phaser';
import { BattleScene } from './scenes/BattleScene';
import { ArmyScene } from './scenes/ArmyScene';
import { CityScene } from './scenes/CityScene';
import { TavernScene } from './scenes/TavernScene';
import { COLORS } from './scenes/ui';

new Phaser.Game({
  type: Phaser.AUTO,
  parent: 'game',
  backgroundColor: COLORS.fond,
  scale: {
    mode: Phaser.Scale.FIT,
    autoCenter: Phaser.Scale.CENTER_BOTH,
    width: 1280,
    height: 720,
  },
  scene: [CityScene, TavernScene, ArmyScene, BattleScene],
});
