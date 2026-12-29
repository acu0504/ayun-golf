/* Body tracking away from the page, so that drawing the course and finding your body don't hold each other up.
   In: { base, model } once, then { pic, t } for each picture. Out: { ready } or { failed }, then { t, p } with 33 points of [x, y, z, visibility], or p: null when nobody is seen, and stick when a real one is seen moving with the hands. Pictures never leave the device. */
let marker = null, stick = null;
onmessage = async e => {
  const d = e.data;
  if (d.model) {
    try {
      // the tracker does not know Chrome on iPhone and iPad and would look for a page to draw on, which a helper doesn't have. So it gets its canvas from here
      const V = await import(d.base + 'vision_bundle.mjs');
      marker = await V.PoseLandmarker.createFromOptions({ wasmLoaderPath: d.base + 'vision_wasm_internal.js', wasmBinaryPath: d.base + 'vision_wasm_internal.wasm' }, { ...d.options, ...(typeof OffscreenCanvas !== 'undefined' ? { canvas: new OffscreenCanvas(1, 1) } : {}), baseOptions: { modelAssetBuffer: new Uint8Array(d.model), delegate: 'CPU' } }); postMessage({ ready: true });
    } catch (x) { postMessage({ failed: String(x) }); }
    return;
  }
  let p = null; try { const r = marker.detectForVideo(d.pic, d.t); p = r.landmarks && r.landmarks[0] || null; } catch (x) { postMessage({ failed: String(x) }); d.pic.close(); return; }
  let s = null; if (typeof OffscreenCanvas !== 'undefined') try { stick = stick || new Stick(); s = stick.find(d.pic, p, d.t); } catch (x) { stick = null; }
  postMessage({ t: d.t, p: p && p.map(o => ({ x: o.x, y: o.y, z: o.z, visibility: o.visibility })), stick: s, pic: d.pic }, [d.pic]);
};

/* A real stick or club in your hands. Rooms are full of still lines that look like one, so only a line that was not there a moment ago counts:
   thin, starting at your hands and moving with them. Says which way it points (degrees, 0 is straight down, plus is to the right in the picture), or nothing. */
class Stick {
  constructor() { this.old = []; this.w = 0; }
  /* pic: anything a canvas can draw. p: landmarks from 0 to 1. t: milliseconds */
  find(pic, p, t) {
    const vw = pic.width, vh = pic.height, H = 240, W = Math.round(H * vw / vh); if (!this.g || this.w !== W) { this.g = new OffscreenCanvas(W, H).getContext('2d', { willReadFrequently: true }); this.w = W; this.old = []; }
    this.g.drawImage(pic, 0, 0, W, H); const d = this.g.getImageData(0, 0, W, H).data, L = this.old.length > 9 ? this.old.shift().L : new Uint8Array(W * H); for (let i = 0, j = 0; i < L.length; i++, j += 4) L[i] = (d[j] * 5 + d[j + 1] * 8 + d[j + 2] * 3) >> 4;
    const ago = ms => { let b = null; for (const o of this.old) if (t - o.t >= ms * .6 && (!b || Math.abs(t - o.t - ms) < Math.abs(t - b.t - ms))) b = o; return b && t - b.t < ms * 2 ? b.L : null; }, A = ago(130), B = ago(260), hand = p && { x: (p[15].x + p[16].x) / 2, y: (p[15].y + p[16].y) / 2 }, was = this.old.find(o => t - o.t < 200); this.old.push({ L, t, hand }); if (!A || !B || !p) return null;
    const X = i => p[i].x * W, Y = i => p[i].y * H, sx = (X(11) + X(12)) / 2, sy = (Y(11) + Y(12)) / 2, T = Math.hypot(sx - (X(23) + X(24)) / 2, sy - (Y(23) + Y(24)) / 2); if (T < 20 || !was || !was.hand || Math.hypot((hand.x - was.hand.x) * W, (hand.y - was.hand.y) * H) < T * .06) return null;
    const fresh = (x, y) => { x = x + .5 | 0; y = y + .5 | 0; if (x < 1 || y < 1 || x > W - 2 || y > H - 2) return -1; const i = y * W + x, v = L[i], a = v - A[i], b = v - B[i]; return a * b <= 0 ? 0 : Math.min(a < 0 ? -a : a, b < 0 ? -b : b); };
    const near = Math.hypot(X(15) - X(16), Y(15) - Y(16)) < T * .4, from = near ? [[(X(15) + X(16) + X(19) + X(20)) / 4, (Y(15) + Y(16) + Y(19) + Y(20)) / 4]] : [[(X(15) + X(19)) / 2, (Y(15) + Y(19)) / 2], [(X(16) + X(20)) / 2, (Y(16) + Y(20)) / 2]];
    const arms = (hx, hy) => [13, 14, 11, 12].map(i => Math.atan2(X(i) - hx, Y(i) - hy)), side = Math.max(3, T * .1); let best = null, second = 0;
    for (const [hx, hy] of from) { const skip = arms(hx, hy); for (let k = 0; k < 90; k++) {
      const a = k * Math.PI / 45; if (skip.some(s => Math.abs(Math.atan2(Math.sin(a - s), Math.cos(a - s))) < .4)) continue; const dx = Math.sin(a), dy = Math.cos(a);
      for (let o = -2; o <= 2; o++) {
        let n = 0, hit = 0, gap = 0, end = 0; const ox = hx + dy * o * T * .05, oy = hy - dx * o * T * .05;
        for (let r = T * .28; r < T * 1.5; r += 1.5) { const x = ox + dx * r, y = oy + dy * r, v = Math.max(fresh(x, y), fresh(x + dy, y - dx), fresh(x - dy, y + dx)); if (v < 0) break; n++; const thin = v > 14 && fresh(x + dy * side, y - dx * side) < v * .5 && fresh(x - dy * side, y + dx * side) < v * .5; if (thin) { hit++; end = r; gap = 0; } else if (++gap > 7) break; }
        const len = (end - T * .28) / T, fill = hit / Math.max(1, (end - T * .28) / 1.5), s = len > .3 && fill > .6 ? len * fill * (1 - Math.abs(o) * .08) : 0; if (!best || s > best.s) { if (best && Math.abs(Math.atan2(Math.sin(a - best.a), Math.cos(a - best.a))) > .35) second = Math.max(second, best.s); best = { a, s, len }; } else if (Math.abs(Math.atan2(Math.sin(a - best.a), Math.cos(a - best.a))) > .35) second = Math.max(second, s);
      }
    } }
    return best && best.s > .5 && second < best.s * .7 ? { deg: Math.atan2(Math.sin(best.a), Math.cos(best.a)) * 57.2958, s: best.s } : null;
  }
}
