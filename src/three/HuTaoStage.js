// Three.js stage that loads Hu Tao's VRM and animates her.
// Framework-agnostic: React only calls setChapter(), poke(), look(), etc.
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { VRMLoaderPlugin, VRMUtils } from '@pixiv/three-vrm';
import { CHAPTERS, POKE_LINES, EXPRESSION_ALIASES, curlHand } from '../poses.js';
import { buildPetalTexture, buildShadowTexture } from './textures.js';

const MODEL_URL = '/5106481623181177642.vrm';
const MODEL_HEIGHT = 1.62; // metres, measured from the skeleton

export default class HuTaoStage {
  constructor(host, { onLoad, onProgress, onPokeLine } = {}) {
    this.host = host;
    this.canvas = document.createElement('canvas');
    this.canvas.className = 'vrm-canvas';
    this.canvas.setAttribute('aria-hidden', 'true');
    this.host.appendChild(this.canvas);
    this.onLoad = onLoad || (() => {});
    this.onProgress = onProgress || (() => {});
    this.onPokeLine = onPokeLine || (() => {});

    this.clock = new THREE.Clock();
    this.chapter = 0;
    this.targetPose = 0;
    this.mouse = { x: 0, y: 0, sx: 0, sy: 0 };
    this.scrollVelocity = 0;
    this.hopAt = -10;
    this.joy = 0;
    this.blinkTimer = 2;
    this.blinkPhase = 0;
    this.ready = false;
    this.disposed = false;
    this.petalLaugh = 0;

    this.bones = {};
    this.rest = {};
    this.expressions = { happy: 0, sad: 0, relaxed: 0, surprised: 0, angry: 0, hmpf: 0, chill: 0 };
    this.layout = { x: 0, y: 0, scale: 1 };
    this.reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    this.initRenderer();
    this.initScene();
    this.initPetals();
    this.load();
    this.tick = this.tick.bind(this);
    this.raf = requestAnimationFrame(this.tick);
  }

  /* ---------------------------------------------------------------- setup */

  initRenderer() {
    this.renderer = new THREE.WebGLRenderer({
      canvas: this.canvas,
      alpha: true,
      antialias: true,
      powerPreference: 'high-performance',
    });
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    this.renderer.setSize(window.innerWidth, window.innerHeight, false);
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.05;
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
  }

  initScene() {
    const { renderer } = this;
    this.scene = new THREE.Scene();
    this.camera = new THREE.PerspectiveCamera(30, 1, 0.1, 60);

    const pmrem = new THREE.PMREMGenerator(renderer);
    const room = new RoomEnvironment();
    this.scene.environment = pmrem.fromScene(room, 0.04).texture;
    pmrem.dispose();

    this.scene.add(new THREE.HemisphereLight(0xffe6d5, 0x2b1018, 0.9));

    const key = new THREE.DirectionalLight(0xfff2de, 1.55);
    key.position.set(2.2, 3.2, 3);
    this.scene.add(key);

    const rim = new THREE.DirectionalLight(0xe63946, 1.35);
    rim.position.set(-2.4, 2.2, -2.2);
    this.scene.add(rim);

    const fill = new THREE.DirectionalLight(0x9ec1ff, 0.4);
    fill.position.set(-2.2, 1.2, 2.4);
    this.scene.add(fill);

    this.shadow = new THREE.Mesh(
      new THREE.PlaneGeometry(1.6, 1.6),
      new THREE.MeshBasicMaterial({
        map: buildShadowTexture(),
        transparent: true,
        depthWrite: false,
      }),
    );
    this.shadow.rotation.x = -Math.PI / 2;
    this.shadow.position.y = 0.004;
    this.scene.add(this.shadow);

    this.layoutModel();
  }

