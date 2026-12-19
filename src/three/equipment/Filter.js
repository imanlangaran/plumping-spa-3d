import * as THREE from 'three';
import { HALF_PI } from '../kit';
import { LOW, SG } from '../tier';

/** Sand filter: tank, dome, base ring, bands, multiport valve with handle. */
export function buildFilter({ kit, mats }) {
  const { part: X, cyl, BX } = kit, P2 = HALF_PI;
  X(cyl(.7, 1.7, 40), mats.filter, -.6, -3.95, 0);
  const dome = X(new THREE.SphereGeometry(.7, SG(40), LOW ? 8 : 12, 0, Math.PI * 2, 0, Math.PI / 2), mats.filter, -.6, -3.1, 0);
  dome.scale.y = .6;
  X(cyl(.74, .1, 40), mats.dark, -.6, -4.75, 0);
  [-3.2, -4.6].forEach((y) => X(new THREE.TorusGeometry(.71, .025, 8, 48), mats.dark, -.6, y, 0, 0, 0, P2));
  X(cyl(.13, .25, 24), mats.dark, -.6, -2.75, 0);
  X(BX(.55, .07, .1), mats.handle, -.6, -2.58, 0);
}
