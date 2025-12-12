import { Enemy } from '../entities/Enemy.js';

// Core Attack Types
export enum CoreAttack {
  MELEE = 'melee',
  PROJECTILE = 'projectile',
  AURA = 'aura',
}

// Mod IDs
export enum ModId {
  THORNS = 'thorns',
  PIERCE1 = 'pierce1',
  EXPLODE_ON_HIT = 'explodeOnHit',
}

// Configuration constants
const MAX_MODS = 2;

// Core attack priority for dominance (higher index = higher priority)
const CORE_PRIORITY: CoreAttack[] = [
  CoreAttack.MELEE,
  CoreAttack.AURA,
  CoreAttack.PROJECTILE,
];

// Losing core -> contributed mod mapping (data-driven)
const LOSING_CORE_TO_MOD: Record<CoreAttack, ModId> = {
  [CoreAttack.MELEE]: ModId.THORNS,
  [CoreAttack.PROJECTILE]: ModId.PIERCE1,
  [CoreAttack.AURA]: ModId.EXPLODE_ON_HIT,
};

// Mod priority for deterministic overflow handling
const MOD_PRIORITY: ModId[] = [
  ModId.THORNS,
  ModId.PIERCE1,
  ModId.EXPLODE_ON_HIT,
];

export interface FusionResult {
  enemy: Enemy;
  absorbedEnemy: Enemy;
}

export class FusionResolver {
  /**
   * Fuse two enemies according to Core+Mods rules
   */
  public static fuseEnemies(enemyA: Enemy, enemyB: Enemy): Enemy {
    // Determine winner and loser based on core attack dominance
    const { winner, loser } = this.determineDominance(enemyA, enemyB);
    
    // Create fused enemy by starting with winner and absorbing loser
    const fusedEnemy = this.createFusedEnemy(winner, loser);
    
    return fusedEnemy;
  }

  /**
   * Determine which enemy provides the core attack
   */
  private static determineDominance(enemyA: Enemy, enemyB: Enemy): { winner: Enemy; loser: Enemy } {
    const coreA = enemyA.getCoreAttack();
    const coreB = enemyB.getCoreAttack();
    
    // Higher level wins regardless of core type
    if (enemyA.getLevel() !== enemyB.getLevel()) {
      return enemyA.getLevel() > enemyB.getLevel() 
        ? { winner: enemyA, loser: enemyB }
        : { winner: enemyB, loser: enemyA };
    }
    
    // Same level: use core priority
    const priorityA = CORE_PRIORITY.indexOf(coreA);
    const priorityB = CORE_PRIORITY.indexOf(coreB);
    
    if (priorityA !== priorityB) {
      return priorityA > priorityB
        ? { winner: enemyA, loser: enemyB }
        : { winner: enemyB, loser: enemyA };
    }
    
    // Same level and core: tie-breaker by ID
    return enemyA.getId() > enemyB.getId()
      ? { winner: enemyA, loser: enemyB }
      : { winner: enemyB, loser: enemyA };
  }

  /**
   * Create fused enemy from winner and loser
   */
  private static createFusedEnemy(winner: Enemy, loser: Enemy): Enemy {
    // Determine result level
    const newLevel = this.calculateResultLevel(winner, loser);
    
    // Determine new core attack
    const newCoreAttack = winner.getCoreAttack();
    
    // Calculate new mods
    const newMods = this.calculateFusedMods(winner, loser);
    
    // Calculate new stats
    const newMaxHp = Math.round((winner.getMaxHealth() + loser.getMaxHealth()) * 0.75);
    const newContactDamage = Math.round((winner.getContactDamage() + loser.getContactDamage()) * 0.65);
    const newHp = Math.min(newMaxHp, Math.round((winner.getHealth() + loser.getHealth()) * 0.75));
    const newXpValue = (winner.getXPValue() + loser.getXPValue()) + (newLevel * 5); // Level bonus
    
    // Create new enemy with fused properties
    const fusedEnemy = new Enemy(
      winner.getPosition().x,
      winner.getPosition().y,
      winner.getType(),
      newLevel
    );
    
    // Apply fused properties
    fusedEnemy.setCoreAttack(newCoreAttack);
    fusedEnemy.setMods(newMods);
    fusedEnemy.setLevel(newLevel);
    fusedEnemy.setMaxHealth(newMaxHp);
    fusedEnemy.setHealth(newHp);
    fusedEnemy.setXpValue(newXpValue);
    
    return fusedEnemy;
  }

