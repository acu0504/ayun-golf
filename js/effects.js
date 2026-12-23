/* The film side of the picture: haze that glows towards the sun, wide tree shadows, bloom, sun rays and colour. */
const Effects = (() => {
  const T = THREE, C = T.ShaderChunk, SUN = new T.Vector3(-.547, .5, -.492).normalize();
  /* a second shadow map covers the hole while the first stays tight round the golfer. Both belong to one sun */
  C.shadowmap_pars_fragment += `
#if defined( USE_SHADOWMAP ) && NUM_DIR_LIGHT_SHADOWS > 1
float inWide(){vec3 c=vDirectionalShadowCoord[1].xyz/vDirectionalShadowCoord[1].w;vec2 e=min(c.xy,1.-c.xy);return c.z<1.?smoothstep(0.,.07,min(e.x,e.y)):0.;}
float wideShade(){return mix(1.,getShadow(directionalShadowMap[1],directionalLightShadows[1].shadowMapSize,directionalLightShadows[1].shadowBias,directionalLightShadows[1].shadowRadius,vDirectionalShadowCoord[1]),inWide());}
#endif
`;
  C.lights_fragment_begin = C.lights_fragment_begin.replace(/(directLight\.color \*= \( directLight\.visible && receiveShadow \) \? getShadow\( directionalShadowMap\[ i \][^;]*;)/, `$1
		#if UNROLLED_LOOP_INDEX == 0 && NUM_DIR_LIGHT_SHADOWS > 1
		directLight.color *= receiveShadow ? wideShade() : 1.0;
		#endif`);
  /* haze: thicker with distance, warmer towards the sun */
  C.fog_pars_vertex = '#ifdef USE_FOG\nvarying vec3 vFogV;\n#endif'; C.fog_vertex = '#ifdef USE_FOG\nvFogV=mvPosition.xyz;\n#endif';
  C.fog_pars_fragment = '#ifdef USE_FOG\nuniform vec3 fogColor;uniform vec3 uSun;varying vec3 vFogV;\n#endif';
  C.fog_fragment = `#ifdef USE_FOG
{float fd=length(vFogV);vec3 fv=vFogV/max(fd,.001);float up=(vec4(fv,0.)*viewMatrix).y;float ff=1.-exp(-pow(fd*.00062,1.25));ff*=1.-.35*smoothstep(0.,.25,up);
float fk=max(dot(fv,(viewMatrix*vec4(uSun,0.)).xyz),0.);gl_FragColor.rgb=mix(gl_FragColor.rgb,fogColor*mix(vec3(1.),vec3(1.75,1.3,.86),pow(fk,5.)*.75),min(ff,.97));}
#endif`;
  for (const k in T.ShaderLib) if (T.ShaderLib[k].uniforms.fogColor) T.ShaderLib[k].uniforms.uSun = { value: SUN }; T.UniformsLib.fog.uSun = { value: SUN };

  const tri = new T.BufferGeometry(); tri.setAttribute('position', new T.Float32BufferAttribute([-1, -1, 0, 3, -1, 0, -1, 3, 0], 3)); tri.setAttribute('uv', new T.Float32BufferAttribute([0, 0, 2, 0, 0, 2], 2));
  const VS = 'varying vec2 v;void main(){v=uv;gl_Position=vec4(position.xy,0.,1.);}';
  const mat = (u, f) => new T.ShaderMaterial({ uniforms: u, vertexShader: VS, fragmentShader: 'varying vec2 v;\n' + f, depthTest: false, depthWrite: false, toneMapped: false });

  function make(R, high) {
    const gl = R.getContext(); if (!R.capabilities.isWebGL2 || !(gl.getExtension('EXT_color_buffer_float') || gl.getExtension('EXT_color_buffer_half_float'))) return null;
    const cam = new T.OrthographicCamera(-1, 1, 1, -1, 0, 1), quad = new T.Mesh(tri, null), sc = new T.Scene(); quad.frustumCulled = false; sc.add(quad);
    const rt = (w, h, o = {}) => new T.WebGLRenderTarget(Math.max(2, w | 0), Math.max(2, h | 0), Object.assign({ type: T.HalfFloatType, depthBuffer: false, minFilter: T.LinearFilter, magFilter: T.LinearFilter, generateMipmaps: false }, o));
    let main = null, down = [], up = [], rays = null, W = 0, H = 0; const LV = high ? 5 : 4, S = { bloom: true, rays: high, samples: 4 };
    const bright = mat({ t: { value: null }, px: { value: new T.Vector2() } }, `uniform sampler2D t;uniform vec2 px;void main(){vec3 s=vec3(0.);float w=0.;for(int i=0;i<4;i++){vec2 o=vec2(i<2?-1.:1.,(i==0||i==2)?-1.:1.)*px;vec3 c=min(texture2D(t,v+o).rgb,vec3(24.));float k=1./(1.+max(c.r,max(c.g,c.b)));s+=c*k;w+=k;}s/=w;float l=max(s.r,max(s.g,s.b));gl_FragColor=vec4(s*smoothstep(.75,1.9,l),smoothstep(2.4,5.,l));}`);
    const dn = mat({ t: { value: null }, px: { value: new T.Vector2() } }, 'uniform sampler2D t;uniform vec2 px;void main(){vec4 s=texture2D(t,v)*4.;for(int i=0;i<4;i++){vec2 o=vec2(i<2?-1.:1.,(i==0||i==2)?-1.:1.)*px;s+=texture2D(t,v+o*1.5);}gl_FragColor=s/8.;}');
    const us = mat({ t: { value: null }, b: { value: null }, px: { value: new T.Vector2() } }, 'uniform sampler2D t,b;uniform vec2 px;void main(){vec4 s=vec4(0.);for(int i=0;i<4;i++){vec2 o=vec2(i<2?-1.:1.,(i==0||i==2)?-1.:1.)*px;s+=texture2D(t,v+o)*2.;}s+=texture2D(t,v+vec2(px.x*2.,0.))+texture2D(t,v-vec2(px.x*2.,0.))+texture2D(t,v+vec2(0.,px.y*2.))+texture2D(t,v-vec2(0.,px.y*2.));gl_FragColor=texture2D(b,v)+s/12.*1.05;}');
    const ray = mat({ t: { value: null }, s: { value: new T.Vector2() } }, 'uniform sampler2D t;uniform vec2 s;void main(){vec2 d=(s-v)*.55/36.;vec2 p=v+d*fract(52.98*fract(dot(gl_FragCoord.xy,vec2(.0671,.00584))));float a=0.,w=1.;for(int i=0;i<36;i++){a+=texture2D(t,p).a*w;w*=.955;p+=d;}gl_FragColor=vec4(vec3(1.,.82,.55)*a/18.,1.);}');
    const fin = mat({ t: { value: null }, b: { value: null }, r: { value: null }, k: { value: new T.Vector3(.09, 0, 1) }, g: { value: new T.Vector2(1.26, 1.34) }, px: { value: new T.Vector2() } }, `uniform sampler2D t,b,r;uniform vec3 k;uniform vec2 px,g;
vec3 curve(vec3 x){vec3 a=x*x,c=a*a;return 15.5*c*a-40.14*c*x+31.96*c-6.868*a*x+.4298*a+.1191*x-.00232;}
void main(){vec3 c=texture2D(t,v).rgb;vec3 n=(texture2D(t,v+vec2(px.x,0.)).rgb+texture2D(t,v-vec2(px.x,0.)).rgb+texture2D(t,v+vec2(0.,px.y)).rgb+texture2D(t,v-vec2(0.,px.y)).rgb)*.25;
vec3 lo=c/(1.+c),ln=n/(1.+n);lo=clamp(lo+(lo-ln)*.38,0.,.985);c=lo/(1.-lo);
c+=texture2D(b,v).rgb*k.x+texture2D(r,v).rgb*k.y;c*=k.z;
c=mat3(.842479062253094,.0423282422610123,.0423756549057051,.0784335999999992,.878468636469772,.0784336,.0792237451477643,.0791661274605434,.879142973793104)*c;
c=curve((clamp(log2(max(c,1e-10)),-12.47393,4.026069)+12.47393)/16.5);
float l=dot(c,vec3(.2126,.7152,.0722));c=pow(max(c,0.),vec3(g.x));l=dot(c,vec3(.2126,.7152,.0722));c=l+(c-l)*g.y;c*=mix(vec3(.985,1.,1.03),vec3(1.03,1.005,.96),smoothstep(.1,.8,l));
c=mat3(1.19687900512017,-.0528968517574562,-.0529716355144438,-.0980208811401368,1.15190312990417,-.0980434501171241,-.0990297440797205,-.0989611768448433,1.15107367264116)*c;
vec2 q=v-.5;c*=1.-.2*smoothstep(.35,1.,length(q*vec2(1.15,1.)));c+=(fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))))-.5)/255.;gl_FragColor=vec4(clamp(c,0.,1.),1.);}`);
    const black = new T.DataTexture(new Uint8Array(4), 1, 1); black.needsUpdate = true;
    function free() { [main, rays, ...down, ...up].forEach(x => x && x.dispose()); main = rays = null; down = []; up = []; }
    function size() {
      const s = R.getDrawingBufferSize(new T.Vector2()); if (s.x === W && s.y === H && main && main.samples === S.samples) return; free(); W = s.x; H = s.y; main = rt(W, H, { depthBuffer: true, samples: S.samples });
      for (let i = 0; i < LV; i++) { down.push(rt(W >> i + 1, H >> i + 1)); if (i < LV - 1) up.push(rt(W >> i + 1, H >> i + 1)); } rays = rt(W >> 2, H >> 2);
    }
    const pass = (m, to) => { quad.material = m; R.setRenderTarget(to); R.render(sc, cam); };
    const p3 = new T.Vector3();
    function render(scene, view) {
      size(); const sh = R.shadowMap.autoUpdate; R.setRenderTarget(main); R.render(scene, view); R.shadowMap.autoUpdate = false; let kr = 0;
      if (S.bloom) {
        bright.uniforms.t.value = main.texture; bright.uniforms.px.value.set(1 / W, 1 / H); pass(bright, down[0]);
        for (let i = 1; i < LV; i++) { dn.uniforms.t.value = down[i - 1].texture; dn.uniforms.px.value.set(1 / down[i - 1].width, 1 / down[i - 1].height); pass(dn, down[i]); }
        let last = down[LV - 1]; for (let i = LV - 2; i >= 0; i--) { us.uniforms.t.value = last.texture; us.uniforms.b.value = down[i].texture; us.uniforms.px.value.set(1 / last.width, 1 / last.height); pass(us, up[i]); last = up[i]; }
        if (S.rays) { p3.copy(SUN).multiplyScalar(5000).add(view.position); const ahead = p3.clone().sub(view.position).dot(view.getWorldDirection(new T.Vector3())) > 0; p3.project(view); const x = p3.x * .5 + .5, y = p3.y * .5 + .5, off = Math.max(0, Math.max(-x, x - 1, -y, y - 1)); if (ahead && off < .45) { kr = .5 * (1 - off / .45); ray.uniforms.t.value = down[1].texture; ray.uniforms.s.value.set(x, y); pass(ray, rays); } }
      }
      const u = fin.uniforms; u.t.value = main.texture; u.b.value = S.bloom ? up[0].texture : black; u.r.value = kr ? rays.texture : black; if (Real.on) u.g.value.set(1.12, 1.0); u.k.value.set(S.bloom ? Real.on ? .045 : .085 : 0, kr, Real.on ? Real.time.exposure : API.exposure); u.px.value.set(1 / W, 1 / H); pass(fin, null); R.shadowMap.autoUpdate = sh;
    }
    const API = { render, set: S, exposure: 1.72, ok() { R.setRenderTarget(main); const g = gl.checkFramebufferStatus(gl.FRAMEBUFFER) === gl.FRAMEBUFFER_COMPLETE; R.setRenderTarget(null); return g; } }; return API;
  }
  /* late light from the side: long shadows, and leaves lit from behind. x and z point from the tee to the green */
  function aim(x, z, k) { const a = Math.atan2(x, -z) + k; const e = (Real.on ? Real.time.high : 33) / 57.2958; SUN.set(Math.sin(a) * Math.cos(e), Math.sin(e), -Math.cos(a) * Math.cos(e)); }
  return { make, SUN, aim };
})();
