# Hu Tao — A Butterfly's Tour 胡桃

A **fully 3D** scroll-driven lore site: React + Vite in front, a real Three.js world
behind. As you scroll, the camera flies down a lantern-lit Liyue path while Hu Tao's
VRM model walks beside you, striking a new cute pose and talking in a speech bubble
pinned above her head.

The parallax is **true depth parallax**, not a stack of images: the camera physically
travels 96 units through the scene, so the moon, six mountain ridges, stone gates,
lanterns, rooftops, mist and falling petals each move at their own rate.

## Run it

```bash
npm install
npm run dev      # http://localhost:5173
npm run build    # production build in dist/
```

The model and thumbnail are served from `public/`, so no extra setup is needed.

## Stack

- **React 18** — one `<StoryCard>` per chapter, `IntersectionObserver` decides which
  chapter is "on stage", `useHuTaoStage` owns the WebGL lifecycle.
- **Three.js 0.164** + **@pixiv/three-vrm 3.4.3** — loads the VRM0 model.
- **Vite 5** — dev server (accepts the proxied preview host) and bundler.

## How the tour works

| Piece | File | What it does |
| --- | --- | --- |
| 3D world | `src/three/World.js` | Sky shader, moon, ridges, gates, lanterns, rooftops, petals, mist |
| 3D stage | `src/three/HuTaoStage.js` | Loads the VRM, poses her, flies the camera, renders |
| Story content | `src/poses.js` | Six chapters, lore, quotes, facts, and solved poses |
| React bridge | `src/three/useHuTaoStage.js` | Mount/unmount, pointer look, head-screen tracking |
| UI | `src/components/*.jsx` | Cards, bubble, top bar, chapter dots, loader |

### The 3D journey

| Element | How it works |
| --- | --- |
| Camera travel | Story progress `0..1` maps to `z = +8 → -88`, damped for smoothness |
| Depth layers | 6 ridges from `z=-245` to `z=-94`, so every layer stays in front of the camera for the whole trip |
| Stone gates | One every 16 units — six gates, one per chapter — act as near-field depth markers |
| Sky | Custom shader sphere, gradient + lantern bloom, colour-blended per chapter |
| Palette | Six chapter palettes (crimson → plum → amber → moonlit blue → fire → dawn) cross-fade as you read |
| Petals | 520 `THREE.Points` that fall, sway, and wrap around the camera |
| Her model | Pinned to the camera's near plane, always in front (world layers are depth-write-disabled so she is never occluded) |
| HTML cards | Tilt in 3D (`rotateX/rotateY/translateZ`) as they pass the viewport centre |

A middle-band `IntersectionObserver` (`rootMargin: -38%`) decides the active chapter,
so she changes pose exactly when a card reaches the centre of the screen.

### Poses are solved, not guessed

Her VRM rest pose is a **T-pose**, and in model space her front is **−Z** with her
left at **−X**. Hand-authoring arm angles for that is a trap (it is very easy to end
up with arms folded behind her back). So the cute poses in `src/poses.js` were
produced with a **joint-limited inverse-kinematics solver** run against this exact
skeleton:

1. Give the solver a wrist target (e.g. "next to her cheek") plus the direction the
   fingers should point.
2. It searches upper-arm, forearm and wrist rotations, with limits, and a penalty
   that keeps elbows below the shoulder and outside the chest.
3. The winning angles are baked into the pose table.

That is how gestures like the **peace sign by her cheek**, **hands-on-hips**,
**palms open welcoming you into the parlor**, **hands to her heart**, **pointing the
way**, and the **final double-peace dance kick** stay anatomically believable.

Fingers are animated too (`curlHand`): index + middle up for peace signs, only the
index out for pointing, fists for the dance, soft curls otherwise.

### The cute layer

Each chapter also has a signature motion on top of its pose: she keeps waving in the
prologue, tilts her head and bobs her hand near her face for peace signs, sways with
a hand on her heart, bounces while presenting the parlor, and hops with a delighted
smile when you press **Say hi ✦** (or click her). On top of that: breathing, idle
sway, automatic blinking, head + eye tracking of your cursor, and a scroll-velocity
lean.

## Notes

- Expressions are addressed by their *converted* VRM 1.0 names (`joy → happy`,
  `sorrow → sad`, `fun → relaxed`); the custom group keeps its capitalised
  `Surprised` name.
- Framing is derived from her real height (1.62 m) and viewport, so she is not
  clipped on desktop or mobile.
- `prefers-reduced-motion` disables parallax, petals, lean, and idle motion.

Fan-made project. Hu Tao © HoYoverse / miHoYo. Original VRM model provided by miHoYo.
