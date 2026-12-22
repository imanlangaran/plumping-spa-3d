import * as THREE from 'three';
import { buildPlants } from './Plants';
import { buildWaterfall } from './Waterfall';

/**
 * Deck, coping, tiled pool shell, animated water, fittings (ladder, lights, cascade, skimmer, return nozzle),
 * the two service ducts, deck furniture, plants and the ground block.
 */
export function buildPool(ctx) {
  const { scene, kit, mats } = ctx, { box, st, cyl, ring } = kit;

  // Marble deck around a 6x3 pool, beige coping, steel drain grate
  const deck = new THREE.Group(); scene.add(deck);
  [[4, 8, -5, 0], [4, 8, 5, 0], [6, 2.5, 0, 2.75], [6, 2.5, 0, -2.75]].forEach((a) => box(a[0], 1.2, a[1], mats.deck, a[2], -.6, a[3], deck));
  ring(6, 3, 6.7, 3.7, .03, .06, mats.cope); ring(6.7, 3.7, 7.1, 4.1, .02, .04, mats.grate);
  // rounded bullnose lip on the coping
  [-1.5, 1.5].forEach((z) => { st(cyl(.035, 6, 10), mats.cope, 0, .045, z).rotation.z = Math.PI / 2; });
  [-3, 3].forEach((x) => { st(cyl(.035, 3, 10), mats.cope, x, .045, 0).rotation.x = Math.PI / 2; });

  // Mosaic pool shell
  box(6, .02, 3, mats.pool, 0, -1.15, 0);
  [[6, 0, -1.5, 0], [6, 0, 1.5, 0], [3, -3, 0, 1], [3, 3, 0, 1]].forEach((a) => {
    // inset 12 mm: the mosaic walls used to sit exactly on the deck blocks' inner faces (x=±3, z=±1.5), so the two surfaces z-fought
    const e = .012, w = new THREE.Mesh(new THREE.PlaneGeometry(a[0] - 2 * e, 1.2), mats.pool);
    w.position.set(a[1] - Math.sign(a[1]) * e, -.6, a[2] - Math.sign(a[2]) * e);
    if (a[3]) w.rotation.y = Math.PI / 2; scene.add(w);
  });

  // Water surface (vertices animated by the engine from the shared height function in Waterfall.js)
  const g = new THREE.PlaneGeometry(6, 3, 36, 18); g.rotateX(-Math.PI / 2);
  const water = new THREE.Mesh(g, mats.water); water.position.y = -.25; scene.add(water);
  const waterPositions = g.attributes.position, waterBase = Float32Array.from(waterPositions.array);

  // Ladder: rails go up, arch over the coping and down into a deck socket
  [.3, .8].forEach((z) => {
    st(cyl(.035, 1.3), mats.steelC, 2.85, -.25, z);
    st(new THREE.TorusGeometry(.2, .035, 8, 16, Math.PI), mats.steelC, 3.05, .4, z);
    st(cyl(.035, .34), mats.steelC, 3.25, .23, z);
    st(cyl(.07, .02, 16), mats.steelC, 3.25, .07, z);
  });
  for (let k = 0; k < 3; k++) st(new THREE.BoxGeometry(.3, .04, .5), mats.steelC, 2.8, -.4 - k * .28, .55);

  // Underwater lights (three)
  st(cyl(.15, .05, 16), mats.lamp, -2.97, -.7, -.5).rotation.z = Math.PI / 2;
  st(cyl(.15, .05, 16), mats.lamp, -1, -.7, -1.47).rotation.x = Math.PI / 2;
  st(cyl(.15, .05, 16), mats.lamp, 1.2, -.7, 1.47).rotation.x = Math.PI / 2;

  // Cascade spout with water sheet and rectangular foam patch
  const waterfall = buildWaterfall(ctx);

  // Skimmer: body set back into the wall, face plate on the pool wall, mouth slot at the waterline, access lid on the deck.
  // (mats.skim is a copy of the steel material so the skimmer stop can make only these parts glow)
  st(new THREE.BoxGeometry(.5, .5, .5), mats.skim, -3.22, -.3, .8);
  st(new THREE.BoxGeometry(.03, .3, .5), mats.skim, -2.985, -.2, .8);
  st(new THREE.BoxGeometry(.035, .1, .36), mats.dark, -2.975, -.26, .8);
  st(new THREE.BoxGeometry(.34, .025, .34), mats.skim, -3.18, .07, .8); st(cyl(.11, .012, 20), mats.dark, -3.18, .088, .8);

  // Return nozzle, flush behind the pool wall (x=3), nothing protrudes into the water
  st(cyl(.1, .1), mats.or, 3.05, -.5, .99).rotation.z = Math.PI / 2;

  // Service ducts: hollow concrete boxes built into the deck behind the pool's two short walls. Each is as tall as the skimmer (0.52)
  // and runs the whole width of the pool (z -1.48..1.48). Left = cold line (skimmer + pipe P2 run inside it), right = warm line
  // (return nozzle + pipe P5). Only the inside faces are drawn, so when the cut passes they read as hollow boxes
  // (matching openings are cut into the deck cap, see CutCaps).
  [-3.34, 3.34].forEach((x) => { const d = box(.56, .52, 2.96, mats.duct, x, -.30, 0); d.receiveShadow = true; });

  // Deck furniture (clipped materials, so it is sliced with the deck): two sun loungers beside the pool's left edge,
  // lying along x with the feet toward the pool and the backrest on the far end, so you look at the pool
  const F = (w, h, d, m, px, py, pz) => { const o = box(w, h, d, m, px, py, pz); o.castShadow = true; return o; };
  [-.45, .45].forEach((z) => {
    const cx = -4.6;
    F(1.8, .05, .62, mats.frame, cx, .3, z); F(1.7, .09, .56, mats.cushion, cx, .375, z);
    [[-.85, -.27], [-.85, .27], [.85, -.27], [.85, .27]].forEach((a) => F(.04, .28, .04, mats.frame, cx + a[0], .14, z + a[1]));
    F(.75, .09, .56, mats.cushion, cx - .6, .62, z).rotation.z = -.9;
  });

  // Four planted pots; the two front ones are sliced by the cut, so they get stencil caps
  const { plant, plantCaps } = buildPlants(ctx);
  plant(-6.2, 3.2, true, 11, true); plant(6.2, 3.2, false, 23, true); plant(-6.2, -3.2, false, 37, false); plant(6.2, -3.2, true, 41, false);

  // Concrete / earth block the pit is cut into
  const soil = box(14, 4, 8, mats.soil, 0, -3.2, 0);
  const edges = new THREE.LineSegments(new THREE.EdgesGeometry(soil.geometry), mats.edge);
  edges.position.copy(soil.position); scene.add(edges);

  // Shadows: the stone/earth block RECEIVES them (loungers and plants shade the deck top) and also CASTS them,
  // so nothing above ground can leak a shadow onto the equipment-room walls underneath.
  scene.traverse((o) => {
    if (!o.isMesh) return;
    if (o.material === mats.deck || o.material === mats.soil) { o.castShadow = true; o.receiveShadow = true; }
    else if (o.material === mats.cope || o.material === mats.grate) o.receiveShadow = true;
  });

  return { water, waterPositions, waterBase, plantCaps, waterfall };
}
