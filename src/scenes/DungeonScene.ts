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
import { BloodEffectManager } from '../effects/BloodEffectManager.js';
import { WeaponUI } from '../ui/WeaponUI.js';

export class DungeonScene implements IScene {
  public container: PIXI.Container; // Public for IScene
  private game: Game;
  private app: PIXI.Application;
  
  // Game entities
  private player!: Player;
  private enemies: Enemy[] = [];
  private room!: Room;
  
  // UI elements (DOM references)
  private timeElement!: HTMLElement;
  private scoreElement!: HTMLElement;
  private turnElement!: HTMLElement;
  private healthElement!: HTMLElement;
  private healthStatContainer!: HTMLElement;
  private healthProgressElement!: HTMLElement;
  private levelElement!: HTMLElement;
  private xpElement!: HTMLElement;
  private xpProgressElement!: HTMLElement;
  
  // Game systems
  private weaponManager: WeaponManager;
  private damageSystem: DamageSystem;
  private turnSystem!: TurnSystem;
  private timeSystem: TimeSystem;
  private collisionSystem!: CollisionSystem;
  private runState: RunState;
  private bloodEffectManager: BloodEffectManager;
  private weaponUI!: WeaponUI;
  
  // Visual elements
  private tileGraphics: PIXI.Graphics[][] = [];
  private gameContainer: PIXI.Container;

  constructor(game: Game) {
    this.game = game;
    this.app = game.getApp();
    this.container = new PIXI.Container();
    this.gameContainer = new PIXI.Container();

    this.runState = new RunState();
    this.weaponManager = new WeaponManager();
    this.bloodEffectManager = new BloodEffectManager(this.gameContainer);
    this.damageSystem = new DamageSystem(this.bloodEffectManager);
    this.timeSystem = new TimeSystem(GAME_CONFIG.TIMER_DURATION);
  }

  public init(): void {
    // Generate room and entities
    const { room, enemySpawnPositions } = RoomGenerator.generateStandardDungeonRoom();
    this.room = room;
    
    // Create player
    this.player = new Player(GAME_CONFIG.PLAYER_START_X, GAME_CONFIG.PLAYER_START_Y);
    
    // Create enemies
    this.enemies = EnemyFactory.createStandardEnemySet(enemySpawnPositions);
    
    // Initialize WeaponUI
    this.weaponUI = new WeaponUI(this.weaponManager);
    
    // Initialize systems
    this.collisionSystem = new CollisionSystem(this.room, [this.player, ...this.enemies]);
    this.turnSystem = new TurnSystem(
      this.player,
      this.enemies,
      this.room,
      this.weaponManager,
      this.damageSystem,
      this.collisionSystem,
      this.weaponUI
    );
    
    // Equip player with starting weapon
    const startWeapon = WeaponFactory.createShortSword();
    this.weaponManager.addWeapon(startWeapon);
    
    // Add some test weapons for testing
    this.addTestWeapons();
    
    // Create visual elements
    this.createTileGraphics();
    this.createUI();
    
    // Set up input handling
    this.setupInputHandlers();
    
    // Add game container to main container (UI is now handled by DOM)
    this.container.addChild(this.gameContainer);
    
    // FIXED: Ensure blood container renders on top of everything
    this.bloodEffectManager.getBloodContainer().zIndex = 1000;
    this.gameContainer.sortChildren();
    
    // Start timer
    this.timeSystem.start();
    
    // Initial UI update
    this.weaponUI.update();
    
    // Initial render
    this.render();
  }

  private addTestWeapons(): void {
    // Add some additional weapons for testing the 4-slot system
    // Note: For now, we'll just add the same weapon type to different slots
    // In a real game, you'd have different weapon types
    
    // Add weapon to slot 1 (index 1)
    const weapon1 = WeaponFactory.createShortSword();
    if (weapon1) {
      this.weaponManager.addWeapon(weapon1, 1);
    }
    
    // Add weapon to slot 2 (index 2) - just another short sword for testing
    const weapon2 = WeaponFactory.createShortSword();
    if (weapon2) {
      this.weaponManager.addWeapon(weapon2, 2);
    }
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
    // Get DOM elements
    this.timeElement = document.getElementById('time-stat')!;
    this.scoreElement = document.getElementById('score-stat')!;
    this.turnElement = document.getElementById('turn-stat')!;
    this.healthElement = document.getElementById('health-stat')!;
    this.healthStatContainer = this.healthElement.closest('.health-stat') as HTMLElement;
    this.healthProgressElement = document.getElementById('health-progress')!;
    this.levelElement = document.getElementById('level-stat')!;
    this.xpElement = document.getElementById('xp-stat')!;
    this.xpProgressElement = document.getElementById('xp-progress')!;
    
    if (!this.timeElement || !this.scoreElement || !this.turnElement || !this.healthElement || 
        !this.healthProgressElement || !this.levelElement || !this.xpElement || !this.xpProgressElement) {
      console.error('Failed to find DOM elements for stats display');
    }
  }

