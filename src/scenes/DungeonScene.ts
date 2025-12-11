import * as PIXI from 'pixi.js';
import { IScene } from '../core/SceneManager.js';
import { Game } from '../core/Game.js';
import { GAME_CONFIG } from '../core/Config.js';
import { Player } from '../entities/Player.js';
import { Enemy } from '../entities/Enemy.js';
import { EnemyFactory } from '../entities/EnemyFactory.js';
import { Room } from '../dungeon/Room.js';
import { RoomGenerator } from '../dungeon/RoomGenerator.js';
import { TileType, TileFactory } from '../dungeon/TileTypes.js';
import { WeaponManager } from '../combat/WeaponManager.js';
import { WeaponFactory } from '../combat/Weapon.js';
import { DamageSystem } from '../combat/DamageSystem.js';
import { TurnSystem } from '../systems/TurnSystem.js';
import { TimeSystem } from '../systems/TimeSystem.js';
import { CollisionSystem } from '../systems/CollisionSystem.js';
import { RunState } from '../meta/RunState.js';
import { InputEvent } from '../core/InputManager.js';

export class DungeonScene implements IScene {
  public container: PIXI.Container; // Public for IScene
  private game: Game;
  private app: PIXI.Application;
  
  // Game entities
  private player!: Player;
  private enemies: Enemy[] = [];
  private room!: Room;
  
  // UI elements
  private timeText!: PIXI.Text;
  private scoreText!: PIXI.Text;
  private turnText!: PIXI.Text;
  private healthText!: PIXI.Text;
  
  // Game systems
  private weaponManager: WeaponManager;
  private damageSystem: DamageSystem;
  private turnSystem!: TurnSystem;
  private timeSystem: TimeSystem;
  private collisionSystem!: CollisionSystem;
  private runState: RunState;
  
  // Visual elements
  private tileGraphics: PIXI.Graphics[][] = [];
  private uiContainer: PIXI.Container;
  private gameContainer: PIXI.Container;

  constructor(game: Game) {
    this.game = game;
    this.app = game.getApp();
    this.container = new PIXI.Container();
    this.uiContainer = new PIXI.Container();
    this.gameContainer = new PIXI.Container();
    
    this.runState = new RunState();
    this.weaponManager = new WeaponManager();
    this.damageSystem = new DamageSystem();
    this.timeSystem = new TimeSystem();
  }

  public init(): void {
    // Generate room and entities
    const { room, enemySpawnPositions } = RoomGenerator.generateStandardDungeonRoom();
    this.room = room;
    
    // Create player
    this.player = new Player(GAME_CONFIG.PLAYER_START_X, GAME_CONFIG.PLAYER_START_Y);
    
    // Create enemies
    this.enemies = EnemyFactory.createStandardEnemySet(enemySpawnPositions);
    
    // Initialize systems
    this.collisionSystem = new CollisionSystem(this.room, [this.player, ...this.enemies]);
    this.turnSystem = new TurnSystem(
      this.player,
      this.enemies,
      this.room,
      this.weaponManager,
      this.damageSystem
    );
    
    // Equip player with starting weapon
    const startWeapon = WeaponFactory.createShortSword();
    this.weaponManager.addWeapon(startWeapon);
    
    // Create visual elements
    this.createTileGraphics();
    this.createUI();
    
    // Set up input handling
    this.setupInputHandlers();
    
    // Add containers to main container
    this.container.addChild(this.gameContainer);
    this.container.addChild(this.uiContainer);
    
    // Start timer
    this.timeSystem.start();
    
    // Initial render
    this.render();
  }

  private createTileGraphics(): void {
    this.tileGraphics = [];
    
    for (let y = 0; y < this.room.height; y++) {
      this.tileGraphics[y] = [];
      for (let x = 0; x < this.room.width; x++) {
        const tile = this.room.getTile(x, y);
        if (!tile) continue;
        
        const graphics = new PIXI.Graphics();
        graphics.fill({ color: TileFactory.getTileColor(tile.type) });
        graphics.rect(0, 0, GAME_CONFIG.TILE_SIZE, GAME_CONFIG.TILE_SIZE);
        graphics.fill();
        
        // Add subtle border
        graphics.setStrokeStyle({ width: 1, color: 0x000000, alpha: 0.2 });
        graphics.rect(0, 0, GAME_CONFIG.TILE_SIZE, GAME_CONFIG.TILE_SIZE);
        graphics.stroke();
        
        graphics.position.set(
          x * GAME_CONFIG.TILE_SIZE,
          y * GAME_CONFIG.TILE_SIZE
        );
        
        this.tileGraphics[y][x] = graphics;
        this.gameContainer.addChild(graphics);
      }
    }
  }

