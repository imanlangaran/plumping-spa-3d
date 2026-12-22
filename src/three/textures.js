import * as THREE from 'three';
import { LOW } from './tier';

const finish = (c, repeat = [1, 1]) => {
  const t = new THREE.CanvasTexture(c);
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.repeat.set(...repeat);
  t.encoding = THREE.sRGBEncoding;
  return t;
};

/** Procedural surface texture (stone, soil, tiles): noise + optional layers + grout lines. */
export function ctex(base, o = {}) {
  const S = 256, c = document.createElement('canvas');
  c.width = c.height = S;
  const x = c.getContext('2d');
  x.scale(S / 256, S / 256);
  x.fillStyle = base; x.fillRect(0, 0, 256, 256);
  for (let i = 0; i < (o.n || 1500); i++) {
    x.fillStyle = Math.random() < .5 ? 'rgba(255,255,255,.025)' : 'rgba(0,0,0,.035)';
    x.fillRect(Math.random() * 256, Math.random() * 256, 1 + Math.random() * (o.s || 2), 1 + Math.random() * (o.s || 2));
  }
  if (o.vein) {
    x.strokeStyle = o.vein; x.lineWidth = 1.2;
    for (let i = 0; i < 7; i++) {
      x.beginPath();
      let px = Math.random() * 256, py = Math.random() * 256;
      x.moveTo(px, py);
      for (let k = 0; k < 5; k++) { px += Math.random() * 60 - 30; py += Math.random() * 60 - 30; x.lineTo(px, py); }
      x.stroke();
    }
  }
  if (o.layers) { x.fillStyle = 'rgba(0,0,0,.14)'; for (let i = 0; i < 8; i++) x.fillRect(0, i * 32 + Math.random() * 10, 256, 2 + Math.random() * 3); }
  if (o.grout) {
    x.strokeStyle = o.grout; x.lineWidth = 2;
    const n = o.cells || 2, g = 256 / n;
    for (let i = 0; i <= n; i++) { x.beginPath(); x.moveTo(i * g, 0); x.lineTo(i * g, 256); x.moveTo(0, i * g); x.lineTo(256, i * g); x.stroke(); }
  }
  const t = finish(c, [o.rx || 1, o.ry || 1]);
  t.anisotropy = LOW ? 2 : 4;
  return t;
}

export function mosaicTexture() {
  const S = 128, c = document.createElement('canvas');
  c.width = c.height = S;
  const x = c.getContext('2d');
  x.scale(S / 128, S / 128);
  x.fillStyle = '#6f8ea0'; x.fillRect(0, 0, 128, 128);
  for (let i = 0; i < 16; i++) for (let j = 0; j < 16; j++) {
    x.fillStyle = `hsl(${195 + Math.random() * 20},${60 + Math.random() * 25}%,${30 + Math.random() * 18}%)`;
    x.fillRect(i * 8, j * 8, 7, 7);
  }
  return finish(c, [3, 1]);
}

/** Falling-water alpha map: mostly solid water with small lacy holes stretched along the flow. Scrolled down the sheet by the engine. */
export function fallTexture() {
  const c = document.createElement('canvas'); c.width = 64; c.height = 128;
  const x = c.getContext('2d');
  x.fillStyle = '#d8d8d8'; x.fillRect(0, 0, 64, 128);
  for (let i = 0; i < 90; i++) {
    const g = 60 + Math.random() * 60 | 0, px = Math.random() * 64, py = Math.random() * 128;
    x.fillStyle = `rgb(${g},${g},${g})`; x.beginPath();
    x.ellipse(px, py, .8 + Math.random() * 1.8, 1.5 + Math.random() * 5, 0, 0, 6.2832); x.fill();
  }
  const t = new THREE.CanvasTexture(c);
  t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(2, 1.5);
  return t;
}

/** Foam alpha map: a square with feathered edges and speckle (the splash where the water lands is a rectangle). */
export function foamTexture() {
  const S = 64, c = document.createElement('canvas'); c.width = c.height = S;
  const x = c.getContext('2d'), im = x.createImageData(S, S);
  for (let j = 0; j < S; j++) for (let i = 0; i < S; i++) {
    const u = i / (S - 1), v = j / (S - 1), e = Math.min(1, Math.min(u, 1 - u, v, 1 - v) * 7);
    const g = (e * (.7 + .3 * Math.random())) * 255 | 0, k = (j * S + i) * 4;
    im.data[k] = im.data[k + 1] = im.data[k + 2] = g; im.data[k + 3] = 255;
  }
  x.putImageData(im, 0, 0);
  return new THREE.CanvasTexture(c);
}

/** Tiny gradient strip scrolled along a pipe to show the flow direction */
export function flowTexture(a, b) {
  const c = document.createElement('canvas'); c.width = 8; c.height = 64;
  const x = c.getContext('2d'), g = x.createLinearGradient(0, 0, 0, 64);
  g.addColorStop(0, a); g.addColorStop(.5, b); g.addColorStop(1, a);
  x.fillStyle = g; x.fillRect(0, 0, 8, 64);
  return finish(c);
}
