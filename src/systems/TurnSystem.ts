import { InputEvent } from '../core/InputManager.js';
import { Player } from '../entities/Player.js';
import { Enemy } from '../entities/Enemy.js';
import { Room } from '../dungeon/Room.js';
import { WeaponManager } from '../combat/WeaponManager.js';
import { DamageSystem, DamageEvent } from '../combat/DamageSystem.js';
import { AttackType } from '../combat/Weapon.js';
import { CollisionSystem } from './CollisionSystem.js';
import { WeaponUI } from '../ui/WeaponUI.js';
import { Entity } from '../entities/Entity.js';

export enum TurnPhase {
  WAITING_FOR_INPUT = 'WAITING_FOR_INPUT',
  PLAYER_MOVING = 'PLAYER_MOVING',
  ENEMY_TURN = 'ENEMY_TURN',
  WEAPONS_ATTACKING = 'WEAPONS_ATTACKING',
  PROJECTILES_MOVING = 'PROJECTILES_MOVING',
  TURN_COMPLETE = 'TURN_COMPLETE',
}

export interface TurnState {
  currentTurn: number;
  phase: TurnPhase;
  playerActed: boolean;
  enemiesActed: boolean;
  weaponsAttacked: boolean;
  projectilesMoved: boolean;
}

export class TurnSystem {
  private state: TurnState;
  private player: Player;
  private enemies: Enemy[];
  private room: Room;
  private weaponManager: WeaponManager;
  private damageSystem: DamageSystem;
  private collisionSystem: CollisionSystem;
  private pendingInput: InputEvent | null = null;
  private weaponUI?: WeaponUI;

  constructor(
    player: Player,
    enemies: Enemy[],
    room: Room,
    weaponManager: WeaponManager,
    damageSystem: DamageSystem,
    collisionSystem: CollisionSystem,
    weaponUI?: WeaponUI
  ) {
    this.state = {
      currentTurn: 1,
      phase: TurnPhase.WAITING_FOR_INPUT,
      playerActed: false,
      enemiesActed: false,
      weaponsAttacked: false,
      projectilesMoved: false,
    };
    
    this.player = player;
    this.enemies = enemies;
    this.room = room;
    this.weaponManager = weaponManager;
    this.damageSystem = damageSystem;
    this.collisionSystem = collisionSystem;
    this.weaponUI = weaponUI;
  }

  public getCurrentTurn(): number {
    return this.state.currentTurn;
  }

  public getCurrentPhase(): TurnPhase {
    return this.state.phase;
  }

  public submitInput(input: InputEvent): boolean {
    if (this.state.phase !== TurnPhase.WAITING_FOR_INPUT) {
      return false;
    }

    this.pendingInput = input;
    return true;
  }

  public update(): boolean {
    switch (this.state.phase) {
      case TurnPhase.WAITING_FOR_INPUT:
        return this.handleWaitingForInput();
      
      case TurnPhase.PLAYER_MOVING:
        return this.handlePlayerMoving();
      
      case TurnPhase.ENEMY_TURN:
        return this.handleEnemyTurn();
      
      case TurnPhase.WEAPONS_ATTACKING:
        return this.handleWeaponsAttacking();
      
      case TurnPhase.PROJECTILES_MOVING:
        return this.handleProjectilesMoving();
      
      case TurnPhase.TURN_COMPLETE:
        return this.handleTurnComplete();
      
      default:
        return false;
    }
  }

  private handleWaitingForInput(): boolean {
    if (this.pendingInput) {
      this.processPlayerInput(this.pendingInput);
      this.pendingInput = null;
      
      // Weapon switching doesn't end turn, so stay in waiting phase
      if (this.state.phase === TurnPhase.WAITING_FOR_INPUT) {
        return true;
      }
      
      this.state.phase = TurnPhase.PLAYER_MOVING;
      return true;
    }
    return true; // Always return true to keep game running while waiting for input
  }

  private handlePlayerMoving(): boolean {
    // Wait for player animation to complete
    if (!this.player.isMoving()) {
      this.state.playerActed = true;
      this.state.phase = TurnPhase.ENEMY_TURN;
    }
    return true;
  }

  private handleEnemyTurn(): boolean {
    const playerPosition = this.player.getPosition();
    let allEnemiesFinished = true;

    for (const enemy of this.enemies) {
      if (!enemy.isDead()) {
        const acted = enemy.takeTurn(this.state.currentTurn, playerPosition, this.room);
        if (acted) {
          // Enemy attacked or moved, handle damage/movement
          this.processEnemyAction(enemy);
        }
      }
    }

    // Check if all enemies have finished their animations (not just acted)
    for (const enemy of this.enemies) {
      if (!enemy.isDead() && enemy.isMoving()) {
        allEnemiesFinished = false;
        break;
      }
    }

    if (allEnemiesFinished) {
      // NEW: Resolve enemy stacking after all movement
      this.collisionSystem.resolveEnemyStacks();
      this.state.enemiesActed = true;
      this.state.phase = TurnPhase.WEAPONS_ATTACKING;
    }

    return true;
  }

