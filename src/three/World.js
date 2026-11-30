// The 3D world Hu Tao tours you through: a Liyue night built from real depth
// layers. The camera flies forward along -Z as you scroll, so every layer
// (moon, ridges, gates, lanterns, petals) parallaxes at its own rate.
import * as THREE from 'three';
import { buildPetalTexture } from './textures.js';

/** Chapter palettes. The world cross-fades between these as you scroll. */
const PALETTES = [
  { skyTop: 0x1d0d16, horizon: 0x7a2338, fog: 0x6d2032, lantern: 0xff9a5a, accent: 0xe63946 },
  { skyTop: 0x1a0f1e, horizon: 0x6b2a4a, fog: 0x5e2540, lantern: 0xffb37a, accent: 0xd46a8a },
  { skyTop: 0x201018, horizon: 0x8a4a2a, fog: 0x74402a, lantern: 0xffc98a, accent: 0xd4af37 },
  { skyTop: 0x0d1220, horizon: 0x2b4a6b, fog: 0x2a4a68, lantern: 0x86c9ff, accent: 0x6fa8dc },
  { skyTop: 0x1b0a12, horizon: 0x8f2318, fog: 0x7a2418, lantern: 0xff7a4a, accent: 0xff5a3c },
  { skyTop: 0x241318, horizon: 0xc07a4a, fog: 0xa06a44, lantern: 0xffe0a8, accent: 0xffc06a },
];

export const WORLD_LENGTH = 96; // how far the camera travels over the whole story
export const CAMERA_START_Z = 8;

const lerp = THREE.MathUtils.lerp;
const _c1 = new THREE.Color();
const _c2 = new THREE.Color();
const _cOut = new THREE.Color();

/** Smooth 1D value noise, enough for mountain ridges. */
function noise1(x, seed = 0) {
  const i = Math.floor(x);
  const f = x - i;
  const h = (n) => {
    const v = Math.sin(n * 127.1 + seed * 311.7) * 43758.5453;
    return v - Math.floor(v);
  };
  const a = h(i);
  const b = h(i + 1);
  const u = f * f * (3 - 2 * f);
  return a + (b - a) * u;
}

/** Renders behind everything else, so the world never occludes Hu Tao. */
function depthMat(params) {
  const m = new THREE.MeshStandardMaterial(params);
  m.depthWrite = false;
  m.depthTest = true;
  return m;
}

function ridgeGeometry(width, height, segments, seed) {
  const shape = new THREE.Shape();
  shape.moveTo(-width / 2, 0);
  for (let i = 0; i <= segments; i++) {
    const x = -width / 2 + (i / segments) * width;
    const t = i / segments;
    // big rolling peaks + small jitter
    const base = noise1(t * 3.1, seed) * 0.65 + noise1(t * 7.3, seed + 5) * 0.35;
    const edge = Math.sin(Math.PI * t) ** 0.6; // taper down at the ends
    shape.lineTo(x, base * height * edge + height * 0.06);
  }
  shape.lineTo(width / 2, 0);
  shape.closePath();
  const geo = new THREE.ExtrudeGeometry(shape, { depth: 5, bevelEnabled: false, steps: 1 });
  geo.translate(0, 0, -2.5);
  return geo;
}

function glowTexture(inner = 'rgba(255,240,220,1)', mid = 'rgba(255,170,90,0.45)') {
  const size = 128;
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = size;
  const ctx = canvas.getContext('2d');
  const g = ctx.createRadialGradient(size / 2, size / 2, 1, size / 2, size / 2, size / 2);
  g.addColorStop(0, inner);
  g.addColorStop(0.35, mid);
  g.addColorStop(1, 'rgba(255,120,60,0)');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, size, size);
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function moonTexture() {
  const size = 256;
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = size;
  const ctx = canvas.getContext('2d');
  const g = ctx.createRadialGradient(size * 0.42, size * 0.4, 4, size / 2, size / 2, size * 0.42);
  g.addColorStop(0, 'rgba(255,251,235,1)');
  g.addColorStop(0.65, 'rgba(246,224,178,1)');
  g.addColorStop(0.92, 'rgba(246,224,178,0.55)');
  g.addColorStop(1, 'rgba(246,224,178,0)');
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.arc(size / 2, size / 2, size * 0.46, 0, Math.PI * 2);
  ctx.fill();
  // halo
  const halo = ctx.createRadialGradient(size / 2, size / 2, size * 0.3, size / 2, size / 2, size / 2);
  halo.addColorStop(0, 'rgba(255,230,190,0.22)');
  halo.addColorStop(1, 'rgba(255,230,190,0)');
  ctx.fillStyle = halo;
  ctx.fillRect(0, 0, size, size);
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function mistTexture() {
  const size = 256;
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = size;
  const ctx = canvas.getContext('2d');
  const g = ctx.createRadialGradient(size / 2, size / 2, 8, size / 2, size / 2, size / 2);
  g.addColorStop(0, 'rgba(255,255,255,0.5)');
  g.addColorStop(0.5, 'rgba(255,255,255,0.16)');
  g.addColorStop(1, 'rgba(255,255,255,0)');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, size, size);
  return new THREE.CanvasTexture(canvas);
}

