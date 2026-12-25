# TrueArc

A 3D golf game and swing trainer on fourteen mapped Malaysian courses. Swing with a phone's motion sensor, your whole body in front of a camera, a PS5 or PS4 controller, or a finger.

Play: https://acu0504.github.io/ayun-golf/

- **Phone motion:** open the link in Safari or Chrome on a phone.
- **Camera:** any browser with a camera. The video stays on the device.
- **PS5 or PS4 controller:** Chrome or Edge on a computer, by USB or Bluetooth.

TrueArc is not open source. See [LICENSE.txt](LICENSE.txt).

## Privacy

The game has no accounts, cookies or ads. Settings and swing scores are saved only in the player's own browser. If a player adds a nickname to the shared leaderboard, the nickname, strokes, par, number of holes and time are kept in Google Firebase, where everyone can see them. An online match also uses Firebase to share the players' nicknames and scores while it is played. [GoatCounter](https://www.goatcounter.com) counts visits and rounds started, and nothing about the player or their swings. A content security policy in `index.html` stops the page from contacting any site that isn't listed there, and camera video never leaves the device. Swing data stays on it too, except when a phone is used as the club for a laptop: then each swing's readings go to the laptop, directly on a shared network and otherwise through Google Firebase, under a random name and without the player's name.

## Credits

- Course shapes, water and buildings: © OpenStreetMap contributors, available under the [Open Database License](https://www.openstreetmap.org/copyright), via [Overture Maps](https://overturemaps.org). The files in `data/` are derived from that data and are available under the same licence.
- Holes at Bangi, UPM, Kota Seriemas, Kota Permai, Tropicana, Carey Island and Bukit Utama: traced by hand from satellite pictures (Esri, Vantor, Earthstar Geographics and the GIS User Community) and matched to published scorecards.
- Skies: [Poly Haven](https://polyhaven.com). Grass, sand, leaf and bark pictures: [ambientCG](https://ambientcg.com). Both CC0.
- Hits, landings, birds, wind and people: recordings from [freesound.org](https://freesound.org), all CC0, listed in [sound/CREDITS.md](sound/CREDITS.md).
- Golfers: changed from [Microsoft Rocketbox](https://github.com/microsoft/Microsoft-Rocketbox) avatars, MIT licence.
- [jsQR](https://github.com/cozmo/jsQR), Apache 2.0 licence, and QR Code Generator, MIT licence.
- Terrain: SRTM, via Mapzen terrain tiles.
- [three.js](https://threejs.org), MIT licence.
- [Archivo](https://fonts.google.com/specimen/Archivo) font, SIL Open Font License.
- Coach voice: recorded with [Kokoro](https://huggingface.co/hexgrad/Kokoro-82M), an open voice model, Apache 2.0 licence. It is an original character, not a real person.
- [MediaPipe](https://github.com/google-ai-edge/mediapipe) pose tracking, Apache 2.0 licence.

At the other seven courses, pars and hole order are estimated. Green slopes and tee boxes are estimated everywhere. This project is not affiliated with the golf clubs. The swing scores are a practice guide, not launch monitor data.