  /** Frame her from her real height so she is never clipped or floating. */
  layoutModel() {
    const w = window.innerWidth;
    const h = window.innerHeight;
    const mobile = w <= 900;
    const narrow = !mobile && w < 1180;
    this.camera.aspect = w / h;

    const camZ = mobile ? 4.8 : 3.9;
    const camY = mobile ? 0.5 : 0.95;
    // 0.64 on mobile leaves room for her hat and her feet under the card
    const scale = mobile ? 0.64 : narrow ? 0.84 : 1;
    const headFraction = mobile ? 0.53 : 0.17;
    const bodyFraction = mobile ? 0.5 : narrow ? 0.76 : 0.71;

    this.camera.position.set(0, camY, camZ);
    this.camera.lookAt(0, camY, 0);
    this.camera.updateProjectionMatrix();

    const halfH = camZ * Math.tan(THREE.MathUtils.degToRad(this.camera.fov / 2));
    const halfW = halfH * this.camera.aspect;
    const headWorldY = camY + (0.5 - headFraction) * 2 * halfH;
    const bodyWorldX = (bodyFraction - 0.5) * 2 * halfW;

    this.layout = { x: bodyWorldX, y: headWorldY - MODEL_HEIGHT * scale, scale };

    if (this.model) {
      this.model.position.x = this.layout.x;
      this.model.scale.setScalar(this.layout.scale);
    }
    this.shadow.position.x = this.layout.x;
    this.shadow.position.y = this.layout.y + 0.004;
    this.shadow.scale.setScalar(this.layout.scale * 0.92);
  }

  /* ----------------------------------------------------------------- load */

  load() {
    const loader = new GLTFLoader();
    loader.register((parser) => new VRMLoaderPlugin(parser));

    loader.load(
      MODEL_URL,
      (gltf) => {
        if (this.disposed) return;
        const vrm = gltf.userData.vrm;
        if (!vrm) {
          this.onLoad({ ok: false });
          return;
        }
        this.vrm = vrm;
        VRMUtils.rotateVRM0(vrm);
        this.model = vrm.scene;
        this.scene.add(this.model);

        // Her materials are unlit MToon; make them respond to the mood lighting
        // and stop the outline pass from looking crusty at this size.
        vrm.scene.traverse((obj) => {
          if (!obj.isMesh) return;
          obj.frustumCulled = false;
          const mats = Array.isArray(obj.material) ? obj.material : [obj.material];
          for (const mat of mats) {
            if (!mat) continue;
            mat.frustumCulled = false;
            if (mat.isMToonMaterial) {
              mat.outlineWidthMode = 'none';
            }
          }
        });

        // Cache every bone we might touch (body + fingers)
        const wanted = new Set();
        for (const chapter of CHAPTERS) Object.keys(chapter.pose).forEach((k) => wanted.add(k));
        ['hips', 'head', 'neck', 'chest', 'spine', 'leftEye', 'rightEye'].forEach((k) => wanted.add(k));
        const fingerNames = [];
        for (const side of ['left', 'right']) {
          for (const f of ['Thumb', 'Index', 'Middle', 'Ring', 'Little']) {
            for (const s of ['Proximal', 'Intermediate', 'Distal']) fingerNames.push(`${side}${f}${s}`);
          }
        }
        fingerNames.forEach((n) => wanted.add(n));

        for (const name of wanted) {
          const node = vrm.humanoid.getBoneNode(name);
          if (node) {
            this.bones[name] = node;
            this.rest[name] = node.quaternion.clone();
          }
        }

        this.hipsRestY = this.bones.hips ? this.bones.hips.position.y : 0;
        this.layoutModel();
        this.ready = true;
        this.onLoad({ ok: true });
        this.setChapter(0, { instant: true });
      },
      (evt) => {
        if (!evt.total) return;
        this.onProgress(Math.min(100, Math.round((evt.loaded / evt.total) * 100)));
      },
      (err) => {
        console.error('VRM load failed', err);
        this.onLoad({ ok: false, error: err });
      },
    );
  }

  /* --------------------------------------------------------------- public */

  setChapter(index, { instant = false } = {}) {
    this.chapter = index;
    this.targetPose = Math.min(index, CHAPTERS.length - 1);
    this.joy = Math.max(this.joy, 0.6);
    if (!instant) this.hopAt = this.clock.elapsedTime;
    if (instant && this.ready) this.applyPose(0.016, this.clock.elapsedTime, true);
  }

  poke() {
    this.hopAt = this.clock.elapsedTime;
    this.joy = 1;
    this.petalLaugh = 1;
    const line = POKE_LINES[Math.floor(Math.random() * POKE_LINES.length)];
    this.onPokeLine(line);
  }

  look(x, y) {
    this.mouse.x = x;
    this.mouse.y = y;
  }

