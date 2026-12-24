# Christmas Wishes

![Three.js](https://img.shields.io/badge/Three.js-0.154.0-202020?style=flat-square)
![MediaPipe](https://img.shields.io/badge/MediaPipe-Hand%20%26%20Face%20Mesh-1e5139?style=flat-square)
![License](https://img.shields.io/badge/License-Non--commercial-b23735?style=flat-square)

An interactive Christmas and New Year greeting that brings the original Particle Interaction GPU animation back to a pure white canvas, with red, evergreen and gold particles, richly illustrated evergreens and an extended confetti celebration.

## Features

- 45,000 Three.js particles with the original shader turbulence, hand expansion, orbital motion and rotation from commit `0c80e45`.
- Stable gesture recognition with unobtrusive keyboard alternatives; the white canvas is free of visible gesture buttons.
- A celebratory explosion when you make a fist, followed by nine seconds of staggered fireworks, falling foil and ribbons. The blessing remains in the bottom corner.
- Live mirrored camera with the uploaded portrait textured onto a 468-landmark facial mesh, including the forehead, cheeks, jaw, eyes and lips. Adaptive filtering reduces jitter and follows head position, tilt and facial movement. The live camera is graded in monochrome to match the original portrait, including hands, body and surroundings. The festive canvas retains its original colour.
- Fullscreen mode, animation pause, reduced-motion support and local model processing.

| Gesture | Key | Result |
| --- | --- | --- |
| One finger | 1 | Merry |
| Two fingers | 2 | Christmas |
| Three fingers | 3 | And |
| Four fingers | 4 | Happy |
| Five fingers | 5 | New Year |
| Closed fist | 0 | Particle blast and confetti |

Hold a gesture briefly. Open your hand before making another fist. Keys 1–5 and 0 remain available without any visible controls.

## Project structure

| Path | Purpose |
| --- | --- |
| `index.html` | Greeting and camera controls |
| `src/js/particles.js` | Original WebGL particle shader and shapes |
| `src/js/scene.js` | Scene, camera and orbit controls |
| `src/js/tracking.js` | Local hand and full face-mesh detection, camera lifecycle |
| `src/js/portrait.js` | Textured face mesh, landmark smoothing and hand occlusion |
| `src/js/camera-grade.js` | Local monochrome tone matching and bounded exposure smoothing |
| `src/js/fireworks.js` | Nine-second festive confetti |
| `src/js/holiday-trees.js` | Illustrated evergreen boughs, ornaments and lights |
| `src/hands/` | Bundled MediaPipe Hands runtime |
| `src/css/` | Responsive styling and reduced motion |
| `scripts/` | Static build and local preview |
| `gestures.test.mjs` | Gesture and overlay geometry tests |

## Technology stack

Three.js 0.154.0, WebGL 2, MediaPipe Hands and [Face Mesh](https://github.com/google-ai-edge/mediapipe/wiki/MediaPipe-Face-Mesh), JavaScript modules, Canvas 2D, HTML, CSS, Node.js 22+ and npm. No backend or external camera service.

## Run locally

```sh
npm ci
npm run dev
```

Open [http://localhost:8000](http://localhost:8000). Choose Enable camera and grant browser permission. For remote access serve the built folder via HTTPS.

```sh
npm test
npm run build
npm run preview
npm audit --omit=dev
```

Publish the generated `dist/` folder to static hosting.

## Camera and privacy

The app calibrates the existing portrait once per camera session, then maps its texture to the detected 468-point facial surface. The mesh includes closed eye and mouth contours and a soft boundary. It is not a moving rectangular image. Adaptive smoothing follows large motion quickly while reducing small landmark jitter. Local sampled facial midtones and contrast guide a bounded camera grade. The exposure changes gradually and the original portrait texture retains its lighting; raw model inputs are unchanged. Only live facial geometry is used, never identity recognition. Camera frames and landmarks remain on-device, are not stored or uploaded, and the microphone is never requested. Hand occlusion is estimated from hand landmarks; the effect is not a guarantee of anonymity. If face tracking is lost the preview displays a reposition message instead of the raw camera. Stop camera releases the stream. The local preview restricts connections and script origins to the same origin; the pinned legacy MediaPipe runtime requires JavaScript evaluation for its WASM bindings. Use number keys 0–5 if camera permission is denied.

## Credits and license

Based on [Anton-Ding’s Particle Interaction](https://github.com/Anton-Ding/partical-interaction). The original [non-commercial license](LICENSE) and [contact details](CONTACT.md) apply. [MediaPipe Face Mesh](https://github.com/google-ai-edge/mediapipe/wiki/MediaPipe-Face-Mesh), MediaPipe Hands, Three.js, DM Sans and Outfit retain their original licenses. The tree illustration and celebration are generated locally by the application.
