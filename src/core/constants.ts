export const GAME_WIDTH = 384;
export const GAME_HEIGHT = 216;
export const RENDER_SCALE = 2;
export const RENDER_WIDTH = GAME_WIDTH * RENDER_SCALE;
export const RENDER_HEIGHT = GAME_HEIGHT * RENDER_SCALE;
export const STEP_MS = 1000 / 60;
export const MAX_STEPS_PER_FRAME = 5;
export const INPUT_BUFFER_FRAMES = 6;
export const GROUND_Y = 182;
export const SAVE_KEY = "mm_save";

export function snapDisplayScale(idealScale: number): number {
  if (idealScale >= 2) return Math.floor(idealScale);
  return Math.max(0.5, Math.floor(idealScale * 2) / 2);
}