export default class World {
  constructor(scene) {
    this.scene = scene;
    this.disposables = [];
    this.palette = { ...PALETTES[0] };
    this.time = 0;

    scene.fog = new THREE.Fog(PALETTES[0].fog, 55, 320);

    this.buildSky();
    this.buildMoon();
    this.buildRidges();
    this.buildGround();
    this.buildGates();
    this.buildLanterns();
    this.buildPetals();
    this.buildRooftops();
    this.buildSheen();
    this.buildMist();
  }

  track(obj) {
    this.disposables.push(obj);
    return obj;
  }

  /* ------------------------------------------------------------------ sky */

  buildSky() {
    const uniforms = {
      uTop: { value: new THREE.Color(PALETTES[0].skyTop) },
      uHorizon: { value: new THREE.Color(PALETTES[0].horizon) },
      uGlow: { value: new THREE.Color(PALETTES[0].accent) },
    };
    const material = new THREE.ShaderMaterial({
      uniforms,
      side: THREE.BackSide,
      depthWrite: false,
      fog: false,
      vertexShader: /* glsl */ `
        varying vec3 vPos;
        void main() {
          vPos = position;
          gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
        }
      `,
      fragmentShader: /* glsl */ `
        uniform vec3 uTop;
        uniform vec3 uHorizon;
        uniform vec3 uGlow;
        varying vec3 vPos;
        void main() {
          float h = normalize(vPos).y;              // -1 .. 1
          float t = smoothstep(-0.15, 0.55, h);
          vec3 col = mix(uHorizon, uTop, t);
          // warm bloom near the horizon where the lanterns are
          float glow = pow(max(0.0, 1.0 - abs(h + 0.02) * 2.6), 3.0);
          col += uGlow * glow * 0.28;
          gl_FragColor = vec4(col, 1.0);
        }
      `,
    });
    this.skyUniforms = uniforms;
    const sky = new THREE.Mesh(new THREE.SphereGeometry(420, 32, 16), material);
    // BackSide + no depth write means it can never occlude her, but it must
    // draw first so the ridges blend over it.
    sky.renderOrder = -20;
    this.scene.add(this.track(sky));
  }

  buildMoon() {
    const texture = moonTexture();
    const mat = new THREE.MeshBasicMaterial({
      map: texture,
      transparent: true,
      depthWrite: false,
      fog: false,
    });
    const moon = new THREE.Mesh(new THREE.PlaneGeometry(46, 46), mat);
    moon.renderOrder = -18;
    moon.position.set(-52, 44, -262);
    this.moon = this.scene.add(moon);
  }

  /* -------------------------------------------------------------- ridges */

