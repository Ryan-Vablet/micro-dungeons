import { Game } from './core/Game.js';
import { DungeonScene } from './scenes/DungeonScene.js';
import { MapScene } from './scenes/MapScene.js';
import { MetaScene } from './scenes/MetaScene.js';

// Entry point for the Micro Dungeons game
async function main(): Promise<void> {
  console.log('Starting Micro Dungeons...');
  
  try {
    // Create and initialize game
    const game = new Game();

    await game.start();

    // Register scenes before switching
    const sceneManager = game.getSceneManager();
    sceneManager.addScene('dungeon', new DungeonScene(game));
    sceneManager.addScene('map', new MapScene(game));
    sceneManager.addScene('meta', new MetaScene(game));

    
    // Load and start with dungeon scene
    sceneManager.switchScene('dungeon');
    
    console.log('Game started successfully!');
  } catch (error) {
    console.error('Failed to start game:', error);
  }
}

// Initialize the game when DOM is ready
if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', async () => await main());
} else {
  await main();
}

// Export for potential module usage
export { main };
