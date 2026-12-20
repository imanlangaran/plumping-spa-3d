import * as THREE from 'three';

/**
 * Cross-section caps that travel with the slicing plane, so the cut face looks like the outside of the block:
 * a stone deck layer on top (y 0..-1.2) and earth below, both with the same textures as the outside faces.
 * Three variants (each a group of deck part + earth part): whole ground (z>2.7),
 * ground with the room opening (1.5<z<2.7), plus the pool notch in the deck (z<1.5).
 */
export function buildCutCaps({ scene, mats }) {
  const V2 = (a) => a.map((p) => new THREE.Vector2(p[0], p[1]));
  const rect = (x0, y0, x1, y1) => [[x0, y1], [x1, y1], [x1, y0], [x0, y0]];
  const hole = [[-4.6, -1.6], [4.6, -1.6], [4.6, -4.8], [-4.6, -4.8]]; // ends on the INNER wall faces so the 0.1 walls are filled

  /* world-space UVs, same scale as the outside faces */
  const capMesh = (shapes, m, s) => {
    const g = new THREE.ShapeGeometry(shapes), uv = g.attributes.uv;
    for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) / s, uv.getY(i) / s);
    const o = new THREE.Mesh(g, m);
    o.userData.keep = true; // excluded from mergeStatic
    return o;
  };

  return [
    [[rect(-7, -1.2, 7, 0)], false],
    [[rect(-7, -1.2, 7, 0)], true],
    [[rect(-7, -1.2, -3, 0), rect(3, -1.2, 7, 0)], true]
  ].map(([deckParts, withHole]) => {
    const group = new THREE.Group();
    const earth = new THREE.Shape(V2(rect(-7, -5.2, 7, -1.2)));
    if (withHole) earth.holes.push(new THREE.Path(V2(hole)));
    group.add(capMesh(deckParts.map((p) => new THREE.Shape(V2(p))), mats.capDeck, 2.5));
    group.add(capMesh(earth, mats.capSoil, 3));
    group.visible = false;
    scene.add(group);
    return group;
  });
}
