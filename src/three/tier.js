/* Performance tier: phones, low-core / low-RAM devices and data-saver users get fewer lights and slightly lighter geometry.
   Textures, antialiasing and resolution stay at full quality so mobile renders stay sharp. */
export const LOW =
  innerWidth < 820 ||
  !!(navigator.deviceMemory && navigator.deviceMemory <= 4) ||
  !!(navigator.hardwareConcurrency && navigator.hardwareConcurrency <= 4) ||
  !!(navigator.connection && navigator.connection.saveData);

/* Full sharpness up to 2x; only lowered adaptively (never below 1x) if scrolling frames are slow */
export const MAX_PR = Math.min(devicePixelRatio || 1, 2);
/** Segment count helper: slightly fewer segments on weak devices, never visibly faceted */
export const SG = (n) => (LOW ? Math.max(14, n * .7 | 0) : n);
/** Frame interval when only the ambient animation (water, flow) runs */
export const IDLE = LOW ? 1 / 20 : 1 / 30;
