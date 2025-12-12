import { IWeapon, WeaponAttackResult, AttackType } from './Weapon.js';
import { Position } from '../entities/Entity.js';

export interface WeaponSlot {
  weapon: IWeapon | null;
  isActive: boolean;
}

export class WeaponManager {
  private weaponSlots: WeaponSlot[];
  private activeSlotIndex: number = 0;

  constructor(maxSlots: number = 4) {
    this.weaponSlots = Array(maxSlots).fill(null).map(() => ({
      weapon: null,
      isActive: false,
    }));
  }

  public addWeapon(weapon: IWeapon, slotIndex?: number): boolean {
    const targetSlot = slotIndex ?? this.findEmptySlot();
    
    if (targetSlot === -1) {
      return false; // No available slot
    }

    this.weaponSlots[targetSlot].weapon = weapon;
    this.weaponSlots[targetSlot].isActive = true;
    
    // If this is the first weapon, make it active
    if (this.weaponSlots.filter(slot => slot.weapon !== null).length === 1) {
      this.activeSlotIndex = targetSlot;
    }
    
    return true;
  }

  private findEmptySlot(): number {
    for (let i = 0; i < this.weaponSlots.length; i++) {
      if (this.weaponSlots[i].weapon === null) {
        return i;
      }
    }
    return -1;
  }

  public getActiveWeapon(): IWeapon | null {
    return this.weaponSlots[this.activeSlotIndex]?.weapon || null;
  }

  public setActiveSlot(slotIndex: number): boolean {
    if (slotIndex >= 0 && slotIndex < this.weaponSlots.length && 
        this.weaponSlots[slotIndex].weapon !== null) {
      this.activeSlotIndex = slotIndex;
      return true;
    }
    return false;
  }

  public getWeaponAt(slotIndex: number): IWeapon | null {
    if (slotIndex >= 0 && slotIndex < this.weaponSlots.length) {
      return this.weaponSlots[slotIndex].weapon;
    }
    return null;
  }

  public removeWeapon(slotIndex: number): IWeapon | null {
    if (slotIndex >= 0 && slotIndex < this.weaponSlots.length) {
      const weapon = this.weaponSlots[slotIndex].weapon;
      this.weaponSlots[slotIndex].weapon = null;
      this.weaponSlots[slotIndex].isActive = false;
      
      // If we removed the active weapon, switch to another available weapon
      if (slotIndex === this.activeSlotIndex) {
        this.switchToNextAvailableWeapon();
      }
      
      return weapon;
    }
    return null;
  }

  private switchToNextAvailableWeapon(): void {
    for (let i = 0; i < this.weaponSlots.length; i++) {
      if (this.weaponSlots[i].weapon !== null) {
        this.activeSlotIndex = i;
        return;
      }
    }
    this.activeSlotIndex = 0; // No weapons available
  }

  public attackFromPosition(userPosition: Position, targetPosition: Position): WeaponAttackResult | null {
    const activeWeapon = this.getActiveWeapon();
    
    if (!activeWeapon) {
      return null;
    }

    return activeWeapon.attack(userPosition, targetPosition);
  }

  public updateAllCooldowns(): void {
    this.weaponSlots.forEach(slot => {
      if (slot.weapon) {
        slot.weapon.updateCooldown();
      }
    });
  }

  public getAllWeapons(): IWeapon[] {
    return this.weaponSlots
      .filter(slot => slot.weapon !== null)
      .map(slot => slot.weapon!);
  }

  public getWeaponCount(): number {
    return this.weaponSlots.filter(slot => slot.weapon !== null).length;
  }

  public getMaxSlots(): number {
    return this.weaponSlots.length;
  }

  public getActiveSlotIndex(): number {
    return this.activeSlotIndex;
  }

  public canActiveWeaponAttack(): boolean {
    const activeWeapon = this.getActiveWeapon();
    return activeWeapon ? activeWeapon.canAttack() : false;
  }

  public resetAllCooldowns(): void {
    this.weaponSlots.forEach(slot => {
      if (slot.weapon) {
        slot.weapon.resetCooldown();
      }
    });
  }

  // NEW: Get all weapon slots for UI display
  public getAllWeaponSlots(): WeaponSlot[] {
    return [...this.weaponSlots];
  }

  // NEW: Switch to next weapon (for cycling)
  public switchToNextWeapon(): boolean {
    const availableSlots = this.weaponSlots
      .map((slot, index) => ({ slot, index }))
      .filter(({ slot }) => slot.weapon !== null);

    if (availableSlots.length <= 1) {
      return false; // No other weapons to switch to
    }

    const currentIndex = availableSlots.findIndex(({ index }) => index === this.activeSlotIndex);
    const nextIndex = (currentIndex + 1) % availableSlots.length;
    this.activeSlotIndex = availableSlots[nextIndex].index;
    
    return true;
  }

  // NEW: Switch to previous weapon (for cycling)
  public switchToPreviousWeapon(): boolean {
    const availableSlots = this.weaponSlots
      .map((slot, index) => ({ slot, index }))
      .filter(({ slot }) => slot.weapon !== null);

    if (availableSlots.length <= 1) {
      return false; // No other weapons to switch to
    }

    const currentIndex = availableSlots.findIndex(({ index }) => index === this.activeSlotIndex);
    const prevIndex = currentIndex === 0 ? availableSlots.length - 1 : currentIndex - 1;
    this.activeSlotIndex = availableSlots[prevIndex].index;
    
    return true;
  }

  // TODO: Implement weapon pickup system
}