  private handleWeaponsAttacking(): boolean {
    // Auto-attack with available weapons
    const activeWeapon = this.weaponManager.getActiveWeapon();
    if (activeWeapon && activeWeapon.canAttack()) {
      // Find nearest enemy for auto-attack
      const nearestEnemy = this.findNearestEnemy();
      if (nearestEnemy) {
        const playerPosition = this.player.getPosition();
        const attackResult = this.weaponManager.attackFromPosition(
          playerPosition,
          nearestEnemy.getPosition()
        );

        if (attackResult && attackResult.success) {
          this.processWeaponAttack(attackResult);
        }
      }
    }

    // Update weapon cooldowns
    this.weaponManager.updateAllCooldowns();
    
    // Update weapon UI after cooldowns
    if (this.weaponUI) {
      this.weaponUI.update();
    }
    
    this.state.weaponsAttacked = true;
    this.state.phase = TurnPhase.PROJECTILES_MOVING;
    return true;
  }

  private handleProjectilesMoving(): boolean {
    // TODO: Update projectiles when projectile system is implemented
    // For now, just mark as complete
    this.state.projectilesMoved = true;
    this.state.phase = TurnPhase.TURN_COMPLETE;
    return true;
  }

  private handleTurnComplete(): boolean {
    // Process any pending damage
    this.damageSystem.processAllDamageEvents();

    // Check win/lose conditions
    if (this.player.isDead()) {
      // Player died - game over
      return false; // End game loop
    }

    const allEnemiesDead = this.enemies.every(enemy => enemy.isDead());
    if (allEnemiesDead) {
      // All enemies defeated - victory
      return false; // End game loop
    }

    // Start next turn
    this.state.currentTurn++;
    this.state.phase = TurnPhase.WAITING_FOR_INPUT;
    this.state.playerActed = false;
    this.state.enemiesActed = false;
    this.state.weaponsAttacked = false;
    this.state.projectilesMoved = false;

    // NEW: Update enemy visual colors with current turn for rainbow effect
    for (const enemy of this.enemies) {
      if (!enemy.isDead()) {
        (enemy as any).updateVisualColor(this.state.currentTurn);
      }
    }

    return true;
  }

  private processPlayerInput(input: InputEvent): void {
    switch (input.type) {
      case 'weapon_switch':
        if (input.slotIndex !== undefined) {
          this.handleWeaponSwitch(input.slotIndex);
        }
        break;
        
      case 'move':
        if (input.direction) {
          this.handleMovement(input.direction);
        }
        break;
        
      case 'wait':
        // Player waited - this ends turn
        break;
    }
  }

  private handleWeaponSwitch(slotIndex: number): void {
    const weapon = this.weaponManager.getWeaponAt(slotIndex);
    if (weapon) {
      const previousSlot = this.weaponManager.getActiveSlotIndex();
      const success = this.weaponManager.setActiveSlot(slotIndex);
      
      if (success) {
        console.log(`Switched to weapon slot ${slotIndex + 1}: ${weapon.name}`);
        
        // Update UI
        if (this.weaponUI) {
          this.weaponUI.update();
          this.weaponUI.highlightSlot(slotIndex);
        }
        
        // Weapon switching doesn't end turn, so stay in WAITING_FOR_INPUT phase
        return;
      } else {
        console.log(`Failed to switch to weapon slot ${slotIndex + 1}`);
        
        // Show feedback if switch failed
        if (this.weaponUI) {
          this.weaponUI.showWeaponUnavailableFeedback();
        }
      }
    } else {
      console.log(`No weapon in slot ${slotIndex + 1}`);
      
      // Show feedback for empty slot
      if (this.weaponUI) {
        this.weaponUI.showWeaponUnavailableFeedback();
      }
    }
    
    // Stay in waiting phase since weapon switch doesn't end turn
    this.state.phase = TurnPhase.WAITING_FOR_INPUT;
  }

  private handleMovement(direction: string): void {
    const playerPos = this.player.getPosition();
    const movement = this.getPlayerMovement(direction);
    const newX = playerPos.x + movement.x;
    const newY = playerPos.y + movement.y;

    // Use CollisionSystem to check if player can move to target position
    if (this.collisionSystem.canMoveTo(this.player, newX, newY)) {
      this.player.moveTo(newX, newY);
    } else {
      // Check if player is trying to move into an enemy (bump damage)
      const entityAtTarget = this.collisionSystem.getEntityAtPosition(newX, newY, this.player);
      if (entityAtTarget && entityAtTarget !== this.player) {
        // Apply bump damage
        this.handleBumpDamage(entityAtTarget);
        
        // Trigger screen shake for collision feedback
        if (this.weaponUI) {
          this.weaponUI.triggerScreenShake();
        }
      }
    }
  }

