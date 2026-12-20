import * as THREE from 'three';

/**
 * Merge all static meshes that share a material (and shadow flags) into one mesh:
 * draw calls drop from ~150 to ~25. Meshes with `userData.keep` or listed in `skip` stay untouched.
 */
export function mergeStatic(scene, skip = []) {
  scene.updateMatrixWorld(true);
  const groups = new Map();
  scene.traverse((o) => {
    if (!o.isMesh || o.userData.keep || skip.includes(o)) return;
    const g = o.geometry;
    if (!g.index || !g.attributes.normal || !g.attributes.uv) return;
    const k = o.material.uuid + (o.castShadow ? 'c' : '') + (o.receiveShadow ? 'r' : '');
    if (!groups.has(k)) groups.set(k, []);
    groups.get(k).push(o);
  });
  groups.forEach((list) => {
    if (list.length < 2) return;
    let nv = 0, ni = 0;
    const gs = list.map((o) => { const g = o.geometry.clone(); g.applyMatrix4(o.matrixWorld); nv += g.attributes.position.count; ni += g.index.count; return g; });
    const P = new Float32Array(nv * 3), N = new Float32Array(nv * 3), U = new Float32Array(nv * 2), I = nv > 65535 ? new Uint32Array(ni) : new Uint16Array(ni);
    const C = list[0].geometry.attributes.color ? new Float32Array(nv * 3) : null; // per-vertex colour (foliage)
    let vo = 0, io = 0;
    gs.forEach((g) => {
      P.set(g.attributes.position.array, vo * 3); N.set(g.attributes.normal.array, vo * 3); U.set(g.attributes.uv.array, vo * 2);
      if (C) C.set(g.attributes.color.array, vo * 3);
      const ix = g.index.array;
      for (let i = 0; i < ix.length; i++) I[io + i] = ix[i] + vo;
      vo += g.attributes.position.count; io += ix.length; g.dispose();
    });
    const G = new THREE.BufferGeometry();
    G.setAttribute('position', new THREE.BufferAttribute(P, 3));
    G.setAttribute('normal', new THREE.BufferAttribute(N, 3));
    G.setAttribute('uv', new THREE.BufferAttribute(U, 2));
    if (C) G.setAttribute('color', new THREE.BufferAttribute(C, 3));
    G.setIndex(new THREE.BufferAttribute(I, 1));
    const f = list[0], m = new THREE.Mesh(G, f.material);
    m.castShadow = f.castShadow; m.receiveShadow = f.receiveShadow;
    scene.add(m);
    list.forEach((o) => { o.parent.remove(o); o.geometry.dispose(); });
  });
}
