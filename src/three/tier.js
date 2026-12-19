/* Performance tier: phones, low-core / low-RAM devices and data-saver users get lighter textures, fewer lights and a lower resolution */
export const LOW =
  innerWidth < 820 ||
  !!(navigator.deviceMemory && navigator.deviceMemory <= 4) ||
  !!(navigator.hardwareConcurrency && navigator.hardwareConcurrency <= 4) ||
  !!(navigator.connection && navigator.connection.saveData);

export const MAX_PR = Math.min(devicePixelRatio || 1, LOW ? 1.25 : 1.5);
/** Segment count helper: round parts get about half the segments on weak devices */
export const SG = (n) => (LOW ? Math.max(10, n >> 1) : n);
/** Frame interval when only the ambient animation (water, flow) runs */
export const IDLE = LOW ? 1 / 20 : 1 / 30;
