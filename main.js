// Hu Tao — A Butterfly's Tour
// A scroll-driven lore site where Hu Tao's VRM model poses and reacts chapter by chapter.
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { VRMLoaderPlugin, VRMUtils } from '@pixiv/three-vrm';

/* ============================================================
   Lore data
   ============================================================ */

const CHAPTERS = [
  { title: 'Prologue', line: 'Oh~! A visitor! Perfect timing — let me give you the grand tour of Wangsheng!' },
  { title: 'The 77th Director', line: "That's right, I'm the 77th Director! Young? Maybe. But nobody knows farewells like me~" },
  { title: 'Wangsheng Funeral Parlor', line: "Don't look so nervous! Our funerals are warm, bright, and full of life. Promise!" },
  { title: "The Butterfly's Burden", line: "Shh... see that butterfly? It carries a soul's last wish. I make sure it reaches home." },
  { title: 'Guide to the Afterlife', line: "Guide to Afterlife — my specialty! Follow my flame, and don't get lost, okay?" },
  { title: 'Epilogue', line: "Well~ that's our tour! Remember: live brightly today. And if you're bored... come find me!" },
];

const POKE_QUIPS = [
  'Hehe~ that tickles! Careful, Director at work!',
  'Ooh, a poke! You get a free tour upgrade!',
  "Boo Tao says hi! ...He's the ghost. He's right there.",
  'Hey hey! Save the poking for the butterflies~',
  "Zhongli would charge mora for that. I'm free!",
  'Woohoo! Best visitor ever!',
];

/* Poses, all values verified against this model's rest skeleton by forward
   kinematics. Model bone space: front = -Z, her left = -X, up = +Y, and the
   rest pose is a T-pose, so arms need large Z rotations to come down.
   Each entry is [x, y, z] radians, applied as restQuat * offsetQuat.          */