  private createUI(): void {
    // Time display
    this.timeText = new PIXI.Text({
      text: 'Time: 1:00',
      style: {
        fontFamily: 'Arial',
        fontSize: 16,
        fill: 0xFFFFFF,
        stroke: {
          color: 0x000000,
          width: 0,
        },
      },
    });
    this.timeText.position.set(10, 10);
    
    // Score display
    this.scoreText = new PIXI.Text({
      text: 'Score: 0',
      style: {
        fontFamily: 'Arial',
        fontSize: 16,
        fill: 0xFFFFFF,
        stroke: {
          color: 0x000000,
          width: 0,
        },
      },
    });
    this.scoreText.position.set(10, 30);
    
    // Turn display
    this.turnText = new PIXI.Text({
      text: 'Turn: 1',
      style: {
        fontFamily: 'Arial',
        fontSize: 16,
        fill: 0xFFFFFF,
        stroke: {
          color: 0x000000,
          width: 0,
        },
      },
    });
    this.turnText.position.set(10, 50);
    
    // Health display
    this.healthText = new PIXI.Text({
      text: 'HP: 100/100',
      style: {
        fontFamily: 'Arial',
        fontSize: 16,
        fill: 0x00FF00,
        stroke: {
          color: 0x000000,
          width: 0,
        },
      },
    });
    this.healthText.position.set(10, 70);
    
    // Add UI elements
    this.uiContainer.addChild(this.timeText);
    this.uiContainer.addChild(this.scoreText);
    this.uiContainer.addChild(this.turnText);
    this.uiContainer.addChild(this.healthText);
  }

  private setupInputHandlers(): void {
    const inputManager = this.game.getInputManager();
    
    // Set up key press handler
    const callback = (key: string, direction: string | undefined) => {
      if (this.turnSystem.getCurrentPhase() === 'WAITING_FOR_INPUT') {
        const input: InputEvent = {
          type: key === 'Space' ? 'wait' : 'move',
          direction: direction as any,
        };
        
        this.turnSystem.submitInput(input);
      }
    };
    
    // Store callback for cleanup if needed
    (inputManager as any).keyPressCallback = callback;
  }

  public update(deltaTime: number): void {
    // Update time system
    const timeEvents = this.timeSystem.update();
    this.handleTimeEvents(timeEvents);
    
    // Update turn system
    const gameContinues = this.turnSystem.update();
    if (!gameContinues) {
      this.handleGameOver();
      return;
    }
    
    // Update entities
    this.player.update(deltaTime);
    this.enemies.forEach(enemy => enemy.update(deltaTime));
    
    // Process damage
    const damageResults = this.damageSystem.processAllDamageEvents();
    this.handleDamageResults(damageResults);
    
    // Update UI
    this.updateUI();
    
    // Render
    this.render();
  }

  private handleTimeEvents(events: any[]): void {
    for (const event of events) {
      switch (event.type) {
        case 'timer_tick':
          // Timer tick handled in UI update
          break;
        case 'time_up':
          this.runState.gameOver(false);
          this.handleGameOver();
          break;
      }
    }
  }

  private handleDamageResults(results: any[]): void {
    for (const result of results) {
      if (result.wasKilled) {
        if (result.target === this.player) {
          this.handleGameOver();
        } else {
          this.runState.addEnemyDefeated();
        }
      }
    }
  }

  private handleGameOver(): void {
    // TODO: Implement game over screen
    console.log('Game Over!');
    this.runState.gameOver(this.player.isDead() ? false : true);
  }

  private updateUI(): void {
    // Update time
    this.timeText.text = `Time: ${this.timeSystem.getFormattedTimeRemaining()}`;
    
    // Update score
    this.scoreText.text = `Score: ${this.runState.getScore()}`;
    
    // Update turn
    this.turnText.text = `Turn: ${this.turnSystem.getCurrentTurn()}`;
    
    // Update health
    const hp = this.player.getHealth();
    const maxHp = this.player.getMaxHealth();
    this.healthText.text = `HP: ${hp}/${maxHp}`;
    
    // Change health color based on percentage
    const healthPercentage = hp / maxHp;
    if (healthPercentage > 0.6) {
      this.healthText.style.fill = 0x00FF00; // Green
    } else if (healthPercentage > 0.3) {
      this.healthText.style.fill = 0xFFFF00; // Yellow
    } else {
      this.healthText.style.fill = 0xFF0000; // Red
    }
  }

  public render(): void {
    // Render entities
    this.player.render(this.gameContainer);
    this.enemies.forEach(enemy => enemy.render(this.gameContainer));
  }

  public destroy(): void {
    // Clean up entities
    this.player.destroy();
    this.enemies.forEach(enemy => enemy.destroy());
    
    // Clean up graphics
    this.container.removeChildren();
    this.uiContainer.removeChildren();
    this.gameContainer.removeChildren();
    
    // Clear tile graphics
    for (let y = 0; y < this.tileGraphics.length; y++) {
      for (let x = 0; x < this.tileGraphics[y].length; x++) {
        if (this.tileGraphics[y][x]) {
          this.tileGraphics[y][x].destroy();
        }
      }
    }
  }

  // TODO: Implement pause menu
  // TODO: Implement visual effects for attacks
  // TODO: Implement sound effects
  // TODO: Implement particle effects
  // TODO: Implement room transitions
  // TODO: Implement item pickups
}
