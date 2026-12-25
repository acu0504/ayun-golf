/* Body tracking away from the page, so that drawing the course and finding your body don't hold each other up.
   In: { base, model } once, then { pic, t } for each picture. Out: { ready } or { failed }, then { t, p } with 33 points of [x, y, z, visibility], or p: null when nobody is seen. Pictures never leave the device. */
let marker = null;
onmessage = async e => {
  const d = e.data;
  if (d.model) {
    try {
      const V = await import(d.base + 'vision_bundle.mjs');
      marker = await V.PoseLandmarker.createFromOptions({ wasmLoaderPath: d.base + 'vision_wasm_internal.js', wasmBinaryPath: d.base + 'vision_wasm_internal.wasm' }, { ...d.options, baseOptions: { modelAssetBuffer: new Uint8Array(d.model), delegate: 'CPU' } }); postMessage({ ready: true });
    } catch (x) { postMessage({ failed: String(x) }); }
    return;
  }
  let p = null; try { const r = marker.detectForVideo(d.pic, d.t); p = r.landmarks && r.landmarks[0] || null; } catch (x) { postMessage({ failed: String(x) }); d.pic.close(); return; }
  postMessage({ t: d.t, p: p && p.map(o => ({ x: o.x, y: o.y, z: o.z, visibility: o.visibility })), pic: d.pic }, [d.pic]);
};