const POSES = [
  { // 0 · Prologue — big wave hello
    rootTurn: 0.12, lift: 0,
    bones: {
      head: [0.02, 0.16, 0.1], neck: [0, 0.06, 0.02], chest: [0.02, 0.05, 0.02], spine: [0.01, 0, 0.01],
      rightUpperArm: [0, 0.2, 1.0], rightLowerArm: [0.1, 0, 0.2], rightHand: [0, 0, 0.25],
      leftUpperArm: [0, -0.5, 1.4], leftLowerArm: [0.4, 0, -0.6],
      leftUpperLeg: [0.02, 0, -0.06], rightUpperLeg: [-0.05, 0, 0.06], leftLowerLeg: [0.04, 0, 0],
    },
    expr: { happy: 0.9, relaxed: 0.25 },
  },
  { // 1 · The 77th Director — hands on hips, chin up
    rootTurn: -0.08, lift: 0,
    bones: {
      head: [0.1, -0.13, 0.07], neck: [0.02, -0.05, 0.02], chest: [0.02, 0, -0.05], spine: [0, 0, 0.03],
      rightUpperArm: [0, 0.1, -1.6], rightLowerArm: [0, 0, 1.2], rightHand: [0, 0, -0.2],
      leftUpperArm: [0, -0.1, 1.55], leftLowerArm: [0, 0, -1.2], leftHand: [0, 0, 0.2],
      leftUpperLeg: [0, 0.04, -0.07], rightUpperLeg: [0, -0.04, 0.11], rightLowerLeg: [0.08, 0, 0],
      leftFoot: [0, 0.1, 0],
    },
    expr: { happy: 0.45, hmpf: 0.55 },
  },
  { // 2 · Wangsheng — open palms, welcoming the parlor
    rootTurn: 0.05, lift: 0,
    bones: {
      head: [0.02, 0.08, 0.04], chest: [0.02, 0.08, 0], spine: [0, 0.04, 0],
      rightUpperArm: [0, 0.5, -0.05], rightLowerArm: [0, 0, -0.4], rightHand: [0, 0, -0.3],
      leftUpperArm: [0, -0.5, 0.05], leftLowerArm: [0, 0, 0.4], leftHand: [0, 0, 0.3],
      leftUpperLeg: [0.02, 0, -0.07], rightUpperLeg: [0.02, 0, 0.07],
    },
    expr: { happy: 0.75, relaxed: 0.3 },
  },
  { // 3 · The Butterfly's Burden — soft bow, hands to heart
    rootTurn: 0.1, lift: -0.03,
    bones: {
      head: [-0.16, 0.04, 0.05], neck: [-0.1, 0, 0], chest: [-0.3, 0, 0], spine: [-0.2, 0, 0],
      rightUpperArm: [0, 0.8, -1.6], rightLowerArm: [-0.4, 0, 1.6], rightHand: [-0.2, 0, 0.2],
      leftUpperArm: [0, -0.8, 1.55], leftLowerArm: [-0.4, 0, -1.4], leftHand: [-0.2, 0, -0.2],
      leftUpperLeg: [0, 0, -0.04], rightUpperLeg: [0, 0, 0.04],
    },
    expr: { relaxed: 0.45, sad: 0.3 },
  },
  { // 4 · Guide to the Afterlife — pointing the way, other arm out
    rootTurn: -0.18, lift: 0,
    bones: {
      head: [0.02, 0.22, 0.04], neck: [0, 0.08, 0], chest: [0.02, 0.12, 0], spine: [0, 0.06, 0],
      rightUpperArm: [0, 0.7, -1.1], rightLowerArm: [-0.6, 0, 1.2], rightHand: [0, 0, 0.2],
      leftUpperArm: [0, 0.4, 1.15], leftLowerArm: [-0.8, 0, -1.0],
      leftUpperLeg: [-0.2, 0, -0.06], leftLowerLeg: [0.25, 0, 0], rightUpperLeg: [0.06, 0, 0.06],
    },
    expr: { happy: 0.5, surprised: 0.3 },
  },
  { // 5 · Epilogue — playful dance, one arm up, one leg lifted
    rootTurn: 0.2, lift: 0,
    bones: {
      head: [0.05, -0.16, -0.1], neck: [0, -0.06, 0], chest: [0.02, -0.1, -0.05], spine: [0, -0.04, -0.03],
      leftUpperArm: [0, 0.4, -0.1], leftLowerArm: [0.2, 0, -1.0], leftHand: [0, 0, -0.3],
      rightUpperArm: [0, -0.8, 1.6], rightLowerArm: [1.4, 0, -1.6],
      leftUpperLeg: [-0.55, 0, 0.07], leftLowerLeg: [0.55, 0, 0], leftFoot: [0.25, 0, 0],
      rightUpperLeg: [0.02, 0, 0.04], rightLowerLeg: [0.02, 0, 0],
    },
    expr: { happy: 1.0, relaxed: 0.4 },
  },
];

/* Verified against this VRM's blendShapeMaster: three-vrm renames VRM0 presets
   (joy -> happy, sorrow -> sad, fun -> relaxed) and keeps custom groups with
   their original spelling, so "Surprised" is capitalised. */
const EXPR_ALIASES = {
  happy: ['happy', 'joy'],
  sad: ['sad', 'sorrow'],
  relaxed: ['relaxed', 'fun'],
  surprised: ['surprised', 'Surprised'],
  angry: ['angry'],
  hmpf: ['hmpf'],
  chill: ['chill'],
};

/* ============================================================
   DOM
   ============================================================ */
const $ = (s) => document.querySelector(s);
const loaderEl = $('#loader');
const canvasEl = $('#vrm-canvas');
const fallbackEl = $('#vrm-fallback');
const bubbleEl = $('#bubble');
const bubbleText = $('#bubble-text');
const progressEl = $('#progress');
const labelEl = $('#chapter-label');
const hintEl = $('#scroll-hint');
const dotsEl = $('#dots');
const chapterEls = [...document.querySelectorAll('.chapter')];
const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

let currentChapter = -1;
let targetPose = 0;
const mouse = { x: 0, y: 0, sx: 0, sy: 0 };
let scrollVel = 0;
let lastScrollY = window.scrollY;
let hopStart = -10;
let joyBurst = 0;

