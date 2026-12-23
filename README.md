# Ayun Golf

A 3D golf game and swing trainer on eleven mapped Malaysian courses. Swing with a phone's motion sensor, your whole body in front of a camera, a PS5 or PS4 controller, or a finger.

Play: https://acu0504.github.io/ayun-golf/

- **Phone motion:** open the link in Safari or Chrome on a phone.
- **Camera:** any browser with a camera. The video stays on the device.
- **PS5 or PS4 controller:** Chrome or Edge on a computer, by USB or Bluetooth.

It is a plain static site with no build step. To run it locally: `python3 -m http.server`, then open http://localhost:8000.

## Privacy

The game has no accounts, cookies, ads or tracking. Settings and swing scores are saved only in the player's own browser. A content security policy in `index.html` stops the page from contacting any other site, so camera video and swing data cannot be sent anywhere.

## Credits

- Course shapes, water and buildings: © OpenStreetMap contributors, available under the [Open Database License](https://www.openstreetmap.org/copyright), via [Overture Maps](https://overturemaps.org). The files in `data/` are derived from that data and are available under the same licence.
- Holes at Bangi, Carey Island and Bukit Utama: traced by hand from Sentinel-2 satellite pictures. Contains modified Copernicus Sentinel data 2025.
- Terrain: SRTM, via Mapzen terrain tiles.
- [three.js](https://threejs.org), MIT licence.
- [Archivo](https://fonts.google.com/specimen/Archivo) font, SIL Open Font License.
- Coach voice: recorded with [Kokoro](https://huggingface.co/hexgrad/Kokoro-82M), an open voice model, Apache 2.0 licence. It is an original character, not a real person.
- [MediaPipe](https://github.com/google-ai-edge/mediapipe) pose tracking, Apache 2.0 licence.

Pars, hole order and green slopes are estimated. This project is not affiliated with the golf clubs. The swing scores are a practice guide, not launch monitor data.
