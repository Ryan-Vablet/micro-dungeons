import { Entity } from '../entities/Entity.js';
import { Position } from '../entities/Entity.js';
import { AttackType } from './Weapon.js';
import { BloodEffectManager } from '../effects/BloodEffectManager.js';
import { Player } from '../entities/Player.js';

export interface DamageEvent {
  source: Entity;
  target: Entity;
  damage: number;
  type: AttackType;
  position: Position;
}

export interface DamageResult {
  target: Entity;
  damageDealt: number;
  wasKilled: boolean;
}

export class DamageSystem {
  private pendingDamageEvents: DamageEvent[] = [];
  private bloodEffectManager?: BloodEffectManager;

  constructor(bloodEffectManager?: BloodEffectManager) {
    this.bloodEffectManager = bloodEffectManager;
  }

  public addDamageEvent(event: DamageEvent): void {
    this.pendingDamageEvents.push(event);
  }

  public processAllDamageEvents(): DamageResult[] {
    const results: DamageResult[] = [];

    // Group damage events by target to handle multiple hits
    const damageByTarget = new Map<Entity, { totalDamage: number; sources: Entity[] }>();

    for (const event of this.pendingDamageEvents) {
      if (!event.target.isDead()) {
        const existing = damageByTarget.get(event.target);
        if (existing) {
          existing.totalDamage += event.damage;
          existing.sources.push(event.source);
        } else {
          damageByTarget.set(event.target, {
            totalDamage: event.damage,
            sources: [event.source],
          });
        }
      }
    }

    // Apply damage to each target
    for (const [target, damageData] of damageByTarget) {
      const wasKilled = target.getHealth() <= damageData.totalDamage;
      
      target.takeDamage(damageData.totalDamage);
      
      // NEW: Trigger blood effects for player damage
      if (this.bloodEffectManager && target instanceof Player) {
        // Calculate source direction from average of all damage sources
        let sourceDirection: { x: number; y: number } | undefined;
        
        if (damageData.sources.length > 0) {
          let avgX = 0;
          let avgY = 0;
          
          for (const source of damageData.sources) {
            const sourcePos = source.getPosition();
            const targetPos = target.getPosition();
            avgX += sourcePos.x - targetPos.x;
            avgY += sourcePos.y - targetPos.y;
          }
          
          avgX /= damageData.sources.length;
          avgY /= damageData.sources.length;
          
          // Normalize direction
          const length = Math.sqrt(avgX * avgX + avgY * avgY);
          if (length > 0) {
            sourceDirection = { x: avgX / length, y: avgY / length };
          }
        }
        
        // Create blood effect with damage intensity
        this.bloodEffectManager.createBloodEffect({
          position: target.getPosition(),
          damage: damageData.totalDamage,
          sourceDirection
        });
      }
      
      results.push({
        target,
        damageDealt: damageData.totalDamage,
        wasKilled,
      });
    }

    // Clear processed events
    this.pendingDamageEvents.length = 0;

    return results;
  }

  public createDamageEvent(
    source: Entity,
    target: Entity,
    damage: number,
    type: AttackType
  ): DamageEvent {
    return {
      source,
      target,
      damage,
      type,
      position: target.getPosition(),
    };
  }

  public createAreaDamageEvent(
    source: Entity,
    targets: Entity[],
    damage: number,
    type: AttackType
  ): DamageEvent[] {
    return targets.map(target => ({
      source,
      target,
      damage,
      type,
      position: target.getPosition(),
    }));
  }

  public calculateDamage(baseDamage: number, distance: number, damageType: AttackType): number {
    // TODO: Implement damage calculations based on distance, damage type, etc.
    switch (damageType) {
      case AttackType.MELEE:
        return baseDamage; // Full damage for melee
      case AttackType.RANGED:
        // Ranged damage might fall off with distance
        return Math.max(1, baseDamage - Math.floor(distance * 0.1));
      case AttackType.AOE:
        // AOE damage might be reduced at edges
        return Math.floor(baseDamage * 0.8);
      default:
        return baseDamage;
    }
  }

  public getEntitiesAtPosition(
    entities: Entity[],
    position: Position
  ): Entity[] {
    return entities.filter(entity => 
      entity.isAtPosition(position.x, position.y) && !entity.isDead()
    );
  }

  public getEntitiesInRange(
    entities: Entity[],
    center: Position,
    range: number
  ): Entity[] {
    return entities.filter(entity => {
      const distance = Math.abs(entity.getPosition().x - center.x) + 
                   Math.abs(entity.getPosition().y - center.y);
      return distance <= range && !entity.isDead();
    });
  }

  public clearPendingDamage(): void {
    this.pendingDamageEvents.length = 0;
  }

  public getPendingDamageCount(): number {
    return this.pendingDamageEvents.length;
  }

  // TODO: Implement damage reduction from armor/resistances
  // TODO: Implement critical hits and damage multipliers
  // TODO: Implement status effects that affect damage
}
