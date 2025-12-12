import { Container, Graphics } from 'pixi.js';
import { BloodEffectConfig } from './BloodShader.js';

/**
 * Static blood splatter that persists on scene
 */
class BloodSplatter extends Graphics {
  private life: number = 0;
  private maxLife: number = 1;
  private initialAlpha: number = 0.8;

  constructor() {
    super();
  }

  public createSplatter(x: number, y: number, size: number, color: number): void {
    this.clear();
    
    // Create small blood stain
    this.fill({ color: color, alpha: this.initialAlpha });
    this.circle(0, 0, size);
    this.fill();
    
    // Position exactly at specified coordinates
    this.x = x;
    this.y = y;
    
    this.life = 0;
  }

  public update(deltaTime: number): boolean {
    // Blood splatters persist forever - no cleanup
    return true;
  }
}

/**
 * Blood effect manager for creating persistent blood splatters
 */
export class BloodEffectManager {
  private container: Container;
  private bloodContainer: Container; // Separate layer for blood effects
  private activeSplatters: BloodSplatter[] = [];
  private splatterPool: BloodSplatter[] = [];
  
  constructor(container: Container) {
    this.container = container;
    
    // Create separate container for blood effects to render above entities
    this.bloodContainer = new Container();
    this.container.addChild(this.bloodContainer);
  }

  /**
   * Create persistent blood splatter effect
   */
  public createBloodEffect(config: BloodEffectConfig): void {
    const { position, damage } = config;
    
    // FIXED: Use correct TILE_SIZE from config (20) and center on tile
    const TILE_SIZE = 20;
    const pixelX = position.x * TILE_SIZE + TILE_SIZE / 2; // Center of tile
    const pixelY = position.y * TILE_SIZE + TILE_SIZE / 2; // Center of tile
    
    // REDUCED: Much smaller splatter pattern - 3-8 splatters instead of 15-60
    const splatterCount = Math.min(3 + Math.floor(damage * 0.5), 8);
    
    // Blood colors (dark red variations)
    const bloodColors = [0x8B0000, 0xA52A2A, 0xB22222, 0xDC143C, 0xCD5C5C];
    
    // Create concentrated splatter pattern around player center
    for (let i = 0; i < splatterCount; i++) {
      const splatter = this.getSplatter();
      
      // REDUCED: Much tighter spread - ±10 pixels instead of ±72 degrees
      const offsetX = (Math.random() - 0.75) * 30; // ±10 pixels
      const offsetY = (Math.random() - 0.75) * 30; // ±10 pixels
      
      // REDUCED: Much smaller sizes - 1-3 pixels instead of 2-8 pixels
      const size = 1 + Math.random() * 3; // 1-3 pixel radius
      
      // Random blood color
      const bloodColor = bloodColors[Math.floor(Math.random() * bloodColors.length)];
      
      // Create splatter
      splatter.createSplatter(pixelX + offsetX, pixelY + offsetY, size, bloodColor);
      
      this.activeSplatters.push(splatter);
      this.bloodContainer.addChild(splatter);
    }
  }

  /**
   * Update all active splatters (they persist forever)
   */
  public update(deltaTime: number): void {
    // Blood splatters persist forever, but we'll update for any future effects
    for (let i = this.activeSplatters.length - 1; i >= 0; i--) {
      const splatter = this.activeSplatters[i];
      
      if (!splatter.update(deltaTime)) {
        // This should never happen with persistent splatters, but just in case
        this.bloodContainer.removeChild(splatter);
        this.activeSplatters.splice(i, 1);
        this.returnSplatter(splatter);
      }
    }
  }

  /**
   * Get splatter from pool or create new one
   */
  private getSplatter(): BloodSplatter {
    if (this.splatterPool.length > 0) {
      return this.splatterPool.pop()!;
    }
    
    return new BloodSplatter();
  }

  /**
   * Return splatter to pool
   */
  private returnSplatter(splatter: BloodSplatter): void {
    this.splatterPool.push(splatter);
  }

  /**
   * Clear all blood effects (for game reset)
   */
  public clear(): void {
    for (const splatter of this.activeSplatters) {
      this.bloodContainer.removeChild(splatter);
      this.returnSplatter(splatter);
    }
    this.activeSplatters = [];
  }

  /**
   * Get count of active splatters (for debugging)
   */
  public getActiveSplatterCount(): number {
    return this.activeSplatters.length;
  }

  /**
   * Get blood container (for z-order management)
   */
  public getBloodContainer(): Container {
    return this.bloodContainer;
  }
}
