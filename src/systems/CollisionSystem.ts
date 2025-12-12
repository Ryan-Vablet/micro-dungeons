import { Entity, Position } from '../entities/Entity.js';
import { Enemy } from '../entities/Enemy.js';
import { Room } from '../dungeon/Room.js';
import { Projectile } from '../combat/Projectile.js';

export interface CollisionInfo {
  entity: Entity;
  position: Position;
  type: 'entity_entity' | 'entity_wall' | 'entity_projectile' | 'projectile_wall';
}

export class CollisionSystem {
  private room: Room;
  private entities: Entity[];

  constructor(room: Room, entities: Entity[]) {
    this.room = room;
    this.entities = entities;
  }

  public canMoveTo(entity: Entity, x: number, y: number): boolean {
    // Check room boundaries
    if (!this.room.isValidPosition(x, y)) {
      return false;
    }

    // Check walls and obstacles
    if (!this.room.isWalkable(x, y)) {
      return false;
    }

    // Check collision with other entities
    for (const other of this.entities) {
      if (other !== entity && !other.isDead() && other.isAtPosition(x, y)) {
        // Player cannot move into enemy tiles
        if (entity.constructor.name === 'Player') {
          return false;
        }
        
        // Enemy can move into enemy tiles (for stacking)
        // Enemy cannot move into player tiles
        if (other.constructor.name === 'Player') {
          return false;
        }
      }
    }

    return true;
  }

  public getEntityAt(position: Position): Entity | null {
    for (const entity of this.entities) {
      if (!entity.isDead() && entity.isAtPosition(position.x, position.y)) {
        return entity;
      }
    }
    return null;
  }

  public isTileOccupied(x: number, y: number, excludeEntity?: Entity): boolean {
    for (const entity of this.entities) {
      if (entity !== excludeEntity && !entity.isDead() && entity.isAtPosition(x, y)) {
        return true;
      }
    }
    return false;
  }

  public getEntityAtPosition(x: number, y: number, excludeEntity?: Entity): Entity | null {
    for (const entity of this.entities) {
      if (entity !== excludeEntity && !entity.isDead() && entity.isAtPosition(x, y)) {
        return entity;
      }
    }
    return null;
  }

  public getContactDamageAmount(entity: Entity): number {
    // For now, use enemy's getContactDamage() method
    // TODO: Add contactDamage property to Entity interface when needed
    if ('getContactDamage' in entity && typeof entity.getContactDamage === 'function') {
      return (entity as any).getContactDamage();
    }
    return 0;
  }

  public getEntitiesAt(position: Position): Entity[] {
    return this.entities.filter(entity => 
      !entity.isDead() && entity.isAtPosition(position.x, position.y)
    );
  }

  public getEntitiesInArea(center: Position, radius: number): Entity[] {
    return this.entities.filter(entity => {
      if (entity.isDead()) {
        return false;
      }
      
      const distance = Math.abs(entity.getPosition().x - center.x) + 
                   Math.abs(entity.getPosition().y - center.y);
      return distance <= radius;
    });
  }

  public getEntitiesInRectangle(
    topLeft: Position, 
    bottomRight: Position
  ): Entity[] {
    return this.entities.filter(entity => {
      if (entity.isDead()) {
        return false;
      }
      
      const pos = entity.getPosition();
      return pos.x >= topLeft.x && pos.x <= bottomRight.x &&
             pos.y >= topLeft.y && pos.y <= bottomRight.y;
    });
  }

  public getLineOfSight(from: Position, to: Position): boolean {
    // Simple line-of-sight check using Bresenham's line algorithm
    const x0 = Math.floor(from.x);
    const y0 = Math.floor(from.y);
    const x1 = Math.floor(to.x);
    const y1 = Math.floor(to.y);

    const dx = Math.abs(x1 - x0);
    const dy = Math.abs(y1 - y0);
    const sx = x0 < x1 ? 1 : -1;
    const sy = y0 < y1 ? 1 : -1;
    let err = dx - dy;

    let x = x0;
    let y = y0;

    while (true) {
      // Check if current position blocks sight
      if (x !== x0 || y !== y0) { // Don't check starting position
        if (!this.room.isWalkable(x, y)) {
          return false;
        }
      }

      if (x === x1 && y === y1) {
        break; // Reached target
      }

      const e2 = 2 * err;
      if (e2 > -dy) {
        err -= dy;
        x += sx;
      }
      if (e2 < dx) {
        err += dx;
        y += sy;
      }
    }

    return true;
  }

  public getDistance(from: Position, to: Position): number {
    return Math.abs(from.x - to.x) + Math.abs(from.y - to.y);
  }

  public findPath(from: Position, to: Position): Position[] | null {
    // Simple A* pathfinding implementation
    const openSet: PathNode[] = [];
    const closedSet: Set<string> = new Set();
    const startNode = new PathNode(from, 0, this.getDistance(from, to));
    
    openSet.push(startNode);

    while (openSet.length > 0) {
      // Find node with lowest f score
      openSet.sort((a, b) => a.f - b.f);
      const current = openSet.shift()!;
      
      if (current.position.x === to.x && current.position.y === to.y) {
        // Reconstruct path
        const path: Position[] = [];
        let node: PathNode | undefined = current;
        
        while (node) {
          path.unshift(node.position);
          node = node.parent || undefined;
        }
        
        return path;
      }

      const posKey = `${current.position.x},${current.position.y}`;
      closedSet.add(posKey);

      // Check neighbors
      const neighbors = this.getWalkableNeighbors(current.position);
      
      for (const neighbor of neighbors) {
        const neighborKey = `${neighbor.x},${neighbor.y}`;
        
        if (closedSet.has(neighborKey)) {
          continue;
        }

        const g = current.g + 1;
        const h = this.getDistance(neighbor, to);
        const neighborNode = new PathNode(neighbor, g, h, current);

        const existingNode = openSet.find(n => 
          n.position.x === neighbor.x && n.position.y === neighbor.y
        );

        if (existingNode) {
          if (g < existingNode.g) {
            existingNode.g = g;
            existingNode.f = g + existingNode.h;
            existingNode.parent = current;
          }
        } else {
          openSet.push(neighborNode);
        }
      }
    }

    return null; // No path found
  }

