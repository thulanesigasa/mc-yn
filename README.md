# Christmas Wishes

![Three.js](https://img.shields.io/badge/Three.js-0.154.0-202020?style=flat-square)
![MediaPipe](https://img.shields.io/badge/MediaPipe-Hands%20%26%20Face-1e5139?style=flat-square)
![License](https://img.shields.io/badge/License-Non--commercial-b23735?style=flat-square)

An interactive Christmas and New Year greeting that brings the original Particle Interaction GPU animation back to a pure white canvas, with red, evergreen and gold particles, festive trees and confetti.

## Features

- 45,000 Three.js particles with the original shader turbulence, hand expansion, orbital motion and rotation from commit `0c80e45`.
- Stable gesture recognition with keyboard and on-screen controls.
- A celebratory explosion when you make a fist, with a blessing for the new year.
- Live mirrored camera, with the existing portrait mapped over the detected face rather than replacing the entire feed.
- Fullscreen mode, animation pause, reduced-motion support and local model processing.

| Gesture | Key | Result |
| --- | --- | --- |
| One finger | 1 | Merry |
| Two fingers | 2 | Christmas |
| Three fingers | 3 | And |
| Four fingers | 4 | Happy |
| Five fingers | 5 | New Year |
| Closed fist | 0 | Particle blast and confetti |

Hold a gesture briefly. Open your hand before making another fist.

## Project structure

| Path | Purpose |
| --- | --- |
| `index.html` | Greeting and camera controls |
| `src/js/particles.js` | Original WebGL particle shader and shapes |
| `src/js/scene.js` | Scene, camera and orbit controls |
| `src/js/tracking.js` | Local hand and face detection, camera lifecycle |
| `src/js/portrait.js` | Face-only overlay and hand occlusion |
| `src/js/fireworks.js` | Festive confetti |
| `src/hands/` | Bundled MediaPipe Hands runtime |
| `src/css/` | Responsive styling and reduced motion |
| `scripts/` | Static build and local preview |
| `gestures.test.mjs` | Gesture and overlay geometry tests |

## Technology stack

Three.js 0.154.0, WebGL 2, MediaPipe Hands and Face Detection, JavaScript modules, Canvas 2D, HTML, CSS, Node.js 22+ and npm. No backend or external camera service.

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

Only the face region receives the uploaded portrait. Camera frames remain on-device and the microphone is never requested. Hand occlusion is estimated from hand landmarks, so the overlay is a visual effect, not a guarantee of anonymity. If face tracking is lost the preview displays a reposition message instead of showing the unprocessed video. Stop camera releases the stream. The local preview restricts connections and script origins to the same origin; the pinned legacy MediaPipe runtime requires JavaScript evaluation for its WASM bindings. Use the buttons or keyboard if permission is denied.

## Credits and license

Based on [Anton-Ding’s Particle Interaction](https://github.com/Anton-Ding/partical-interaction). The original [non-commercial license](LICENSE) and [contact details](CONTACT.md) apply. MediaPipe, Three.js, DM Sans and Outfit retain their original licenses.
