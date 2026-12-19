import * as THREE from 'three';

/** Small studio-like environment map (softboxes) baked once with PMREM for reflections on metal and water */
export function createEnvironment(renderer, scene) {
  const es = new THREE.Scene();
  const L = (w, h, d, x, y, z, c, k) => {
    const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), new THREE.MeshBasicMaterial({ side: THREE.DoubleSide, color: new THREE.Color(c).convertSRGBToLinear().multiplyScalar(k) }));
    m.position.set(x, y, z); es.add(m);
  };
  es.background = new THREE.Color(0x141f2b);
  L(9, .4, 9, 0, 9, 0, 0xffffff, 3.2); L(.4, 4, 8, -9, 2, 0, 0xcfe3ff, 1.6); L(.4, 4, 8, 9, 2, 2, 0xffe2c0, 2);
  L(8, 3, .4, 0, 1, 9, 0xffffff, .8); L(30, .4, 30, 0, -8, 0, 0x10202e, 1);
  const pm = new THREE.PMREMGenerator(renderer);
  scene.environment = pm.fromScene(es, .04).texture;
  pm.dispose();
  es.traverse((o) => { if (o.isMesh) { o.geometry.dispose(); o.material.dispose(); } });
}
