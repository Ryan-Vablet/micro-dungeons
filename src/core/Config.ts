// Game configuration constants
export const GAME_CONFIG = {
  // Grid settings
  GRID_SIZE: 32,
  TILE_SIZE: 20,
  
  // Display settings
  CANVAS_WIDTH: 800,
  CANVAS_HEIGHT: 600,
  
  // Game timing
  TURN_DURATION: 0, // 0 = turn-based (no auto-advancement)
  TIMER_DURATION: 60, // seconds
  
  // Player settings
  PLAYER_START_X: 16,
  PLAYER_START_Y: 16,
  PLAYER_MAX_HEALTH: 100,
  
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
  
  // Input settings
  MOVEMENT_KEYS: {
    UP: ['KeyW', 'ArrowUp'],
    DOWN: ['KeyS', 'ArrowDown'],
    LEFT: ['KeyA', 'ArrowLeft'],
    RIGHT: ['KeyD', 'ArrowRight'],
    UP_LEFT: ['KeyQ'],
    UP_RIGHT: ['KeyE'],
    DOWN_LEFT: ['KeyZ'],
    DOWN_RIGHT: ['KeyC'],
    WAIT: ['Space'],
  } as const,
}

// Export types for easier usage
export type MovementDirection = keyof typeof GAME_CONFIG.MOVEMENT_KEYS;
export type TileColor = keyof typeof GAME_CONFIG.COLORS;
