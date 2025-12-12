import * as PIXI from 'pixi.js';
import { Entity, Position } from './Entity.js';
import { GAME_CONFIG } from '../core/Config.js';
import { CoreAttack, ModId, FusionResolver } from '../combat/FusionResolver.js';

export enum EnemyType {
  SLIME = 'SLIME',
  // TODO: Add more enemy types later
}

export interface MoveIntent {
  type: 'move' | 'attack' | 'wait';
  targetPosition?: Position;
}

export interface EnemyAI {
  decideMove(enemy: Enemy, player: Position, room: any): MoveIntent;
}

export class SlimeAI implements EnemyAI {
  decideMove(enemy: Enemy, player: Position, room: any): MoveIntent {
    const enemyPos = enemy.getPosition();
    const distance = enemy.getDistanceToPosition(player);
    
    // If adjacent to player, attack
    if (distance <= 1) {
      return { type: 'attack' };
    }
    
    // Otherwise, move towards player
    const directions = [
      { x: 0, y: -1 },  // Up
      { x: 0, y: 1 },   // Down
      { x: -1, y: 0 },  // Left
      { x: 1, y: 0 },   // Right
    ];
    
    // Find best move towards player
    let bestMove: Position | null = null;
    let bestDistance = distance;
    
    for (const dir of directions) {
      const newX = enemyPos.x + dir.x;
      const newY = enemyPos.y + dir.y;
      
      if (room.isWalkable && room.isWalkable(newX, newY)) {
        const newDistance = Math.abs(newX - player.x) + Math.abs(newY - player.y);
        if (newDistance < bestDistance) {
          bestDistance = newDistance;
          bestMove = { x: newX, y: newY };
        }
      }
    }
    
    if (bestMove) {
      return { type: 'move', targetPosition: bestMove };
    }
    
    return { type: 'wait' };
  }
}

export class Enemy extends Entity {
  private graphics: PIXI.Graphics;
  private type: EnemyType;
  private ai: EnemyAI;
  private moveAnimation: { from: Position; to: Position; progress: number } | null = null;
  private lastTurnMoved: number = 0;
  private speedMultiplier: number = GAME_CONFIG.ENEMY_SPEED_MULTIPLIER;
  private currentMoveIntent: MoveIntent | null = null;
  
  // NEW: Core+Mods fusion system properties
  private baseType: string; // Replaces tier for fusion system
  private level: number; // Can exceed 5
  private coreAttack: CoreAttack;
  private mods: ModId[];
  private xpValue: number;

  constructor(x: number, y: number, type: EnemyType = EnemyType.SLIME, level: number = 1) {
    super(x, y, GAME_CONFIG.ENEMY_HEALTH);
    this.type = type;
    this.baseType = type.toString();
    this.level = Math.max(1, level); // Level can exceed 5 now
    this.mods = []; // Start with no mods
    this.xpValue = GAME_CONFIG.XP_ENEMY_KILL * this.level;
    
    // Assign core attack based on enemy type (data-driven design)
    this.coreAttack = this.assignCoreAttack(type);
    
    this.ai = this.createAI(type);
    this.graphics = new PIXI.Graphics();
    this.createGraphics();
  }

  private assignCoreAttack(type: EnemyType): CoreAttack {
    // Data-driven core attack assignment
    switch (type) {
      case EnemyType.SLIME:
        return CoreAttack.MELEE; // Slimes are melee by default
      default:
        return CoreAttack.MELEE; // Default to melee
    }
  }

  private createAI(type: EnemyType): EnemyAI {
    switch (type) {
      case EnemyType.SLIME:
        return new SlimeAI();
      default:
        return new SlimeAI();
    }
  }

  private createGraphics(): void {
    this.graphics.clear();
    
    // Use FusionResolver for color based on level
    const levelColor = FusionResolver.getTintForEnemy(this, this.getCurrentTurn());
    this.graphics.fill({ color: levelColor });
    this.graphics.roundRect(2, 2, GAME_CONFIG.TILE_SIZE - 4, GAME_CONFIG.TILE_SIZE - 4, 4);
    this.graphics.fill();
    
    // Add border
    this.graphics.setStrokeStyle({ width: 1, color: 0x000000, alpha: 0.5 });
    this.graphics.roundRect(2, 2, GAME_CONFIG.TILE_SIZE - 4, GAME_CONFIG.TILE_SIZE - 4, 4);
    this.graphics.stroke();
    
    this.updatePosition();
  }