function setBubble(text) {
  if (!text) return;
  bubbleText.textContent = text;
  bubbleEl.classList.remove('pop');
  // restart the pop animation
  void bubbleEl.offsetWidth;
  bubbleEl.classList.add('pop');
}

/* Chapter navigation dots */
chapterEls.forEach((el, i) => {
  const btn = document.createElement('button');
  btn.type = 'button';
  btn.title = CHAPTERS[i]?.title || `Chapter ${i}`;
  btn.setAttribute('aria-label', btn.title);
  btn.addEventListener('click', () => el.scrollIntoView({ behavior: reduceMotion ? 'auto' : 'smooth' }));
  dotsEl.appendChild(btn);
});
const dotBtns = [...dotsEl.children];

function goChapter(i) {
  if (i === currentChapter) return;
  currentChapter = i;
  targetPose = Math.min(i, POSES.length - 1);
  labelEl.textContent = CHAPTERS[i]?.title || '';
  dotBtns.forEach((d, j) => d.classList.toggle('active', j === i));
  setBubble(CHAPTERS[i]?.line || '');
  hintEl.classList.toggle('gone', i > 0);
  joyBurst = Math.max(joyBurst, 0.55); // little bounce of delight per chapter
  hopStart = clock.elapsedTime;
}

/* Reveal cards + switch pose */
const io = new IntersectionObserver((entries) => {
  for (const e of entries) {
    if (!e.isIntersecting) continue;
    e.target.classList.add('visible');
    const idx = Number(e.target.dataset.chapter);
    if (!Number.isNaN(idx)) goChapter(idx);
  }
}, { rootMargin: '-35% 0px -35% 0px', threshold: 0 });

/* Poke Hu Tao */
function poke() {
  hopStart = clock.elapsedTime;
  joyBurst = 1;
  setBubble(POKE_QUIPS[Math.floor(Math.random() * POKE_QUIPS.length)]);
}
$('#poke-btn').addEventListener('click', (e) => { e.stopPropagation(); poke(); });
$('#replay').addEventListener('click', () => window.scrollTo({ top: 0, behavior: reduceMotion ? 'auto' : 'smooth' }));

// Poke by clicking her (right side of the stage), but never when a UI element is the target
window.addEventListener('pointerdown', (e) => {
  if (e.target.closest('button, a, .card, #topbar, #dots')) return;
  if (e.clientX > window.innerWidth * 0.5) poke();
});

window.addEventListener('pointermove', (e) => {
  mouse.x = (e.clientX / window.innerWidth) * 2 - 1;
  mouse.y = (e.clientY / window.innerHeight) * 2 - 1;
}, { passive: true });

/* ============================================================
   Renderer / scene
   ============================================================ */
const renderer = new THREE.WebGLRenderer({ canvas: canvasEl, alpha: true, antialias: true });
renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
renderer.setSize(window.innerWidth, window.innerHeight);
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.0;
renderer.outputColorSpace = THREE.SRGBColorSpace;

const scene = new THREE.Scene();
const camera = new THREE.PerspectiveCamera(30, 1, 0.1, 60);

const pmrem = new THREE.PMREMGenerator(renderer);
scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;

scene.add(new THREE.HemisphereLight(0xffe3cf, 0x2b1018, 0.85));
const keyLight = new THREE.DirectionalLight(0xfff0da, 1.5);
keyLight.position.set(2.2, 3.2, 3);
scene.add(keyLight);
const rimLight = new THREE.DirectionalLight(0xe63946, 1.3);
rimLight.position.set(-2.4, 2.2, -2.2);
scene.add(rimLight);
const fillLight = new THREE.DirectionalLight(0x9ec1ff, 0.35);
fillLight.position.set(-2.2, 1.2, 2.4);
scene.add(fillLight);

