# Hu Tao — Between the Lanterns

An unofficial, scroll-led 3D character story built with React, TypeScript, Vite, Three.js / React Three Fiber, `@pixiv/three-vrm`, Drei, and GSAP ScrollTrigger.

## Run it

```sh
npm install
npm run dev
```

`npm run build` runs TypeScript and the production Vite build; `npm run preview` serves that build.

## Repository asset inspection

The app loads the two models already present in the repository; they are not copied, repackaged, or replaced:

- `5106481623181177642.vrm` — 17.5 MB binary glTF 2.0, VRM 0 extension (`UniGLTF-1.28`), title `Hu Tao`, credited in the embedded metadata to miHoYo. The file has 1,015 glTF nodes, two meshes, two skins, 54 humanoid mappings, no baked animation clips, and VRM expression groups for blink, joy, sorrow, fun, gaze directions, and several custom faces. The runtime loads it through `VRMLoaderPlugin` and addresses the normalized humanoid skeleton.
- `staff_of_homa_-_genshin_impact.glb` — 7.9 MB binary glTF 2.0, seven meshes, unskinned, no animation clips. Its vertex bounds show the pole's long axis runs along local X, so the runtime rotates only the attached clone into a vertical grip. Its embedded source metadata credits Radhlya and declares CC BY 4.0. At runtime it is cloned and attached to Hu Tao's raw `rightHand` bone (so it follows the rendered skeleton); only the clone's grip transform is calibrated. Procedural pose offsets are applied through normalized humanoid bones.

Both files are served directly from their existing repository paths. The app does not rewrite either source asset. The VRM metadata requests creator credit and says modification is disallowed; the source attribution is retained here and in the in-app credits. Please review the embedded license and usage terms before redistribution or deployment.

## Experience notes

The eight full-screen story chapters share a persistent 3D stage. GSAP ScrollTrigger updates one normalized scroll state; the camera, character pose/expression state, lantern atmosphere, butterflies, ghost companion, embers, and scene palette read that state in the render loop. Wangsheng-inspired woodwork, Liyue skyline shapes, Wuwang-like trees, lanterns, fog, a spectral companion, and particle systems are generated from Three.js geometry—there are no additional environment models.

The VRM has no animation clips. Breathing/sway, blinks, expression changes, head tilts, a looping greeting/farewell wave, and scroll-timed point, two-hand peace-sign, laugh, and battle pose accents are procedural and blended against the model's normalized resting transforms. These are rig-based approximations, not motion-captured choreography; exact finger silhouettes, detailed cheek framing, a true walk/spin, or physically simulated hair movement are not guaranteed. The GLB staff has no rig/animation and follows the right hand as a rigid prop.

A reduced-motion preference quiets idle motion and camera travel. A browser without usable WebGL falls back to the complete readable story and credits. Ambient audio is an opt-in, synthesized low-level tone (no autoplay or external audio asset).
