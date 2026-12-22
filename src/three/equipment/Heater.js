import * as THREE from 'three';
import { HALF_PI } from '../kit';

/** Heating unit: plinth, body, front louvers, control panel with display, top fan. */
export function buildHeater({ kit, mats }) {
  const { part: X, cyl, BX } = kit, P2 = HALF_PI;
  X(BX(2.3, .1, 1.5), mats.dark, 2.8, -4.75, 0);
  X(BX(2.2, 1.6, 1.4), mats.heat, 2.8, -4, 0);
  for (let k = 0; k < 8; k++) X(BX(1.3, .035, .03), mats.dark, 2.5, -4.55 + k * .11, .71);
  X(BX(.55, .4, .04), mats.dark, 3.4, -3.7, .71);
  X(BX(.34, .1, .02), mats.disp, 3.4, -3.62, .735);
  X(cyl(.06, .05, 16), mats.steel, 3.4, -3.8, .74, 0, 0, P2);
  X(cyl(.5, .12, 32), mats.dark, 2.8, -3.14, 0);
  X(new THREE.TorusGeometry(.46, .025, 8, 40), mats.steel, 2.8, -3.07, 0, 0, 0, P2);
  X(BX(.82, .02, .08), mats.steel, 2.8, -3.066, 0);
  X(BX(.82, .02, .08), mats.steel, 2.8, -3.064, 0, 0, P2); // sit above the lid top (y -3.08): coplanar faces flicker
}