  private setupInputHandlers(): void {
    const inputManager = this.game.getInputManager();
    
    // Set up key press handler
    const callback = (key: string, direction: string | undefined, slotIndex?: number) => {
      if (this.turnSystem.getCurrentPhase() === 'WAITING_FOR_INPUT') {
        let input: InputEvent;
        
        if (slotIndex !== undefined) {
          // Weapon switching input
          input = {
            type: 'weapon_switch',
            slotIndex: slotIndex,
          };
        } else {
          // Movement or wait input
          input = {
            type: key === 'Space' ? 'wait' : 'move',
            direction: direction as any,
          };
        }
        
        this.turnSystem.submitInput(input);
      }
    };
    
    // Store callback for cleanup if needed
    (inputManager as any).keyPressCallback = callback;
  }

  public update(deltaTime: number): void {
    // Update turn system
    const gameContinues = this.turnSystem.update();
    if (!gameContinues) {
      this.handleGameOver();
      return;
    }
    
    // Advance time when turn completes
    if (this.turnSystem.getCurrentPhase() === 'TURN_COMPLETE') {
      const timeEvents = this.timeSystem.advanceTurn();
      this.handleTimeEvents(timeEvents);
    }
    
    // Update collision system entities (important for merging)
    this.collisionSystem.updateEntities([this.player, ...this.enemies]);
    
    // Update entities
    this.player.update(deltaTime);
    this.enemies.forEach(enemy => enemy.update(deltaTime));
    
    // NEW: Update blood effects
    this.bloodEffectManager.update(deltaTime);
    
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
          // Award XP for enemy kill - use tiered XP value
          const enemy = result.target as Enemy;
          if (enemy && 'getXPValue' in enemy && typeof enemy.getXPValue === 'function') {
            this.player.addXP(enemy.getXPValue());
          } else {
            // Fallback to base XP
            this.player.addXP(GAME_CONFIG.XP_ENEMY_KILL);
          }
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
    if (this.timeElement) {
      this.timeElement.textContent = this.timeSystem.getFormattedTimeRemaining();
    }
    
    // Update score
    if (this.scoreElement) {
      this.scoreElement.textContent = this.runState.getScore().toString();
    }
    
    // Update turn
    if (this.turnElement) {
      this.turnElement.textContent = this.turnSystem.getCurrentTurn().toString();
    }
    
    // Update health
    if (this.healthElement && this.healthStatContainer && this.healthProgressElement) {
      const hp = this.player.getHealth();
      const maxHp = this.player.getMaxHealth();
      this.healthElement.textContent = `${hp}/${maxHp}`;
      
      // Update health progress bar
      const healthPercentage = hp / maxHp;
      this.healthProgressElement.style.width = `${healthPercentage * 100}%`;
      
      // Change health color based on percentage
      this.healthStatContainer.classList.remove('low-health', 'critical-health');
      this.healthProgressElement.parentElement?.classList.remove('low-health', 'critical-health');
      
      if (healthPercentage > 0.6) {
        // Green is default, no class needed
      } else if (healthPercentage > 0.3) {
        this.healthStatContainer.classList.add('low-health');
        this.healthProgressElement.parentElement?.classList.add('low-health');
      } else {
        this.healthStatContainer.classList.add('critical-health');
        this.healthProgressElement.parentElement?.classList.add('critical-health');
      }
    }
    
    // Update level and XP
    if (this.levelElement && this.xpElement && this.xpProgressElement) {
      this.levelElement.textContent = this.player.getLevel().toString();
      this.xpElement.textContent = `${this.player.getCurrentXP()}/${this.player.getXPToNextLevel()}`;
      
      // Update XP progress bar
      const xpProgress = this.player.getProgressToNextLevel();
      this.xpProgressElement.style.width = `${xpProgress * 100}%`;
    }
  }

  public render(): void {
    // Render entities
    this.player.render(this.gameContainer);
    this.enemies.forEach(enemy => enemy.render(this.gameContainer));
    
    // FIXED: Ensure blood container is always on top
    this.bloodEffectManager.getBloodContainer().zIndex = 1000;
    this.gameContainer.sortChildren();
  }

  public destroy(): void {
    // Clean up entities
    this.player.destroy();
    this.enemies.forEach(enemy => enemy.destroy());
    
    // Clean up blood effects
    this.bloodEffectManager.clear();
    
    // Clean up weapon UI
    if (this.weaponUI) {
      this.weaponUI.destroy();
    }
    
    // Clean up graphics
    this.container.removeChildren();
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
  // TODO: Implement room transitions
  // TODO: Implement item pickups
}
