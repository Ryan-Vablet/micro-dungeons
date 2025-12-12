import * as PIXI from 'pixi.js';
import { Entity, Position } from './Entity.js';
import { GAME_CONFIG } from '../core/Config.js';

export class Player extends Entity {
  private graphics: PIXI.Graphics;
  private moveAnimation: { from: Position; to: Position; progress: number } | null = null;
  private speedMultiplier: number = GAME_CONFIG.PLAYER_SPEED_MULTIPLIER;
  private level: number = GAME_CONFIG.PLAYER_START_LEVEL;
  private currentXP: number = GAME_CONFIG.PLAYER_START_XP;
  private xpToNextLevel: number = GAME_CONFIG.XP_PER_LEVEL;

  constructor(x: number, y: number) {
    super(x, y, GAME_CONFIG.PLAYER_MAX_HEALTH);
    this.graphics = new PIXI.Graphics();
    this.createGraphics();
  }

  private createGraphics(): void {
    this.graphics.clear();
    
    // Draw player as a blue square
    this.graphics.fill({ color: GAME_CONFIG.COLORS.PLAYER });
    this.graphics.rect(0, 0, GAME_CONFIG.TILE_SIZE, GAME_CONFIG.TILE_SIZE);
    this.graphics.fill();
    
    // Add border for better visibility
    this.graphics.setStrokeStyle({ width: 1, color: 0x000000, alpha: 0.5 });
    this.graphics.rect(0, 0, GAME_CONFIG.TILE_SIZE, GAME_CONFIG.TILE_SIZE);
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

  public attemptMoveTo(x: number, y: number, room: any): boolean {
    // TODO: Import Room type properly when circular dependencies are resolved
    if (room.isWalkable && !room.isWalkable(x, y)) {
      return false;
    }
    
    if (this.moveAnimation) {
      return false; // Already moving
    }
    
    this.moveTo(x, y);
    return true;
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
    if (this.isAlive && !container.children.includes(this.graphics)) {
      container.addChild(this.graphics);
    } else if (!this.isAlive && container.children.includes(this.graphics)) {
      container.removeChild(this.graphics);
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

  public isMoving(): boolean {
    return this.moveAnimation !== null;
  }

  public resetHealth(): void {
    this.health = this.maxHealth;
    this.isAlive = true;
    // Update visual to show revived state
    this.createGraphics();
  }

  public getSpeedMultiplier(): number {
    return this.speedMultiplier;
  }

  public setSpeedMultiplier(multiplier: number): void {
    this.speedMultiplier = Math.max(0.1, multiplier); // Prevent zero or negative
  }

  // XP and Leveling methods
  public getLevel(): number {
    return this.level;
  }

  public getCurrentXP(): number {
    return this.currentXP;
  }

  public getXPToNextLevel(): number {
    return this.xpToNextLevel;
  }

  public addXP(amount: number): boolean {
    this.currentXP += amount;
    let leveledUp = false;
    
    // Check for level up
    while (this.currentXP >= this.xpToNextLevel) {
      this.currentXP -= this.xpToNextLevel;
      this.level++;
      this.xpToNextLevel = GAME_CONFIG.XP_PER_LEVEL; // Reset XP needed for next level
      leveledUp = true;
      
      // Increase max health on level up
      this.maxHealth += 10;
      this.health = this.maxHealth; // Full heal on level up
      
      console.log(`Level up! Now level ${this.level}`);
    }
    
    return leveledUp;
  }

  public getProgressToNextLevel(): number {
    return this.currentXP / this.xpToNextLevel;
  }
}
