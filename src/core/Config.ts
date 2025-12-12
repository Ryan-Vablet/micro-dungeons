// Game configuration constants
export const GAME_CONFIG = {
  // Grid settings
  GRID_SIZE: 32,
  TILE_SIZE: 20,
  
  // Display settings
  CANVAS_WIDTH: 880,
  CANVAS_HEIGHT: 640,
  
  // Game timing
  TURN_DURATION: 0, // 0 = turn-based (no auto-advancement)
  TIMER_DURATION: 60, // seconds
  
  // Animation settings
  ENTITY_MOVE_ANIMATION_DURATION: 10, // Base duration in milliseconds
  PLAYER_SPEED_MULTIPLIER: 1.0, // Player animation speed multiplier
  ENEMY_SPEED_MULTIPLIER: 1.0, // Enemy animation speed multiplier
  
  // Player settings
  PLAYER_START_X: 16,
  PLAYER_START_Y: 16,
  PLAYER_MAX_HEALTH: 100,
  
  // XP and leveling system
  PLAYER_START_LEVEL: 1,
  PLAYER_START_XP: 0,
  XP_PER_LEVEL: 100,
  XP_ENEMY_KILL: 25,
  
  // Combat settings
  MELEE_RANGE: 1,
  PROJECTILE_SPEED: 2,
  
  // Enemy settings
  ENEMY_DAMAGE: 10,
  ENEMY_HEALTH: 20,
  ENEMY_COUNT: 5, // Initial enemy count in room
  
  // Weapon settings
  SHORT_SWORD_DAMAGE: 15,
  SHORT_SWORD_COOLDOWN: 1, // turns
  
  // Colors (for prototype rendering)
  COLORS: {
    FLOOR: 0xE8E8E8,
    WALL: 0x4A4A4A,
    PLAYER: 0x0066CC,
    ENEMY: 0xCC0000,
    OBSTACLE: 0x8B4513,
    PROJECTILE: 0xFFD700,
    UI_TEXT: 0x000000,
    UI_BACKGROUND: 0xFFFFFF,
  },
  
  // Input settings - Complete roguelike control scheme
  MOVEMENT_KEYS: {
    UP: ['KeyW', 'ArrowUp', 'Numpad8', 'KeyK'],
    DOWN: ['KeyS', 'ArrowDown', 'Numpad2', 'KeyJ'],
    LEFT: ['KeyA', 'ArrowLeft', 'Numpad4', 'KeyH'],
    RIGHT: ['KeyD', 'ArrowRight', 'Numpad6', 'KeyL'],
    UP_LEFT: ['KeyQ', 'Numpad7', 'KeyY'],
    UP_RIGHT: ['KeyE', 'Numpad9', 'KeyU'],
    DOWN_LEFT: ['KeyZ', 'Numpad1', 'KeyB'],
    DOWN_RIGHT: ['KeyC', 'Numpad3', 'KeyN'],
    WAIT: ['Space', 'Numpad5'],
  } as const,
}

// Export types for easier usage
export type MovementDirection = keyof typeof GAME_CONFIG.MOVEMENT_KEYS;
export type TileColor = keyof typeof GAME_CONFIG.COLORS;
