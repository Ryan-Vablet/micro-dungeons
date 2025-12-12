import * as PIXI from 'pixi.js';
import { Entity, Position } from './Entity.js';
import { GAME_CONFIG } from '../core/Config.js';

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
  private tier: number = 1; // Tier 1-4 for merging system

  constructor(x: number, y: number, type: EnemyType = EnemyType.SLIME, tier: number = 1) {
    super(x, y, GAME_CONFIG.ENEMY_HEALTH);
    this.type = type;
    this.tier = Math.max(1, Math.min(4, tier)); // Clamp tier to 1-4
    this.ai = this.createAI(type);
    this.graphics = new PIXI.Graphics();
    this.createGraphics();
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
    
    // Draw enemy with tier-based color
    const tierColor = this.getTierColor();
    this.graphics.fill({ color: tierColor });
    this.graphics.roundRect(2, 2, GAME_CONFIG.TILE_SIZE - 4, GAME_CONFIG.TILE_SIZE - 4, 4);
    this.graphics.fill();
    
    // Add border
    this.graphics.setStrokeStyle({ width: 1, color: 0x000000, alpha: 0.5 });
    this.graphics.roundRect(2, 2, GAME_CONFIG.TILE_SIZE - 4, GAME_CONFIG.TILE_SIZE - 4, 4);
    this.graphics.stroke();
    
    this.updatePosition();
  }

  private getTierColor(): number {
    // Tier color mapping: Red → Green → Blue → Purple
    switch (this.tier) {
      case 1: return 0xCC0000; // Red (base enemy color)
      case 2: return 0x00CC00; // Green
      case 3: return 0x0066CC; // Blue
      case 4: return 0x9900CC; // Purple
      default: return 0xCC0000; // Fallback to red
    }
  }

  private updateVisualColor(): void {
    // Update sprite color to match current tier
    const tierColor = this.getTierColor();
    this.graphics.clear();
    this.graphics.fill({ color: tierColor });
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

  // Add contact damage property (scales with tier)
  public getContactDamage(): number {
    return this.getDamage() * this.tier; // Tier 1 = 1x, Tier 2 = 2x, etc.
  }

  // Get max health (scales with tier)
  public getMaxHealth(): number {
    return this.maxHealth * this.tier;
  }

  // Get XP value (scales with tier)
  public getXPValue(): number {
    return GAME_CONFIG.XP_ENEMY_KILL * this.tier;
  }

  // Tier management
  public getTier(): number {
    return this.tier;
  }

  public setTier(tier: number): void {
    this.tier = Math.max(1, Math.min(4, tier)); // Clamp to 1-4
    this.maxHealth = GAME_CONFIG.ENEMY_HEALTH * this.tier;
    this.createGraphics(); // Update visual
  }

  // Enemy merging logic
  public canMergeWith(other: Enemy): boolean {
    console.log(`Checking if can mergew ${this.type} (tier ${this.tier}) with ${other.type} (tier ${other.tier})`);
    // Only same-type enemies can merge (for now)
    return this.type === other.type && this.tier === other.tier && this.tier < 4;
  }

  public mergeWith(other: Enemy): void {
    console.log(`Merging ${this.type} (tier ${this.tier}) with ${other.type} (tier ${other.tier})`);
    if (!this.canMergeWith(other)) {
      return;
    }
    
    // Increase tier
    this.setTier(this.tier + 1);
    
    // Heal to full health for new tier
    this.health = this.maxHealth;
    this.isAlive = true;

    // NEW: Update visual color to match new tier
    this.updateVisualColor();
  }

  // Stub for future fusion logic
  public handleFusionStub(other: Enemy): void {
    // TODO: Implement cross-type fusion in future iteration
    // For now, just log that fusion was attempted
    console.log(`Fusion stub: ${this.type} + ${other.type} = ??`);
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
    this.tier = 1; // Reset to tier 1
    this.health = GAME_CONFIG.ENEMY_HEALTH;
    this.maxHealth = GAME_CONFIG.ENEMY_HEALTH;
    this.isAlive = true;
    this.createGraphics();
  }

  public getSpeedMultiplier(): number {
    return this.speedMultiplier;
  }

  public setSpeedMultiplier(multiplier: number): void {
    this.speedMultiplier = Math.max(0.1, multiplier); // Prevent zero or negative
  }
}
