export { GameCanvas } from './GameCanvas';
export type { GameCanvasHandle } from './GameCanvas';
export { BuildScene, createGameCanvas } from './build-scene';
export { StagePreview3D } from './stage-preview-3d';
export type {
  CameraMode,
  GameCanvasConfig,
  GameCanvasController,
  PreviewOverlayInfo,
} from './build-scene';
export {
  screenToWorld,
  worldToScreen,
  worldToGrid,
  gridToWorld,
  screenToGrid,
  snapToNearestGrid,
  calculateSnapRadius,
} from './coordinate-system';
export {
  SCENERY_PRESETS_22,
  SCENERY_CATEGORY_LABELS,
  getSceneryPresetForLevel,
  type SceneryCategory,
  type SceneryPreset,
} from './scenery-presets';
export type { ViewportState, WorldPoint } from './coordinate-system';
