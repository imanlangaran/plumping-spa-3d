import * as THREE from 'three';
import { SG } from './tier';

export const HALF_PI = Math.PI / 2;

/** Small construction helpers bound to one scene */
export function createKit(scene) {
  const cyl = (r, h, n = 12) => new THREE.CylinderGeometry(r, r, h, SG(n));
  const BX = (w, h, d) => new THREE.BoxGeometry(w, h, d);

  /* World-space UVs so textures keep one texel size on every box, whatever its dimensions */
  function worldUV(g, m, s) {
    const p = g.attributes.position, n = g.attributes.normal, u = g.attributes.uv;
    for (let i = 0; i < p.count; i++) {
      const x = p.getX(i) + m.position.x, y = p.getY(i) + m.position.y, z = p.getZ(i) + m.position.z;
      if (Math.abs(n.getY(i)) > .5) u.setXY(i, x / s, z / s);
      else if (Math.abs(n.getX(i)) > .5) u.setXY(i, z / s, y / s);
      else u.setXY(i, x / s, y / s);
    }
    u.needsUpdate = true;
  }
  const box = (w, h, d, m, x, y, z, parent = scene) => {
    const o = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m);
    o.position.set(x, y, z);
    if (m.userData.s) worldUV(o.geometry, o, m.userData.s);
    parent.add(o);
    return o;
  };
  const st = (g, m, x, y, z) => { const o = new THREE.Mesh(g, m); o.position.set(x, y, z); scene.add(o); return o; };
  /** Shadow-casting equipment part with rotation (rz, ry, rx) */
  const part = (g, m, x, y, z, rz = 0, ry = 0, rx = 0) => { const o = st(g, m, x, y, z); o.castShadow = true; o.rotation.set(rx, ry, rz); return o; };
  const ring = (iw, id, ow, od, y, h, m) => {
    const t = (ow - iw) / 2, u = (od - id) / 2;
    box(ow, h, u, m, 0, y, id / 2 + u / 2); box(ow, h, u, m, 0, y, -(id / 2 + u / 2));
    box(t, h, id, m, iw / 2 + t / 2, y, 0); box(t, h, id, m, -(iw / 2 + t / 2), y, 0);
  };
  return { box, st, part, ring, cyl, BX };
}
