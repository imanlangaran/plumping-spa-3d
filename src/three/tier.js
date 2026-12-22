/* Performance tier. It no longer changes the scene: geometry, lights and textures are identical on every device
   (the whole mesh is only ~23k triangles). The tier only decides the idle frame rate and texture filtering. */
export const LOW =
  innerWidth < 820 ||
  !!(navigator.deviceMemory && navigator.deviceMemory <= 4) ||
  !!(navigator.hardwareConcurrency && navigator.hardwareConcurrency <= 4) ||
  !!(navigator.connection && navigator.connection.saveData);

/* Full sharpness up to 2x. MIN_PR is used only while the view is moving on a device that has proven slow;
   the engine returns to MAX_PR as soon as the view is still. */
export const MAX_PR = Math.min(devicePixelRatio || 1, 2);
export const MIN_PR = Math.min(MAX_PR, 1.25);
/** Segment count helper (kept so every cylinder call stays tunable in one place) */
export const SG = (n) => n;
/** Frame interval when only the ambient animation (water, flow) runs */
export const IDLE = LOW ? 1 / 20 : 1 / 30;