  buildRidges() {
    this.ridges = [];
    // Depths are chosen so every layer stays in front of the camera for the
    // whole journey (camera travels z = +8 -> -88).
    const layers = [
      { z: -245, w: 660, h: 56, y: -6, color: 0x2c1830, seed: 3 },
      { z: -205, w: 560, h: 44, y: -5, color: 0x341a2c, seed: 9 },
      { z: -166, w: 460, h: 33, y: -4, color: 0x2a1524, seed: 17 },
      { z: -131, w: 360, h: 24, y: -3, color: 0x1e0f19, seed: 23 },
      { z: -100, w: 280, h: 16, y: -2, color: 0x160a12, seed: 31 },
      { z: -94, w: 220, h: 10, y: -1.4, color: 0x120811, seed: 41 },
    ];
    for (const layer of layers) {
      const geo = this.track(ridgeGeometry(layer.w, layer.h, 64, layer.seed));
      const mat = depthMat({
        color: layer.color,
        roughness: 1,
        metalness: 0,
        flatShading: true,
      });
      const mesh = new THREE.Mesh(geo, mat);
      mesh.renderOrder = -10;
      mesh.position.set(0, layer.y, layer.z);
      this.scene.add(mesh);
      this.ridges.push(mesh);

      // a second, offset slab makes each ridge read as a real form, not a decal
      const back = mesh.clone();
      back.material = mat;
      back.position.set(layer.w * 0.18, layer.y - 1, layer.z - 24);
      back.scale.setScalar(0.82);
      this.scene.add(back);
    }
  }

  buildGround() {
    const geo = this.track(new THREE.PlaneGeometry(700, 700));
    const mat = depthMat({ color: 0x120810, roughness: 1, metalness: 0 });
    const ground = new THREE.Mesh(geo, mat);
    ground.renderOrder = -12;
    ground.rotation.x = -Math.PI / 2;
    ground.position.set(0, -0.02, -80);
    this.scene.add(ground);
  }

  /* --------------------------------------------------------------- gates */

  /** Stone gates along the path: strong near-field depth markers. */
  buildGates() {
    this.gates = [];
    const stone = depthMat({ color: 0x2a1420, roughness: 0.85, metalness: 0.1 });
    const trim = depthMat({
      color: 0x3d1d2b,
      roughness: 0.7,
      metalness: 0.2,
      emissive: 0x1a0a10,
    });
    const spacing = WORLD_LENGTH / 6;

    for (let i = 0; i < 6; i++) {
      const group = new THREE.Group();
      const z = CAMERA_START_Z - 16 - i * spacing;

      const pillarGeo = this.track(new THREE.CylinderGeometry(0.16, 0.19, 4.6, 8));
      for (const side of [-1, 1]) {
        const pillar = new THREE.Mesh(pillarGeo, stone);
        pillar.position.set(side * 2.1, 2.3, 0);
        group.add(pillar);
      }
      const beamGeo = this.track(new THREE.BoxGeometry(5.0, 0.34, 0.42));
      const beam = new THREE.Mesh(beamGeo, trim);
      beam.position.set(0, 4.7, 0);
      group.add(beam);

      // a hanging lantern under the beam
      const lampGeo = this.track(new THREE.SphereGeometry(0.22, 12, 10));
      const lampMat = new THREE.MeshBasicMaterial({ color: 0xffb070 });
      const lamp = new THREE.Mesh(lampGeo, lampMat);
      lamp.position.set(0, 3.9, 0);
      group.add(lamp);
      group.userData.lamp = lamp;

      group.position.set(0, -0.4, z);
      group.renderOrder = -6;
      this.scene.add(group);
      this.gates.push(group);
    }
  }

  /* ------------------------------------------------------------ lanterns */

  buildLanterns() {
    this.lanterns = [];
    const glowTex = this.track(glowTexture());
    const coreGeo = this.track(new THREE.SphereGeometry(0.11, 10, 8));

    const count = 46;
    for (let i = 0; i < count; i++) {
      const group = new THREE.Group();
      const core = new THREE.Mesh(
        coreGeo,
        new THREE.MeshBasicMaterial({ color: 0xffd9a8 }),
      );
      group.add(core);

      const sprite = new THREE.Sprite(
        new THREE.SpriteMaterial({
          map: glowTex,
          color: 0xffa860,
          transparent: true,
          depthWrite: false,
          blending: THREE.AdditiveBlending,
          opacity: 0.9,
        }),
      );
      const scale = 1.5 + Math.random() * 2.2;
      sprite.scale.setScalar(scale);
      group.add(sprite);

      const z = CAMERA_START_Z + 12 - Math.random() * (WORLD_LENGTH + 50);
      const side = Math.random() < 0.5 ? -1 : 1;
      const x = side * (3.2 + Math.random() * 12);
      const y = 1.4 + Math.random() * 11;
      group.position.set(x, y, z);
      group.userData = {
        baseY: y,
        bobSpeed: 0.4 + Math.random() * 0.8,
        bobAmp: 0.25 + Math.random() * 0.5,
        phase: Math.random() * Math.PI * 2,
        drift: (Math.random() - 0.5) * 0.25,
        sprite,
        core,
      };
      group.renderOrder = -4;
      this.scene.add(group);
      this.lanterns.push(group);
    }
  }