  // NEW: Update visual color for rainbow effect and level changes
  public updateVisualColor(turnCount: number = 0): void {
    const levelColor = FusionResolver.getTintForEnemy(this, turnCount);
    this.graphics.clear();
    this.graphics.fill({ color: levelColor });
    this.graphics.roundRect(2, 2, GAME_CONFIG.TILE_SIZE - 4, GAME_CONFIG.TILE_SIZE - 4, 4);
    this.graphics.fill();
    
    // Add border
    this.graphics.setStrokeStyle({ width: 1, color: 0x000000, alpha: 0.5 });
    this.graphics.roundRect(2, 2, GAME_CONFIG.TILE_SIZE - 4, GAME_CONFIG.TILE_SIZE - 4, 4);
    this.graphics.stroke();
    
    this.updatePosition();
  }

  private updatePosition(): void {
    if (this.moveAnimation) {
      // Interpolate position during animation
      const t = this.moveAnimation.progress;
      const x = this.moveAnimation.from.x + (this.moveAnimation.to.x - this.moveAnimation.from.x) * t;
      const y = this.moveAnimation.from.y + (this.moveAnimation.to.y - this.moveAnimation.from.y) * t;
      
      this.graphics.position.set(
        x * GAME_CONFIG.TILE_SIZE,
        y * GAME_CONFIG.TILE_SIZE
      );
    } else {
      // Set position directly
      this.graphics.position.set(
        this.position.x * GAME_CONFIG.TILE_SIZE,
        this.position.y * GAME_CONFIG.TILE_SIZE
      );
    }
  }

  public takeTurn(currentTurn: number, playerPosition: Position, room: any): boolean {
    if (this.lastTurnMoved >= currentTurn) {
      return false; // Already moved this turn
    }
    
    this.currentMoveIntent = this.ai.decideMove(this, playerPosition, room);
    
    if (this.currentMoveIntent) {
      switch (this.currentMoveIntent.type) {
        case 'attack':
          this.lastTurnMoved = currentTurn;
          return true; // Indicates attack action
          
        case 'move':
          if (this.currentMoveIntent.targetPosition) {
            this.moveTo(this.currentMoveIntent.targetPosition.x, this.currentMoveIntent.targetPosition.y);
            this.lastTurnMoved = currentTurn;
            return true;
          }
          break;
          
        case 'wait':
          this.lastTurnMoved = currentTurn;
          return true; // Wait action counts as a turn
      }
    }
    
    return false;
  }

  public getCurrentMoveIntent(): MoveIntent | null {
    return this.currentMoveIntent;
  }

  public clearMoveIntent(): void {
    this.currentMoveIntent = null;
  }

  public moveTo(x: number, y: number): void {
    if (!this.moveAnimation) {
      this.moveAnimation = {
        from: { ...this.position },
        to: { x, y },
        progress: 0,
      };
    }
    this.setPosition(x, y);
  }

  public canDamage(): boolean {
    return this.isAlive;
  }

  public getDamage(): number {
    return GAME_CONFIG.ENEMY_DAMAGE;
  }

  // Add contact damage property (scales with level)
  public getContactDamage(): number {
    return this.getDamage() * this.level; // Level 1 = 1x, Level 2 = 2x, etc.
  }

  // Get max health (scales with level)
  public getMaxHealth(): number {
    return this.maxHealth * this.level;
  }

  // NEW: Core+Mods getter methods
  public getCoreAttack(): CoreAttack {
    return this.coreAttack;
  }

  public getMods(): ModId[] {
    return [...this.mods]; // Return copy to prevent external modification
  }

  public getLevel(): number {
    return this.level;
  }

  public getBaseType(): string {
    return this.baseType;
  }

  public getXPValue(): number {
    return this.xpValue;
  }

  // NEW: Core+Mods setter methods for fusion
  public setCoreAttack(coreAttack: CoreAttack): void {
    this.coreAttack = coreAttack;
  }

  public setMods(mods: ModId[]): void {
    this.mods = [...mods]; // Ensure it's a copy
  }

