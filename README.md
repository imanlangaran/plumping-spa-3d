# Pool heating – 3D scroll story (React + Three.js)

[English](README.md) | [فارسی](README.fa.md)

Made by [Iman Langaran](https://imanlangaran.github.io/).

```bash
npm install
npm run dev      # http://localhost:5173
npm run build    # production build in dist/
```

## Structure
```
src/
  main.jsx, App.jsx                 entry + composition
  config/
    story.js                        camera views, scroll sections (SECTIONS / FOCUS), pick boxes, labels
    site.js                         brand / phone placeholders
  hooks/
    useEngine.js                    creates/disposes the 3D engine, loading state
    useScrollStory.js               sticky sections, ScrollTrigger scroll/snap + single navigation state
    useComponentInteraction.js      canvas click/tap picking and hover cursor
    usePrefersReducedMotion.js
  components/
    SceneCanvas, Loader, FallbackArt, EquipmentLabels, Journey, FocusPanel
  three/                            framework-free Three.js (no React inside)
    createEngine.js                 renderer, lights, on-demand loop, dynamic resolution, shader warm-up, component picking
    cameraController.js             centralized GSAP camera/cut transitions (cancel/replace, no overlap)
    framing.js                      responsive camera framing (portrait overhead rotation, fit pullback)
    tier.js                         LOW-power detection (idle fps + texture filtering only; the scene is identical everywhere)
    textures.js, materials.js, environment.js, kit.js, pipes.js, mergeStatic.js
    equipment/
      Pool, Waterfall, Plants, RoomShell, Pump, Filter, Heater, Pipework, CutCaps
  styles/app.css
```

## Where to change things
- Scroll sections, camera angles, hold lengths, texts, labels, click hit boxes → `src/config/story.js`
- Portrait/mobile camera framing and overhead rotation → `src/three/framing.js` (`resolveCamera`)
- Move equipment → the matching file in `three/equipment/` (pump offset: `PUMP_DX` in `Pump.js`)
- Deck furniture and plant positions → bottom of `three/equipment/Pool.js` (plant look and the stencil caps that fill the cut: `Plants.js`)
- Pipe routes → `three/equipment/Pipework.js`; elbow / tee / socket shapes → `three/pipes.js` (long-radius bends, R = 1.5 × diameter; `tee` option = the point where one pipe joins another)
- Cascade spout, water sheet, foam and the wave function shared by the water surface → `three/equipment/Waterfall.js`
- Service ducts (hollow boxes beside the pool walls) → `Pool.js`; their openings in the cut face → `CutCaps.js`
- Skimmer scroll stop + label → `SECTIONS` / `FOCUS` / `LABELS` in `src/config/story.js` (`hl: 's'` makes the skimmer glow)
- Performance tuning → `three/tier.js` and `createEngine.js`
- Section snapping magnet → `SNAP_RADIUS` in `hooks/useScrollStory.js` (fraction of viewport height)

## Navigation model
- Each scroll section is its own sticky, viewport-sized stage with a `hold` margin; scrolling advances forward/back through intro → overview → skimmer → pump → filter → heater → ending overview.
- Scroll changes, nav buttons, and 3D component clicks all call one `activate()` path, which updates the active section/component and asks `cameraController` for the camera transition.
- `cameraController` is the only writer of `engine.view` and `engine.cut`; a new transition kills the previous GSAP timeline and starts from the current camera position, so click and scroll never overlap.
- Click navigation locks scroll syncing while GSAP animates the page to the section's rest position; wheel/touch/keyboard input interrupts it, and resize recomputes geometry and retargets an in-flight programmatic scroll.

## Notes
- Same scene and quality on every device. Mobile stays sharp: pixel ratio up to 2x; a device that proves slow renders at 1.25x only WHILE the view is moving and returns to full sharpness 250 ms after it stops. MSAA is on only below 2x pixel ratio.
- Performance techniques in use: Phong (not PBR) for matte surfaces, no bump/roughness maps, 1024 static shadow map with PCF, merged meshes (~30 draw calls), frozen static matrices, every shader compiled at load (no stutter when the cut caps first appear), render-on-demand with a 20-30 fps idle loop, paused when off-screen.
- Objects that are moved or re-shaped every frame (cut caps, plant stencil caps, water sheet, foam, arch) carry `userData.keep`, which excludes them from merging and matrix freezing. Flag any new animated object the same way.
- Three.js is pinned to `0.128.0` so the lighting, tone mapping and colour handling match the original page exactly.
  Newer versions (r155+) change colour management and light units, so lights/materials would need re-tuning.
- The engine is plain Three.js on purpose: the scene is static, merged into ~25 draw calls, and shadows are rendered once.
  React only owns the DOM (loader, captions, labels, nav) and passes the engine to GSAP.
- 3D picking uses four invisible world-space hit boxes (`PICK_BOXES`) rather than raycasting merged render meshes, so it costs nothing visually and works with the merged scene.
