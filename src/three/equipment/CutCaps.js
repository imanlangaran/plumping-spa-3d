import * as THREE from 'three';

/**
 * Cross-section caps that travel with the slicing plane, so the ground looks solid while it is cut.
 * Three outlines: whole ground (z>2.7), ground with the room opening (1.5<z<2.7), plus the pool notch (z<1.5).
 */
export function buildCutCaps({ kit, mats }) {
  const V2 = (a) => a.map((p) => new THREE.Vector2(p[0], p[1]));
  const outer = [[-7, 0], [7, 0], [7, -5.2], [-7, -5.2]];
  const notch = [[-7, 0], [-3, 0], [-3, -1.2], [3, -1.2], [3, 0], [7, 0], [7, -5.2], [-7, -5.2]];
  const hole = [[-4.6, -1.6], [4.6, -1.6], [4.6, -4.8], [-4.6, -4.8]]; // ends on the INNER wall faces so the 0.1 walls are filled
  return [[outer, false], [outer, true], [notch, true]].map(([o, withHole]) => {
    const shape = new THREE.Shape(V2(o));
    if (withHole) shape.holes.push(new THREE.Path(V2(hole)));
    const m = kit.st(new THREE.ShapeGeometry(shape), mats.cap, 0, 0, 0);
    m.visible = false; m.userData.keep = true; // excluded from mergeStatic
    return m;
  });
}
