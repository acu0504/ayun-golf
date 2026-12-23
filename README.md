# Ayun Golf

A 3D golf game and swing trainer on eight mapped Malaysian courses. Swing with a phone's motion sensor, your whole body in front of a camera, a PS5 controller, or a finger.

Play: https://acu0504.github.io/ayun-golf/

- **Phone motion:** open the link in Safari or Chrome on a phone.
- **Camera:** any browser with a camera. The video stays on the device.
- **PS5 controller:** Chrome or Edge on a computer, by USB or Bluetooth.

It is a plain static site with no build step. To run it locally: `python3 -m http.server`, then open http://localhost:8000.

## Credits

- Course shapes, water and buildings: © OpenStreetMap contributors, available under the [Open Database License](https://www.openstreetmap.org/copyright), via [Overture Maps](https://overturemaps.org). The files in `data/` are derived from that data and are available under the same licence.
- Terrain: SRTM, via Mapzen terrain tiles.
- [three.js](https://threejs.org), MIT licence.
- [MediaPipe](https://github.com/google-ai-edge/mediapipe) pose tracking, Apache 2.0 licence.

Pars, hole order and green slopes are estimated. This project is not affiliated with the golf clubs. The swing scores are a practice guide, not launch monitor data.
