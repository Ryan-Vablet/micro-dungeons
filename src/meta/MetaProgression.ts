export interface UnlockableItem {
  id: string;
  name: string;
  description: string;
  unlockCost: number;
  isUnlocked: boolean;
  category: 'weapon' | 'upgrade' | 'ability';
}

export interface PlayerStats {
  totalRuns: number;
  victories: number;
  defeats: number;
  totalEnemiesDefeated: number;
  highestScore: number;
  totalTimePlayed: number;
  favoriteWeapon: string;
}

export interface MetaSaveData {
  playerStats: PlayerStats;
  unlockedItems: UnlockableItem[];
  settings: {
    soundVolume: number;
    musicVolume: number;
    graphicsQuality: 'low' | 'medium' | 'high';
    showTutorial: boolean;
  };
  lastUpdated: number;
  version: string;
}

export class MetaProgression {
  private data: MetaSaveData;
  private static readonly STORAGE_KEY = 'microDungeons_metaProgression';

  constructor() {
    this.data = this.createDefaultData();
  }

  private createDefaultData(): MetaSaveData {
    return {
      playerStats: {
        totalRuns: 0,
        victories: 0,
        defeats: 0,
        totalEnemiesDefeated: 0,
        highestScore: 0,
        totalTimePlayed: 0,
        favoriteWeapon: 'short_sword',
      },
      unlockedItems: this.getDefaultUnlockedItems(),
      settings: {
        soundVolume: 0.7,
        musicVolume: 0.5,
        graphicsQuality: 'medium',
        showTutorial: true,
      },
      lastUpdated: Date.now(),
      version: '1.0.0',
    };
  }

  private getDefaultUnlockedItems(): UnlockableItem[] {
    return [
      {
        id: 'short_sword',
        name: 'Short Sword',
        description: 'A basic melee weapon with quick attacks',
        unlockCost: 0,
        isUnlocked: true,
        category: 'weapon',
      },
      // TODO: Add more default items
    ];
  }

  public getData(): MetaSaveData {
    return { ...this.data };
  }

  public getPlayerStats(): PlayerStats {
    return { ...this.data.playerStats };
  }

  public getUnlockedItems(): UnlockableItem[] {
    return [...this.data.unlockedItems];
  }

  public getSettings(): MetaSaveData['settings'] {
    return { ...this.data.settings };
  }

  public isItemUnlocked(itemId: string): boolean {
    const item = this.data.unlockedItems.find(i => i.id === itemId);
    return item ? item.isUnlocked : false;
  }

  public getUnlockableItems(): UnlockableItem[] {
    return this.data.unlockedItems.filter(item => !item.isUnlocked);
  }

  public canUnlockItem(itemId: string): boolean {
    const item = this.data.unlockedItems.find(i => i.id === itemId);
    if (!item || item.isUnlocked) {
      return false;
    }
    
    return this.getTotalCurrency() >= item.unlockCost;
  }

  public unlockItem(itemId: string): boolean {
    const item = this.data.unlockedItems.find(i => i.id === itemId);
    if (!item || item.isUnlocked) {
      return false;
    }

    const currency = this.getTotalCurrency();
    if (currency < item.unlockCost) {
      return false;
    }

    // Spend currency and unlock item
    this.spendCurrency(item.unlockCost);
    item.isUnlocked = true;
    this.saveToLocalStorage();
    return true;
  }

  private getTotalCurrency(): number {
    // TODO: Implement currency system
    // For now, use score as currency
    return this.data.playerStats.highestScore;
  }

  private spendCurrency(amount: number): void {
    // TODO: Implement actual currency deduction
    // For now, this is a placeholder
  }

  public updateRunStats(runData: any): void {
    this.data.playerStats.totalRuns++;
    this.data.playerStats.totalEnemiesDefeated += runData.enemiesDefeated || 0;
    
    if (runData.score > this.data.playerStats.highestScore) {
      this.data.playerStats.highestScore = runData.score;
    }

    if (runData.isVictory) {
      this.data.playerStats.victories++;
    } else {
      this.data.playerStats.defeats++;
    }

    this.data.playerStats.totalTimePlayed += runData.runTime || 0;
    this.data.lastUpdated = Date.now();
    this.saveToLocalStorage();
  }

  public updateFavoriteWeapon(weaponId: string): void {
    this.data.playerStats.favoriteWeapon = weaponId;
    this.saveToLocalStorage();
  }

  public updateSettings(newSettings: Partial<MetaSaveData['settings']>): void {
    this.data.settings = { ...this.data.settings, ...newSettings };
    this.saveToLocalStorage();
  }

  public resetProgression(): void {
    this.data = this.createDefaultData();
    this.saveToLocalStorage();
  }

  public saveToLocalStorage(): void {
    try {
      localStorage.setItem(MetaProgression.STORAGE_KEY, JSON.stringify(this.data));
    } catch (error) {
      console.warn('Failed to save meta progression:', error);
    }
  }

  public loadFromLocalStorage(): boolean {
    try {
      const savedData = localStorage.getItem(MetaProgression.STORAGE_KEY);
      if (!savedData) {
        return false;
      }

      const parsed = JSON.parse(savedData);
      
      // Validate and migrate data if needed
      if (this.isValidData(parsed)) {
        this.data = this.migrateData(parsed);
        return true;
      }
    } catch (error) {
      console.warn('Failed to load meta progression:', error);
    }
    
    return false;
  }

  private isValidData(data: any): boolean {
    return data && 
           typeof data === 'object' &&
           data.playerStats &&
           data.unlockedItems &&
           data.settings;
  }

  private migrateData(data: MetaSaveData): MetaSaveData {
    // TODO: Implement data migration for future versions
    return {
      ...data,
      lastUpdated: Date.now(),
    };
  }

  public clearFromLocalStorage(): void {
    try {
      localStorage.removeItem(MetaProgression.STORAGE_KEY);
    } catch (error) {
      console.warn('Failed to clear meta progression:', error);
    }
  }

  public exportData(): string {
    return JSON.stringify(this.data, null, 2);
  }

  public importData(jsonData: string): boolean {
    try {
      const imported = JSON.parse(jsonData);
      if (this.isValidData(imported)) {
        this.data = this.migrateData(imported);
        this.saveToLocalStorage();
        return true;
      }
    } catch (error) {
      console.warn('Failed to import meta progression:', error);
    }
    return false;
  }

  // TODO: Implement achievement system
  // TODO: Implement currency system
  // TODO: Implement more unlockable items
  // TODO: Implement player level and experience
  // TODO: Implement daily challenges
  // TODO: Implement cloud save system
}
