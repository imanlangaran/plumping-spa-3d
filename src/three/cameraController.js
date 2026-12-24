import gsap from 'gsap';

const KEYS = ['px', 'py', 'pz', 'tx', 'ty', 'tz'];

const sameView = (a, b) =>
  !!a && !!b && KEYS.every((_, i) => Math.abs(a[i] - b[i]) < 1e-4);

/**
 * Centralized camera navigation controller. It is the only writer of engine.view and engine.cut:
 * scroll-driven section changes and click navigation both go through the same goTo() call.
 * A new request kills the previous timeline and starts from the current camera position, so
 * interrupted transitions never overlap or fight over the camera.
 */
export function createCameraController(engine) {
  const { view, cut } = engine;
  let tween = null;
  let targetCamera = null;
  let targetCut = null;
  let disposed = false;

  function stopTween() {
    if (tween) { tween.kill(); tween = null; }
    gsap.killTweensOf(view);
    gsap.killTweensOf(cut);
  }

  function isAt(camera, cutTo) {
    if (!camera) return true;
    for (let i = 0; i < KEYS.length; i++) {
      if (Math.abs(view[KEYS[i]] - camera[i]) > 1e-3) return false;
    }
    return cutTo == null || Math.abs(cut.constant - cutTo) < 1e-3;
  }

  function goTo(camera, { cutTo = null, duration = 1.05, ease = 'power3.inOut', onComplete } = {}) {
    if (disposed || !camera) return null;
    // Same destination already running or reached: keep the current transition instead of restarting it.
    if (sameView(targetCamera, camera) && (cutTo == null || Math.abs((targetCut ?? cut.constant) - cutTo) < 1e-3)) {
      if (tween && tween.isActive()) return tween;
      if (isAt(camera, cutTo)) return null;
    }
    stopTween();
    targetCamera = camera.slice(0, 6);
    targetCut = cutTo;

    const vars = {};
    KEYS.forEach((k, i) => { vars[k] = camera[i]; });

    const tl = gsap.timeline({
      onComplete: () => {
        if (tween === tl) { tween = null; targetCut = cutTo; }
        if (onComplete) onComplete();
      }
    });
    tl.to(view, { ...vars, duration, ease, overwrite: false }, 0);
    if (cutTo != null) tl.to(cut, { constant: cutTo, duration: duration * .9, ease: 'power1.inOut', overwrite: false }, 0);
    tween = tl;
    return tl;
  }

  function setImmediate(camera, { cutTo = null } = {}) {
    if (disposed) return;
    stopTween();
    if (camera) {
      KEYS.forEach((k, i) => { view[k] = camera[i]; });
      targetCamera = camera.slice(0, 6);
    }
    if (cutTo != null) {
      cut.constant = cutTo;
      targetCut = cutTo;
    }
  }

  function cancel() {
    stopTween();
  }

  function isAnimating() {
    return !!tween && tween.isActive();
  }

  function dispose() {
    disposed = true;
    stopTween();
  }

  return {
    goTo,
    setImmediate,
    cancel,
    isAnimating,
    dispose,
    get target() { return targetCamera ? { camera: targetCamera.slice(), cut: targetCut } : null; }
  };
}
