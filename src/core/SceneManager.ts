import * as PIXI from 'pixi.js';

export interface IScene {
  init(): void;
  update(deltaTime: number): void;
  render(): void;
  destroy(): void;
  container?: PIXI.Container;
}

export class SceneManager {
  private app: PIXI.Application;
  private currentScene: IScene | null = null;
  private scenes: Map<string, IScene> = new Map();

  constructor(app: PIXI.Application) {
    this.app = app;
  }

  public addScene(name: string, scene: IScene): void {
    this.scenes.set(name, scene);
  }

  public switchScene(sceneName: string): void {
    // Destroy current scene if it exists
    if (this.currentScene) {
      this.app.stage.removeChild(this.currentScene.container!);
      this.currentScene.destroy();
      this.currentScene = null;
    }

    // Get new scene
    const newScene = this.scenes.get(sceneName);
    if (!newScene) {
      console.error(`Scene "${sceneName}" not found!`);
      return;
    }

    // Initialize and set up new scene
    this.currentScene = newScene;
    
    // Create container for scene if it doesn't exist
    if (!this.currentScene.container) {
      this.currentScene.container = new PIXI.Container();
    }

    // Initialize scene and add to stage
    this.currentScene.init();
    this.app.stage.addChild(this.currentScene.container);
  }

  public getCurrentScene(): IScene | null {
    return this.currentScene;
  }

  public update(deltaTime: number): void {
    if (this.currentScene) {
      this.currentScene.update(deltaTime);
    }
  }

  public render(): void {
    if (this.currentScene) {
      this.currentScene.render();
    }
  }

  public destroy(): void {
    if (this.currentScene) {
      this.currentScene.destroy();
      this.currentScene = null;
    }
    
    this.scenes.clear();
  }

  public getScene(name: string): IScene | undefined {
    return this.scenes.get(name);
  }

  public hasScene(name: string): boolean {
    return this.scenes.has(name);
  }
}