/* Ground shadow (a soft ellipse under her feet) */
const shadowCanvas = document.createElement('canvas');
shadowCanvas.width = shadowCanvas.height = 128;
const sctx = shadowCanvas.getContext('2d');
const grad = sctx.createRadialGradient(64, 64, 4, 64, 64, 62);
grad.addColorStop(0, 'rgba(0,0,0,0.55)');
grad.addColorStop(0.55, 'rgba(0,0,0,0.22)');
grad.addColorStop(1, 'rgba(0,0,0,0)');
sctx.fillStyle = grad;
sctx.fillRect(0, 0, 128, 128);
const shadowTex = new THREE.CanvasTexture(shadowCanvas);
const shadowMesh = new THREE.Mesh(
  new THREE.PlaneGeometry(1.5, 1.5),
  new THREE.MeshBasicMaterial({ map: shadowTex, transparent: true, depthWrite: false })
);
shadowMesh.rotation.x = -Math.PI / 2;
shadowMesh.position.y = 0.005;
scene.add(shadowMesh);

/* Frame her from her real height so she never floats or clips.
   Screen-space targets: desktop = right side, head near the top;
   mobile = centred, head around the middle so cards own the top of the screen. */
const layout = { x: 0, y: 0, scale: 1, camY: 0.95, camZ: 3.9 };
const MODEL_HEIGHT = 1.62; // metres, from the hips-at-origin skeleton + hair

function layoutModel() {
  const w = window.innerWidth;
  const h = window.innerHeight;
  const mobile = w <= 900;
  camera.aspect = w / h;

  // Narrow desktops need a slightly smaller figure so she clears the text card
  const narrow = !mobile && w < 1180;
  const camZ = mobile ? 5.0 : 3.9;
  const camY = mobile ? 0.5 : 0.95;
  const scale = mobile ? 0.62 : narrow ? 0.84 : 1;
  const headFracY = mobile ? 0.68 : 0.17;                 // her head, as a fraction of the viewport
  const bodyFracX = mobile ? 0.5 : narrow ? 0.76 : 0.71;  // her body, horizontally

  camera.position.set(0, camY, camZ);
  camera.lookAt(0, camY, 0);
  camera.updateProjectionMatrix();

  const halfH = camZ * Math.tan(THREE.MathUtils.degToRad(camera.fov / 2));
  const halfW = halfH * camera.aspect;
  const headWorldY = camY + (0.5 - headFracY) * 2 * halfH;
  const bodyWorldX = (bodyFracX - 0.5) * 2 * halfW;

  Object.assign(layout, {
    x: bodyWorldX,
    y: headWorldY - MODEL_HEIGHT * scale,
    scale,
    camY,
    camZ,
  });

  if (modelRoot) {
    modelRoot.position.x = layout.x;
    modelRoot.scale.setScalar(layout.scale);
  }
  shadowMesh.position.x = layout.x;
  shadowMesh.scale.setScalar(layout.scale * 0.9);
}

const clock = new THREE.Clock();

let vrm = null;
let modelRoot = null;
const boneNodes = {};
const restQuats = {};

layoutModel();

/* ============================================================
   Load the VRM
   ============================================================ */
const vrmLoader = new GLTFLoader();
vrmLoader.register((parser) => new VRMLoaderPlugin(parser));

vrmLoader.load(
  '5106481623181177642.vrm',
  (gltf) => {
    vrm = gltf.userData.vrm;
    if (!vrm) { showFallback(); return; }
    VRMUtils.rotateVRM0(vrm); // VRM0 models face -Z; turn her toward the camera
    modelRoot = vrm.scene;
    scene.add(modelRoot);

    vrm.scene.traverse((o) => {
      if (o.isMesh && o.material) {
        const mats = Array.isArray(o.material) ? o.material : [o.material];
        for (const m of mats) {
          m.frustumCulled = false; // skinned bounds can be wrong after posing
          if (m.isMToonMaterial) { m.outlineWidthMode = 'none'; }
        }
      }
    });

    const wanted = new Set(Object.values(POSES).flatMap((p) => Object.keys(p.bones)));
    ['hips', 'head', 'neck', 'chest', 'spine', 'leftEye', 'rightEye'].forEach((n) => wanted.add(n));
    for (const name of wanted) {
      const node = vrm.humanoid.getBoneNode(name);
      if (node) {
        boneNodes[name] = node;
        restQuats[name] = node.quaternion.clone();
      }
    }

    layoutModel();
    loaderEl.classList.add('done');
    if (currentChapter < 0) goChapter(0); // never yank them back if they already scrolled
    dotBtns.forEach((d) => d.setAttribute('tabindex', '0'));
  },
  (xhr) => {
    if (!xhr.total) return;
    const pct = Math.min(100, Math.round((xhr.loaded / xhr.total) * 100));
    const fill = document.querySelector('.loader-bar-fill');
    if (fill) { fill.style.animation = 'none'; fill.style.width = `${Math.max(4, pct)}%`; }
    const sub = document.querySelector('.loader-sub');
    if (sub) sub.textContent = pct < 100 ? `Summoning the 77th Director… ${pct}%` : 'Almost there…';
  },
  (err) => { console.error('VRM load failed:', err); showFallback(); }
);

