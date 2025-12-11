export enum TileType {
  FLOOR = 'FLOOR',
  WALL = 'WALL',
  OBSTACLE = 'OBSTACLE',
}

export interface Tile {
  type: TileType;
  x: number;
  y: number;
  isWalkable: boolean;
}

export class TileFactory {
  static createTile(type: TileType, x: number, y: number): Tile {
    return {
      type,
      x,
      y,
      isWalkable: type !== TileType.WALL && type !== TileType.OBSTACLE,
    };
  }

  static isWalkable(tile: Tile): boolean {
    return tile.isWalkable;
  }

  static getTileColor(type: TileType): number {
    switch (type) {
      case TileType.FLOOR:
        return 0xE8E8E8; // Light gray
      case TileType.WALL:
        return 0x4A4A4A; // Dark gray
      case TileType.OBSTACLE:
        return 0x8B4513; // Brown
      default:
        return 0x000000; // Black (unknown)
    }
  }
}
