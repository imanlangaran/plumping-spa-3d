# Pool heating – 3D scroll story (React + Three.js)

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
    story.js                        camera keyframes, scroll stops (FOCUS), equipment labels
    site.js                         brand / phone placeholders
  hooks/
    useEngine.js                    creates/disposes the 3D engine, loading state
    useScrollStory.js               GSAP ScrollTrigger timeline (camera, slice, glow, captions)
    usePrefersReducedMotion.js
  components/
    SceneCanvas, Loader, FallbackArt, EquipmentLabels, Journey, FocusPanel
  three/                            framework-free Three.js (no React inside)
    createEngine.js                 renderer, lights, render-on-demand loop, adaptive resolution
    tier.js                         LOW-power detection (phones, <=4 GB / <=4 cores, data saver)
    textures.js, materials.js, environment.js, kit.js, pipes.js, mergeStatic.js
    equipment/
      Pool, Plants, RoomShell, Pump, Filter, Heater, Pipework, CutCaps
  styles/app.css
```

## Where to change things
- Scroll stops, camera angles, texts, labels → `src/config/story.js`
- Move equipment → the matching file in `three/equipment/` (pump offset: `PUMP_DX` in `Pump.js`)
- Deck furniture and plant positions → bottom of `three/equipment/Pool.js` (plant look and the stencil caps that fill the cut: `Plants.js`)
- Pipe routes → `three/equipment/Pipework.js`
- Performance tuning → `three/tier.js` and `createEngine.js`
- Sticky scroll stops → `STICK` in `hooks/useScrollStory.js` (magnet radius in screens; 0 disables)

## Notes
- Mobile stays sharp: pixel ratio up to 2x, antialiasing and full-size textures on all devices; the resolution only drops (never below 1x) if scrolling frames are slow.
- Three.js is pinned to `0.128.0` so the lighting, tone mapping and colour handling match the original page exactly.
  Newer versions (r155+) change colour management and light units, so lights/materials would need re-tuning.
- The engine is plain Three.js on purpose: the scene is static, merged into ~25 draw calls, and shadows are rendered once.
  React only owns the DOM (loader, captions, labels) and passes the engine to GSAP.
