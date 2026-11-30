# Hu Tao — A Butterfly's Tour 胡桃

A scroll-driven lore site where Hu Tao's VRM model acts as your tour guide. Every
chapter you scroll into, she strikes a new pose, changes expression, and talks to
you in a speech bubble that floats above her head.

## Run it

Any static server works — it just needs to serve the folder (module imports and the
`.vrm` file won't load over `file://`):

```bash
python3 -m http.server 8000
# then open http://localhost:8000
```

## What's inside

| File | Purpose |
| --- | --- |
| `index.html` | Page shell, importmap, six lore chapters, bubble/dots/HUD markup |
| `style.css` | Theme, parallax background, card + bubble styling, responsive rules |
| `main.js` | Three.js scene, VRM loading, scroll→pose engine, parallax, petals |
| `5106481623181177642.vrm` | Hu Tao VRM0 model (17 MB) |
| `hutao.png` | Thumbnail extracted from the VRM, used for the loading screen |
| `vendor/` | `three@0.164.1` + `@pixiv/three-vrm@3.4.3`, vendored so it works offline |

## How the tour works

- **Chapters** — six sections, each with a speech line. An `IntersectionObserver`
  with a middle-band `rootMargin` decides which chapter is "active", so the pose
  changes exactly when a card reaches the middle of the screen.
- **Poses** — each chapter has a bone table in `POSES` (`main.js`). Offsets are
  applied as `restQuaternion * offsetQuaternion` and smoothly slerped, so she
  flows between poses instead of snapping.
- **Framing** — camera distance, her position, and scale are derived from her real
  height (1.62 m) and the viewport, so she is never clipped or floating. On mobile
  she stands centred with the cards above her head.
- **Extras** — cursor tracking (head + eyes follow you), idle breathing, automatic
  blinking, scroll-velocity lean, drifting plum petals, and a little hop when you
  hit **Say hi ✦** or click her.

## Notes on the model

The model is VRM 0.x, so it is loaded with `@pixiv/three-vrm`, rotated 180° with
`VRMUtils.rotateVRM0`, and its blend shapes are addressed by the *converted* VRM 1.0
names (`joy → happy`, `sorrow → sad`, `fun → relaxed`). The custom `Surprised`
expression keeps its capitalised name. All pose values were verified against this
model's actual rest skeleton by forward kinematics before being baked in.

Fan-made project. Hu Tao © HoYoverse / miHoYo. Original VRM model provided by miHoYo.