  private handleBumpDamage(enemy: Entity): void {
    // Calculate bump damage based on player stats and active weapon
    const activeWeapon = this.weaponManager.getActiveWeapon();
    let bumpDamage = 5; // Base bump damage
    
    if (activeWeapon) {
      // Add weapon damage to bump damage (reduced for bump)
      bumpDamage += Math.floor(activeWeapon.damage * 0.3);
    }
    
    // Add player level bonus
    bumpDamage += this.player.getLevel() * 2;
    
    // Create damage event for bump damage
    const damageEvent = this.damageSystem.createDamageEvent(
      this.player,
      enemy,
      bumpDamage,
      AttackType.MELEE
    );
    this.damageSystem.addDamageEvent(damageEvent);
    
    console.log(`Player bumped enemy for ${bumpDamage} damage`);
  }

  private getPlayerMovement(direction: string): { x: number; y: number } {
    // TODO: Import MovementDirection from InputManager
    const movements: Record<string, { x: number; y: number }> = {
      'UP': { x: 0, y: -1 },
      'DOWN': { x: 0, y: 1 },
      'LEFT': { x: -1, y: 0 },
      'RIGHT': { x: 1, y: 0 },
      'UP_LEFT': { x: -1, y: -1 },
      'UP_RIGHT': { x: 1, y: -1 },
      'DOWN_LEFT': { x: -1, y: 1 },
      'DOWN_RIGHT': { x: 1, y: 1 },
    };
    return movements[direction] || { x: 0, y: 0 };
  }

  private findNearestEnemy(): Enemy | null {
    const playerPos = this.player.getPosition();
    let nearest: Enemy | null = null;
    let minDistance = Infinity;

    for (const enemy of this.enemies) {
      if (!enemy.isDead()) {
        const distance = enemy.getDistanceToPosition(playerPos);
        if (distance < minDistance) {
          minDistance = distance;
          nearest = enemy;
        }
      }
    }

    return nearest;
  }

  private processEnemyAction(enemy: Enemy): void {
    const enemyPos = enemy.getPosition();
    const playerPos = this.player.getPosition();
    const moveIntent = enemy.getCurrentMoveIntent();
    
    if (!moveIntent) {
      return; // No action to process
    }
    
    switch (moveIntent.type) {
      case 'attack':
        // Enemy is attacking - this happens when adjacent to player
        // Apply contact damage
        const damageEvent = this.damageSystem.createDamageEvent(
          enemy,
          this.player,
          enemy.getContactDamage(),
          AttackType.MELEE
        );
        this.damageSystem.addDamageEvent(damageEvent);
        break;
        
      case 'move':
        if (moveIntent.targetPosition) {
          // Check if enemy is trying to move into player's tile
          if (moveIntent.targetPosition.x === playerPos.x && moveIntent.targetPosition.y === playerPos.y) {
            // Enemy attempting to move into player tile - apply contact damage and prevent movement
            const contactDamageEvent = this.damageSystem.createDamageEvent(
              enemy,
              this.player,
              enemy.getContactDamage(),
              AttackType.MELEE
            );
            this.damageSystem.addDamageEvent(contactDamageEvent);
            
            // Prevent movement - enemy stays in original position
            // Note: enemy already moved in takeTurn(), so we need to handle this better
            // TODO: Refactor to check collision before moving
          } else {
            // Regular movement - check if move was valid (collision system will have blocked invalid moves)
            // The move was already executed in takeTurn(), so no action needed here
          }
        }
        break;
        
      case 'wait':
        // Enemy waited - no action needed
        break;
    }
    
    // Clear processed move intent
    enemy.clearMoveIntent();
  }

  private processWeaponAttack(attackResult: any): void {
    // TODO: Process weapon attack damage when weapon system is fully integrated
    // For now, this is a placeholder
  }

  public reset(): void {
    this.state = {
      currentTurn: 1,
      phase: TurnPhase.WAITING_FOR_INPUT,
      playerActed: false,
      enemiesActed: false,
      weaponsAttacked: false,
      projectilesMoved: false,
    };
    this.pendingInput = null;
  }

  // TODO: Implement projectile integration
  // TODO: Implement more complex turn sequences
  // TODO: Implement turn-based animations
  // TODO: Refactor enemy movement to check collision before moving
}
