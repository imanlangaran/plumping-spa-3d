import * as THREE from 'three';
import { HALF_PI } from '../kit';

/** The pump assembly is shifted right by PUMP_DX to leave clearance to the left wall. Pipework imports it to stay connected. */
export const PUMP_DX = .35;

/** Pump: base plate, finned motor, fan cover, terminal box, volute casing with flanges, inlet and outlet. */
export function buildPump({ kit, mats }) {
  const { box, part: X, cyl, BX } = kit, D = PUMP_DX, P2 = HALF_PI;
  box(2.4, .08, .95, mats.dark, -3.2, -4.76, 0).receiveShadow = true;
  X(cyl(.36, .9, 32), mats.motor, -3.85 + D, -4.4, 0, P2);
  for (let k = 0; k < 6; k++) X(cyl(.385, .035, 32), mats.motor, -4.25 + D + k * .14, -4.4, 0, P2);
  X(cyl(.3, .12, 32), mats.dark, -4.4 + D, -4.4, 0, P2);
  X(BX(.3, .22, .3), mats.dark, -3.85 + D, -3.97, 0);
  X(cyl(.4, .8, 32), mats.steel, -3.15 + D, -4.4, 0, P2);
  [-3.55 + D, -2.75 + D].forEach((x) => X(new THREE.TorusGeometry(.4, .03, 8, 32), mats.steel, x, -4.4, 0, 0, P2));
  X(cyl(.25, .3, 24), mats.steel, -3.15 + D, -3.95, 0);
  X(cyl(.27, .06, 24), mats.steel, -3.15 + D, -3.78, 0); // blind cap on top of the inlet; P1 enters from the side
  X(cyl(.17, .1, 24), mats.steel, -2.78 + D, -4.4, 0, P2);
}