function showFallback() {
  fallbackEl.hidden = false;
  canvasEl.style.display = 'none';
  loaderEl.classList.add('done');
  if (currentChapter < 0) goChapter(0);
}

// Never trap the visitor on the loading screen
setTimeout(() => loaderEl.classList.add('done'), 15000);

/* ============================================================
   Posing
   ============================================================ */
const _euler = new THREE.Euler();
const _offsetQ = new THREE.Quaternion();
const _targetQ = new THREE.Quaternion();
const exprCurrent = { happy: 0, sad: 0, relaxed: 0, surprised: 0, angry: 0, hmpf: 0, chill: 0 };
let blinkTimer = 1.5;
let blinkPhase = 0;

function applyPose(dt, t) {
  if (!vrm || !modelRoot) return;
  const pose = POSES[targetPose] || POSES[0];
  const damp = THREE.MathUtils.damp;

  // --- Body root: breathing, sway, scroll lean, poke hop ---
  const hopAge = t - hopStart;
  const hop = hopAge >= 0 && hopAge < 0.55 ? Math.sin((hopAge / 0.55) * Math.PI) * 0.16 : 0;
  const breathe = Math.sin(t * 1.7) * 0.012;
  const sway = Math.sin(t * 0.8) * 0.015;

  modelRoot.position.y = damp(modelRoot.position.y, layout.y + (pose.lift || 0) + breathe + hop, 9, dt);
  modelRoot.position.x = damp(modelRoot.position.x, layout.x + sway, 4, dt);

  const lean = reduceMotion ? 0 : THREE.MathUtils.clamp(scrollVel * 0.0016, -0.16, 0.16);
  const targetRotY = Math.PI + (pose.rootTurn || 0) + (reduceMotion ? 0 : mouse.sx * 0.1);
  modelRoot.rotation.y = damp(modelRoot.rotation.y, targetRotY, 6, dt);
  modelRoot.rotation.z = damp(modelRoot.rotation.z, lean * 0.6, 5, dt);
  modelRoot.rotation.x = damp(modelRoot.rotation.x, -lean * 0.4, 5, dt);

  // --- Bones ---
  const headFollow = reduceMotion ? { x: 0, y: 0 } : { x: -mouse.sy * 0.14, y: mouse.sx * 0.24 };
  for (const [name, node] of Object.entries(boneNodes)) {
    const rest = restQuats[name];
    if (!rest) continue;

    let off = pose.bones[name] || [0, 0, 0];
    if (name === 'head') {
      off = [off[0] + headFollow.x, off[1] + headFollow.y, off[2]];
    } else if (name === 'neck') {
      off = [off[0] + headFollow.x * 0.35, off[1] + headFollow.y * 0.3, off[2]];
    } else if (name === 'leftEye' || name === 'rightEye') {
      off = [-mouse.sy * 0.1, mouse.sx * 0.16, 0];
    }
    if (name === 'spine') off = [off[0] + Math.sin(t * 1.7) * 0.015, off[1], off[2]];
    if (name === 'chest') off = [off[0] + Math.sin(t * 1.7 + 0.5) * 0.012, off[1], off[2]];

    _euler.set(off[0], off[1], off[2]);
    _offsetQ.setFromEuler(_euler);
    _targetQ.copy(rest).multiply(_offsetQ);
    node.quaternion.slerp(_targetQ, 1 - Math.exp(-11 * dt));
  }

  // --- Eyes / expressions ---
  joyBurst = Math.max(0, joyBurst - dt * 0.9);
  const wanted = { ...pose.expr };
  wanted.happy = Math.min(1, (wanted.happy || 0) + joyBurst * 0.5);
  const manager = vrm.expressionManager;
  for (const key of Object.keys(exprCurrent)) {
    exprCurrent[key] = damp(exprCurrent[key], wanted[key] || 0, 6, dt);
    if (exprCurrent[key] < 0.002) continue;
    for (const alias of EXPR_ALIASES[key]) {
      if (manager.getExpression(alias)) { manager.setValue(alias, exprCurrent[key]); break; }
    }
  }

  // --- Blink ---
  blinkTimer -= dt;
  if (blinkTimer <= 0) { blinkPhase = 0.0001; blinkTimer = 2.2 + Math.random() * 3.4; }
  if (blinkPhase > 0) {
    blinkPhase += dt / 0.14;
    const amount = blinkPhase >= 1 ? 0 : Math.sin(Math.PI * blinkPhase);
    manager.setValue('blink', amount);
    if (blinkPhase >= 1) blinkPhase = 0;
  }

  // --- Subtle mouth movement while "talking"? Keep her calm; only expressions.
}

