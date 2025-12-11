import * as PIXI from 'pixi.js';
import { GAME_CONFIG } from '../core/Config.js';
import { Position } from '../entities/Entity.js';

export class Projectile {
  private graphics: PIXI.Graphics;
  private position: Position;
  private velocity: Position;
  private damage: number;
  private isAlive: boolean = true;

  constructor(x: number, y: number, targetX: number, targetY: number, damage: number = 10) {
    this.position = { x, y };
    this.damage = damage;
    
    // Calculate velocity towards target
    const dx = targetX - x;
    const dy = targetY - y;
    const distance = Math.sqrt(dx * dx + dy * dy);
    
    if (distance > 0) {
      this.velocity = {
        x: (dx / distance) * GAME_CONFIG.PROJECTILE_SPEED,
        y: (dy / distance) * GAME_CONFIG.PROJECTILE_SPEED,
      };
    } else {
      this.velocity = { x: 0, y: 0 };
    }
    
    this.graphics = new PIXI.Graphics();
    this.createGraphics();
  }

  private createGraphics(): void {
    this.graphics.clear();
    
    // Draw projectile as a small golden circle
    this.graphics.fill({ color: 0xFFD700 }); // Gold color
    this.graphics.circle(GAME_CONFIG.TILE_SIZE / 2, GAME_CONFIG.TILE_SIZE / 2, 3);
    this.graphics.fill();
    
    this.updatePosition();
  }

  private updatePosition(): void {
    this.graphics.position.set(
      this.position.x * GAME_CONFIG.TILE_SIZE,
      this.position.y * GAME_CONFIG.TILE_SIZE
    );
  }

  public update(deltaTime: number): void {
    if (!this.isAlive) return;
    
    // Update position
    this.position.x += this.velocity.x * deltaTime;
    this.position.y += this.velocity.y * deltaTime;
    
    // Check if projectile is out of bounds
    if (
      this.position.x < 0 || 
      this.position.x > GAME_CONFIG.CANVAS_WIDTH / GAME_CONFIG.TILE_SIZE ||
      this.position.y < 0 || 
      this.position.y > GAME_CONFIG.CANVAS_HEIGHT / GAME_CONFIG.TILE_SIZE
    ) {
      this.destroy();
      return;
    }
    
    this.updatePosition();
  }

  public render(container: PIXI.Container): void {
    if (this.isAlive && !container.children.includes(this.graphics)) {
      container.addChild(this.graphics);
    } else if (!this.isAlive && container.children.includes(this.graphics)) {
      container.removeChild(this.graphics);
    }
  }

  public destroy(): void {
    this.isAlive = false;
    if (this.graphics.parent) {
      this.graphics.parent.removeChild(this.graphics);
    }
    this.graphics.destroy();
  }

  public getPosition(): Position {
    return { ...this.position };
  }

  public getDamage(): number {
    return this.damage;
  }

  public isProjectile(): boolean {
    return this.isAlive;
  }

  public getGraphics(): PIXI.Graphics {
    return this.graphics;
  }

  // Check collision with a position (for hit detection)
  public collidesWith(targetX: number, targetY: number, threshold: number = 0.5): boolean {
    const distance = Math.sqrt(
      Math.pow(this.position.x - targetX, 2) + 
      Math.pow(this.position.y - targetY, 2)
    );
    return distance < threshold;
  }
}
