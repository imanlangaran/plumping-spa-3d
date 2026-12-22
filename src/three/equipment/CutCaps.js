import * as THREE from 'three';

/**
 * Cross-section caps that travel with the slicing plane, so the cut face looks like the outside of the block:
 * a stone deck layer on top (y 0..-1.2) and earth below, both with the same textures as the outside faces.
 * Three variants (each a group of deck part + earth part): whole ground (z>2.7), ground with the room opening (1.5<z<2.7),
 * plus the pool notch in the deck (z<1.5) with openings into the two service ducts.
 * The groups are flagged `keep`: the engine moves them to the cut plane every frame, so they must never be frozen or merged.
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
  ].map(([deckParts, withHole], vi) => {
    const group = new THREE.Group();
    const earth = new THREE.Shape(V2(rect(-7, -5.2, 7, -1.2)));
    if (withHole) earth.holes.push(new THREE.Path(V2(hole)));
    const ds = deckParts.map((p) => new THREE.Shape(V2(p)));
    if (vi === 2) { // openings into the two service ducts (interior x -3.62..-3.06 and 3.06..3.62, y -.56..-.04)
      ds[0].holes.push(new THREE.Path(V2(rect(-3.62, -.56, -3.06, -.04))));
      ds[1].holes.push(new THREE.Path(V2(rect(3.06, -.56, 3.62, -.04))));
    }
    group.add(capMesh(ds, mats.capDeck, 2.5));
    group.add(capMesh(earth, mats.capSoil, 3));
    group.visible = false; group.userData.keep = true;
    scene.add(group);
    return group;
  });
}
