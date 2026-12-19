import * as THREE from 'three';
import { LOW } from './tier';
import { ctex, mosaicTexture, roughnessMap } from './textures';

const col = (c) => new THREE.Color(c).convertSRGBToLinear();

/** All materials in one place. `CUT` is the moving slicing plane that clips ground, pool and room walls. */
export function createMaterials(CUT) {
  const M = (c, o = {}) => {
    o = Object.assign({ color: col(c), roughness: .6, metalness: 0, envMapIntensity: .6 }, o);
    if (o.emissive !== undefined) o.emissive = col(o.emissive);
    return new THREE.MeshStandardMaterial(o);
  };
  const mc = (c, o) => M(c, Object.assign({ clippingPlanes: [CUT], side: THREE.DoubleSide }, o)); // clipped by the slice
  const sc = (m, s) => (m.userData.s = s, m);                                                    // s = world-space UV scale
  const tx = (b, o) => { const t = ctex(b, o); return LOW ? { map: t } : { map: t, bumpMap: t, bumpScale: o.bump || .45 }; };
  const rm = LOW ? null : roughnessMap();
  const m = {};

  m.deck = sc(mc(0xffffff, { roughness: .7, ...tx('#6b7075', { grout: '#4a4f54', cells: 2, n: 500 }) }), 2.5);
  m.soil = sc(mc(0xffffff, { roughness: 1, ...tx('#4a4238', { layers: 1, n: 600, s: 3, bump: .3 }) }), 3);
  m.cope = sc(mc(0xffffff, { roughness: .55, ...tx('#a8a089', { grout: '#8d856f', cells: 1, n: 200 }) }), 1.2);
  m.grate = sc(mc(0xffffff, { roughness: .45, metalness: .7, ...tx('#4a535b', { grout: '#2c3034', cells: 4, n: 100 }) }), .8);
  m.pool = mc(0xffffff, { map: mosaicTexture(), roughness: .3, envMapIntensity: .6 });
  m.wall = sc(mc(0xffffff, { roughness: .92, envMapIntensity: .25, ...tx('#454c55', { grout: '#2c3138', cells: 2, n: 500, bump: .18 }) }), 2.5);
  m.water = mc(0x1b8fb0, { side: THREE.FrontSide, transparent: true, opacity: .78, flatShading: true, roughness: .08, metalness: 0, envMapIntensity: .9 });
  m.stream = M(0xbfe9ff, { transparent: true, opacity: .5, roughness: .2 });

  m.steel = M(0xb4bcc4, { metalness: .9, roughness: .42, roughnessMap: rm, envMapIntensity: .55 });
  m.steelC = mc(0xb4bcc4, { metalness: .9, roughness: .42, roughnessMap: rm, envMapIntensity: .55 });
  m.motor = M(0x24506f, { metalness: .2, roughness: .5, roughnessMap: rm, envMapIntensity: .35 });
  m.dark = M(0x1f262d, { metalness: .3, roughness: .65, roughnessMap: rm, envMapIntensity: .3 });
  m.handle = M(0xb53026, { roughness: .55, roughnessMap: rm, envMapIntensity: .3 });
  m.heat = M(0xa8501e, { roughness: .55, metalness: .15, roughnessMap: rm, envMapIntensity: .35 });
  m.filter = M(0xbfae84, { roughness: .5, metalness: 0, roughnessMap: rm, envMapIntensity: .35 });
  m.disp = new THREE.MeshBasicMaterial({ color: col(0x3fbf98) });
  m.lamp = new THREE.MeshBasicMaterial({ color: 0xffffff });

  const pv = (c, e) => M(c, { emissive: e, roughness: .45, metalness: .1, envMapIntensity: .4 }); // solid PVC, never clipped
  m.cy = pv(0x1fb0c6, 0x021a20);
  m.or = pv(0xe96a1c, 0x2a1004);

  m.edge = new THREE.LineBasicMaterial({ color: 0x4d7a99, transparent: true, opacity: .5, clippingPlanes: [CUT] });

  // Cut-face cap: not clipped, drawn on the slicing plane so the ground always looks solid
  const ct = ctex('#5c5144', { n: 900, s: 3, rx: .33, ry: .33, layers: 1 });
  m.cap = new THREE.MeshStandardMaterial({ color: 0xffffff, side: THREE.DoubleSide, map: ct, bumpMap: LOW ? null : ct, bumpScale: .2, roughness: 1 });
  return m;
}