  setScrollDelta(delta) {
    this.scrollVelocity += delta;
  }

  resize() {
    this.renderer.setSize(window.innerWidth, window.innerHeight, false);
    this.layoutModel();
  }

  /** Screen-space position of her head, so the HTML bubble can follow it. */
  headScreenPosition() {
    if (!this.ready || !this.bones.head) return null;
    const pos = new THREE.Vector3();
    this.bones.head.getWorldPosition(pos);
    pos.y += 0.34;
    pos.project(this.camera);
    return {
      x: (pos.x * 0.5 + 0.5) * window.innerWidth,
      y: (-pos.y * 0.5 + 0.5) * window.innerHeight,
    };
  }

  dispose() {
    this.disposed = true;
    cancelAnimationFrame(this.raf);
    if (this.petals) cancelAnimationFrame(this.petals.raf);
    if (this.vrm) VRMUtils.deepDispose(this.vrm.scene);
    this.renderer.dispose();
    this.renderer.forceContextLoss?.();
    if (this.petalCanvas) this.petalCanvas.remove();
    if (this.canvas) this.canvas.remove();
  }

  /* -------------------------------------------------------------- posing */

  poseFor(index) {
    return CHAPTERS[Math.min(index, CHAPTERS.length - 1)].pose;
  }

  applyPose(dt, t, instant = false) {
    const { vrm } = this;
    if (!vrm || !this.model) return;
    const pose = this.poseFor(this.targetPose);
    const damp = THREE.MathUtils.damp;
    const ease = instant ? 1 : 1 - Math.exp(-11 * dt);

    // --- body root ---
    const hopAge = t - this.hopAt;
    const hop = hopAge >= 0 && hopAge < 0.55 ? Math.sin((hopAge / 0.55) * Math.PI) * 0.17 : 0;
    const breathe = Math.sin(t * 1.7) * 0.012;
    const sway = Math.sin(t * 0.8) * 0.014;
    const lean = this.reduceMotion
      ? 0
      : THREE.MathUtils.clamp(this.scrollVelocity * 0.0016, -0.16, 0.16);

    this.model.position.y = damp(
      this.model.position.y,
      this.layout.y + (pose.lift || 0) + breathe + hop,
      9,
      dt,
    );
    this.model.position.x = damp(this.model.position.x, this.layout.x + sway, 4, dt);
    this.model.rotation.y = damp(
      this.model.rotation.y,
      Math.PI + (pose.rootTurn || 0) + (this.reduceMotion ? 0 : this.mouse.sx * 0.1),
      6,
      dt,
    );
    this.model.rotation.z = damp(this.model.rotation.z, lean * 0.6, 5, dt);
    this.model.rotation.x = damp(this.model.rotation.x, -lean * 0.4, 5, dt);

    // --- torso + head, with a cute signature move layered on ---
    const headLook = this.reduceMotion
      ? { x: 0, y: 0 }
      : { x: -this.mouse.sy * 0.13, y: this.mouse.sx * 0.22 };

    for (const [name, node] of Object.entries(this.bones)) {
      const rest = this.rest[name];
      if (!rest) continue;
      if (name.endsWith('Eye')) continue; // handled by lookAt / expressions

      let offset = this.boneTarget(pose, name);
      if (offset) {
        if (name === 'head') {
          offset = [offset[0] + headLook.x, offset[1] + headLook.y, offset[2]];
        }
        if (name === 'neck') {
          offset = [offset[0] + headLook.x * 0.35, offset[1] + headLook.y * 0.3, offset[2]];
        }
        if (name === 'spine') offset = [offset[0] + Math.sin(t * 1.7) * 0.014, offset[1], offset[2]];
        if (name === 'chest') offset = [offset[0] + Math.sin(t * 1.7 + 0.5) * 0.011, offset[1], offset[2]];
      }
      const target = this.tmpEuler.set(...(offset || [0, 0, 0]));
      this.tmpQuat.setFromEuler(target);
      this.tmpQuat2.copy(rest).multiply(this.tmpQuat);
      node.quaternion.slerp(this.tmpQuat2, ease);
    }

    // --- expressions ---
    this.joy = Math.max(0, this.joy - dt * 0.7);
    const wanted = { ...pose.expr };
    wanted.happy = Math.min(1, (wanted.happy || 0) + this.joy * 0.55);
    if (this.petalLaugh > 0) wanted.surprised = Math.min(1, (wanted.surprised || 0) + this.petalLaugh * 0.4);
    const manager = vrm.expressionManager;
    if (manager) {
      for (const key of Object.keys(this.expressions)) {
        const goal = wanted[key] || 0;
        this.expressions[key] = damp(this.expressions[key], goal, 6, dt);
        if (this.expressions[key] < 0.003) continue;
        for (const alias of EXPRESSION_ALIASES[key] || [key]) {
          if (manager.getExpression(alias)) {
            manager.setValue(alias, this.expressions[key]);
            break;
          }
        }
      }
      // blink
      this.blinkTimer -= dt;
      if (this.blinkTimer <= 0) {
        this.blinkPhase = 0.0001;
        this.blinkTimer = 2.2 + Math.random() * 3.6;
      }
      if (this.blinkPhase > 0) {
        this.blinkPhase += dt / 0.14;
        const amount = this.blinkPhase >= 1 ? 0 : Math.sin(Math.PI * this.blinkPhase);
        manager.setValue('blink', amount);
        if (this.blinkPhase >= 1) this.blinkPhase = 0;
      }
    }
  }