/* ============================================================
   Loop
   ============================================================ */
function animate() {
  requestAnimationFrame(animate);
  const dt = Math.min(clock.getDelta(), 0.05);
  const t = clock.elapsedTime;
  mouse.sx += (mouse.x - mouse.sx) * Math.min(1, dt * 4);
  mouse.sy += (mouse.y - mouse.sy) * Math.min(1, dt * 4);

  if (vrm) {
    applyPose(dt, t);
    vrm.update(dt);
    // keep the soft shadow centred under her
    shadowMesh.position.x = modelRoot.position.x;
  }
  renderer.render(scene, camera);
  positionBubble();
}

/* Speech bubble floats just above her head, wherever her head is on screen */
const _headWorld = new THREE.Vector3();
let bubbleAnchorX = 50;
let bubbleAnchorY = 0.42;
function positionBubble() {
  const head = boneNodes.head;
  if (vrm && head) {
    head.getWorldPosition(_headWorld);
    _headWorld.y += 0.32;
    _headWorld.project(camera);
    const sx = (_headWorld.x * 0.5 + 0.5) * window.innerWidth;
    const sy = (-_headWorld.y * 0.5 + 0.5) * window.innerHeight;
    bubbleAnchorX = THREE.MathUtils.clamp((sx / window.innerWidth) * 100, 18, 82);
    bubbleAnchorY = THREE.MathUtils.clamp(sy / window.innerHeight, 0.12, 0.66);
  } else {
    // Loading / fallback: park the bubble in a sensible spot
    bubbleAnchorX = window.innerWidth > 900 ? 72 : 50;
    bubbleAnchorY = window.innerWidth > 900 ? 0.2 : 0.3;
  }
  bubbleEl.style.left = `${bubbleAnchorX}%`;
  bubbleEl.style.top = `${bubbleAnchorY * 100}%`;
  bubbleEl.style.transform = `translate(-50%, -100%)`;
  if (bubbleEl.classList.contains('pop')) {
    bubbleEl.style.transform = 'translate(-50%, -100%) scale(1.05) rotate(-1deg)';
  }
}
animate();

/* ============================================================
   Scroll: progress, chapter, parallax
   ============================================================ */
const parallaxEls = [...document.querySelectorAll('[data-parallax]')];

function onScroll() {
  const y = window.scrollY;
  scrollVel = y - lastScrollY;
  lastScrollY = y;

  const max = document.documentElement.scrollHeight - window.innerHeight;
  progressEl.style.width = `${max > 0 ? (y / max) * 100 : 0}%`;

  const vh = window.innerHeight;
  for (const el of parallaxEls) {
    if (reduceMotion) continue;
    const speed = Number(el.dataset.parallax) || 0.2;
    const r = el.getBoundingClientRect();
    const center = r.top + r.height / 2 - vh / 2;
    const off = -center * speed;
    el.style.transform = el.classList.contains('watermark')
      ? `translateY(calc(-50% + ${off.toFixed(1)}px))`
      : `translateY(${off.toFixed(1)}px)`;
  }
}
window.addEventListener('scroll', onScroll, { passive: true });
window.addEventListener('resize', () => {
  renderer.setSize(window.innerWidth, window.innerHeight);
  layoutModel();
  sizePetals();
  onScroll();
});

