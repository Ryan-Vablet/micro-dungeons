import { WeaponManager, WeaponSlot } from '../combat/WeaponManager.js';
import { IWeapon } from '../combat/Weapon.js';

export class WeaponUI {
  private weaponManager: WeaponManager;
  private container: HTMLElement;
  private slots: HTMLElement[] = [];

  constructor(weaponManager: WeaponManager) {
    this.weaponManager = weaponManager;
    this.container = document.getElementById('weapon-slots')!;
    this.initializeSlots();
    this.setupEventListeners();
  }

  private initializeSlots(): void {
    // Get all weapon slot elements
    this.slots = Array.from(this.container.querySelectorAll('.weapon-slot'));
  }

  private setupEventListeners(): void {
    // Add click listeners to each slot
    this.slots.forEach((slot, index) => {
      slot.addEventListener('click', () => {
        this.onSlotClick(index);
      });
    });
  }

  private onSlotClick(slotIndex: number): void {
    // Only switch to slot if it has a weapon
    const weapon = this.weaponManager.getWeaponAt(slotIndex);
    if (weapon) {
      this.weaponManager.setActiveSlot(slotIndex);
      this.update();
    }
  }

  public update(): void {
    const allSlots = this.weaponManager.getAllWeaponSlots();
    const activeSlotIndex = this.weaponManager.getActiveSlotIndex();

    allSlots.forEach((slotData, index) => {
      const slotElement = this.slots[index];
      if (!slotElement) return;

      // Clear existing content except slot number
      const slotNumber = slotElement.querySelector('.weapon-slot-number');
      slotElement.innerHTML = '';
      if (slotNumber) {
        slotElement.appendChild(slotNumber);
      }

      // Update slot classes
      slotElement.classList.remove('active', 'empty');
      
      if (slotData.weapon) {
        // Slot has a weapon
        slotElement.classList.add('has-weapon');
        
        if (index === activeSlotIndex) {
          slotElement.classList.add('active');
        }

        // Create weapon display elements
        const icon = this.createWeaponIcon(slotData.weapon);
        const name = this.createWeaponName(slotData.weapon);
        const damage = this.createWeaponDamage(slotData.weapon);
        
        slotElement.appendChild(icon);
        slotElement.appendChild(name);
        slotElement.appendChild(damage);

        // Add cooldown indicator if weapon is on cooldown
        if (!slotData.weapon.canAttack() && slotData.weapon.currentCooldown > 0) {
          const cooldown = this.createCooldownIndicator(slotData.weapon.currentCooldown);
          slotElement.appendChild(cooldown);
        }
      } else {
        // Slot is empty
        slotElement.classList.add('empty');
        
        const icon = this.createEmptyIcon();
        const name = this.createEmptyName();
        
        slotElement.appendChild(icon);
        slotElement.appendChild(name);
      }
    });
  }

  private createWeaponIcon(weapon: IWeapon): HTMLElement {
    const icon = document.createElement('div');
    icon.className = 'weapon-icon';
    
    // Use different icons based on weapon type or name
    const weaponIcons: Record<string, string> = {
      'Short Sword': '⚔️',
      'Long Sword': '🗡️',
      'Dagger': '🔪',
      'Axe': '🪓',
      'Hammer': '🔨',
      'Spear': '🔱',
      'Bow': '🏹',
      'Staff': '🪄',
      'Wand': '🪄'
    };
    
    icon.textContent = weaponIcons[weapon.name] || '⚔️';
    return icon;
  }

  private createWeaponName(weapon: IWeapon): HTMLElement {
    const name = document.createElement('div');
    name.className = 'weapon-name';
    name.textContent = weapon.name;
    return name;
  }

  private createWeaponDamage(weapon: IWeapon): HTMLElement {
    const damage = document.createElement('div');
    damage.className = 'weapon-damage';
    damage.textContent = `⚔️ ${weapon.damage}`;
    return damage;
  }

  private createCooldownIndicator(cooldown: number): HTMLElement {
    const indicator = document.createElement('div');
    indicator.className = 'weapon-cooldown';
    indicator.textContent = cooldown.toString();
    return indicator;
  }

  private createEmptyIcon(): HTMLElement {
    const icon = document.createElement('div');
    icon.className = 'weapon-icon';
    icon.textContent = '📦';
    return icon;
  }

  private createEmptyName(): HTMLElement {
    const name = document.createElement('div');
    name.className = 'weapon-name';
    name.textContent = 'Empty';
    return name;
  }

  // Method to trigger screen shake effect
  public triggerScreenShake(): void {
    const gameContainer = document.getElementById('game-container');
    if (gameContainer) {
      gameContainer.classList.add('screen-shake');
      
      // Remove the class after animation completes
      setTimeout(() => {
        gameContainer.classList.remove('screen-shake');
      }, 300);
    }
  }

  // Method to highlight weapon slots when switching
  public highlightSlot(slotIndex: number): void {
    const slot = this.slots[slotIndex];
    if (slot) {
      slot.style.transition = 'all 0.3s ease';
      slot.style.transform = 'scale(1.1)';
      
      setTimeout(() => {
        slot.style.transform = '';
      }, 300);
    }
  }

  // Show feedback when weapon can't be used
  public showWeaponUnavailableFeedback(): void {
    const activeSlotIndex = this.weaponManager.getActiveSlotIndex();
    const activeSlot = this.slots[activeSlotIndex];
    
    if (activeSlot) {
      activeSlot.style.transition = 'all 0.2s ease';
      activeSlot.style.borderColor = '#ff0000';
      
      setTimeout(() => {
        activeSlot.style.borderColor = '';
      }, 200);
    }
  }

  public destroy(): void {
    // Clean up event listeners
    this.slots.forEach(slot => {
      slot.replaceWith(slot.cloneNode(true));
    });
  }
}
