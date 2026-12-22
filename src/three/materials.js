import * as THREE from 'three';
import { ctex, mosaicTexture, fallTexture, foamTexture } from './textures';

const col = (c) => new THREE.Color(c).convertSRGBToLinear();

/** All materials in one place. `CUT` is the moving slicing plane that clips ground, pool and room walls. */
export function createMaterials(CUT) {
  const M = (c, o = {}) => {
    o = Object.assign({ color: col(c), roughness: .6, metalness: 0, envMapIntensity: .6 }, o);
    if (o.emissive !== undefined) o.emissive = col(o.emissive);
    if (o.metalness < .35 && !o.transparent) {
      // Matte / plastic surfaces: per-pixel Blinn-Phong costs about half of PBR (no image-based-lighting lookups, no GGX)
      // and looks the same on these surfaces. PBR is kept for real metal and for water.
      const r = o.roughness, k = {}, g = Math.max(0, 1 - r) * .3;
      ['color', 'map', 'emissive', 'side', 'clippingPlanes', 'vertexColors', 'flatShading'].forEach((n) => { if (o[n] !== undefined) k[n] = o[n]; });
      k.shininess = Math.max(4, 2 / Math.pow(r, 4) - 2); k.specular = new THREE.Color(g, g, g);
      return new THREE.MeshPhongMaterial(k);
    }
    return new THREE.MeshStandardMaterial(o);
  };
  const mc = (c, o) => M(c, Object.assign({ clippingPlanes: [CUT], side: THREE.DoubleSide }, o)); // clipped by the slice
  const sc = (m, s) => (m.userData.s = s, m);                                                    // s = world-space UV scale
  const tx = (b, o) => ({ map: ctex(b, o) }); // relief is already in the colour texture; a separate bump map cost 3 extra texture taps per pixel
  const m = {};

  m.deck = sc(mc(0xffffff, { roughness: .7, ...tx('#6b7075', { grout: '#4a4f54', cells: 2, n: 500 }) }), 2.5);
  m.soil = sc(mc(0xffffff, { roughness: 1, ...tx('#554b3f', { layers: 1, n: 600, s: 3 }) }), 3);
  m.cope = sc(mc(0xffffff, { roughness: .55, ...tx('#a8a089', { grout: '#8d856f', cells: 1, n: 200 }) }), 1.2);
  m.grate = sc(mc(0xffffff, { roughness: .45, metalness: .7, envMapIntensity: .25, ...tx('#4a535b', { grout: '#2c3034', cells: 4, n: 100 }) }), .8);
  m.pool = mc(0xffffff, { map: mosaicTexture(), roughness: .3, envMapIntensity: .6 });
  m.wall = sc(mc(0xffffff, { roughness: .92, envMapIntensity: .25, ...tx('#454c55', { grout: '#2c3138', cells: 2, n: 500 }) }), 2.5);
  m.duct = sc(mc(0xb4bac2, { roughness: .92, side: THREE.BackSide, map: m.wall.map, emissive: 0x2c353f }), 2.5); // service ducts: inside faces only, seen through the cut
  m.water = mc(0x1b8fb0, { side: THREE.FrontSide, transparent: true, opacity: .78, flatShading: true, roughness: .08, metalness: 0, envMapIntensity: .9 });
  m.stream = new THREE.MeshBasicMaterial({ color: 0xe4f6ff, transparent: true, opacity: .92, side: THREE.DoubleSide, depthWrite: false, alphaMap: fallTexture() }); // alphaMap scrolled down the sheet by the engine
  m.foam = mc(0xffffff, { transparent: true, opacity: .55, roughness: 1, depthWrite: false, side: THREE.DoubleSide, alphaMap: foamTexture() });

  m.steel = M(0xb4bcc4, { metalness: .9, roughness: .42, envMapIntensity: .55 });
  m.steelC = mc(0xb4bcc4, { metalness: .9, roughness: .42, envMapIntensity: .55 });
  m.skim = m.steelC.clone(); // skimmer parts get their own copy so the skimmer stop can make only them glow
  m.motor = M(0x24506f, { metalness: .2, roughness: .5, envMapIntensity: .35 });
  m.dark = M(0x1f262d, { metalness: .3, roughness: .65, envMapIntensity: .3 });
  m.handle = M(0xb53026, { roughness: .55, envMapIntensity: .3 });
  m.heat = M(0xa8501e, { roughness: .55, metalness: .15, envMapIntensity: .35 });
  m.filter = M(0xbfae84, { roughness: .5, metalness: 0, envMapIntensity: .35 });
  m.disp = new THREE.MeshBasicMaterial({ color: col(0x3fbf98) });
  m.lamp = new THREE.MeshBasicMaterial({ color: 0xffffff, clippingPlanes: [CUT], side: THREE.DoubleSide }); // clipped together with the wall it sits on

  // Deck furniture and plants (clipped, so they are sliced together with the deck)
  m.cushion = mc(0xe8e2d4, { roughness: .9, envMapIntensity: .2 });
  m.frame = mc(0xd9dde1, { roughness: .5, metalness: .4 });
  m.pot = mc(0xb8643c, { roughness: .8 });
  m.wood = mc(0x6b4a2f, { roughness: .9 });
  m.soilp = mc(0x3a2c20, { roughness: 1 });
  m.leaf = mc(0xffffff, { roughness: .8, vertexColors: true, envMapIntensity: .35 });

  const pv = (c, e) => M(c, { emissive: e, roughness: .45, metalness: .1, envMapIntensity: .4 }); // solid PVC, never clipped
  m.cy = pv(0x1fb0c6, 0x021a20);
  m.or = pv(0xe96a1c, 0x2a1004);

  m.edge = new THREE.LineBasicMaterial({ color: 0x4d7a99, transparent: true, opacity: .5, clippingPlanes: [CUT] });

  // Cut-face caps: same textures as the outside faces of deck and ground, but never clipped.
  // They are drawn on the slicing plane (see CutCaps) so the cut looks like the outside of the block.
  const capMat = (src) => new THREE.MeshPhongMaterial({ color: src.color, map: src.map, specular: 0x000000, shininess: 4, side: THREE.DoubleSide });
  m.capDeck = capMat(m.deck);
  m.capSoil = capMat(m.soil);
  return m;
}