  public setLevel(level: number): void {
    this.level = Math.max(1, level); // Level can exceed 5
    // Update max health based on new level
    this.maxHealth = GAME_CONFIG.ENEMY_HEALTH * this.level;
  }

  public setMaxHealth(maxHealth: number): void {
    this.maxHealth = Math.max(1, maxHealth);
  }

  public setHealth(health: number): void {
    this.health = Math.max(0, Math.min(health, this.maxHealth));
    this.isAlive = this.health > 0;
  }

  public setXpValue(xpValue: number): void {
    this.xpValue = Math.max(0, xpValue);
  }

  // NEW: Helper method for current turn (for rainbow effect)
  private getCurrentTurn(): number {
    // This would ideally come from TurnSystem, but for now use a simple counter
    // TODO: Pass turn count from TurnSystem to updateVisualColor
    return Math.floor(Date.now() / 1000) % 360; // Simple time-based cycling
  }

  // Enemy merging logic (updated for fusion system)
  public canMergeWith(other: Enemy): boolean {
    // All enemies can now merge (not just same-type)
    return true;
  }

  public mergeWith(other: Enemy): void {
    if (!this.canMergeWith(other)) {
      return;
    }
    
    // Use FusionResolver for deterministic fusion
    const fusedEnemy = FusionResolver.fuseEnemies(this, other);
    
    // Copy fused properties back to this enemy
    this.setLevel(fusedEnemy.getLevel());
    this.setCoreAttack(fusedEnemy.getCoreAttack());
    this.setMods(fusedEnemy.getMods());
    this.setMaxHealth(fusedEnemy.getMaxHealth());
    this.setHealth(fusedEnemy.getHealth());
    this.setXpValue(fusedEnemy.getXPValue());
    
    // Update visual
    this.updateVisualColor();
  }

  // Stub for future fusion logic (legacy compatibility)
  public handleFusionStub(other: Enemy): void {
    // Use new fusion system
    this.mergeWith(other);
  }

  public update(deltaTime: number): void {
    // Update movement animation
    if (this.moveAnimation) {
      // deltaTime is now in milliseconds, so use config value and speed multiplier
      const animationDuration = GAME_CONFIG.ENTITY_MOVE_ANIMATION_DURATION / this.speedMultiplier; // Animation duration with multiplier
      this.moveAnimation.progress += deltaTime / animationDuration;
      
      if (this.moveAnimation.progress >= 1) {
        this.moveAnimation = null;
      }
      
      this.updatePosition();
    }
  }

  public render(container: PIXI.Container): void {
    if (this.isAlive) {
      if (!container.children.includes(this.graphics)) {
        container.addChild(this.graphics);
      }
    } else {
      if (container.children.includes(this.graphics)) {
        container.removeChild(this.graphics);
      }
    }
  }

  public destroy(): void {
    if (this.graphics.parent) {
      this.graphics.parent.removeChild(this.graphics);
    }
    this.graphics.destroy();
  }

  public getGraphics(): PIXI.Graphics {
    return this.graphics;
  }

  public getType(): EnemyType {
    return this.type;
  }

  public isMoving(): boolean {
    return this.moveAnimation !== null;
  }

  public reset(): void {
    this.lastTurnMoved = 0;
    this.moveAnimation = null;
    this.currentMoveIntent = null;
    this.level = 1; // Reset to level 1
    this.mods = []; // Clear mods
    this.coreAttack = this.assignCoreAttack(this.type); // Reset core attack
    this.health = GAME_CONFIG.ENEMY_HEALTH;
    this.maxHealth = GAME_CONFIG.ENEMY_HEALTH;
    this.isAlive = true;
    this.xpValue = GAME_CONFIG.XP_ENEMY_KILL;
    this.createGraphics();
  }

  public getSpeedMultiplier(): number {
    return this.speedMultiplier;
  }

  public setSpeedMultiplier(multiplier: number): void {
    this.speedMultiplier = Math.max(0.1, multiplier); // Prevent zero or negative
  }

  // Legacy compatibility methods (deprecated but kept for backwards compatibility)
  public getTier(): number {
    return this.level; // Alias for level
  }

  public setTier(tier: number): void {
    this.setLevel(tier); // Use new level system
  }

  private getTierColor(): number {
    // Legacy method - delegate to FusionResolver
    return FusionResolver.getTintForEnemy(this, this.getCurrentTurn());
  }
}
