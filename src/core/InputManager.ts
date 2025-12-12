import { GAME_CONFIG, MovementDirection } from './Config.js';

export interface InputEvent {
  type: 'move' | 'wait';
  direction?: MovementDirection;
}

export class InputManager {
  private keysPressed: Set<string> = new Set();
  private eventQueue: InputEvent[] = [];
  private isEnabled: boolean = true;

  constructor() {
    this.setupEventListeners();
  }

  private setupEventListeners(): void {
    document.addEventListener('keydown', this.handleKeyDown.bind(this));
    document.addEventListener('keyup', this.handleKeyUp.bind(this));
  }

  private handleKeyDown(event: KeyboardEvent): void {
    if (!this.isEnabled) return;
    console.log('Key down:', event.code);
    
    this.keysPressed.add(event.code);
    
    // Check for movement input
    const direction = this.getDirectionFromKey(event.code);
    if (direction) {
      this.eventQueue.push({ type: 'move', direction });
      
      // Call the stored callback if it exists
      if ((this as any).keyPressCallback) {
        (this as any).keyPressCallback(event.code, direction);
      }
    } else if (event.code === 'Space') {
      this.eventQueue.push({ type: 'wait' });
      
      // Call the stored callback if it exists
      if ((this as any).keyPressCallback) {
        (this as any).keyPressCallback('Space', undefined);
      }
    }
  }

  private handleKeyUp(event: KeyboardEvent): void {
    this.keysPressed.delete(event.code);
  }

  private getDirectionFromKey(keyCode: string): MovementDirection | null {
    // Cardinal directions - WASD + Arrows + HJKL + Numpad
    if (keyCode === 'KeyW' || keyCode === 'ArrowUp' || keyCode === 'Numpad8' || keyCode === 'KeyK') return 'UP';
    if (keyCode === 'KeyS' || keyCode === 'ArrowDown' || keyCode === 'Numpad2' || keyCode === 'KeyJ') return 'DOWN';
    if (keyCode === 'KeyA' || keyCode === 'ArrowLeft' || keyCode === 'Numpad4' || keyCode === 'KeyH') return 'LEFT';
    if (keyCode === 'KeyD' || keyCode === 'ArrowRight' || keyCode === 'Numpad6' || keyCode === 'KeyL') return 'RIGHT';
    
    // Diagonal directions - QEZC + YUBN + Numpad corners
    if (keyCode === 'KeyQ' || keyCode === 'Numpad7' || keyCode === 'KeyY') return 'UP_LEFT';
    if (keyCode === 'KeyE' || keyCode === 'Numpad9' || keyCode === 'KeyU') return 'UP_RIGHT';
    if (keyCode === 'KeyZ' || keyCode === 'Numpad1' || keyCode === 'KeyB') return 'DOWN_LEFT';
    if (keyCode === 'KeyC' || keyCode === 'Numpad3' || keyCode === 'KeyN') return 'DOWN_RIGHT';
    
    return null;
  }

  public getMovementVector(direction: MovementDirection): { x: number; y: number } {
    switch (direction) {
      case 'UP':
        return { x: 0, y: -1 };
      case 'DOWN':
        return { x: 0, y: 1 };
      case 'LEFT':
        return { x: -1, y: 0 };
      case 'RIGHT':
        return { x: 1, y: 0 };
      case 'UP_LEFT':
        return { x: -1, y: -1 };
      case 'UP_RIGHT':
        return { x: 1, y: -1 };
      case 'DOWN_LEFT':
        return { x: -1, y: 1 };
      case 'DOWN_RIGHT':
        return { x: 1, y: 1 };
      default:
        return { x: 0, y: 0 };
    }
  }

  public pollInput(): InputEvent | null {
    return this.eventQueue.shift() || null;
  }

  public hasInput(): boolean {
    return this.eventQueue.length > 0;
  }

  public clearInput(): void {
    this.eventQueue.length = 0;
  }

  public setEnabled(enabled: boolean): void {
    this.isEnabled = enabled;
    if (!enabled) {
      this.clearInput();
    }
  }

  public destroy(): void {
    document.removeEventListener('keydown', this.handleKeyDown.bind(this));
    document.removeEventListener('keyup', this.handleKeyUp.bind(this));
    this.clearInput();
  }
}
