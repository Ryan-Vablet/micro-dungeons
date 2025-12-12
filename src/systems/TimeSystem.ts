export interface TimeEvent {
  type: 'timer_tick' | 'timer_expired' | 'time_up';
  data: any;
}

export class TimeSystem {
  private maxTime: number; // seconds
  private currentTime: number; // seconds
  private isRunning: boolean = false;
  private lastUpdateTime: number = 0; // milliseconds

  constructor(maxTimeSeconds: number = 60) {
    this.maxTime = maxTimeSeconds;
    this.currentTime = maxTimeSeconds;
  }

  public start(): void {
    this.isRunning = true;
    this.lastUpdateTime = Date.now();
  }

  public stop(): void {
    this.isRunning = false;
  }

  public pause(): void {
    this.isRunning = false;
  }

  public resume(): void {
    if (this.currentTime > 0) {
      this.isRunning = true;
      this.lastUpdateTime = Date.now();
    }
  }

  public reset(newMaxTime?: number): void {
    this.maxTime = newMaxTime || this.maxTime;
    this.currentTime = this.maxTime;
    this.isRunning = false;
  }

  public update(): TimeEvent[] {
    const events: TimeEvent[] = [];
    
    // For turn-based games, time doesn't advance automatically
    // Time only advances when advanceTurn() is called
    return events;
  }

  public advanceTurn(): TimeEvent[] {
    const events: TimeEvent[] = [];

    if (!this.isRunning || this.currentTime <= 0) {
      return events;
    }

    // Advance time by 1 second per turn (adjust as needed)
    const timePerTurn = 1; // 1 second per turn
    const previousTime = this.currentTime;
    this.currentTime = Math.max(0, this.currentTime - timePerTurn);

    // Check if timer expired this turn
    if (previousTime > 0 && this.currentTime <= 0) {
      events.push({
        type: 'timer_expired',
        data: { finalTime: 0 },
      });
    } else if (Math.floor(previousTime) !== Math.floor(this.currentTime)) {
      // Timer tick every second
      events.push({
        type: 'timer_tick',
        data: { 
          timeRemaining: Math.ceil(this.currentTime),
          previousTime: Math.floor(previousTime),
        },
      });
    }

    if (this.currentTime <= 0) {
      this.stop();
      events.push({
        type: 'time_up',
        data: { finalTime: 0 },
      });
    }

    return events;
  }

  public getCurrentTime(): number {
    return this.currentTime;
  }

  public getMaxTime(): number {
    return this.maxTime;
  }

  public getTimeRemaining(): number {
    return Math.max(0, this.currentTime);
  }

  public getTimeElapsed(): number {
    return this.maxTime - this.currentTime;
  }

  public getProgress(): number {
    return this.maxTime > 0 ? (this.maxTime - this.currentTime) / this.maxTime : 0;
  }

  public isExpired(): boolean {
    return this.currentTime <= 0;
  }

  public isActive(): boolean {
    return this.isRunning && this.currentTime > 0;
  }

  public addTime(seconds: number): void {
    this.currentTime = Math.min(this.maxTime, this.currentTime + seconds);
  }

  public removeTime(seconds: number): void {
    this.currentTime = Math.max(0, this.currentTime - seconds);
    if (this.currentTime <= 0) {
      this.stop();
    }
  }

  public setTime(seconds: number): void {
    this.currentTime = Math.max(0, Math.min(this.maxTime, seconds));
    if (this.currentTime <= 0) {
      this.stop();
    }
  }

  public formatTime(seconds: number): string {
    const minutes = Math.floor(seconds / 60);
    const remainingSeconds = Math.floor(seconds % 60);
    return `${minutes}:${remainingSeconds.toString().padStart(2, '0')}`;
  }

  public getFormattedTimeRemaining(): string {
    return this.formatTime(this.currentTime);
  }

  public getFormattedTimeElapsed(): string {
    return this.formatTime(this.maxTime - this.currentTime);
  }

  // TODO: Implement time bonuses/penalties
  // TODO: Implement time-based scoring
  // TODO: Implement different time modes (endless, timed, etc.)
}
