export interface RunData {
  currentRoom: number;
  totalRooms: number;
  enemiesDefeated: number;
  timeBonus: number;
  score: number;
  isGameOver: boolean;
  isVictory: boolean;
  startTime: number;
  endTime?: number;
}

export class RunState {
  private data: RunData;

  constructor() {
    this.data = {
      currentRoom: 1,
      totalRooms: 1,
      enemiesDefeated: 0,
      timeBonus: 0,
      score: 0,
      isGameOver: false,
      isVictory: false,
      startTime: Date.now(),
    };
  }

  public getData(): RunData {
    return { ...this.data };
  }

  public getCurrentRoom(): number {
    return this.data.currentRoom;
  }

  public getEnemiesDefeated(): number {
    return this.data.enemiesDefeated;
  }

  public getScore(): number {
    return this.data.score;
  }

  public getTimeBonus(): number {
    return this.data.timeBonus;
  }

  public isGameOver(): boolean {
    return this.data.isGameOver;
  }

  public isVictory(): boolean {
    return this.data.isVictory;
  }

  public getRunTime(): number {
    const endTime = this.data.endTime || Date.now();
    return Math.floor((endTime - this.data.startTime) / 1000);
  }

  public advanceToNextRoom(): void {
    this.data.currentRoom++;
    this.data.totalRooms = Math.max(this.data.totalRooms, this.data.currentRoom);
  }

  public addEnemyDefeated(points: number = 100): void {
    this.data.enemiesDefeated++;
    this.data.score += points;
  }

  public addTimeBonus(seconds: number, pointsPerSecond: number = 10): void {
    this.data.timeBonus += seconds * pointsPerSecond;
    this.data.score += seconds * pointsPerSecond;
  }

  public addScore(points: number): void {
    this.data.score += points;
  }

  public gameOver(isVictory: boolean = false): void {
    this.data.isGameOver = true;
    this.data.isVictory = isVictory;
    this.data.endTime = Date.now();
    
    // Calculate final score with time bonus
    this.calculateFinalScore();
  }

  private calculateFinalScore(): void {
    const runTime = this.getRunTime();
    const remainingTimeBonus = Math.max(0, 300 - runTime) * 10; // 5 minutes = 300 seconds
    this.data.timeBonus += remainingTimeBonus;
    this.data.score += remainingTimeBonus;
  }

  public reset(): void {
    this.data = {
      currentRoom: 1,
      totalRooms: 1,
      enemiesDefeated: 0,
      timeBonus: 0,
      score: 0,
      isGameOver: false,
      isVictory: false,
      startTime: Date.now(),
    };
  }

  public saveToLocalStorage(): void {
    try {
      const saveData = {
        runState: this.data,
        lastPlayed: Date.now(),
        version: '1.0.0',
      };
      
      localStorage.setItem('microDungeons_runState', JSON.stringify(saveData));
    } catch (error) {
      console.warn('Failed to save run state to localStorage:', error);
    }
  }

  public loadFromLocalStorage(): boolean {
    try {
      const savedData = localStorage.getItem('microDungeons_runState');
      if (!savedData) {
        return false;
      }

      const parsed = JSON.parse(savedData);
      if (parsed.runState) {
        this.data = { ...parsed.runState };
        return true;
      }
    } catch (error) {
      console.warn('Failed to load run state from localStorage:', error);
    }
    
    return false;
  }

  public clearFromLocalStorage(): void {
    try {
      localStorage.removeItem('microDungeons_runState');
    } catch (error) {
      console.warn('Failed to clear run state from localStorage:', error);
    }
  }

  // TODO: Implement run statistics tracking
  // TODO: Implement high score system
  // TODO: Implement run comparison and leaderboards
  // TODO: Implement run replay system
}
