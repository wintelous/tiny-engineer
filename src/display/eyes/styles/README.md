# OLED eye styles

Extensible eye renderers selected by Config / `POST /settings` `{"eyes_style":"…"}`.

| Id | Meaning |
| --- | --- |
| `classic` | Procedural rounded eyes (default) |
| `kaomoji` | Animated faces from TinyEngineerExpressions |
| `cover` | Full-half bars for mods with a mask with eye holes; height changes via top and/or bottom black margins |
| `dots` | 12×12 filled circles; diameter tracks pose height, center tracks pose |
| `kawaii` | Round eyes with big moving pupils, a talking mouth, and blush. Each animation has its own mood (with occasional accents while idle, typing, reading, or thinking), the mouth says the stock voice clips in sync, and the bell gets a celebration ([`kawaii/`](kawaii/)) |
| `evil` | Solid white scowling silhouettes (pointed high outers, rounded low inners, concave brow notch, convex bottoms; no pupils). Always menacing; pose and blink track classic |

## Add a style

1. Implement an `EyeStyleRenderer` in a new `styles/*.cpp` (export `const EyeStyleRenderer kFooEyeStyle`).
2. Register it in [`registry.cpp`](registry.cpp).
3. Add the string id to [`eye_style_ids.cpp`](eye_style_ids.cpp) (keeps native validate in sync).
4. Add the id to `EYES_STYLES` in [`ui/src/config/ConfigForm.tsx`](../../../../ui/src/config/ConfigForm.tsx), the id on `EyesStyle` in [`docs/api/openapi.yaml`](../../../../docs/api/openapi.yaml), and the same id in the `Settings.eyes_style` description. That GET field text is separate from the enum; POST values come from `EyesStyle`. Add any behavior essay in [`docs/api/rest/ops/post-anim.md`](../../../../docs/api/rest/ops/post-anim.md). Then run `npm ci --prefix scripts/docs` once and `node scripts/docs/render-api.js`.

The animation registry stays unchanged; styles map `EyeMode` (and sleep phase / `AnimationId::Sleep`) to pixels.

## Keep audio fed (I2S underrun)

The WAV task feeds LittleFS clips to I2S independently of OLED redraws. The main loop updates servo poses, eye cues and volume while the clip plays. Keep servo and display writes on that loop.

HTTP and serial playback still call `tickRobot()` between batches of speaker writes. A slow `draw` can drain the I2S DMA buffer during streamed speech and delay motion cues.

**Do:**

- Prefer `fillRect` / `drawFastVLine` / `drawFastHLine` / small bitmasks (see `classic`, `cover`, `dots`, `evil`)
- Bound work to the eye boxes; avoid full-frame nested loops
- On device, play `welcome` (or another stock clip) with the new style and listen for normal speed and a full ending

**Do not** rely on host-only preview timing; the robot tick is what matters.
