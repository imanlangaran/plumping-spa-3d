/** Vertical field of view of the scene camera; shared with createEngine. */
export const CAMERA_FOV = 40;

const TAN_HALF_FOV = Math.tan((CAMERA_FOV * Math.PI) / 360);

/* Scene footprint used for responsive framing (deck 14 x 8, plants at ±6.8 / ±3.9, plus margin). */
const TOP_DOWN_BOUNDS = { halfX: 7.5, halfZ: 4.5 };
const WIDE_HALF_WIDTH = 8.5; // includes perspective growth of the front deck corners

const PORTRAIT_ASPECT = 1;       // below this the overhead view is rotated 90° so the pool runs vertically
const TOP_DOWN_RATIO = .25;      // horizontal offset / height below which a view counts as overhead
const WIDE_SHOT_DISTANCE = 10;   // overview/ending shots are farther than any component close-up
const PULLBACK_ASPECT = .8;      // existing mobile threshold for close-up pullback
const CLOSEUP_PULLBACK = 1.6;
const CLOSEUP_REF_ASPECT = .55;  // extra margin on very narrow phones

/**
 * Turn a configured camera keyframe [px,py,pz,tx,ty,tz] into the camera for the current viewport.
 * Desktop keyframes are kept as-is; portrait screens get:
 *  - overhead intro rotated 90° around its target and pulled back to fit the whole deck vertically
 *  - wide overview/ending shots pulled back to keep the full stage width in frame
 *  - close-ups pulled back (a little more on very narrow phones)
 * Pure function so it can be applied to the tween destination and recomputed on resize without
 * the camera flipping mid-transition.
 */
export function resolveCamera(camera, aspect) {
  const [px, py, pz, tx, ty, tz] = camera;
  let dx = px - tx, dy = py - ty, dz = pz - tz;
  const dist = Math.hypot(dx, dy, dz) || 1;
  const horizontal = Math.hypot(dx, dz);
  const topDown = Math.abs(dy) > 0 && horizontal / Math.abs(dy) < TOP_DOWN_RATIO;
  const safeAspect = Math.max(aspect || 1, .25);

  let k = 1;
  if (topDown) {
    const rotated = safeAspect < PORTRAIT_ASPECT;
    if (rotated) {
      // 90° rotation around Y: the pool's long X axis maps to screen vertical, its Z depth to screen horizontal.
      const rx = -dz, rz = dx;
      dx = rx; dz = rz;
    }
    const need = rotated
      ? Math.max(TOP_DOWN_BOUNDS.halfX / TAN_HALF_FOV, TOP_DOWN_BOUNDS.halfZ / (TAN_HALF_FOV * safeAspect))
      : Math.max(TOP_DOWN_BOUNDS.halfX / (TAN_HALF_FOV * safeAspect), TOP_DOWN_BOUNDS.halfZ / TAN_HALF_FOV);
    k = Math.max(1, need / dist);
  } else if (dist > WIDE_SHOT_DISTANCE) {
    const need = WIDE_HALF_WIDTH / (TAN_HALF_FOV * safeAspect);
    k = Math.max(safeAspect < PULLBACK_ASPECT ? CLOSEUP_PULLBACK : 1, need / dist);
  } else if (safeAspect < PULLBACK_ASPECT) {
    k = CLOSEUP_PULLBACK * Math.max(1, CLOSEUP_REF_ASPECT / safeAspect);
  }

  return [tx + dx * k, ty + dy * k, tz + dz * k, tx, ty, tz];
}
