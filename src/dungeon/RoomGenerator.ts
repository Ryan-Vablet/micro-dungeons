import { Room } from './Room.js';
import { TileType } from './TileTypes.js';
import { GAME_CONFIG } from '../core/Config.js';

export class RoomGenerator {
  static generateBasicRoom(width: number, height: number): Room {
    const room = new Room(width, height);
    
    // Create walls around the edges
    this.createWalls(room);
    
    // Add some random obstacles
    this.addRandomObstacles(room);
    
    return room;
  }

  private static createWalls(room: Room): void {
    // Top and bottom walls
    for (let x = 0; x < room.width; x++) {
      room.setTile(x, 0, TileType.WALL);
      room.setTile(x, room.height - 1, TileType.WALL);
    }
    
    // Left and right walls
    for (let y = 0; y < room.height; y++) {
      room.setTile(0, y, TileType.WALL);
      room.setTile(room.width - 1, y, TileType.WALL);
    }
  }

  private static addRandomObstacles(room: Room): void {
    const obstacleCount = Math.floor(room.width * room.height * 0.05); // 5% obstacles
    let placed = 0;
    
    while (placed < obstacleCount) {
      const x = Math.floor(Math.random() * (room.width - 2)) + 1; // Avoid edges
      const y = Math.floor(Math.random() * (room.height - 2)) + 1; // Avoid edges
      
      // Don't place obstacles on starting position or too close to edges
      if (x !== GAME_CONFIG.PLAYER_START_X || y !== GAME_CONFIG.PLAYER_START_Y) {
        const currentTile = room.getTile(x, y);
        if (currentTile && currentTile.type === TileType.FLOOR) {
          room.setTile(x, y, TileType.OBSTACLE);
          placed++;
        }
      }
    }
  }

  static generateRoomWithEnemySpawns(width: number, height: number, enemyCount: number): {
    room: Room;
    enemySpawnPositions: { x: number; y: number }[];
  } {
    const room = this.generateBasicRoom(width, height);
    const spawnPositions = this.getRandomSpawnPositions(room, enemyCount);
    
    return {
      room,
      enemySpawnPositions: spawnPositions,
    };
  }

  private static getRandomSpawnPositions(room: Room, count: number): { x: number; y: number }[] {
    const positions: { x: number; y: number }[] = [];
    const walkableTiles = room.getWalkableTiles();
    
    // Filter out player start position
    const validTiles = walkableTiles.filter(
      tile => tile.x !== GAME_CONFIG.PLAYER_START_X || tile.y !== GAME_CONFIG.PLAYER_START_Y
    );
    
    // Shuffle and pick positions
    for (let i = validTiles.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [validTiles[i], validTiles[j]] = [validTiles[j], validTiles[i]];
    }
    
    // Take the first 'count' positions
    for (let i = 0; i < Math.min(count, validTiles.length); i++) {
      positions.push({
        x: validTiles[i].x,
        y: validTiles[i].y,
      });
    }
    
    return positions;
  }

  static generateStandardDungeonRoom(): {
    room: Room;
    enemySpawnPositions: { x: number; y: number }[];
  } {
    return this.generateRoomWithEnemySpawns(
      GAME_CONFIG.GRID_SIZE,
      GAME_CONFIG.GRID_SIZE,
      GAME_CONFIG.ENEMY_COUNT
    );
  }
}