  /** Resolve a bone's target offset from the pose description. */
  boneTarget(pose, name) {
    if (name in pose) return pose[name];
    if (name === 'head') return pose.head || [0, 0, 0];
    if (name === 'neck') return pose.neck || [0, 0, 0];
    if (name === 'chest') return pose.torso?.chest || [0, 0, 0];
    if (name === 'spine') return pose.torso?.spine || [0, 0, 0];
    if (name === 'hips') return [0, 0, 0];

    if (/^(left|right)(Upper|Lower)Leg$/.test(name) || /^(left|right)Foot$/.test(name)) {
      const side = name.startsWith('left') ? 'left' : 'right';
      if (name.endsWith('Foot')) return pose.foot?.[side] ? [pose.foot[side], 0, 0] : [0, 0, 0];
      if (name.endsWith('LowerLeg')) {
        const knee = pose.knee?.[side];
        return knee ? [knee, 0, 0] : [0, 0, 0];
      }
      const leg = pose.legs?.[side];
      return leg ? [leg[0], leg[1], leg[2]] : [0, 0, 0];
    }

    if (/UpperArm$|LowerArm$|Hand$/.test(name)) return pose[name] || [0, 0, 0];

    if (/Thumb|Index|Middle|Ring|Little/.test(name)) {
      return pose[name] || [0, 0, 0];
    }
    return [0, 0, 0];
  }

  /** Signature cute moves that animate on top of a chapter's base pose. */
  cuteOffsets(t, pose) {
    if (this.reduceMotion) return null;
    const wiggle = Math.sin(t * 7.5) * 0.13;
    const bob = Math.sin(t * 1.4) * 0.05;

    if (pose.cute === 'wave') {
      // she keeps waving her raised hand at you
      return { waveHand: wiggle };
    }
    if (pose.cute === 'peace' || pose.cute === 'doublePeace') {
      // tiny head tilt + a little hand bounce near her face
      this.poseJitter = { headTilt: Math.sin(t * 1.1) * 0.05, handBob: Math.sin(t * 2.2) * 0.06 };
      return this.poseJitter;
    }
    if (pose.cute === 'heart') {
      return { headTilt: Math.sin(t * 0.9) * 0.04 };
    }
    if (pose.cute === 'bounce') {
      return { bob };
    }
    return null;
  }

  /* ---------------------------------------------------------------- loop */

