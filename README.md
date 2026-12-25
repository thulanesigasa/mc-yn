# mc-yn

![Three.js](https://img.shields.io/badge/Three.js-0.154.0-202020?style=flat-square)
![MediaPipe](https://img.shields.io/badge/MediaPipe-Hands-1e5139?style=flat-square)
![License](https://img.shields.io/badge/License-Non--commercial-b23735?style=flat-square)

A gesture-controlled Christmas and New Year greeting that brings the original Particle Interaction GPU animation back to a pure white canvas, with red, evergreen and gold particles, richly illustrated evergreens and an extended confetti celebration.

## Features

- 45,000 Three.js particles with the original shader turbulence, orbital motion, rotation and fist expansion from commit `0c80e45`. Every word is anchored to the viewport centre.
- Stable gesture recognition with unobtrusive keyboard alternatives; the white canvas is free of visible gesture buttons. Palm distance controls zoom independently of finger count.
- A celebratory explosion when you make a fist, followed by nine seconds of staggered fireworks, falling foil and ribbons. The blessing remains in the bottom corner.
- A normal mirrored live camera with a high-contrast neutral monochrome filter and 38.97% soft-focus blur. The preview shows the real camera, even when no hands are detected. No portrait overlay or face tracking. The festive canvas retains its original colour.
- Fullscreen mode, animation pause, reduced-motion support and local model processing.

| Gesture | Key | Result |
| --- | --- | --- |
| One finger | 1 | Merry |
| Two fingers | 2 | Christmas |
| Three fingers | 3 | & |
| Four fingers | 4 | Prosperous |
| Five fingers | 5 | 2027 |
| Closed fist | 0 | Particle blast and confetti |

Hold a gesture briefly. Open your hand before making another fist. Keys 1–5 and 0 remain available without any visible controls. Move the entire hand closer to the camera to zoom in; move it farther away to zoom out. Opening five fingers selects 2027 without changing zoom. Hold a hand at a comfortable distance for the initial calibration. Zoom is smoothed and limited to keep the word inside the viewport. Press **C** at any time to centre the front-facing view, reset zoom and recalibrate. Drag to rotate, not pan; resize and gesture changes remain anchored to the middle.

## Project structure

| Path | Purpose |
| --- | --- |
| `index.html` | Greeting and camera controls |
| `src/js/particles.js` | Original WebGL particle shader and shapes |
| `src/js/scene.js` | Origin-locked camera and orbit controls |
| `src/js/framing.js` | Glyph bounds, particle centering and bounded perspective zoom |
| `src/js/hand-depth.js` | Palm-size calibration and stable relative zoom |
| `src/js/tracking.js` | Local hand detection and independent live camera lifecycle |
| `src/js/camera-grade.js` | Neutral high-contrast monochrome video rendering and 38.97% soft focus |
| `src/js/fireworks.js` | Nine-second festive confetti |
| `src/js/holiday-trees.js` | Illustrated evergreen boughs, ornaments and lights |
| `src/hands/` | Bundled MediaPipe Hands runtime |
| `src/css/` | Responsive styling and reduced motion |
| `scripts/` | Static build and local preview |
| `gestures.test.mjs` | Gesture, monochrome camera and celebration tests |
| `framing.test.mjs` | Glyph centering and responsive perspective tests |
| `depth.test.mjs` | Finger-pose independence, depth zoom and limits |

## Technology stack

Three.js 0.154.0, WebGL 2, MediaPipe Hands, JavaScript modules, Canvas 2D, HTML, CSS, Node.js 22+ and npm. No backend or external camera service.

## Run locally

```sh
git clone https://github.com/thulanesigasa/mc-yn.git
cd mc-yn
npm ci
npm run dev
```

For an existing checkout, update its remote once:

```sh
git remote set-url origin https://github.com/thulanesigasa/mc-yn.git
git pull origin main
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

The preview displays the ordinary mirrored camera using a neutral grayscale filter, strong contrast and a fixed 38.97% soft-focus blur (7.79 px at the 480px reference camera height, scaled to source resolution). The hand tracker receives the unfiltered original video, so blur does not alter gesture detection or particle sharpness. The camera runs independently of the hand tracker so the video remains visible if no hand is detected. Only hands are tracked; there is no face detector, portrait overlay or picture calibration. The camera feed is never stored or uploaded, and the microphone is never requested. Stop camera releases the stream. The local preview restricts connections and script origins to the same origin; the pinned MediaPipe Hands runtime requires JavaScript evaluation for its WASM bindings. Use number keys 0–5 if camera permission is denied.

## Credits and license

Based on [Anton-Ding’s Particle Interaction](https://github.com/Anton-Ding/partical-interaction). The original [non-commercial license](LICENSE) and [contact details](CONTACT.md) apply. MediaPipe Hands, Three.js, DM Sans and Outfit retain their original licenses. The tree illustration and celebration are generated locally by the application.