/* Start observing chapters only after the pose system exists */
chapterEls.forEach((el) => io.observe(el));
onScroll();

// Scroll velocity decays so she settles back upright
setInterval(() => { scrollVel *= 0.86; }, 60);

/* ============================================================
   Plum petals
   ============================================================ */
const petalsCanvas = $('#petals');
const pctx = petalsCanvas.getContext('2d');
const petals = [];

function sizePetals() {
  const dpr = Math.min(window.devicePixelRatio || 1, 1.5);
  petalsCanvas.width = Math.floor(window.innerWidth * dpr);
  petalsCanvas.height = Math.floor(window.innerHeight * dpr);
  petalsCanvas.style.width = `${window.innerWidth}px`;
  petalsCanvas.style.height = `${window.innerHeight}px`;
  pctx.setTransform(dpr, 0, 0, dpr, 0, 0);
}
sizePetals();

function makePetal(anywhere) {
  return {
    x: Math.random() * window.innerWidth,
    y: anywhere ? Math.random() * window.innerHeight : -30,
    s: 3.5 + Math.random() * 6,
    vy: 0.25 + Math.random() * 0.7,
    sway: Math.random() * Math.PI * 2,
    swaySpeed: 0.4 + Math.random() * 0.9,
    rot: Math.random() * Math.PI * 2,
    vr: (Math.random() - 0.5) * 0.02,
    depth: 0.35 + Math.random() * 0.65,
    pink: Math.random() < 0.65,
  };
}
const PETAL_COUNT = window.innerWidth < 700 ? 26 : 52;
for (let i = 0; i < PETAL_COUNT; i++) petals.push(makePetal(true));

function drawPetal(p) {
  pctx.save();
  pctx.translate(p.x, p.y);
  pctx.rotate(p.rot);
  pctx.globalAlpha = 0.3 + p.depth * 0.45;
  pctx.fillStyle = p.pink ? '#f4a7b9' : '#fdf3e3';
  for (let i = 0; i < 5; i++) {
    const a = (i / 5) * Math.PI * 2;
    pctx.beginPath();
    pctx.ellipse(Math.cos(a) * p.s * 0.5, Math.sin(a) * p.s * 0.5, p.s * 0.5, p.s * 0.32, a, 0, Math.PI * 2);
    pctx.fill();
  }
  pctx.fillStyle = '#e8c97a';
  pctx.beginPath();
  pctx.arc(0, 0, p.s * 0.2, 0, Math.PI * 2);
  pctx.fill();
  pctx.restore();
}

let petalWind = 0;
let lastPetalT = performance.now();
function petalLoop(now) {
  requestAnimationFrame(petalLoop);
  const dt = Math.min((now - lastPetalT) / 1000, 0.05) || 0.016;
  lastPetalT = now;
  pctx.clearRect(0, 0, window.innerWidth, window.innerHeight);
  petalWind = THREE.MathUtils.damp(petalWind, THREE.MathUtils.clamp(scrollVel * 0.12, -5, 5), 3, dt);

  for (const p of petals) {
    p.sway += 0.02 * p.swaySpeed;
    p.x += Math.sin(p.sway) * 0.5 + petalWind * p.depth;
    p.y += p.vy * p.depth * (reduceMotion ? 0.4 : 1) * 60 * dt;
    p.rot += p.vr;
    if (p.y > window.innerHeight + 30) Object.assign(p, makePetal(false));
    if (p.x < -40) p.x = window.innerWidth + 30;
    if (p.x > window.innerWidth + 40) p.x = -30;
    drawPetal(p);
  }
}
requestAnimationFrame(petalLoop);