  private getWalkableNeighbors(position: Position): Position[] {
    const neighbors: Position[] = [];
    const directions = [
      { x: 0, y: -1 },  // Up
      { x: 0, y: 1 },   // Down
      { x: -1, y: 0 },  // Left
      { x: 1, y: 0 },   // Right
    ];

    for (const dir of directions) {
      const newX = position.x + dir.x;
      const newY = position.y + dir.y;
      
      if (this.canMoveTo({} as Entity, newX, newY)) { // Pass dummy entity
        neighbors.push({ x: newX, y: newY });
      }
    }

    return neighbors;
  }

  public updateRoom(room: Room): void {
    this.room = room;
  }

  public updateEntities(entities: Entity[]): void {
    this.entities = entities;
  }

  // Enemy stacking and merging methods
  public canMerge(a: Entity, b: Entity): boolean {
    // Check if both entities can merge
    if (a.isDead() || b.isDead()) {
      return false;
    }

    // Only enemies can merge (not player)
    if (!this.isEnemy(a) || !this.isEnemy(b)) {
      return false;
    }

    // Use Enemy's canMergeWith method if available
    if (this.isEnemy(a) && 'canMergeWith' in a && typeof a.canMergeWith === 'function') {
      return (a as Enemy).canMergeWith(b);
    }

    return false;
  }

  // Helper method to check if entity is an Enemy
  private isEnemy(entity: Entity): entity is Enemy {
    return entity instanceof Enemy;
  }

  public resolveEnemyStacks(): void {
    console.log(`🔍 CHECKING FOR ENEMY STACKS... Total entities: ${this.entities.length}`);
    
    // Group entities by position
    const positionMap = new Map<string, Enemy[]>();
    
    for (const entity of this.entities) {
      if (entity.isDead() || !this.isEnemy(entity)) {
        continue;
      }

      const pos = entity.getPosition();
      const key = `${pos.x},${pos.y}`;
      
      if (!positionMap.has(key)) {
        positionMap.set(key, []);
      }
      positionMap.get(key)!.push(entity);
    }

    // Process each position with multiple enemies
    for (const [posKey, entitiesAtPos] of positionMap) {
      if (entitiesAtPos.length <= 1) {
        continue; // No stacking needed
      }

      // NEW: Debug logging to track merging
      console.log(`🔀 RESOLVING STACK: ${entitiesAtPos.length} enemies at ${posKey}`);
      for (let i = 0; i < entitiesAtPos.length; i++) {
        const enemy = entitiesAtPos[i];
        console.log(`  Enemy ${i}: level ${enemy.getLevel()}, type ${enemy.getType()}`);
      }

      // NEW: Deterministic merge ordering
      // Sort by level descending, then ID ascending
      entitiesAtPos.sort((a, b) => {
        const levelA = a.getLevel();
        const levelB = b.getLevel();
        
        if (levelA !== levelB) {
          return levelB - levelA; // Higher level first
        }
        
        // Same level: use ID for deterministic ordering
        return a.getId().localeCompare(b.getId());
      });

      // FIXED: Process merging without array reference issues
      // Use a Set to track which enemies to remove
      const enemiesToRemove = new Set<Enemy>();
      
      // Start with the highest level enemy as survivor
      let survivor = entitiesAtPos[0];
      
      // Merge all other enemies into the survivor
      for (let i = 1; i < entitiesAtPos.length; i++) {
        const enemyToAbsorb = entitiesAtPos[i];
        
        console.log(`⚡ MERGING: Survivor (level ${survivor.getLevel()}) absorbing Enemy (level ${enemyToAbsorb.getLevel()})`);
        
        // Perform fusion using Enemy's mergeWith method (which uses FusionResolver)
        survivor.mergeWith(enemyToAbsorb);
        
        // Mark this enemy for removal
        enemiesToRemove.add(enemyToAbsorb);
        
        console.log(`✅ FUSION COMPLETE: New survivor level ${survivor.getLevel()}`);
      }
      
      // Remove all absorbed enemies from main entities array
      this.entities = this.entities.filter(entity => !enemiesToRemove.has(entity as Enemy));
    }
  }

  // TODO: Implement projectile collision detection
  // TODO: Implement collision response (pushback, damage, etc.)
  // TODO: Implement collision layers (player, enemy, projectile, etc.)
}

class PathNode {
  public position: Position;
  public g: number; // Cost from start
  public h: number; // Heuristic cost to goal
  public f: number; // Total cost (g + h)
  public parent: PathNode | undefined;

  constructor(position: Position, g: number, h: number, parent?: PathNode) {
    this.position = position;
    this.g = g;
    this.h = h;
    this.f = g + h;
    this.parent = parent;
  }
}
