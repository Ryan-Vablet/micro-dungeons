import { Tile, TileType } from './TileTypes.js';

export class Room {
  private tiles: Tile[][];
  public readonly width: number;
  public readonly height: number;

  constructor(width: number, height: number) {
    this.width = width;
    this.height = height;
    this.tiles = [];
    this.initializeEmptyRoom();
  }

  private initializeEmptyRoom(): void {
    for (let y = 0; y < this.height; y++) {
      this.tiles[y] = [];
      for (let x = 0; x < this.width; x++) {
        this.tiles[y][x] = {
          type: TileType.FLOOR,
          x,
          y,
          isWalkable: true,
        };
      }
    }
  }

  public setTile(x: number, y: number, type: TileType): void {
    if (this.isValidPosition(x, y)) {
      this.tiles[y][x] = {
        type,
        x,
        y,
        isWalkable: type !== TileType.WALL && type !== TileType.OBSTACLE,
      };
    }
  }

  public getTile(x: number, y: number): Tile | null {
    if (this.isValidPosition(x, y)) {
      return this.tiles[y][x];
    }
    return null;
  }

  public isValidPosition(x: number, y: number): boolean {
    return x >= 0 && x < this.width && y >= 0 && y < this.height;
  }

  public isWalkable(x: number, y: number): boolean {
    const tile = this.getTile(x, y);
    return tile ? tile.isWalkable : false;
  }

  public getAllTiles(): Tile[] {
    const allTiles: Tile[] = [];
    for (let y = 0; y < this.height; y++) {
      for (let x = 0; x < this.width; x++) {
        allTiles.push(this.tiles[y][x]);
      }
    }
    return allTiles;
  }

  public getWalkableTiles(): Tile[] {
    return this.getAllTiles().filter(tile => tile.isWalkable);
  }

  public getTilesByType(type: TileType): Tile[] {
    return this.getAllTiles().filter(tile => tile.type === type);
  }

  public getRandomWalkablePosition(): { x: number; y: number } | null {
    const walkableTiles = this.getWalkableTiles();
    if (walkableTiles.length === 0) {
      return null;
    }
    
    const randomTile = walkableTiles[Math.floor(Math.random() * walkableTiles.length)];
    return { x: randomTile.x, y: randomTile.y };
  }

  public getAdjacentPositions(x: number, y: number): { x: number; y: number }[] {
    const adjacent = [];
    const directions = [
      { x: 0, y: -1 },  // Up
      { x: 0, y: 1 },   // Down
      { x: -1, y: 0 },  // Left
      { x: 1, y: 0 },   // Right
    ];

    for (const dir of directions) {
      const newX = x + dir.x;
      const newY = y + dir.y;
      if (this.isValidPosition(newX, newY)) {
        adjacent.push({ x: newX, y: newY });
      }
    }

    return adjacent;
  }

  public getWalkableAdjacentPositions(x: number, y: number): { x: number; y: number }[] {
    return this.getAdjacentPositions(x, y).filter(pos => this.isWalkable(pos.x, pos.y));
  }

  public getDistance(from: { x: number; y: number }, to: { x: number; y: number }): number {
    return Math.abs(from.x - to.x) + Math.abs(from.y - to.y);
  }
}
