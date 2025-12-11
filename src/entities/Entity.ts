export interface Position {
  x: number;
  y: number;
}

export abstract class Entity {
  protected position: Position;
  protected health: number;
  protected maxHealth: number;
  protected isAlive: boolean = true;
  protected id: string;

  constructor(x: number, y: number, maxHealth: number) {
    this.position = { x, y };
    this.maxHealth = maxHealth;
    this.health = maxHealth;
    this.id = this.generateId();
  }

  private generateId(): string {
    return Math.random().toString(36).substr(2, 9);
  }

  public getPosition(): Position {
    return { ...this.position };
  }

  public setPosition(x: number, y: number): void {
    this.position.x = x;
    this.position.y = y;
  }

  public getHealth(): number {
    return this.health;
  }

  public getMaxHealth(): number {
    return this.maxHealth;
  }

  public takeDamage(amount: number): void {
    this.health = Math.max(0, this.health - amount);
    if (this.health <= 0) {
      this.isAlive = false;
    }
  }

  public heal(amount: number): void {
    this.health = Math.min(this.maxHealth, this.health + amount);
  }

  public isDead(): boolean {
    return !this.isAlive;
  }

  public getId(): string {
    return this.id;
  }

  public getDistanceTo(other: Entity): number {
    return Math.abs(this.position.x - other.position.x) + Math.abs(this.position.y - other.position.y);
  }

  public getDistanceToPosition(position: Position): number {
    return Math.abs(this.position.x - position.x) + Math.abs(this.position.y - position.y);
  }

  public isAtPosition(x: number, y: number): boolean {
    return this.position.x === x && this.position.y === y;
  }

  public abstract update(deltaTime: number): void;
  public abstract render(container: any): void; // Will be typed more specifically when we implement rendering
  public abstract destroy(): void;
}
