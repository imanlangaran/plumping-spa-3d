import { HALF_PI } from '../kit';
import { PUMP_DX } from './Pump';

/**
 * All five pipe runs. Runs through the ground lie on the cut face (z=.99); inside the room they sit at z=0.
 * Cold (cyan): P1 drain -> pump, P2 skimmer -> P1, P3 pump -> filter, P4 filter -> heater. Hot (orange): P5 heater -> pool nozzle.
 */
export function buildPipework({ kit, mats, pipe }) {
  const D = PUMP_DX;
  pipe([[-1.5, -1.15, .99], [-1.5, -1.4, .99], [-3.15, -1.4, .99], [-3.15, -3.9, .99], [-3.15 + D, -3.9, .99], [-3.15 + D, -3.9, 0]], mats.cy); // P1
  pipe([[-2.9, -.45, .99], [-3.15, -.45, .99], [-3.15, -1.4, .99]], mats.cy);                                                                     // P2
  kit.part(kit.cyl(.125, .07, 24), mats.dark, -2.87, -.45, .99, HALF_PI);                                                                        // collar where P2 leaves the skimmer
  pipe([[-2.75 + D, -4.4, 0], [-1.3, -4.4, 0]], mats.cy);                                                                                         // P3
  pipe([[-.6, -2.75, 0], [-.6, -2.4, 0], [1.4, -2.4, 0], [1.4, -3.7, 0], [1.7, -3.7, 0]], mats.cy);                                              // P4
  pipe([[3.5, -3.2, 0], [3.5, -2.2, 0], [3.5, -2.2, .99], [3.5, -.5, .99], [3, -.5, .99]], mats.or);                                             // P5
}