  /* -------------------------------------------------------------- petals */

  buildPetals() {
    const count = window.innerWidth < 700 ? 260 : 520;
    const geo = new THREE.BufferGeometry();
    const positions = new Float32Array(count * 3);
    const colors = new Float32Array(count * 3);
    const data = [];

    const pink = new THREE.Color(0xf4a7b9);
    const cream = new THREE.Color(0xfdf3e6);

    for (let i = 0; i < count; i++) {
      const spread = 26;
      positions[i * 3] = (Math.random() - 0.5) * spread;
      positions[i * 3 + 1] = Math.random() * 12;
      positions[i * 3 + 2] = (Math.random() - 0.5) * 70;
      const color = Math.random() < 0.68 ? pink : cream;
      colors[i * 3] = color.r;
      colors[i * 3 + 1] = color.g;
      colors[i * 3 + 2] = color.b;
      data.push({
        fall: 0.25 + Math.random() * 0.75,
        swayPhase: Math.random() * Math.PI * 2,
        swaySpeed: 0.4 + Math.random() * 1.2,
        x0: positions[i * 3],
      });
    }

    geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    geo.setAttribute('color', new THREE.BufferAttribute(colors, 3));

    const material = new THREE.PointsMaterial({
      size: 0.17,
      map: this.track(buildPetalTexture()),
      vertexColors: true,
      transparent: true,
      opacity: 0.95,
      depthWrite: false,
      sizeAttenuation: true,
      alphaTest: 0.05,
    });

    this.petals = new THREE.Points(geo, material);
    this.petals.frustumCulled = false;
    this.petalData = data;
    this.petalSpan = 70;
    this.scene.add(this.petals);
  }

  /** Distant city rooftops: a broken skyline that parallaxes just ahead of the ridges. */
  buildRooftops() {
    this.rooftops = [];
    const group = new THREE.Group();
    group.renderOrder = -8;
    const mat = depthMat({ color: 0x2a1020, roughness: 1, metalness: 0 });
    const accentMat = depthMat({ color: 0x3a1828, roughness: 1, metalness: 0 });
    const count = 26;
    for (let i = 0; i < count; i++) {
      const w = 3 + Math.random() * 6;
      const h = 1.5 + Math.random() * 4.5;
      const geo = this.track(new THREE.BoxGeometry(w, h, 3 + Math.random() * 5));
      const house = new THREE.Mesh(geo, i % 3 === 0 ? accentMat : mat);
      // stack them in a loose crescent so the path runs through the middle
      const spread = 26 + Math.random() * 34;
      const x = (i % 2 === 0 ? 1 : -1) * (6 + Math.random() * spread);
      house.position.set(x, h / 2 - 1.2, -140 - Math.random() * 80);
      group.add(house);

      // tiny lit window
      if (Math.random() < 0.7) {
        const winGeo = this.track(new THREE.PlaneGeometry(0.5, 0.7));
        const win = new THREE.Mesh(winGeo, new THREE.MeshBasicMaterial({ color: 0xffc27a }));
        win.position.set(x, h * 0.55 - 0.9, house.position.z + 1.6);
        win.renderOrder = -7;
        group.add(win);
      }
    }
    this.scene.add(group);
    this.rooftops.push(group);
  }

  /** Soft water sheen on the ground plane, brightest under the moon. */
  buildSheen() {
    const tex = this.track(mistTexture());
    const mat = new THREE.MeshBasicMaterial({
      map: tex,
      transparent: true,
      opacity: 0.1,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      color: 0xffd9a0,
    });
    const plane = new THREE.Mesh(new THREE.PlaneGeometry(90, 220), mat);
    plane.rotation.x = -Math.PI / 2;
    plane.position.set(-18, 0.02, -90);
    plane.renderOrder = -11;
    this.scene.add(plane);
    this.sheen = plane;
  }

