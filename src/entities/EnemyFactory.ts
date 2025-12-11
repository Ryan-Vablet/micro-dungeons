import { Enemy, EnemyType } from './Enemy.js';
import { GAME_CONFIG } from '../core/Config.js';

export interface EnemySpawnData {
  x: number;
  y: number;
  type: EnemyType;
}

export class EnemyFactory {
  static createEnemy(spawnData: EnemySpawnData): Enemy {
    return new Enemy(spawnData.x, spawnData.y, spawnData.type);
  }

  static createEnemiesFromPositions(positions: { x: number; y: number }[]): Enemy[] {
    return positions.map(pos => 
      new Enemy(pos.x, pos.y, EnemyType.SLIME)
    );
  }

  static createRandomEnemy(x: number, y: number): Enemy {
    // For now, only create slimes. TODO: Add more enemy types
    return new Enemy(x, y, EnemyType.SLIME);
  }

  static createStandardEnemySet(spawnPositions: { x: number; y: number }[]): Enemy[] {
    return spawnPositions.map(pos => 
      this.createRandomEnemy(pos.x, pos.y)
    );
  }

  // TODO: Implement more complex enemy generation when more enemy types are added
  // TODO: Add difficulty scaling, boss enemies, etc.
}
