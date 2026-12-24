# Christmas Wishes

An interactive Christmas and New Year card with gold particle lettering, twinkling trees, snow and fireworks.

## Run locally

From the repository directory run `python -m http.server 8000 --bind 127.0.0.1` and open [the greeting](http://localhost:8000/). The app needs no build step. For remote access, serve the folder over HTTPS.

## Play

Tap a gesture, use the number keys, or choose **Enable camera** and show one hand with your fingers spread. Hold each gesture briefly.

| Gesture | Key | Result |
| --- | --- | --- |
| One finger | 1 | Merry |
| Two fingers | 2 | Christmas |
| Three or four fingers | 3 or 4 | Happy |
| Five fingers | 5 | New Year |
| Closed fist | 0 | Fireworks and the full Christmas greeting |

Open your hand before making another fist. Pause freezes the animation while keeping controls available. Reduced motion starts paused.

## Camera and privacy

The app processes frames on the device with the bundled MediaPipe Hands model. It displays a static portrait, never uploads camera frames and requests no microphone access. Choose **Stop camera** to release the camera. If camera access fails, check browser permissions or use the buttons.

## Tests

Run `node --test gestures.test.mjs` with Node.js 22.12 or newer. Synthetic landmarks cover both hand orientations and all counts. To check real tracking, try both hands in good light and confirm one burst per closed fist.

## Credits and license

Based on [Anton-Ding’s Particle Interaction](https://github.com/Anton-Ding/partical-interaction). The original [non-commercial license](LICENSE) and [contact details](CONTACT.md) apply. Bundled dependencies include [MediaPipe Hands](src/hands/LICENSE), [DM Sans](src/dm-sans-LICENSE.txt) and [Great Vibes](src/great-vibes-LICENSE.txt).