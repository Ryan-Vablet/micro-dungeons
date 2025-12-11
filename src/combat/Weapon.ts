import { Position } from '../entities/Entity.js';

export interface IWeapon {
  name: string;
  damage: number;
  range: number;
  cooldown: number; // turns
  currentCooldown: number;
  
  canAttack(): boolean;
  attack(user: Position, target: Position): WeaponAttackResult;
  updateCooldown(): void;
  resetCooldown(): void;
}

export interface WeaponAttackResult {
  success: boolean;
  targets: Position[];
  damage: number;
  type: AttackType;
}

export enum AttackType {
  MELEE = 'MELEE',
  RANGED = 'RANGED',
  AOE = 'AOE',
}

export abstract class BaseWeapon implements IWeapon {
  public readonly name: string;
  public readonly damage: number;
  public readonly range: number;
  public readonly cooldown: number;
  public currentCooldown: number = 0;

  constructor(name: string, damage: number, range: number, cooldown: number) {
    this.name = name;
    this.damage = damage;
    this.range = range;
    this.cooldown = cooldown;
  }

  public canAttack(): boolean {
    return this.currentCooldown <= 0;
  }

  public updateCooldown(): void {
    if (this.currentCooldown > 0) {
      this.currentCooldown--;
    }
  }

  public resetCooldown(): void {
    this.currentCooldown = 0;
  }

  public abstract attack(user: Position, target: Position): WeaponAttackResult;
  public abstract getAttackPositions(user: Position, target: Position): Position[];
}

export class ShortSword extends BaseWeapon {
  constructor() {
    super('Short Sword', 15, 1, 1);
  }

  public getAttackPositions(user: Position, target: Position): Position[] {
    const distance = Math.abs(user.x - target.x) + Math.abs(user.y - target.y);
    
    if (distance <= this.range) {
      return [target]; // Melee attack hits the target directly
    }
    
    return []; // Target is out of range
  }

  public attack(user: Position, target: Position): WeaponAttackResult {
    if (!this.canAttack()) {
      return {
        success: false,
        targets: [],
        damage: 0,
        type: AttackType.MELEE,
      };
    }

    const attackPositions = this.getAttackPositions(user, target);
    
    if (attackPositions.length === 0) {
      return {
        success: false,
        targets: [],
        damage: 0,
        type: AttackType.MELEE,
      };
    }

    // Set cooldown
    this.currentCooldown = this.cooldown;

    return {
      success: true,
      targets: attackPositions,
      damage: this.damage,
      type: AttackType.MELEE,
    };
  }
}

export class WeaponFactory {
  static createShortSword(): ShortSword {
    return new ShortSword();
  }

  static createWeapon(type: string): IWeapon {
    switch (type) {
      case 'short_sword':
        return this.createShortSword();
      default:
        return this.createShortSword();
    }
  }

  // TODO: Add more weapon types
  // TODO: Add weapon rarity system
  // TODO: Add weapon enchantments
}
