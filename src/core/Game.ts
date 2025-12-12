import * as PIXI from 'pixi.js';
import { GAME_CONFIG } from './Config.js';
import { InputManager } from './InputManager.js';
import { SceneManager } from './SceneManager.js';

export class Game {
  private app: PIXI.Application | null = null;
  private inputManager: InputManager;
  private sceneManager: SceneManager | null = null;
  private isRunning: boolean = false;
  private initPromise: Promise<void> | null = null;

  constructor() {
    this.inputManager = new InputManager();
    this.initPromise = this.init();
  }

  private async init(): Promise<void> {
    // Initialize PIXI Application
    this.app = new PIXI.Application();
    
    // Configure and initialize
    await this.app.init({
      width: GAME_CONFIG.CANVAS_WIDTH,
      height: GAME_CONFIG.CANVAS_HEIGHT,
      backgroundColor: GAME_CONFIG.COLORS.FLOOR,
      antialias: true,
    });

    this.sceneManager = new SceneManager(this.app);
    this.setupGameLoop();
  }

  private setupGameLoop(): void {
    if (!this.app) return;
    
    // Set up PIXI ticker for game loop
    this.app.ticker.add((ticker: PIXI.Ticker) => {
      if (this.isRunning) {
        this.update(ticker.deltaTime); // Pass milliseconds directly
      }
    });
  }

  private update(deltaTime: number): void {
    if (this.sceneManager) {
      this.sceneManager.update(deltaTime);
    }
  }

  public async start(): Promise<void> {
    if (!this.initPromise) {
      this.initPromise = this.init();
    }
    await this.initPromise;

    this.isRunning = true;
    this.attachToDOM();
  }

  public stop(): void {
    this.isRunning = false;
  }

  private attachToDOM(): void {
    if (!this.app) return;
    
    // In PixiJS 8, ensure canvas is available before accessing
    console.log('Attaching game canvas to DOM', this.app);
    
    const canvas = this.app.canvas;
    if (!canvas) {
      console.error('Canvas not available');
      return;
    }
    
    const container = document.getElementById('game-container');
    
    if (container) {
      container.appendChild(canvas);
    } else {
      document.body.appendChild(canvas);
    }
  }

  public getInputManager(): InputManager {
    return this.inputManager;
  }

  public getSceneManager(): SceneManager {
    if (!this.sceneManager) {
      throw new Error('SceneManager not initialized');
    }
    return this.sceneManager;
  }

  public getApp(): PIXI.Application {
    if (!this.app) {
      throw new Error('Application not initialized');
    }
    return this.app;
  }

  public destroy(): void {
    this.stop();
    
    this.inputManager.destroy();
    
    if (this.sceneManager) {
      this.sceneManager.destroy();
    }
    
    if (this.app && this.app.canvas) {
      const canvas = this.app.canvas;
      if (canvas.parentNode) {
        canvas.parentNode.removeChild(canvas);
      }
    }
    
    if (this.app) {
      this.app.destroy(true, { children: true, texture: true });
    }
  }

  // Utility methods
  public resize(width: number, height: number): void {
    if (this.app) {
      this.app.renderer.resize(width, height);
    }
  }

  public getCanvas(): HTMLCanvasElement {
    if (!this.app) {
      throw new Error('Application not initialized');
    }
    const canvas = this.app.canvas;
    if (!canvas) {
      throw new Error('Canvas not available');
    }
    return canvas;
  }
}
