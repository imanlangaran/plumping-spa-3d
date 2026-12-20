import * as THREE from 'three';
import { LOW, SG } from '../tier';

/* small seeded random generator, so every plant looks the same on every load */
const rng = (s) => () => (s = s * 16807 % 2147483647) / 2147483647;

/** Foliage clump: lumpy displaced sphere with per-vertex colour (light tips, dark underside). */
function clump(r, seed) {
  const g = new THREE.SphereGeometry(r, LOW ? 12 : 16, LOW ? 9 : 12), p = g.attributes.position, rnd = rng(seed),
    a = [rnd() * 6, rnd() * 6, rnd() * 6], col = new Float32Array(p.count * 3),
    c1 = new THREE.Color(0x2b5e34).convertSRGBToLinear(), c2 = new THREE.Color(0x6aa84f).convertSRGBToLinear(),
    c = new THREE.Color(), v = new THREE.Vector3();
  for (let i = 0; i < p.count; i++) {
    v.fromBufferAttribute(p, i).normalize();
    const n = (Math.sin(v.x * 4.2 + a[0]) + Math.sin(v.y * 5.1 + a[1]) + Math.sin(v.z * 4.6 + a[2])) / 3,
      j = Math.sin(v.x * 17 + v.y * 13 + v.z * 19 + a[0] * 5) * .04, k = 1 + .2 * n + j;
    p.setXYZ(i, v.x * r * k, v.y * r * k * (v.y < 0 ? .7 : 1), v.z * r * k);
    c.copy(c1).lerp(c2, Math.min(1, Math.max(0, (v.y * .5 + .5) * .65 + n * .25 + .1 + j * 3)));
    col[i * 3] = c.r; col[i * 3 + 1] = c.g; col[i * 3 + 2] = c.b;
  }
  g.setAttribute('color', new THREE.BufferAttribute(col, 3));
  g.computeVertexNormals();
  return g;
}

/**
 * Potted plants: tapered pot, soil, and either a small tree (trunk + 6 clumps) or a bush (4 clumps).
 * The two FRONT plants are sliced by the cut, so they get stencil caps (pot / trunk / leaves):
 * the cut section is filled with a flat colour instead of showing hollow back faces.
 * `plantCaps` is returned so the engine can switch the caps on only while the cut passes through the plants.
 */
export function buildPlants({ scene, kit, mats, CUT }) {
  const { st, cyl } = kit, plantCaps = [], solids = {};

  /* stencil cap: counts back/front faces of the clipped solids, then paints a flat colour on the slicing plane wherever the count is not 0 */
  function solidCap(kind, hex, order, meshes, z0, z1) {
    const s = solids[kind] || (solids[kind] = (() => {
      const cm = new THREE.MeshStandardMaterial({
        color: new THREE.Color(hex).convertSRGBToLinear(), roughness: .85, side: THREE.DoubleSide,
        stencilWrite: true, stencilRef: 0, stencilFunc: THREE.NotEqualStencilFunc,
        stencilFail: THREE.ReplaceStencilOp, stencilZFail: THREE.ReplaceStencilOp, stencilZPass: THREE.ReplaceStencilOp
      });
      const plane = new THREE.Mesh(new THREE.PlaneGeometry(30, 30), cm);
      plane.renderOrder = order + .1; plane.visible = false; plane.userData.keep = true;
      plane.onAfterRender = (r) => r.clearStencil();
      scene.add(plane);
      const o = { plane, list: [], zmin: 1e9, zmax: -1e9 };
      plantCaps.push(o);
      return o;
    })());
    meshes.forEach((m) => [[THREE.BackSide, THREE.IncrementWrapStencilOp], [THREE.FrontSide, THREE.DecrementWrapStencilOp]].forEach(([side, op]) => {
      const sm = new THREE.MeshBasicMaterial({
        side, clippingPlanes: [CUT], depthWrite: false, depthTest: false, colorWrite: false,
        stencilWrite: true, stencilFunc: THREE.AlwaysStencilFunc, stencilFail: op, stencilZFail: op, stencilZPass: op
      });
      const o = new THREE.Mesh(m.geometry, sm);
      o.position.copy(m.position); o.rotation.copy(m.rotation); o.scale.copy(m.scale);
      o.renderOrder = order; o.visible = false; o.userData.keep = true;
      scene.add(o); s.list.push(o);
    }));
    s.zmin = Math.min(s.zmin, z0); s.zmax = Math.max(s.zmax, z1);
  }

  function plant(x, z, tree, seed, cut) {
    const parts = { pot: [], wood: [], leaf: [] };
    const put = (g, m, px, py, pz, kind, rz) => {
      const o = st(g, m, x + px, py, z + pz);
      o.castShadow = true;
      if (rz) o.rotation.z = rz;
      parts[kind].push(o);
      return o;
    };
    put(new THREE.CylinderGeometry(.33, .23, .52, SG(18)), mats.pot, 0, .26, 0, 'pot');                          // tapered pot
    put(new THREE.TorusGeometry(.33, .035, 8, SG(24)), mats.pot, 0, .52, 0, 'pot').rotation.x = Math.PI / 2;      // rim
    st(cyl(.3, .03, 18), mats.soilp, x, .53, z);                                                                  // soil
    if (tree) {
      put(new THREE.CylinderGeometry(.045, .07, .9, SG(10)), mats.wood, 0, .95, 0, 'wood', .05);
      [[0, 1.62, 0, .38], [.28, 1.42, .08, .29], [-.26, 1.38, -.1, .3], [.05, 1.4, .28, .27], [-.1, 1.5, -.28, .27], [.2, 1.8, -.1, .23]]
        .forEach((c, i) => put(clump(c[3], seed + i), mats.leaf, c[0], c[1], c[2], 'leaf'));
    } else {
      [[0, .85, 0, .42], [.28, .75, .05, .3], [-.27, .74, -.08, .3], [0, .72, .28, .27]]
        .forEach((c, i) => put(clump(c[3], seed + i), mats.leaf, c[0], c[1], c[2], 'leaf'));
    }
    if (cut) [['pot', 0xb8643c, 1], ['wood', 0x6b4a2f, 2], ['leaf', 0x2f6b3a, 3]].forEach(([k, h, o]) => {
      if (parts[k].length) solidCap(k, h, o, parts[k], z - .8, z + .8);
    });
  }

  return { plant, plantCaps };
}
