import * as THREE from 'three';
import { flowTexture } from './textures';

/**
 * Pipe factory: straight runs + real 90-degree elbows, like PVC plumbing.
 *  - Elbow = a circle swept along a circular arc (TubeGeometry), long-radius: bend radius R = 1.5 x pipe diameter.
 *    For a corner with turn angle th the bend starts/ends T = R*tan(th/2) before/after the corner; where two corners are close
 *    the setback is limited to half of the run between them (the radius shrinks). Stripes keep flowing through the bend.
 *  - Socket collars (slightly wider short sleeves) sit at both ends of every elbow.
 *  - A tee fitting is built where `tee` (the point where one pipe joins another) coincides with a corner.
 * ONE shared texture and material per water temperature, so every stripe scrolls with a single offset update and the runs merge into one mesh.
 * `flows` holds the (two) shared textures the engine animates.
 */
export function createPipeFactory(scene, mats, { tee = [-3.15, -1.4, .99] } = {}) {
  const flows = [], cache = {};
  const TEE = new THREE.Vector3(...tee), Y = new THREE.Vector3(0, 1, 0);
  const r = .09, FR = r * 1.14, R0 = 1.5 * 2 * r;

  const materialsFor = (base, hot) => {
    const k = hot ? 'h' : 'c';
    if (!cache[k]) {
      const map = hot ? flowTexture('#e96a1c', '#ffb072') : flowTexture('#1fb0c6', '#7fe0ee');
      const sm = base.clone(); sm.map = map; sm.color.setRGB(1, 1, 1); flows.push(map); // striped, flowing pipe
      const fm = base.clone(); fm.color.multiplyScalar(.82);                            // solid fitting colour
      cache[k] = { sm, fm };
    }
    return cache[k];
  };

  function pipe(pts, base) {
    const { sm, fm } = materialsFor(base, base === mats.or);
    const P = pts.map((p) => new THREE.Vector3(...p)), n = P.length;
    const add = (g, mat, pos, dir) => { const o = new THREE.Mesh(g, mat); if (pos) o.position.copy(pos); if (dir) o.quaternion.setFromUnitVectors(Y, dir); o.castShadow = true; scene.add(o); };
    const run = (a, b, rad, mat, stripes) => {
      const d = b.clone().sub(a), len = d.length(); if (len < .001) return;
      const g = new THREE.CylinderGeometry(rad, rad, len, 24, 1), uv = g.attributes.uv;
      if (stripes) { const k2 = Math.max(1, len / .7); for (let u = 0; u < uv.count; u++) uv.setY(u, uv.getY(u) * k2); }
      add(g, mat, a.clone().add(b).multiplyScalar(.5), d.normalize());
    };
    const collar = (p, dir, len = .07) => run(p, p.clone().addScaledVector(dir, len), r * 1.3, fm); // socket sleeve: starts at p and extends along dir
    const start = P.map((p) => p.clone()), end = P.map((p) => p.clone()); // where each straight run really starts / ends after the bends

    for (let i = 1; i < n - 1; i++) {
      const c = P[i], u = c.clone().sub(P[i - 1]), v = P[i + 1].clone().sub(c), l1 = u.length(), l2 = v.length();
      u.normalize(); v.normalize();
      if (c.distanceTo(TEE) < .001) { // tee: three sockets around the junction
        [u.clone().negate(), v, Y].forEach((d) => { run(c, c.clone().addScaledVector(d, .17), FR, fm); collar(c.clone().addScaledVector(d, .13), d, .05); });
        continue;
      }
      const th = u.angleTo(v); if (th < .01 || th > 3.1) continue;
      const tn = Math.tan(th / 2), T = Math.min(R0 * tn, i > 1 ? l1 / 2 : l1, i < n - 2 ? l2 / 2 : l2), R = T / tn,
        A = c.clone().addScaledVector(u, -T), B = c.clone().addScaledVector(v, T),
        N = v.clone().addScaledVector(u, -Math.cos(th)).normalize(), O = A.clone().addScaledVector(N, R); // O = bend centre
      end[i] = A; start[i] = B;
      const arc = new THREE.Curve();
      arc.getPoint = (t, out = new THREE.Vector3()) => out.copy(O).addScaledVector(N, -R * Math.cos(t * th)).addScaledVector(u, R * Math.sin(t * th));
      const g = new THREE.TubeGeometry(arc, 24, FR, 24, false), uv = g.attributes.uv, k2 = R * th / .7;
      for (let j = 0; j < uv.count; j++) uv.setXY(j, uv.getY(j), uv.getX(j) * k2); // stripes keep flowing through the bend
      add(g, sm);
      collar(A, u.clone().negate()); collar(B, v);
    }
    for (let i = 1; i < n; i++) run(start[i - 1], end[i], r, sm, true);
  }
  return { pipe, flows };
}
