import * as THREE from 'three';

/* ---- Water surface + waterfall: ONE height function drives both, so they can never drift apart ----
   FX,FZ = where the waterfall lands. `wave` = the ambient ripple, `splash` = straight wavefronts spreading from the landing line
   (same angular speed SPW as the foam pulse and the streak scroll speed FALLV, so the whole waterfall breathes together). */
export const FX = -1.8, FZ = -1.0, SPA = .035, SPW = 7, FALLV = 2.2, WATER_Y = -.25;

/* cascade geometry: arch = arc of radius ARCH_R from 180 deg (leg, on the deck) to ARCH_A1 (lip, just past the top); water leaves the lip and lands at z=FZ */
const ARCH_R = .42, ARCH_A1 = 70 * Math.PI / 180, ARCH_Y = .05, ARCH_ZC = -1.88;
const FALL_W = .7, FALL_SEG = 10, FALL_COLS = 6, FOAM_NX = 12, FOAM_NZ = 2;
const LIP_Y = ARCH_Y + ARCH_R * Math.sin(ARCH_A1), LIP_Z = ARCH_ZC + ARCH_R * Math.cos(ARCH_A1);

export const wave = (x, z, t) => Math.sin(x * 1.6 + t * 1.4) * .05 + Math.cos(z * 2.2 + t * 1.1) * .04;
export const splash = (x, z, t) => {
  const hw = FALL_W / 2 * 1.1, dx = Math.abs(x - FX), dz = Math.abs(z - FZ);
  const m = dx <= hw ? 1 : Math.exp(-(dx - hw) * 10); // full strength across the sheet's width, dies quickly outside it -> square-edged ripples
  return dz > 1.8 ? 0 : Math.sin(dz * 9 - t * SPW) * SPA * Math.exp(-dz * 2.4) * m;
};
export const surf = (x, z, t) => wave(x, z, t) + splash(x, z, t);

/**
 * Cascade spout like the reference models: a wide stainless band rises from a base plate, bends over and ends in a lip;
 * a wide sheet of water leaves the lip horizontally and falls in a parabola onto the pool, with a rectangular foam patch
 * where it lands. One extruded mesh + one 77-vertex ribbon + two small foam grids = very light.
 * Returns { update(t) }, called every rendered frame by the engine.
 */
export function buildWaterfall({ scene, kit, mats, RM }) {
  const { st, box } = kit;

  // stainless arch + base plate
  const R = ARCH_R, th = .03, sh = new THREE.Shape();
  sh.absarc(0, 0, R + th, Math.PI, ARCH_A1, true); sh.absarc(0, 0, R - th, ARCH_A1, Math.PI, false); sh.closePath();
  const ag = new THREE.ExtrudeGeometry(sh, { depth: FALL_W, bevelEnabled: false, curveSegments: 18 });
  ag.rotateY(-Math.PI / 2); ag.translate(FX + FALL_W / 2, ARCH_Y, ARCH_ZC); // 2D x -> world z, 2D y -> world y, extrusion -> world x
  const arch = st(ag, mats.steel, 0, 0, 0); arch.castShadow = true; arch.userData.keep = true; // non-indexed geometry: keep it out of mergeStatic
  box(FALL_W + .2, .05, .34, mats.steel, FX, .025, ARCH_ZC - R).castShadow = true;

  // water sheet: ribbon along a parabola; several columns so the bottom edge can follow the wave profile across the width
  const C = FALL_COLS, gr = new THREE.BufferGeometry(), n = (FALL_SEG + 1) * (C + 1), uv = new Float32Array(n * 2), ix = [];
  for (let j = 0; j <= FALL_SEG; j++) for (let c = 0; c <= C; c++) { const k = (j * (C + 1) + c) * 2; uv[k] = c / C; uv[k + 1] = 1 - j / FALL_SEG; }
  for (let j = 0; j < FALL_SEG; j++) for (let c = 0; c < C; c++) { const a = j * (C + 1) + c, b = a + 1, d = a + C + 1, e = d + 1; ix.push(a, b, d, b, e, d); }
  const pos = new THREE.BufferAttribute(new Float32Array(n * 3), 3);
  gr.setAttribute('position', pos); gr.setAttribute('uv', new THREE.BufferAttribute(uv, 2)); gr.setIndex(ix);
  const sheet = new THREE.Mesh(gr, mats.stream);
  sheet.frustumCulled = false; sheet.userData.keep = true; sheet.renderOrder = 3; scene.add(sheet);

  // foam: two rectangles (core + faint halo) whose vertices ride the surface
  const foam = [];
  [[FALL_W * 1.1 + .1, .3], [FALL_W * 1.1 + .3, .56]].forEach((wd) => {
    const g = new THREE.PlaneGeometry(1, 1, FOAM_NX, FOAM_NZ), p = g.attributes.position, nr = g.attributes.normal, base = new Float32Array(p.count * 2);
    for (let q = 0; q < p.count; q++) { base[q * 2] = p.getX(q); base[q * 2 + 1] = p.getY(q); nr.setXYZ(q, 0, 1, 0); }
    const f = new THREE.Mesh(g, mats.foam);
    f.frustumCulled = false; f.renderOrder = 3; f.userData = { keep: true, base, w: wd[0], d: wd[1] };
    foam.push(f); scene.add(f);
  });

  /* each column ends on the surface height at ITS OWN x, so the bottom edge rises and falls with the waves; it widens a little as it falls */
  function updateFall(t) {
    const a = pos.array, hw1 = FALL_W / 2 * 1.1;
    for (let c = 0; c <= C; c++) {
      const f = c / C * 2 - 1, yL = WATER_Y + (RM ? 0 : surf(FX + f * hw1, FZ, t)) + .01, dy = LIP_Y - yL;
      for (let j = 0; j <= FALL_SEG; j++) {
        const s = j / FALL_SEG, k = (j * (C + 1) + c) * 3;
        a[k] = FX + f * FALL_W / 2 * (1 + .1 * s); a[k + 1] = LIP_Y - dy * s * s; a[k + 2] = LIP_Z + (FZ - LIP_Z) * s;
      }
    }
    pos.needsUpdate = true;
  }
  /* every foam vertex sits on the water surface at its own (x,z); the patch breathes slightly with the splash phase */
  function updateFoam(t) {
    foam.forEach((o, i) => {
      const p = RM ? 0 : Math.sin(t * SPW - i * 1.2), k = 1 + .08 * p, u = o.userData, ps = o.geometry.attributes.position, a = ps.array, b = u.base;
      for (let q = 0; q < b.length / 2; q++) {
        const x = FX + b[q * 2] * u.w * k, z = FZ + b[q * 2 + 1] * u.d * k;
        a[q * 3] = x; a[q * 3 + 1] = WATER_Y + (RM ? 0 : surf(x, z, t)) + .006 + i * .002; a[q * 3 + 2] = z;
      }
      ps.needsUpdate = true;
    });
  }
  function update(t) {
    updateFall(t); updateFoam(t);
    const so = mats.stream.alphaMap; if (so && !RM) so.offset.y = t * FALLV; // lace pattern runs down the sheet
  }
  update(0);
  return { update };
}
