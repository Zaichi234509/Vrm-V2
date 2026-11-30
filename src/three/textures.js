import * as THREE from 'three';

/** A soft five-petal plum blossom, drawn once and reused as a sprite. */
export function buildPetalTexture() {
  const size = 64;
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = size;
  const ctx = canvas.getContext('2d');
  const c = size / 2;

  ctx.translate(c, c);
  const petalGrad = ctx.createRadialGradient(0, 0, 2, 0, 0, c);
  petalGrad.addColorStop(0, '#ffe9f0');
  petalGrad.addColorStop(0.6, '#f9c2d2');
  petalGrad.addColorStop(1, '#f2a7bd');
  ctx.fillStyle = petalGrad;

  for (let i = 0; i < 5; i++) {
    const angle = (i / 5) * Math.PI * 2;
    ctx.save();
    ctx.rotate(angle);
    ctx.beginPath();
    ctx.ellipse(0, -c * 0.42, c * 0.34, c * 0.42, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  // little golden centre
  ctx.beginPath();
  ctx.fillStyle = '#f3d38a';
  ctx.arc(0, 0, c * 0.2, 0, Math.PI * 2);
  ctx.fill();

  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  return texture;
}

/** Soft radial blob used as her contact shadow. */
export function buildShadowTexture() {
  const size = 128;
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = size;
  const ctx = canvas.getContext('2d');
  const grad = ctx.createRadialGradient(size / 2, size / 2, 4, size / 2, size / 2, size / 2);
  grad.addColorStop(0, 'rgba(0,0,0,0.6)');
  grad.addColorStop(0.5, 'rgba(0,0,0,0.24)');
  grad.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, size, size);
  return new THREE.CanvasTexture(canvas);
}