  /**
   * Calculate result level based on fusion rules
   */
  private static calculateResultLevel(winner: Enemy, loser: Enemy): number {
    // Same base type: level up
    if (winner.getType() === loser.getType()) {
      return Math.max(winner.getLevel(), loser.getLevel()) + 1;
    }
    
    // Different type: take max level (no bonus)
    return Math.max(winner.getLevel(), loser.getLevel());
  }

  /**
   * Calculate fused mods using Core+Mods rules
   */
  private static calculateFusedMods(winner: Enemy, loser: Enemy): ModId[] {
    const winnerMods = [...winner.getMods()];
    const losingCore = loser.getCoreAttack();
    
    // Get contributed mod from losing core
    const contributedMod = LOSING_CORE_TO_MOD[losingCore];
    
    // Add contributed mod if there's room
    if (winnerMods.length < MAX_MODS) {
      winnerMods.push(contributedMod);
    } else {
      // Handle overflow: upgrade if possible, otherwise replace lowest priority
      const existingIndex = winnerMods.indexOf(contributedMod);
      if (existingIndex !== -1) {
        // TODO: Implement mod upgrades (e.g., pierce1 + pierce1 -> pierce2)
        // For now, keep as-is
      } else {
        // Replace lowest priority mod
        const lowestPriorityIndex = this.findLowestPriorityModIndex(winnerMods);
        if (lowestPriorityIndex !== -1 && this.isHigherPriority(contributedMod, winnerMods[lowestPriorityIndex])) {
          winnerMods[lowestPriorityIndex] = contributedMod;
        }
      }
    }
    
    // Ensure max mods constraint
    return winnerMods.slice(0, MAX_MODS);
  }

  /**
   * Find index of lowest priority mod
   */
  private static findLowestPriorityModIndex(mods: ModId[]): number {
    let lowestIndex = 0;
    let lowestPriority = MOD_PRIORITY.indexOf(mods[0]);
    
    for (let i = 1; i < mods.length; i++) {
      const priority = MOD_PRIORITY.indexOf(mods[i]);
      if (priority < lowestPriority) {
        lowestPriority = priority;
        lowestIndex = i;
      }
    }
    
    return lowestIndex;
  }

  /**
   * Check if mod A has higher priority than mod B
   */
  private static isHigherPriority(modA: ModId, modB: ModId): boolean {
    return MOD_PRIORITY.indexOf(modA) > MOD_PRIORITY.indexOf(modB);
  }

  /**
   * Get color for enemy based on level
   */
  public static getTintForEnemy(enemy: Enemy, turnCount: number = 0): number {
    const level = enemy.getLevel();
    
    switch (level) {
      case 1: return 0xCC0000; // Red
      case 2: return 0x00CC00; // Green
      case 3: return 0x0066CC; // Blue
      case 4: return 0x9900CC; // Purple
      case 5: return 0xFFA500; // Gold/Orange
      default:
        // Level > 5: rainbow effect (deterministic based on enemy ID and turn)
        return this.getRainbowTint(enemy.getId(), turnCount);
    }
  }

  /**
   * Generate deterministic rainbow tint for level > 5
   */
  private static getRainbowTint(enemyId: string, turnCount: number): number {
    // Simple deterministic rainbow based on enemy ID hash
    let hash = 0;
    for (let i = 0; i < enemyId.length; i++) {
      hash = ((hash << 5) - hash) + enemyId.charCodeAt(i);
      hash = hash & hash; // Convert to 32-bit integer
    }
    
    // Use turn count for cycling effect (optional, can be static)
    const cycleOffset = (turnCount + Math.abs(hash)) % 360;
    
    // Convert HSV to RGB for rainbow effect
    const hue = cycleOffset;
    const saturation = 0.8;
    const value = 0.9;
    
    return this.hsvToRgb(hue, saturation, value);
  }

  /**
   * Convert HSV to RGB color
   */
  private static hsvToRgb(h: number, s: number, v: number): number {
    h = h / 60;
    const c = v * s;
    const x = c * (1 - Math.abs((h % 2) - 1));
    const m = v - c;
    
    let r = 0, g = 0, b = 0;
    
    if (h >= 0 && h < 1) { r = c; g = x; b = 0; }
    else if (h >= 1 && h < 2) { r = x; g = c; b = 0; }
    else if (h >= 2 && h < 3) { r = 0; g = c; b = x; }
    else if (h >= 3 && h < 4) { r = 0; g = x; b = c; }
    else if (h >= 4 && h < 5) { r = x; g = 0; b = c; }
    else if (h >= 5 && h < 6) { r = c; g = 0; b = x; }
    
    r = Math.round((r + m) * 255);
    g = Math.round((g + m) * 255);
    b = Math.round((b + m) * 255);
    
    return (r << 16) | (g << 8) | b;
  }
}