  tick() {
    if (this.disposed) return;
    this.raf = requestAnimationFrame(this.tick);
    const dt = Math.min(this.clock.getDelta(), 0.05);
    const t = this.clock.elapsedTime;

    const ease = Math.min(1, dt * 4);
    this.mouse.sx += (this.mouse.x - this.mouse.sx) * ease;
    this.mouse.sy += (this.mouse.y - this.mouse.sy) * ease;
    this.scrollVelocity *= 0.9;
    this.petalLaugh = Math.max(0, this.petalLaugh - dt * 0.8);

    if (this.vrm) {
      this.applyPose(dt, t);
      // cute animation layer (hand wave etc.) applied after the base pose
      const pose = this.poseFor(this.targetPose);
      const extra = this.cuteOffsets(t, pose);
      if (extra && pose.cute === 'wave' && this.bones.rightLowerArm) {
        this.tmpEuler.set(1.59, 0.15, 0.15 + extra.waveHand);
        this.tmpQuat.setFromEuler(this.tmpEuler);
        this.tmpQuat2.copy(this.rest.rightLowerArm).multiply(this.tmpQuat);
        this.bones.rightLowerArm.quaternion.slerp(this.tmpQuat2, 0.35);
      }
      if (extra?.headTilt && this.bones.head) {
        this.bones.head.rotateZ(extra.headTilt * 0.35);
      }
      this.vrm.update(dt);
      this.shadow.position.x = this.model.position.x;
    }

    this.renderer.render(this.scene, this.camera);
  }

  /* -------------------------------------------------------------- petals */

  initPetals() {
    this.petalCanvas = document.createElement('canvas');
    this.petalCanvas.className = 'petals';
    document.body.appendChild(this.petalCanvas);
    this.pctx = this.petalCanvas.getContext('2d');
    this.petalSprite = buildPetalTexture();
    this.petals = [];
    this.sizePetals();
    const count = window.innerWidth < 700 ? 26 : 52;
    for (let i = 0; i < count; i++) this.petals.push(this.makePetal(true));
    let last = performance.now();
    const loop = (now) => {
      if (this.disposed) return;
      this.petals.raf = requestAnimationFrame(loop);
      const dt = Math.min((now - last) / 1000, 0.05) || 0.016;
      last = now;
      this.drawPetals(dt);
    };
    this.petals.raf = requestAnimationFrame(loop);
  }

  sizePetals() {
    const dpr = Math.min(window.devicePixelRatio || 1, 1.5);
    this.petalCanvas.width = Math.floor(window.innerWidth * dpr);
    this.petalCanvas.height = Math.floor(window.innerHeight * dpr);
    this.petalCanvas.style.width = `${window.innerWidth}px`;
    this.petalCanvas.style.height = `${window.innerHeight}px`;
    this.pctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }

  makePetal(anywhere) {
    return {
      x: Math.random() * window.innerWidth,
      y: anywhere ? Math.random() * window.innerHeight : -30,
      size: 4 + Math.random() * 7,
      speed: 0.25 + Math.random() * 0.65,
      sway: Math.random() * Math.PI * 2,
      swaySpeed: 0.4 + Math.random() * 0.9,
      rot: Math.random() * Math.PI * 2,
      spin: (Math.random() - 0.5) * 0.02,
      depth: 0.35 + Math.random() * 0.65,
      pink: Math.random() < 0.66,
    };
  }

  drawPetals(dt) {
    const { pctx } = this;
    const w = window.innerWidth;
    const h = window.innerHeight;
    pctx.clearRect(0, 0, w, h);
    const wind = this.scrollVelocity * 0.12;
    for (const p of this.petals) {
      p.sway += 0.02 * p.swaySpeed;
      p.x += Math.sin(p.sway) * 0.5 + wind * p.depth;
      p.y += p.speed * p.depth * (this.reduceMotion ? 0.4 : 1) * 60 * dt;
      p.rot += p.spin;
      if (p.y > h + 30) Object.assign(p, this.makePetal(false));
      if (p.x < -40) p.x = w + 30;
      if (p.x > w + 40) p.x = -30;

      pctx.save();
      pctx.translate(p.x, p.y);
      pctx.rotate(p.rot);
      pctx.globalAlpha = 0.3 + p.depth * 0.45;
      pctx.drawImage(
        this.petalSprite,
        (-p.size * 1.5) / 2,
        (-p.size * 1.5) / 2,
        p.size * 1.5,
        p.size * 1.5,
      );
      pctx.restore();
    }
  }

  /* --------------------------------------------------------------- utils */

  get tmpEuler() {
    return (this._euler ||= new THREE.Euler());
  }
  get tmpQuat() {
    return (this._quat ||= new THREE.Quaternion());
  }
  get tmpQuat2() {
    return (this._quat2 ||= new THREE.Quaternion());
  }
}

export { buildPetalTexture };
