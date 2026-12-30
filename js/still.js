/* For a smart TV: while the view stands still, the course is a photograph. It is drawn once, with how far away everything is, and after that only the golfer, the ball and the other things that move are drawn over it. */
const Still = (() => {
  const T = THREE, LAND = 1;
  function make(R, scene, cam, sky) {
    let rt = null, group = null, stay = 0, taken = false, quick = false, sun = null; const seen = new Float64Array(32), size = new T.Vector2(), api = { photos: 0, drawn: 0 };
    const mat = new T.ShaderMaterial({ uniforms: { c: { value: null }, d: { value: null } }, depthFunc: T.AlwaysDepth, vertexShader: 'varying vec2 v;void main(){v=uv;gl_Position=vec4(position.xy,0.,1.);}', fragmentShader: 'uniform sampler2D c;uniform highp sampler2D d;varying vec2 v;void main(){gl_FragColor=vec4(texture2D(c,v).rgb,1.);gl_FragDepth=texture2D(d,v).r;}' });
    const sheet = new T.Mesh(new T.PlaneGeometry(2, 2), mat); sheet.frustumCulled = false; sheet.renderOrder = -1000; sheet.visible = false; scene.add(sheet);
    cam.layers.enable(LAND); sky.layers.set(LAND);
    function room() {
      R.getDrawingBufferSize(size); if (rt && rt.width === size.x && rt.height === size.y) return; if (rt) { rt.depthTexture.dispose(); rt.dispose(); }
      /* marked like a headset's screen, so three.js uses the same finished colours, and the same shaders, as on the page */
      rt = new T.WebGLRenderTarget(size.x, size.y, { colorSpace: T.SRGBColorSpace, generateMipmaps: false, depthTexture: new T.DepthTexture(size.x, size.y, T.UnsignedIntType) }); rt.isXRRenderTarget = true; mat.uniforms.c.value = rt.texture; mat.uniforms.d.value = rt.depthTexture; taken = false;
    }
    /* the land never moves, so its places are worked out once. The flag moves */
    function land(g, flag) { g.updateMatrixWorld(true); g.matrixWorldAutoUpdate = false; g.traverse(o => o.layers.set(LAND)); flag.traverse(o => o.layers.set(0)); scene.traverse(o => { if (o.isLight) o.layers.enableAll(); }); }
    api.draw = (s3) => {
      if (!s3) return R.render(scene, cam); if (s3.group !== group) { group = s3.group; land(group, s3.flag); stay = 0; } s3.flag.updateMatrixWorld(true); cam.updateMatrixWorld(); room();
      let same = sun === sky.material; sun = sky.material; const a = cam.matrixWorld.elements, b = cam.projectionMatrix.elements; for (let i = 0; i < 16; i++) { if (Math.abs(seen[i] - a[i]) > 1e-5 || Math.abs(seen[i + 16] - b[i]) > 1e-6) same = false; seen[i] = a[i]; seen[i + 16] = b[i]; }
      if (!same) { stay = 0; taken = false; } else stay++;
      if (quick) { quick = false; if (!same) stay = 2; }
      if (stay < 2) { taken = false; api.drawn++; return R.render(scene, cam); }
      if (!taken) { cam.layers.set(LAND); R.setRenderTarget(rt); R.render(scene, cam); R.setRenderTarget(null); taken = true; api.photos++; }
      cam.layers.set(0); sheet.visible = true; R.render(scene, cam); sheet.visible = false; cam.layers.enable(LAND);
    };
    api.cut = () => { quick = true; };      // the camera has jumped and will stay: photograph at once
    return api;
  }
  return { make };
})();
