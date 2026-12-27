import Phaser from 'phaser';
import { BattleScene } from './scenes/BattleScene';
import { BootScene } from './scenes/BootScene';
import { ArmyScene } from './scenes/ArmyScene';
import { CityScene, DefenseScene } from './scenes/CityScene';
import { EvenementScene } from './scenes/EvenementScene';
import { EvolutionScene } from './scenes/EvolutionScene';
import { ForgeScene } from './scenes/ForgeScene';
import { GameOverScene } from './scenes/GameOverScene';
import { PassifScene } from './scenes/PassifScene';
import { SortieScene } from './scenes/SortieScene';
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
  scene: [BootScene, CityScene, DefenseScene, TavernScene, ArmyScene, SortieScene, EvolutionScene, PassifScene, EvenementScene, ForgeScene, BattleScene, GameOverScene],
});
