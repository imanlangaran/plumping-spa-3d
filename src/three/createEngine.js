import * as THREE from 'three';
import { MAX_PR, MIN_PR, IDLE } from './tier';
import { createMaterials } from './materials';
import { createEnvironment } from './environment';
import { createKit } from './kit';
import { createPipeFactory } from './pipes';
import { mergeStatic } from './mergeStatic';
import { buildPool } from './equipment/Pool';
import { surf } from './equipment/Waterfall';
import { buildRoomShell } from './equipment/RoomShell';
import { buildPump } from './equipment/Pump';
import { buildFilter } from './equipment/Filter';
import { buildHeater } from './equipment/Heater';
import { buildPipework } from './equipment/Pipework';
import { buildCutCaps } from './equipment/CutCaps';
import { CAMERA_FOV } from './framing';

const nextFrame = () => new Promise((r) => requestAnimationFrame(r));
const STEP_TEXT = ['آماده‌سازی رندر', 'ساخت استخر و زمین', 'ساخت اتاق تجهیزات', 'بهینه‌سازی', 'رندر اولیه'];

/* Ambient light strengths. Matte surfaces use per-pixel Phong (cheaper than PBR) and no longer receive image-based ambient light,
   so the hemisphere and sun are set a little higher than the PBR values to keep the same brightness. */
const HEMI = .5, SUN = 1.75;

/**
 * Framework-free 3D engine (one canvas). React only talks to its public API:
 *   view / cut / labelAlpha / glow  -> plain objects that GSAP tweens
 *   setLabels(items)                -> HTML labels projected onto the scene
 *   setVisible(bool), showStaticView(cam), resize(), dispose()
 * Performance: render on demand (full rate only while something moves, 20-30 fps for ambient animation), static shadow map,
 * merged meshes, frozen static matrices, pre-compiled shaders, Phong for matte surfaces, dynamic resolution that is
 * always full sharpness when the view is still.
 */
