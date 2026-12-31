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
  /* leaves and hairs with soft edges: how much of a dot a leaf covers goes to the smoothing samples. three.js itself puts it back to 1 for solid things, which left every leaf jagged. Materials ask for it with defines: { A2C: '' } */
  C.opaque_fragment = C.opaque_fragment.replace('#ifdef OPAQUE', '#if defined( OPAQUE ) && ! defined( A2C )');
  C.alphatest_fragment = '#if defined( USE_ALPHATEST ) && defined( A2C )\ndiffuseColor.a=clamp((diffuseColor.a-alphaTest)/max(fwidth(diffuseColor.a),.0001)+.5,0.,1.);if(diffuseColor.a<=0.)discard;\n#else\n' + C.alphatest_fragment + '\n#endif';
  /* haze: thicker with distance, warmer towards the sun */
  C.fog_pars_vertex = '#ifdef USE_FOG\nvarying vec3 vFogV;\n#endif'; C.fog_vertex = '#ifdef USE_FOG\nvFogV=mvPosition.xyz;\n#endif';
  C.fog_pars_fragment = '#ifdef USE_FOG\nuniform vec3 fogColor;uniform vec3 uSun;uniform float uHz;varying vec3 vFogV;\n#endif';
  C.fog_fragment = `#ifdef USE_FOG
{float fd=length(vFogV);vec3 fv=vFogV/max(fd,.001);float up=(vec4(fv,0.)*viewMatrix).y;float ff=1.-exp(-pow(fd*(.00062+uHz),1.25));ff*=1.-.35*smoothstep(0.,.25,up);
float fk=max(dot(fv,(viewMatrix*vec4(uSun,0.)).xyz),0.);gl_FragColor.rgb=mix(gl_FragColor.rgb,fogColor*mix(vec3(1.),vec3(1.75,1.3,.86),pow(fk,5.)*.75),min(ff,.97));}
#endif`;
  if (Real.tv) {
    C.fog_pars_vertex = '#ifdef USE_FOG\nvarying vec4 vFogC;uniform vec3 fogColor;uniform float uHz;\n#endif'; C.fog_vertex = C.fog_fragment.replace(/^[^{]*/, '#ifdef USE_FOG\n').replace('length(vFogV)', 'length(mvPosition.xyz)').replace('vFogV/max', 'mvPosition.xyz/max').replace('viewMatrix*vec4(uSun,0.)', 'viewMatrix*vec4(FOGSUN,0.)').replace(/gl_FragColor\.rgb=mix\(gl_FragColor\.rgb,(.*),min\(ff,\.97\)\);/, 'vFogC=vec4($1,min(ff,.97));');
    C.fog_vertex = C.fog_vertex.replace(/FOGSUN/g, 'uFs'); C.fog_pars_vertex = C.fog_pars_vertex.replace('uniform float uHz;', 'uniform float uHz;uniform vec3 uFs;'); C.fog_pars_fragment = '#ifdef USE_FOG\nuniform vec3 uSun;varying vec4 vFogC;\n#endif'; C.fog_fragment = '#ifdef USE_FOG\ngl_FragColor.rgb=mix(gl_FragColor.rgb,vFogC.rgb,vFogC.a);\n#endif';
    for (const k in T.ShaderLib) if (T.ShaderLib[k].uniforms.fogColor) T.ShaderLib[k].uniforms.uFs = { value: SUN }; T.UniformsLib.fog.uFs = { value: SUN };
  }
  for (const k in T.ShaderLib) if (T.ShaderLib[k].uniforms.fogColor) T.ShaderLib[k].uniforms.uSun = { value: SUN }; T.UniformsLib.fog.uSun = { value: SUN };
  for (const k in T.ShaderLib) if (T.ShaderLib[k].uniforms.fogColor) T.ShaderLib[k].uniforms.uHz = { value: 0 }; T.UniformsLib.fog.uHz = { value: 0 };      // Worlds.use() thins the haze where the air is clear

  /* still water shows the far bank: the course is drawn once more from below the surface, small, for the nearest pool in view */
  const blank = new T.DataTexture(new Uint8Array(4), 1, 1); blank.needsUpdate = true;
  const mirror = { skip: [], pools: [], mat: null, u: { uMir: { value: blank }, uMat: { value: new T.Matrix4() }, uMy: { value: new T.Vector2() } } };
  const tri = new T.BufferGeometry(); tri.setAttribute('position', new T.Float32BufferAttribute([-1, -1, 0, 3, -1, 0, -1, 3, 0], 3)); tri.setAttribute('uv', new T.Float32BufferAttribute([0, 0, 2, 0, 0, 2], 2));
  const VS = 'varying vec2 v;void main(){v=uv;gl_Position=vec4(position.xy,0.,1.);}';
  const mat = (u, f) => new T.ShaderMaterial({ uniforms: u, vertexShader: VS, fragmentShader: 'varying vec2 v;\n' + f, depthTest: false, depthWrite: false, toneMapped: false });

  function make(R, high) {
    const gl = R.getContext(); if (!R.capabilities.isWebGL2 || !(gl.getExtension('EXT_color_buffer_float') || gl.getExtension('EXT_color_buffer_half_float'))) return null;
    const cam = new T.OrthographicCamera(-1, 1, 1, -1, 0, 1), quad = new T.Mesh(tri, null), sc = new T.Scene(); quad.frustumCulled = false; sc.add(quad);
    const rt = (w, h, o = {}) => new T.WebGLRenderTarget(Math.max(2, w | 0), Math.max(2, h | 0), Object.assign({ type: T.HalfFloatType, depthBuffer: false, minFilter: T.LinearFilter, magFilter: T.LinearFilter, generateMipmaps: false }, o));
    let main = null, down = [], up = [], rays = null, ao = null, mir = null, tick = 0, W = 0, H = 0; const LV = high ? 5 : 4, S = { bloom: true, rays: high, samples: 4, ao: high && !Real.lite, mirror: high && !Real.lite };
    const bright = mat({ t: { value: null }, px: { value: new T.Vector2() } }, `uniform sampler2D t;uniform vec2 px;void main(){vec3 s=vec3(0.);float w=0.;for(int i=0;i<4;i++){vec2 o=vec2(i<2?-1.:1.,(i==0||i==2)?-1.:1.)*px;vec3 c=min(texture2D(t,v+o).rgb,vec3(24.));float k=1./(1.+max(c.r,max(c.g,c.b)));s+=c*k;w+=k;}s/=w;float l=max(s.r,max(s.g,s.b));gl_FragColor=vec4(s*smoothstep(.75,1.9,l),smoothstep(2.4,5.,l));}`);
    const dn = mat({ t: { value: null }, px: { value: new T.Vector2() } }, 'uniform sampler2D t;uniform vec2 px;void main(){vec4 s=texture2D(t,v)*4.;for(int i=0;i<4;i++){vec2 o=vec2(i<2?-1.:1.,(i==0||i==2)?-1.:1.)*px;s+=texture2D(t,v+o*1.5);}gl_FragColor=s/8.;}');
    const us = mat({ t: { value: null }, b: { value: null }, px: { value: new T.Vector2() } }, 'uniform sampler2D t,b;uniform vec2 px;void main(){vec4 s=vec4(0.);for(int i=0;i<4;i++){vec2 o=vec2(i<2?-1.:1.,(i==0||i==2)?-1.:1.)*px;s+=texture2D(t,v+o)*2.;}s+=texture2D(t,v+vec2(px.x*2.,0.))+texture2D(t,v-vec2(px.x*2.,0.))+texture2D(t,v+vec2(0.,px.y*2.))+texture2D(t,v-vec2(0.,px.y*2.));gl_FragColor=texture2D(b,v)+s/12.*1.05;}');
    const ray = mat({ t: { value: null }, s: { value: new T.Vector2() } }, 'uniform sampler2D t;uniform vec2 s;void main(){vec2 d=(s-v)*.55/36.;vec2 p=v+d*fract(52.98*fract(dot(gl_FragCoord.xy,vec2(.0671,.00584))));float a=0.,w=1.;for(int i=0;i<36;i++){a+=texture2D(t,p).a*w;w*=.955;p+=d;}gl_FragColor=vec4(vec3(1.,.82,.55)*a/18.,1.);}');
    const fin = mat({ t: { value: null }, b: { value: null }, r: { value: null }, o: { value: null }, ok: { value: 0 }, k: { value: new T.Vector3(.09, 0, 1) }, g: { value: new T.Vector2(1.26, 1.34) }, px: { value: new T.Vector2() }, d: { value: null }, mv: { value: new T.Matrix4() }, mb: { value: new T.Vector4() } }, `uniform sampler2D t,b,r,o,d;uniform float ok;uniform vec3 k;uniform vec2 px,g;uniform mat4 mv;uniform vec4 mb;
vec3 film(vec3 c){c=mat3(.59719,.07600,.02840,.35458,.90834,.13383,.04823,.01566,.83777)*c;vec3 a=c*(c+.0245786)-.000090537,b=c*(.983729*c+.4329510)+.238081;return clamp(mat3(1.60475,-.10208,-.00327,-.53108,1.10813,-.07276,-.07367,-.00605,1.07602)*(a/b),0.,1.);}
void main(){vec3 c=texture2D(t,v).rgb;vec3 nE=texture2D(t,v+vec2(px.x,0.)).rgb,nW=texture2D(t,v-vec2(px.x,0.)).rgb,nN=texture2D(t,v+vec2(0.,px.y)).rgb,nS=texture2D(t,v-vec2(0.,px.y)).rgb,n=(nE+nW+nN+nS)*.25;
vec3 lo=c/(1.+c),ln=n/(1.+n);${high ? `/* a bright sky behind a dark edge leaves steps: smooth along the edge */
vec4 L4=vec4(dot(nE,vec3(.3,.6,.1)),dot(nW,vec3(.3,.6,.1)),dot(nN,vec3(.3,.6,.1)),dot(nS,vec3(.3,.6,.1)));L4/=1.+L4;vec2 gd=vec2(L4.x-L4.y,L4.z-L4.w);float gl=length(gd);if(gl>.16){vec2 al=vec2(-gd.y,gd.x)/gl*px;vec3 s=vec3(0.);for(int i=0;i<4;i++){vec3 q=texture2D(t,v+al*(float(i)-1.5)*.9).rgb;s+=q/(1.+q);}lo=mix(lo,s*.25,smoothstep(.16,.32,gl)*.85);}` : ''}lo=clamp(lo+clamp((lo-ln)*.14,-.07*lo-.002,.10*lo+.002),0.,.985);c=lo/(1.-lo);
if(mb.w>0.){vec4 q=mv*vec4(vec3(v,texture2D(d,v).r)*2.-1.,1.);vec2 e=(q.xy/q.w*.5+.5-v)*mb.w;float l=length(e*vec2(1.,px.x/px.y));e*=min(1.,.022/max(l,1e-5))*smoothstep(mb.z,mb.z*2.6,length((v-mb.xy)*vec2(px.y/px.x,1.)));if(l>px.x*.8)for(int i=1;i<6;i++)c+=min(texture2D(t,v+e*(float(i)/5.-.4)).rgb,vec3(6.));if(l>px.x*.8)c/=6.;}
if(ok>.5){vec2 q=px*1.5;float a=(texture2D(o,v+q*vec2(1.,.4)).r+texture2D(o,v+q*vec2(-.4,1.)).r+texture2D(o,v+q*vec2(-1.,-.4)).r+texture2D(o,v+q*vec2(.4,-1.)).r)*.25;c*=mix(vec3(a),vec3(1.),vec3(.02,.05,.0)+.12*a);}
c+=texture2D(b,v).rgb*k.x+texture2D(r,v).rgb*k.y;c*=k.z;
c=film(c);c=mix(c*12.92,1.055*pow(max(c,vec3(.0031308)),vec3(.41667))-.055,step(.0031308,c));
float l=dot(c,vec3(.2126,.7152,.0722));c=l+(c-l)*g.y*mix(.74,1.,smoothstep(.03,.36,l));c+=vec3(-.002,.0,.012)*(1.-smoothstep(.0,.30,l));c*=mix(vec3(.97,1.,1.05),vec3(1.02,1.,.975),smoothstep(.08,.7,l));
vec2 q=v-.5;c*=1.-.2*smoothstep(.35,1.,length(q*vec2(1.15,1.)));c+=(fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))))-.5)/255.;gl_FragColor=vec4(clamp(c,0.,1.),1.);}`);
    /* shade where things meet: under the golfer's feet, inside the trees, along the edge of the rough */
    const occ = mat({ d: { value: null }, ox: { value: new T.Vector2() }, pi: { value: new T.Matrix4() }, f: { value: 1 }, nf: { value: new T.Vector2() } }, `uniform sampler2D d;uniform mat4 pi;uniform float f;uniform vec2 nf,ox;
float z(vec2 u){float q=texture2D(d,u).r*2.-1.;return 2.*nf.x*nf.y/(nf.y+nf.x-q*(nf.y-nf.x));}
vec3 at(vec2 u,float e){vec4 p=pi*vec4(u*2.-1.,1.,1.);return p.xyz/-p.z*e;}
void main(){vec2 v0=(floor(v/ox)+.5)*ox;float e=z(v0);if(e>420.){gl_FragColor=vec4(1.);return;}vec2 dx=vec2(ox.x,0.),dy=vec2(0.,ox.y);vec3 P=at(v0,e),x0=P-at(v0-dx,z(v0-dx)),x1=at(v0+dx,z(v0+dx))-P,y0=P-at(v0-dy,z(v0-dy)),y1=at(v0+dy,z(v0+dy))-P,X=abs(x0.z)<abs(x1.z)?x0:x1,Y=abs(y0.z)<abs(y1.z)?y0:y1;if(max(abs(X.z),abs(Y.z))>.02+e*.012){gl_FragColor=vec4(1.);return;}vec3 N=normalize(cross(X,Y));if(dot(N,P)>0.)N=-N;
float R=clamp(e*.035,.28,2.4),s=clamp(R*f/e*.5,.003,.09),an=6.2832*fract(52.98*fract(dot(gl_FragCoord.xy,vec2(.0671,.00584)))),o=0.;vec2 as=vec2(pi[1][1]/pi[0][0],1.);
for(int i=0;i<12;i++){float r=(float(i)+.6)/12.,a=an+float(i)*2.4;vec2 u=(floor((v+vec2(cos(a),sin(a))*as*s*r)/ox)+.5)*ox;vec3 D=at(u,z(u))-P;float l=length(D);o+=max(0.,dot(N,D)/max(l,.001)-.2)*smoothstep(R*1.6,R*.3,l);}
gl_FragColor=vec4(vec3(mix(pow(clamp(1.-o/12.*2.1,0.,1.),1.25),1.,smoothstep(14.,42.,e))),1.);}`);
    const vc = new T.PerspectiveCamera(), pl = new T.Plane(), q4 = new T.Vector4(), fr = new T.Frustum(), fm = new T.Matrix4(), vp = new T.Vector3(), look = new T.Vector3(), qq = new T.Vector4();
    function reflect(scene, view) {
      const M = mirror, U = M.u; if (!S.mirror || !S.rays || !M.pools.length) { U.uMy.value.y = 0; return; }
      view.updateMatrixWorld(); fr.setFromProjectionMatrix(fm.multiplyMatrices(view.projectionMatrix, view.matrixWorldInverse)); let best = null, bd = 420; vp.setFromMatrixPosition(view.matrixWorld);
      for (const p of M.pools) { const b = p.m.geometry.boundingSphere, d = b.center.distanceTo(vp) - b.radius; if (d < bd && vp.y > p.y + .3 && fr.intersectsSphere(b)) { bd = d; best = p; } }
      if (!best) { U.uMy.value.y = 0; return; } if (U.uMy.value.y && U.uMy.value.x === best.y && tick++ % 2) return;
      if (!mir) mir = rt(W * (Real.ultra ? .6 : .45), H * (Real.ultra ? .6 : .45), { depthBuffer: true });
      const h = best.y; vc.position.set(vp.x, 2 * h - vp.y, vp.z); view.getWorldDirection(look); look.y *= -1; vc.up.set(0, 1, 0); vc.near = view.near; vc.far = view.far; vc.projectionMatrix.copy(view.projectionMatrix); vc.lookAt(vp.x + look.x, vc.position.y + look.y, vp.z + look.z); vc.updateMatrixWorld();
      U.uMat.value.set(.5, 0, 0, .5, 0, .5, 0, .5, 0, 0, .5, .5, 0, 0, 0, 1).multiply(vc.projectionMatrix).multiply(vc.matrixWorldInverse);
      pl.set(look.set(0, 1, 0), -h + .05).applyMatrix4(vc.matrixWorldInverse); q4.set(pl.normal.x, pl.normal.y, pl.normal.z, pl.constant); const e = vc.projectionMatrix.elements; qq.set((Math.sign(q4.x) + e[8]) / e[0], (Math.sign(q4.y) + e[9]) / e[5], -1, (1 + e[10]) / e[14]); q4.multiplyScalar(2 / q4.dot(qq)); e[2] = q4.x; e[6] = q4.y; e[10] = q4.z + 1; e[14] = q4.w; vc.projectionMatrixInverse.copy(vc.projectionMatrix).invert();
      for (const p of M.pools) p.m.visible = false; const sh = R.shadowMap.autoUpdate; R.shadowMap.autoUpdate = false; const off = M.skip.filter(m => m.visible); for (const m of off) m.visible = false; R.setRenderTarget(mir); R.render(scene, vc); for (const m of off) m.visible = true; R.shadowMap.autoUpdate = sh; for (const p of M.pools) p.m.visible = true; U.uMir.value = mir.texture; U.uMy.value.set(h, 1);
    }
    const black = new T.DataTexture(new Uint8Array(4), 1, 1); black.needsUpdate = true;
    function free() { mirror.u.uMy.value.y = 0; mirror.u.uMir.value = blank; if (main && main.depthTexture) main.depthTexture.dispose(); [main, rays, ao, mir, ...down, ...up].forEach(x => x && x.dispose()); main = rays = ao = mir = null; down = []; up = []; }
    function size() {
      const s = R.getDrawingBufferSize(new T.Vector2()); if (s.x === W && s.y === H && main && main.samples === S.samples) return; free(); W = s.x; H = s.y; main = rt(W, H, { depthBuffer: true, samples: S.samples, depthTexture: S.ao ? new T.DepthTexture(W, H, T.FloatType) : null }); if (S.ao) ao = rt(W >> 1, H >> 1);
      for (let i = 0; i < LV; i++) { down.push(rt(W >> i + 1, H >> i + 1)); if (i < LV - 1) up.push(rt(W >> i + 1, H >> i + 1)); } rays = rt(W >> 2, H >> 2);
    }
    const pass = (m, to) => { quad.material = m; R.setRenderTarget(to); R.render(sc, cam); };
    /* the camera's own movement smears what flies past, never the ball: the depth says where each spot was a moment ago. blur: { x, y, z } of the ball while it flies, else null */
    const now = new T.Matrix4(), old = new T.Matrix4(), bp = new T.Vector3(); let then = 0;
    function smear(view) {
      const u = fin.uniforms, t = performance.now(), dt = t - then; now.multiplyMatrices(view.projectionMatrix, view.matrixWorldInverse); const on = API.blur && main.depthTexture && dt > 4 && dt < 70; u.mb.value.w = 0;
      if (on) { u.d.value = main.depthTexture; u.mv.value.copy(old).multiply(view.matrixWorld).multiply(view.projectionMatrixInverse); bp.copy(API.blur).project(view); u.mb.value.set(bp.x * .5 + .5, bp.y * .5 + .5, .03, .5 * Math.min(1.5, 16.7 / dt)); } old.copy(now); then = t;
    }
    const p3 = new T.Vector3();
    function render(scene, view) {
      size(); reflect(scene, view); const sh = R.shadowMap.autoUpdate; R.setRenderTarget(main); R.render(scene, view); R.shadowMap.autoUpdate = false; let kr = 0; const shade = ao && S.bloom; if (shade) { const u = occ.uniforms; u.d.value = main.depthTexture; u.pi.value.copy(view.projectionMatrixInverse); u.f.value = view.projectionMatrix.elements[5]; u.ox.value.set(1 / W, 1 / H); u.nf.value.set(view.near, view.far); pass(occ, ao); }
      if (S.bloom) {
        bright.uniforms.t.value = main.texture; bright.uniforms.px.value.set(1 / W, 1 / H); pass(bright, down[0]);
        for (let i = 1; i < LV; i++) { dn.uniforms.t.value = down[i - 1].texture; dn.uniforms.px.value.set(1 / down[i - 1].width, 1 / down[i - 1].height); pass(dn, down[i]); }
        let last = down[LV - 1]; for (let i = LV - 2; i >= 0; i--) { us.uniforms.t.value = last.texture; us.uniforms.b.value = down[i].texture; us.uniforms.px.value.set(1 / last.width, 1 / last.height); pass(us, up[i]); last = up[i]; }
        if (S.rays) { p3.copy(SUN).multiplyScalar(5000).add(view.position); const ahead = p3.clone().sub(view.position).dot(view.getWorldDirection(new T.Vector3())) > 0; p3.project(view); const x = p3.x * .5 + .5, y = p3.y * .5 + .5, off = Math.max(0, Math.max(-x, x - 1, -y, y - 1)); if (ahead && off < .45) { kr = .2 * (1 - off / .45); ray.uniforms.t.value = down[1].texture; ray.uniforms.s.value.set(x, y); pass(ray, rays); } }
      }
      const u = fin.uniforms; u.t.value = main.texture; u.ok.value = shade ? 1 : 0; u.o.value = shade ? ao.texture : black; u.b.value = S.bloom ? up[0].texture : black; u.r.value = kr ? rays.texture : black; if (Real.on) u.g.value.set(1, .95); u.k.value.set(S.bloom ? Real.on ? .045 : .085 : 0, kr, Real.on ? Real.time.exposure : API.exposure); u.px.value.set(1 / W, 1 / H); smear(view); pass(fin, null); u.mb.value.w = 0; R.shadowMap.autoUpdate = sh;
    }
    /* a second, small picture over the finished frame: x, y (from the bottom left), w and h in the canvas's own pixels. It uses the same target and the same colours, so nothing new has to be prepared */
    const sv = new T.Vector4(), sp = new T.Vector4();
    function peek(scene, view, x, y, w, h) {
      if (!main || w < 2 || h < 2 || x < 0 || y < 0 || x + w > W || y + h > H) return; const sh = R.shadowMap.autoUpdate, my = mirror.u.uMy.value.y, u = fin.uniforms, k = u.k.value.clone(), r = R.getPixelRatio(); R.shadowMap.autoUpdate = false; mirror.u.uMy.value.y = 0;
      main.viewport.set(x, y, w, h); main.scissor.set(x, y, w, h); main.scissorTest = true; R.setRenderTarget(main); R.render(scene, view); main.viewport.set(0, 0, W, H); main.scissor.set(0, 0, W, H); main.scissorTest = false;
      u.t.value = main.texture; u.ok.value = 0; u.o.value = u.b.value = u.r.value = black; u.k.value.x = u.k.value.y = 0; R.getScissor(sv); R.getViewport(sp); const st = R.getScissorTest(); R.setScissor(x / r, y / r, w / r, h / r); R.setScissorTest(true); pass(fin, null); R.setScissor(sv); R.setViewport(sp); R.setScissorTest(st);
      u.k.value.copy(k); mirror.u.uMy.value.y = my; R.shadowMap.autoUpdate = sh;
    }
    /* the picture that stays keeps its own copy, so it need not be drawn again for every frame: again says when. It is smoothed like the big one */
    let keep = null; function hold(scene, view, x, y, w, h, again) {
      if (!main || w < 2 || h < 2 || x < 0 || y < 0 || x + w > W || y + h > H) return; const sh = R.shadowMap.autoUpdate, my = mirror.u.uMy.value.y, u = fin.uniforms, k = u.k.value.clone(), px = u.px.value.clone(), r = R.getPixelRatio(); R.shadowMap.autoUpdate = false; mirror.u.uMy.value.y = 0;
      if (keep && (keep.width !== w || keep.height !== h || keep.samples !== S.samples)) { keep.dispose(); keep = null; } if (!keep) { keep = rt(w, h, { depthBuffer: true, samples: S.samples }); again = true; } if (again) { R.setRenderTarget(keep); R.render(scene, view); }
      u.t.value = keep.texture; u.ok.value = 0; u.o.value = u.b.value = u.r.value = black; u.k.value.x = u.k.value.y = 0; u.px.value.set(1 / w, 1 / h); R.setRenderTarget(null); R.getScissor(sv); R.getViewport(sp); const st = R.getScissorTest(); R.setViewport(x / r, y / r, w / r, h / r); R.setScissor(x / r, y / r, w / r, h / r); R.setScissorTest(true); pass(fin, null); R.setScissor(sv); R.setViewport(sp); R.setScissorTest(st);
      u.k.value.copy(k); u.px.value.copy(px); mirror.u.uMy.value.y = my; R.shadowMap.autoUpdate = sh;
    }
    const drop = () => { if (keep) keep.dispose(); keep = null; };
    const API = { render, peek, hold, drop, set: S, exposure: 1.72, blur: null, ok() { R.setRenderTarget(main); const g = gl.checkFramebufferStatus(gl.FRAMEBUFFER) === gl.FRAMEBUFFER_COMPLETE; R.setRenderTarget(null); return g; } }; return API;
  }
  /* late light from the side: long shadows, and leaves lit from behind. x and z point from the tee to the green */
  function aim(x, z, k) { const a = Math.atan2(x, -z) + k; const e = (Real.on ? Real.time.high : 33) / 57.2958; SUN.set(Math.sin(a) * Math.cos(e), Math.sin(e), -Math.cos(a) * Math.cos(e)); }
  return { make, SUN, aim, mirror };
})();