  buildMist() {
    const tex = this.track(mistTexture());
    this.mist = [];
    for (let i = 0; i < 5; i++) {
      const mat = new THREE.MeshBasicMaterial({
        map: tex,
        transparent: true,
        opacity: 0.16,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
      });
      const plane = new THREE.Mesh(new THREE.PlaneGeometry(46, 26), mat);
      plane.rotation.x = -Math.PI / 2;
      plane.position.set(0, 0.35 + i * 0.12, CAMERA_START_Z - 8 - i * 22);
      plane.userData.spin = (Math.random() - 0.5) * 0.02;
      plane.renderOrder = -2;
      this.scene.add(plane);
      this.mist.push(plane);
    }
  }

  /* --------------------------------------------------------------- frame */

  /** Blend palettes by continuous story progress and push them into materials. */
  updatePalette(progress) {
    const p = Math.max(0, Math.min(1, progress)) * (PALETTES.length - 1);
    const i = Math.min(PALETTES.length - 2, Math.floor(p));
    const f = p - i;
    const a = PALETTES[i];
    const b = PALETTES[i + 1];

    const mix = (key) => _cOut.copy(_c1.setHex(a[key])).lerp(_c2.setHex(b[key]), f).clone();

    const top = mix('skyTop');
    const horizon = mix('horizon');
    const fog = mix('fog');
    const accent = mix('accent');
    const lanternColor = mix('lantern');

    this.skyUniforms.uTop.value.copy(top);
    this.skyUniforms.uHorizon.value.copy(horizon);
    this.skyUniforms.uGlow.value.copy(accent);
    this.scene.fog.color.copy(fog);

    for (const lantern of this.lanterns) {
      lantern.userData.sprite.material.color.copy(lanternColor);
      lantern.userData.core.material.color
        .copy(lanternColor)
        .lerp(_c1.setHex(0xffffff), 0.45);
    }
  }

  update(dt, cameraZ) {
    this.time += dt;
    const t = this.time;

    // lanterns drift and bob
    for (const lantern of this.lanterns) {
      const d = lantern.userData;
      lantern.position.y = d.baseY + Math.sin(t * d.bobSpeed + d.phase) * d.bobAmp;
      lantern.position.x += Math.sin(t * 0.3 + d.phase) * d.drift * dt;
      const pulse = 1 + Math.sin(t * 1.6 + d.phase) * 0.09;
      d.sprite.scale.setScalar((1.5 + d.phase % 1) * 2 * pulse);
    }

    // gates: lantern glow pulses
    for (const gate of this.gates) {
      const lamp = gate.userData.lamp;
      if (lamp) lamp.scale.setScalar(1 + Math.sin(t * 2 + gate.position.z) * 0.08);
    }

    // petals fall, sway, and wrap around the camera
    const positions = this.petals.geometry.attributes.position;
    const arr = positions.array;
    const span = this.petalSpan;
    for (let i = 0; i < this.petalData.length; i++) {
      const d = this.petalData[i];
      let y = arr[i * 3 + 1] - d.fall * dt;
      if (y < -0.2) y = 12;
      arr[i * 3 + 1] = y;
      arr[i * 3] = d.x0 + Math.sin(t * d.swaySpeed + d.swayPhase) * 1.1;
      // keep the field around the camera
      let z = arr[i * 3 + 2];
      if (z > cameraZ + 6) z -= span;
      if (z < cameraZ - span + 6) z += span;
      arr[i * 3 + 2] = z;
    }
    positions.needsUpdate = true;

    // mist slowly rotates
    for (const plane of this.mist) {
      plane.rotation.z += plane.userData.spin * dt;
    }

    // the moon drifts very slightly for life
    this.moon.position.y = 42 + Math.sin(t * 0.12) * 0.6;

    // water sheen breathes with the lantern light
    if (this.sheen) {
      this.sheen.material.opacity = 0.08 + Math.sin(t * 0.6) * 0.025;
    }
  }

  dispose() {
    for (const item of this.disposables) {
      item.geometry?.dispose?.();
      if (item.material) {
        if (Array.isArray(item.material)) item.material.forEach((m) => m.dispose());
        else item.material.dispose();
      }
      if (item.isTexture) item.dispose();
    }
  }
}