export function createEngine(canvas, { reducedMotion = false, labelCount = 0, pickBoxes = [] } = {}) {
  const RM = reducedMotion, t0 = performance.now();
  const CUT = new THREE.Plane(new THREE.Vector3(0, 0, -1), 4.2); // clips everything with z > constant
  const view = { px: 0, py: 13, pz: .5, tx: 0, ty: 0, tz: 0 };
  const glow = { p: 0, f: 0, h: 0, s: 0 };                       // pump / filter / heater / skimmer glow strength
  const labelAlpha = {};
  for (let i = 0; i < labelCount; i++) labelAlpha[i] = 0;
  const V = new THREE.Vector3(), T = new THREE.Vector3();
  const raycaster = new THREE.Raycaster(), ndc = new THREE.Vector2(), hitPoint = new THREE.Vector3();
  const PICK = pickBoxes.map((p) => ({
    id: p.id,
    box: new THREE.Box3(new THREE.Vector3(...p.min), new THREE.Vector3(...p.max))
  }));

  let R, scene, cam, mats, flows = [], caps = [], plantCaps = [], water, wpos, wbase, waterfall, labels = [];
  let ctx = null;
  let PR = MAX_PR, run = false, vis = true, ready = false, disposed = false, raf = 0, rt = 0;
  let lt0 = -9, pv = 0, ft = 0, fn = 0;
  let slow = false, lastMove = 0, mv = 0; // dynamic resolution state (mv: consecutive moving frames)
  let hoverId = null, lastLabelVW = 0, lastLabelVH = 0;
  const activeLabels = [];
  const KS = [];

  /* ---------- setup ---------- */
  const onRestore = () => { R.shadowMap.needsUpdate = true; };
  function setupRenderer() {
    // MSAA only where pixels are not already dense: at >=2x pixel ratio it costs time and adds almost no visible quality
    R = new THREE.WebGLRenderer({ canvas, antialias: MAX_PR < 2, powerPreference: 'default' });
    R.setPixelRatio(PR); R.localClippingEnabled = true;
    R.outputEncoding = THREE.sRGBEncoding; R.toneMapping = THREE.ACESFilmicToneMapping; R.toneMappingExposure = .92;
    R.shadowMap.enabled = true; R.shadowMap.type = THREE.PCFShadowMap;
    R.shadowMap.autoUpdate = false; // the scene is static: shadow map is rendered once
    canvas.addEventListener('webglcontextrestored', onRestore);
    scene = new THREE.Scene(); scene.background = new THREE.Color(0x07121f);
    cam = new THREE.PerspectiveCamera(CAMERA_FOV, 1, .1, 100);
    createEnvironment(R, scene);

    scene.add(new THREE.HemisphereLight(0xcfe3ff, 0x4a5766, HEMI)); // brighter ground tint lights vertical/side faces
    const sun = new THREE.DirectionalLight(0xfff1de, SUN); sun.position.set(6, 12, 8); sun.target.position.set(0, -4, 0); scene.add(sun, sun.target);
    sun.castShadow = true; sun.shadow.mapSize.set(1024, 1024); // 4x less memory than 2048, plenty for a static map
    Object.assign(sun.shadow.camera, { left: -8, right: 8, top: 8, bottom: -8, near: 1, far: 40 }); sun.shadow.bias = -.0006; sun.shadow.normalBias = .03;
    { const fill = new THREE.DirectionalLight(0xbfd8ff, .18); fill.position.set(-4, 3, 12); scene.add(fill); }
    // two wall lamps light the equipment room from inside
    [-2, 2].forEach((x) => { const pl = new THREE.PointLight(0xffe9cf, .55, 9); pl.position.set(x, -3.0, -1.7); scene.add(pl); });

    mats = createMaterials(CUT);
    applySize();
  }

  function buildPoolStep() {
    const kit = createKit(scene), { pipe, flows: f } = createPipeFactory(scene, mats);
    ctx = { scene, kit, mats, CUT, pipe, RM };
    flows = f;
    const pool = buildPool(ctx);
    water = pool.water; wpos = pool.waterPositions; wbase = pool.waterBase; plantCaps = pool.plantCaps; waterfall = pool.waterfall;
  }

  function buildRoomStep() {
    buildRoomShell(ctx); buildPump(ctx); buildFilter(ctx); buildHeater(ctx); buildPipework(ctx);
    caps = buildCutCaps(ctx);
  }

  /* Static objects never move: stop three.js from recomputing their matrices every frame.
     Anything flagged `keep` (or inside a kept group) is animated by the engine and is skipped. */
  function freezeStatic() {
    scene.updateMatrixWorld(true);
    scene.traverse((o) => {
      if (o === scene) return;
      for (let p = o; p && p !== scene; p = p.parent) if (p.userData.keep) return;
      o.updateMatrix(); o.matrixAutoUpdate = false;
    });
  }
  /* Compile every shader program up front, including those of objects hidden until the cut reaches them: no stutter while scrolling */
  function warm() {
    const hidden = [];
    scene.traverse((o) => { if (!o.visible) { hidden.push(o); o.visible = true; } });
    try { R.compile(scene, cam); } catch (e) { /* older drivers: programs compile on first use instead */ }
    hidden.forEach((o) => { o.visible = false; });
  }

  async function init(onProgress = () => {}) {
    const steps = [
      setupRenderer, buildPoolStep, buildRoomStep,
      () => { mergeStatic(scene, [water]); freezeStatic(); },
      () => { warm(); ready = true; R.shadowMap.needsUpdate = true; render(0, true); }
    ];
    for (let i = 0; i < steps.length; i++) {
      onProgress(i / steps.length, STEP_TEXT[i]);
      await nextFrame();
      if (disposed) return;
      steps[i]();
    }
    onProgress(1, STEP_TEXT[STEP_TEXT.length - 1]);
    addEventListener('resize', onResize); document.addEventListener('visibilitychange', syncRun);
    syncRun();
  }

  /* ---------- sizing ---------- */
  function applySize() { const w = innerWidth, h = innerHeight; R.setSize(w, h, false); cam.aspect = w / h; cam.updateProjectionMatrix(); R.setPixelRatio(PR); }
  function resize() { if (!R) return; applySize(); render((performance.now() - t0) / 1000, true); }
  const onResize = () => { clearTimeout(rt); rt = setTimeout(resize, 150); }; // debounced: mobile URL bar show/hide must not rebuild the canvas

  /* ---------- rendering ---------- */
  function render(t = 0, dirty = true) {
    if (!ready || disposed) return;
    // water surface: updated on EVERY rendered frame from the shared height function, so waterfall, foam and waves always agree
    if (wpos && !RM) { const a = wpos.array; for (let i = 0; i < a.length; i += 3) a[i + 1] = surf(wbase[i], wbase[i + 2], t); wpos.needsUpdate = true; }
    waterfall.update(t);
    if (!RM) for (const f of flows) f.offset.y = -t * .8; // 2 shared flow textures
    if (dirty) { // camera, glow, cut cap and overlays only when the scroll position (or size) actually changed
      const cz = CUT.constant;
      caps.forEach((o) => { o.visible = false; });
      if (cz < 3.99) { const o = cz > 2.7 ? caps[0] : cz > 1.5 ? caps[1] : caps[2]; o.visible = true; o.position.z = cz - .003; } // just behind the plane so it is never clipped
      plantCaps.forEach((c) => { // fill the cut through the front plants while the plane passes through them
        const on = cz > c.zmin && cz < c.zmax;
        c.plane.visible = on; c.plane.position.z = cz;
        for (const o of c.list) o.visible = on;
      });
      const gl = (m, h, k) => m.emissive.setHex(h).convertSRGBToLinear().multiplyScalar(k * .3);
      const gp = Math.max(glow.p, hoverId === 'pump' ? .45 : 0);
      const gf = Math.max(glow.f, hoverId === 'filter' ? .45 : 0);
      const gh = Math.max(glow.h, hoverId === 'heater' ? .45 : 0);
      const gs = Math.max(glow.s, hoverId === 'skimmer' ? .45 : 0);
      gl(mats.steel, 0x0e5a6e, gp); gl(mats.motor, 0x0e5a6e, gp); gl(mats.filter, 0x6b5530, gf); gl(mats.heat, 0x7a3510, gh); gl(mats.skim, 0x0e5a6e, gs);
      T.set(view.tx, view.ty, view.tz); V.set(view.px, view.py, view.pz);
      cam.position.copy(V); cam.lookAt(T); cam.updateMatrixWorld(); // before projecting labels, or they lag one frame
      const vw = innerWidth, vh = innerHeight;
      const needMeasure = lastLabelVW !== vw || lastLabelVH !== vh || labels.some((l) => !l.w || !l.h);
      if (needMeasure) {
        for (let i = 0; i < labels.length; i++) {
          const l = labels[i];
          l.w = l.el.offsetWidth || 88;
          l.h = l.el.offsetHeight || 28;
        }
        lastLabelVW = vw;
        lastLabelVH = vh;
      }
      const isNarrow = vw <= 720;
      const padX = 10;
      const topMin = isNarrow ? 72 : 16;
      const botMax = isNarrow ? Math.max(topMin + 40, vh - 275) : vh - 24;
      activeLabels.length = 0;
      for (let i = 0; i < labels.length; i++) {
        const l = labels[i];
        const o = labelAlpha[i] || 0;
        if (o < .01) {
          if (l.o !== 0) { l.el.style.opacity = '0'; l.el.style.visibility = 'hidden'; l.o = 0; }
          continue;
        }
        V.set(...l.pos).project(cam);
        if (V.z < -1 || V.z > 1) {
          if (l.o !== 0) { l.el.style.opacity = '0'; l.el.style.visibility = 'hidden'; l.o = 0; }
          continue;
        }
        const halfW = l.w * .5;
        const minX = padX + halfW, maxX = vw - padX - halfW;
        const rawX = (V.x + 1) * .5 * vw;
        l.x = minX > maxX ? vw * .5 : Math.max(minX, Math.min(maxX, rawX));
        const minY = topMin + 1.3 * l.h, maxY = botMax + .3 * l.h;
        const rawY = (1 - V.y) * .5 * vh;
        l.y = minY > maxY ? (minY + maxY) * .5 : Math.max(minY, Math.min(maxY, rawY));
        l.cy = l.y - .8 * l.h;
        l.nextO = o;
        activeLabels.push(l);
      }
      if (activeLabels.length > 1) {
        activeLabels.sort((a, b) => a.cy - b.cy);
        for (let pass = 0; pass < 3; pass++) {
          let moved = false;
          for (let i = 0; i < activeLabels.length; i++) {
            const a = activeLabels[i];
            for (let j = i + 1; j < activeLabels.length; j++) {
              const b = activeLabels[j];
              if (Math.abs(a.x - b.x) >= (a.w + b.w) * .5 + 8) continue;
              const minDY = (a.h + b.h) * .5 + 6;
              const dy = b.cy - a.cy;
              if (dy < minDY) {
                const push = (minDY - dy) * .5;
                a.y -= push; b.y += push;
                a.cy -= push; b.cy += push;
                moved = true;
              }
            }
          }
          for (let i = 0; i < activeLabels.length; i++) {
            const l = activeLabels[i];
            const minY = topMin + 1.3 * l.h, maxY = botMax + .3 * l.h;
            l.y = minY > maxY ? (minY + maxY) * .5 : Math.max(minY, Math.min(maxY, l.y));
            l.cy = l.y - .8 * l.h;
          }
          if (!moved) break;
        }
      }
      for (let i = 0; i < activeLabels.length; i++) {
        const l = activeLabels[i];
        l.el.style.transform = `translate(${Math.round(l.x)}px,${Math.round(l.y)}px) translate(-50%,-130%)`;
        if (l.o !== l.nextO) {
          l.el.style.opacity = l.nextO;
          l.el.style.visibility = 'visible';
          l.o = l.nextO;
        }
      }
    }
    R.render(scene, cam);
  }

  function changed() {
    const a = [view.px, view.py, view.pz, view.tx, view.ty, view.tz, CUT.constant, innerWidth, innerHeight, hoverId, glow.p, glow.f, glow.h, glow.s, ...Object.values(labelAlpha)];
    let d = a.length !== KS.length;
    for (let i = 0; !d && i < a.length; i++) if (a[i] !== KS[i]) d = true;
    if (d) { KS.length = 0; KS.push(...a); }
    return d;
  }

  function loop(now) {
    if (!run) return;
    raf = requestAnimationFrame(loop);
    const t = (now - t0) / 1000, d = changed();
    // dynamic resolution: a device that has shown it is slow renders at MIN_PR while the view is moving
    // and returns to full sharpness 250 ms after it stops
    if (d) { lastMove = now; mv++; if (slow && PR > MIN_PR && mv >= 4) { PR = MIN_PR; resize(); } }
    else { mv = 0; if (PR < MAX_PR && now - lastMove > 250) { PR = MAX_PR; resize(); } }
    if (!d && t - lt0 < IDLE) return; // nothing moved: only the ambient animation, at 20-30 fps
    lt0 = t; render(t, d);
    if (d) {
      if (pv && now - pv < 120) { ft += now - pv; fn++; }
      pv = now;
      if (fn >= 30) { const a = ft / fn; ft = fn = 0; if (a > 26 && PR > MIN_PR + .01) { slow = true; PR = Math.max(MIN_PR, PR - .25); resize(); } }
    } else pv = 0;
  }

  function syncRun() {
    const on = vis && !document.hidden && !RM && ready && !disposed;
    if (on && !run) { run = true; raf = requestAnimationFrame(loop); } else if (!on) run = false;
  }

  /* ---------- public API ---------- */
  function setLabels(items) {
    labels = items.map((l) => ({ ...l, o: -1, w: 0, h: 0, x: 0, y: 0, cy: 0, nextO: 0 }));
    lastLabelVW = 0;
    lastLabelVH = 0;
  }
  function setVisible(v) { vis = v; syncRun(); }
  function setHover(id) { hoverId = id || null; }
  /** Screen-space click/tap pick against the component hit boxes. Returns a component id or null. */
  function pick(clientX, clientY) {
    if (!ready || disposed || !cam || CUT.constant > 1.5) return null;
    ndc.set((clientX / innerWidth) * 2 - 1, -(clientY / innerHeight) * 2 + 1);
    raycaster.setFromCamera(ndc, cam);
    let found = null, best = Infinity;
    for (const p of PICK) {
      if (!raycaster.ray.intersectBox(p.box, hitPoint)) continue;
      const d = hitPoint.distanceToSquared(raycaster.ray.origin);
      if (d < best) { best = d; found = p.id; }
    }
    return found;
  }
  function showStaticView(c) { // reduced motion: final cutaway view, drawn once
    Object.assign(view, { px: c[0], py: c[1], pz: c[2], tx: c[3], ty: c[4], tz: c[5] });
    CUT.constant = .9; render(0, true);
  }
  function dispose() {
    disposed = true; run = false; cancelAnimationFrame(raf); clearTimeout(rt);
    removeEventListener('resize', onResize); document.removeEventListener('visibilitychange', syncRun);
    canvas.removeEventListener('webglcontextrestored', onRestore);
    if (scene) scene.traverse((o) => { if (o.geometry) o.geometry.dispose(); });
    if (mats) Object.values(mats).forEach((m) => { if (m.map) m.map.dispose(); if (m.alphaMap) m.alphaMap.dispose(); m.dispose(); });
    plantCaps.forEach((c) => { c.plane.material.dispose(); c.list.forEach((o) => o.material.dispose()); });
    flows.forEach((t) => t.dispose());
    if (R) R.dispose(); // the context itself is kept so React StrictMode can re-create the engine on the same canvas
  }

  return { init, view, cut: CUT, glow, labelAlpha, setLabels, setVisible, setHover, pick, showStaticView, resize, dispose };
}
