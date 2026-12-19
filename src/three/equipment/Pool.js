import * as THREE from 'three';
import { LOW } from '../tier';

/** Deck, coping, tiled pool shell, animated water, fittings (ladder, light, skimmer, drain, return nozzle) and the ground block. */
export function buildPool({ scene, kit, mats }) {
  const { box, st, cyl, ring } = kit;

  // Marble deck around a 6x3 pool, beige coping, steel drain grate
  const deck = new THREE.Group(); scene.add(deck);
  [[4, 8, -5, 0], [4, 8, 5, 0], [6, 2.5, 0, 2.75], [6, 2.5, 0, -2.75]].forEach((a) => box(a[0], 1.2, a[1], mats.deck, a[2], -.6, a[3], deck));
  ring(6, 3, 6.7, 3.7, .03, .06, mats.cope); ring(6.7, 3.7, 7.1, 4.1, .02, .04, mats.grate);

  // Mosaic pool shell
  box(6, .02, 3, mats.pool, 0, -1.15, 0);
  [[6, 0, -1.5, 0], [6, 0, 1.5, 0], [3, -3, 0, 1], [3, 3, 0, 1]].forEach((a) => {
    const w = new THREE.Mesh(new THREE.PlaneGeometry(a[0], 1.2), mats.pool);
    w.position.set(a[1], -.6, a[2]); if (a[3]) w.rotation.y = Math.PI / 2; scene.add(w);
  });

  // Water surface (vertices animated by the engine)
  const g = new THREE.PlaneGeometry(6, 3, LOW ? 24 : 36, LOW ? 12 : 18); g.rotateX(-Math.PI / 2);
  const water = new THREE.Mesh(g, mats.water); water.position.y = -.25; scene.add(water);
  const waterPositions = g.attributes.position, waterBase = Float32Array.from(waterPositions.array);

  // Fittings: ladder, light, waterfall spout, skimmer, drain, return nozzle
  [.3, .8].forEach((z) => st(cyl(.035, 1.4), mats.steelC, 2.85, -.2, z));
  for (let k = 0; k < 3; k++) st(new THREE.BoxGeometry(.3, .04, .5), mats.steelC, 2.8, -.4 - k * .28, .55);
  st(cyl(.15, .05, 16), mats.lamp, -2.97, -.7, -.5).rotation.z = Math.PI / 2;
  st(new THREE.TorusGeometry(.45, .07, 8, 20, Math.PI), mats.steel, -1.8, .1, -1.95).rotation.y = Math.PI / 2;
  st(new THREE.PlaneGeometry(.5, 1.1), mats.stream, -1.8, -.1, -1.45);
  st(new THREE.BoxGeometry(.5, .5, .5), mats.steelC, -3, -.3, .8);                 // skimmer box
  st(cyl(.2, .03, 16), mats.steelC, -1.5, -1.12, .97);                              // drain
  st(cyl(.1, .1), mats.or, 3.05, -.5, .99).rotation.z = Math.PI / 2;                // return nozzle, flush behind the wall (x=3)

  // Concrete / earth block the pit is cut into
  const soil = box(14, 4, 8, mats.soil, 0, -3.2, 0);
  const edges = new THREE.LineSegments(new THREE.EdgesGeometry(soil.geometry), mats.edge);
  edges.position.copy(soil.position); scene.add(edges);

  return { water, waterPositions, waterBase };
}
