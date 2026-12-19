import * as THREE from 'three';

/** Engine room: outline, floor, back + side walls (the front is the cutaway) and two wall lamps. */
export function buildRoomShell({ scene, kit, mats, CUT }) {
  const { box, st } = kit, d = 1; // room raised so it sits close under the pool
  const outline = new THREE.LineSegments(
    new THREE.EdgesGeometry(new THREE.BoxGeometry(9.4, 3.2, 5.4)),
    new THREE.LineBasicMaterial({ color: 0x8fa6ba, clippingPlanes: [CUT] }));
  outline.position.y = -4.2 + d; scene.add(outline);
  [
    box(9.4, .1, 5.4, mats.wall, 0, -5.85 + d, 0),
    box(9.4, 3.2, .1, mats.wall, 0, -4.2 + d, -2.65),
    box(.1, 3.2, 5.4, mats.wall, -4.65, -4.2 + d, 0),
    box(.1, 3.2, 5.4, mats.wall, 4.65, -4.2 + d, 0)
  ].forEach((o) => { o.receiveShadow = true; });
  [-2, 2].forEach((x) => {
    st(new THREE.BoxGeometry(1, .08, .1), mats.lamp, x, -2.0, -2.58);
    st(new THREE.BoxGeometry(1.1, .12, .14), mats.dark, x, -2.0, -2.6);
  });
}
