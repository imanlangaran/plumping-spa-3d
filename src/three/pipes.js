import * as THREE from 'three';
import { LOW } from './tier';
import { flowTexture } from './textures';

/**
 * Pipe factory. Straight sections + elbow spheres. ONE shared texture and material per water temperature,
 * so every flow stripe scrolls with a single offset update and the segments merge into one mesh.
 * `flows` holds the (two) shared textures the engine animates.
 */
export function createPipeFactory(scene, mats) {
  const flows = [], cache = {};
  const radius = .09, Y = new THREE.Vector3(0, 1, 0);

  const flowMaterial = (base, hot) => {
    const k = hot ? 'hot' : 'cold';
    if (!cache[k]) {
      const map = hot ? flowTexture('#e96a1c', '#ffb072') : flowTexture('#1fb0c6', '#7fe0ee');
      const m = base.clone(); m.map = map; m.color.setRGB(1, 1, 1);
      flows.push(map); cache[k] = m;
    }
    return cache[k];
  };

  function pipe(points, base) {
    const hot = base === mats.or, flow = flowMaterial(base, hot);
    const P = points.map((p) => new THREE.Vector3(...p));
    for (let i = 1; i < P.length; i++) {
      const a = P[i - 1], b = P[i], len = a.distanceTo(b);
      const g = new THREE.CylinderGeometry(radius, radius, len, LOW ? 14 : 16, 1), uv = g.attributes.uv, rep = Math.max(1, len / .7);
      for (let u = 0; u < uv.count; u++) uv.setY(u, uv.getY(u) * rep); // stripe repeat baked into the UVs
      const o = new THREE.Mesh(g, flow);
      o.position.copy(a).add(b).multiplyScalar(.5);
      o.quaternion.setFromUnitVectors(Y, b.clone().sub(a).normalize());
      o.castShadow = true; scene.add(o);
    }
    for (let i = 1; i < P.length - 1; i++) {
      const j = new THREE.Mesh(new THREE.SphereGeometry(radius * 1.18, LOW ? 14 : 16, LOW ? 9 : 10), base);
      j.position.copy(P[i]); scene.add(j);
    }
  }
  return { pipe, flows };
}
