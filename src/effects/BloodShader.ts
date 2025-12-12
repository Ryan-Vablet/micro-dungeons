/**
 * Blood effect configuration
 */
export interface BloodEffectConfig {
  position: { x: number; y: number };
  damage: number;
  sourceDirection?: { x: number; y: number };
  intensity?: number;
}
