/* What the course is made of: leaves, bark, grass, water, sky and the golfer. Every texture is drawn here, nothing is downloaded. */
const Scenery = (() => {
  const T = THREE, LITE = Real.lite, SUN = Effects.SUN, clock = { value: 0 };
  function rng(seed) { let a = seed >>> 0; return () => { a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
  const canvas = (w, h) => Object.assign(document.createElement('canvas'), { width: w, height: h });
  const NOISE = `float hh(vec2 p){p=fract(p*vec2(.1031,.1030));p+=dot(p,p.yx+33.33);return fract((p.x+p.y)*p.x*p.y*7.13+p.x*3.1);}
float nn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(hh(i),hh(i+vec2(1,0)),f.x),mix(hh(i+vec2(0,1)),hh(i+vec2(1,1)),f.x),f.y);}
float fbm(vec2 p){float a=.5,s=0.;for(int i=0;i<${LITE ? 4 : 5};i++){s+=a*nn(p);p=mat2(1.62,1.18,-1.18,1.62)*p;a*=.5;}return s;}\n`;
  const SKY = `#ifndef USE_FOG
uniform vec3 uSun;
#endif
#define SUN uSun
vec3 air(vec3 d){float y=max(d.y,0.);vec3 c=mix(vec3(.62,.80,.95),vec3(.035,.17,.58),pow(smoothstep(0.,.62,y),.55));float k=max(dot(d,SUN),0.);c=mix(c,vec3(1.25,.98,.68),pow(k,3.)*.34*(1.-smoothstep(0.,.55,y)));return c+vec3(1.,.82,.55)*(pow(k,12.)*.22+pow(k,110.)*.5);}\n`;

  /* the photographed sky, turned so that its sun stands where ours does */
  const PHOTO = () => `#ifndef USE_FOG
uniform vec3 uSun;
#endif
#define SUN uSun
uniform sampler2D uSky;uniform vec4 uSk;
vec3 air(vec3 d){d=normalize(d);float u=(atan(d.x,-d.z)-atan(uSun.x,-uSun.z))/6.2831853+uSk.x,v=acos(clamp(d.y,-1.,1.))/3.14159265;vec3 c=texture2D(uSky,vec2(u,1.-min(v/.53125,.985))).rgb;c=c/(1.12-c)*uSk.y;${Worlds.now ? Worlds.now.sky : ''}return c;}\n`;
  const skyU = () => Real.on ? { uSky: { value: Real.tex.sky }, uSk: { value: new T.Vector4(Real.time.at, Real.time.gain, 0, 0) } } : {};

  /* leaf atlas, 2 x 2 cells: broad leaves, palm frond, needles, and bark beside a grass tuft */
  let ATLAS;
  function atlas() {
    if (Real.on) return Real.tex.leaf; if (ATLAS) return ATLAS; const N = 1024, H = N / 2, c = canvas(N, N), g = c.getContext('2d', { willReadFrequently: true }), R = rng(5);
    const grey = v => { v = Math.max(0, Math.min(255, v | 0)); return `rgb(${v},${v},${v})`; };
    const leaf = (x, y, l, w, a, v) => { g.save(); g.translate(x, y); g.rotate(a); const q = g.createLinearGradient(-w, 0, w, 0); q.addColorStop(0, grey(v * .8)); q.addColorStop(.5, grey(v)); q.addColorStop(1, grey(v * 1.12)); g.fillStyle = q; g.beginPath(); g.moveTo(0, 0); g.bezierCurveTo(w, l * .25, w * .8, l * .7, 0, l); g.bezierCurveTo(-w * .8, l * .7, -w, l * .25, 0, 0); g.fill(); g.strokeStyle = grey(v + 30); g.lineWidth = 1.1; g.beginPath(); g.moveTo(0, 0); g.lineTo(0, l * .9); g.stroke(); g.restore(); };
    // a spray of twigs with leaves down both sides, open enough to see the sky through
    for (let k = 0; k < 21; k++) { const a0 = k * 2.399 + R() * .5, q = k / 21, len = 150 + R() * 82, bend = (R() - .5) * .9; let x = H / 2 + Math.cos(a0) * 14, y = H / 2 + Math.sin(a0) * 14, a = a0; const n = 9; for (let i = 0; i < n; i++) { const st = len / n; g.strokeStyle = grey(70 + q * 40); g.lineWidth = 3.4 - i * .3; g.beginPath(); g.moveTo(x, y); x += Math.cos(a) * st; y += Math.sin(a) * st; a += bend / n; g.lineTo(x, y); g.stroke(); const v = 92 + q * 74 + R() * 46 + i * 3; for (const s of [-1, 1]) leaf(x, y, 34 + R() * 17 - i * .8, 9.5 + R() * 3.5, a - Math.PI / 2 + s * (.75 + R() * .55), v + s * 9); if (i === n - 1) leaf(x, y, 40, 11, a - Math.PI / 2, v + 10); } }
    g.save(); g.translate(H, 0); g.strokeStyle = grey(195); g.lineWidth = 8; g.beginPath(); g.moveTo(H / 2, H - 2); g.lineTo(H / 2, 10); g.stroke();
    for (let i = 0; i < 96; i++) { const t = i / 95, y = H - 26 - t * 470, l = 226 * Math.sin(Math.PI * Math.min(1, .17 + t * .83)) ** .55 + 16; for (const s of [-1, 1]) leaf(H / 2, y, Math.min(l, 244) * (.86 + R() * .16), 4.7, (s > 0 ? -1 : 1) * (Math.PI / 2 + .62 + t * .35 + R() * .08), 118 + R() * 92); } g.restore();
    g.save(); g.translate(0, H); g.lineCap = 'round'; for (let i = 0; i < 1150; i++) { const a = R() * 6.283, r = Math.sqrt(R()) * 168, x = H / 2 + Math.cos(a) * r, y = H / 2 + Math.sin(a) * r, b = a + (R() - .5) * 1.4, l = 30 + R() * 46; g.strokeStyle = grey(88 + i / 21 + R() * 52); g.lineWidth = 2.1 + R() * 1.3; g.beginPath(); g.moveTo(x, y); g.lineTo(x + Math.cos(b) * l, y + Math.sin(b) * l + 5); g.stroke(); } g.restore();
    g.save(); g.translate(H, H); g.fillStyle = grey(170); g.fillRect(0, 0, 128, H); g.lineCap = 'round'; for (let i = 0; i < 900; i++) { g.strokeStyle = grey(70 + R() * 165); g.globalAlpha = .28; g.lineWidth = 1 + R() * 3; let x = R() * 128, y = R() * H; g.beginPath(); g.moveTo(x, y); for (let k = 0; k < 4; k++) { x += (R() - .5) * 9; y += 9 + R() * 14; g.lineTo(Math.min(126, x), y); } g.stroke(); } g.globalAlpha = 1;
    for (let i = 0; i < 150; i++) { const x = 168 + R() * 312, l = 180 + R() * 300, b = (x - 324) * .45 + (R() - .5) * 80, v = 120 + R() * 120, gr = g.createLinearGradient(0, H, 0, H - l); gr.addColorStop(0, grey(v * .55)); gr.addColorStop(1, grey(v)); g.fillStyle = gr; g.beginPath(); g.moveTo(x - 4.4, H); g.quadraticCurveTo(x + b * .3 - 4, H - l * .6, Math.max(144, Math.min(508, x + b)), H - l); g.quadraticCurveTo(x + b * .3 + 4, H - l * .6, x + 4.4, H); g.fill(); } g.restore();
    // clear pixels keep a leaf grey, so edges never fade to black
    const d = g.getImageData(0, 0, N, N).data, o = new Uint8Array(N * N * 4); for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) { const i = (y * N + x) * 4, j = ((N - 1 - y) * N + x) * 4, a = d[i + 3], v = a > 40 ? d[i] : 150; o[j] = o[j + 1] = o[j + 2] = v; o[j + 3] = a; }
    ATLAS = new T.DataTexture(o, N, N); ATLAS.colorSpace = T.SRGBColorSpace; ATLAS.generateMipmaps = true; ATLAS.minFilter = T.LinearMipmapLinearFilter; ATLAS.magFilter = T.LinearFilter; ATLAS.anisotropy = 8; ATLAS.needsUpdate = true; return ATLAS;
  }
  const CELL = { broad: [0, .5, .5, 1], palm: [.5, .5, 1, 1], needle: [0, 0, .5, .5], bark: [.51, .02, .61, .48], tuft: [.64, .003, .997, .5] };

  /* repeating close-up grass: red is mown turf, green is rough, blue is sand */
  let TURF;
  function turf() {
    if (TURF) return TURF; const N = 512, R = rng(11), px = new Uint8Array(N * N * 4), lay = n => {
      const c = canvas(N, N), g = c.getContext('2d', { willReadFrequently: true }); g.fillStyle = 'rgb(118,118,118)'; g.fillRect(0, 0, N, N); g.lineCap = 'round';
      const many = [9000, 5200, 7000][n]; for (let i = 0; i < many; i++) { const x = R() * N, y = R() * N, v = 60 + R() * 140 | 0; g.strokeStyle = g.fillStyle = `rgba(${v},${v},${v},${n === 2 ? .5 : .75})`; const a = n ? R() * 6.283 : -1.57 + (R() - .5) * 1.5, l = n ? 12 + R() * 20 : 5 + R() * 8, s = n === 2 ? 1 + R() * 1.6 : 0;
        for (const ox of [-N, 0, N]) for (const oy of [-N, 0, N]) { const X = x + ox, Y = y + oy; if (X < -40 || Y < -40 || X > N + 40 || Y > N + 40) continue; g.beginPath(); if (n === 2) { g.arc(X, Y, s, 0, 7); g.fill(); } else { g.lineWidth = n ? 2.4 : 1.5; g.moveTo(X, Y); g.lineTo(X + Math.cos(a) * l, Y + Math.sin(a) * l); g.stroke(); } } }
      const d = g.getImageData(0, 0, N, N).data; let m = 0; for (let i = 0; i < d.length; i += 4) m += d[i]; m /= N * N; for (let i = 0; i < d.length; i += 4) px[i + n] = Math.max(0, Math.min(255, 128 + (d[i] - m) * 1.15)); };
    lay(0); lay(1); lay(2); for (let i = 3; i < px.length; i += 4) px[i] = 255;
    TURF = new T.DataTexture(px, N, N); TURF.wrapS = TURF.wrapT = T.RepeatWrapping; TURF.generateMipmaps = true; TURF.minFilter = T.LinearMipmapLinearFilter; TURF.magFilter = T.LinearFilter; TURF.anisotropy = 8; TURF.needsUpdate = true; return TURF;
  }
  let WHITE; const white = () => { if (!WHITE) { WHITE = new T.DataTexture(new Uint8Array([255, 255, 255, 255]), 1, 1); WHITE.needsUpdate = true; } return WHITE; };
  /* shade: a picture of the tree shadows, used beyond the reach of the real ones */
  function ground(mat, far, shade) {
    const w = Worlds.now; mat.onBeforeCompile = sh => {
      if (w && far) return wild(sh, w); if (Real.on && !far) return photo(sh, shade, w); sh.uniforms.uD = { value: turf() }; sh.uniforms.uS = { value: shade || white() };
      sh.vertexShader = 'varying vec3 vW;varying float vNy;\n' + sh.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nvW=position;vNy=normal.y;');
      sh.fragmentShader = 'varying vec3 vW;varying float vNy;uniform sampler2D uD,uS;\n' + NOISE + (w ? w.ground : '') + sh.fragmentShader.replace('#include <map_fragment>', far ? `
        float land=smoothstep(.2,1.5,vW.y+1.);float cn=nn(vW.xz*.05)*.45+nn(vW.xz*.021)*.35+nn(vW.xz*.16)*.2;float patchy=smoothstep(.52,.66,nn(vW.xz*.0031+3.));
        diffuseColor.rgb=mix(diffuseColor.rgb,mix(diffuseColor.rgb*(.35+1.2*cn),vec3(.13,.17,.06)*(.7+.6*cn),patchy*.75),land);float sand=1.;vec2 bmp=vec2(0.);` : `
        float dd=length(vW-cameraPosition),near=1.-smoothstep(12.,90.,dd);
        vec2 wob=(vec2(nn(vW.xz*2.3),nn(vW.zx*2.3+9.))-.5)*.0009*near;
        vec4 mc=texture2D(map,vMapUv+wob);
        float sand=smoothstep(-.02,.05,mc.r-mc.g),rough=1.-smoothstep(.12,.17,mc.g+mc.r*.2),t=0.;
        vec2 uv1=vW.xz*.62;vec3 d1=texture2D(uD,uv1).rgb,d2=texture2D(uD,mat2(.8,-.6,.6,.8)*vW.xz*.13).rgb,d3=texture2D(uD,mat2(.6,.8,-.8,.6)*vW.xz*.027).rgb,d0=texture2D(uD,mat2(.3,.95,-.95,.3)*vW.xz*2.1).rgb;
        float n0=1.-smoothstep(2.,14.,dd),n1=1.-smoothstep(5.,42.,dd);
        vec3 d=(d0-.5)*n0*.8+(d1-.5)*n1*.95+(d2-.5)*(1.-smoothstep(30.,170.,dd))*.75+(d3-.5)*.5;
        t=mix(mix(d.r*.8,d.g*1.45,rough),d.b*.4,sand);
        vec2 bmp=vec2(0.);if(n1>.01){vec2 e=vec2(.004,0.);vec3 q=mix(mix(vec3(1.,0.,0.),vec3(0.,1.,0.),rough),vec3(0.,0.,1.),sand);float h0=dot(d1,q);bmp=(h0-vec2(dot(texture2D(uD,uv1+e.xy).rgb,q),dot(texture2D(uD,uv1+e.yx).rgb,q)))*n1*mix(1.5,1.1,sand);}
        if(mc.b>mc.r*1.6)mc.rgb=vec3(.035,.085,.07);
        float big=nn(vW.xz*.045)*.6+nn(vW.xz*.17)*.4,dry=smoothstep(.5,.85,nn(vW.xz*.09+7.));
        mc.rgb*=1.+t; mc.rgb*=mix(mix(.9+.2*big,.66+.62*big,rough),1.,sand);
        mc.rgb=mix(mc.rgb,mc.rgb*vec3(1.3,1.05,.7),(1.-sand)*dry*mix(.22,.75,rough));${w ? 'mc.rgb=mix(mc.rgb,wildC(vW,vNy,dd)*(1.+t*.6),rough*(1.-sand));' : ''}
        float ps=texture2D(uS,vMapUv).r;
        #if defined( USE_SHADOWMAP ) && NUM_DIR_LIGHT_SHADOWS > 1
        ps=mix(ps,1.,inWide());
        #endif
        diffuseColor*=mc;`).replace('#include <normal_fragment_begin>', '#include <normal_fragment_begin>\nnormal=normalize(normal+(viewMatrix*vec4(bmp.x,0.,bmp.y,0.)).xyz);').replace('#include <lights_fragment_end>', '#include <lights_fragment_end>\n' + (far ? '' : 'reflectedLight.directDiffuse*=ps;\n' + THRU(.5, 'ps*(1.-sand)')));
    }; mat.customProgramCacheKey = () => 'ground' + !!far + Real.on + (w ? w.id : ''); return mat;
  }
  /* The painted map says what grows where and in what colour. The photographs, stored as light and dark round an average of one, say what it looks like up close.
     Each is laid twice at different sizes and angles, mixed in patches, so the eye finds no repeat. */
  /* the land beyond the course in another part of the world: coloured by height, steepness and place, its light broken up by small ridges */
  function wild(sh, w) {
    sh.vertexShader = 'varying vec3 vW;varying float vNy;\n' + sh.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nvW=position;vNy=normal.y;');
    sh.fragmentShader = 'varying vec3 vW;varying float vNy;\n' + NOISE + w.ground + 'float hB(vec3 p){return fbm(vec2(p.x+p.y*.7,p.z-p.y*.6)*' + w.bumpAt + ');}\n' + sh.fragmentShader.replace('#include <color_fragment>', 'diffuseColor.rgb=wildC(vW,vNy,length(vW-cameraPosition));')
      .replace('#include <normal_fragment_begin>', `#include <normal_fragment_begin>\n{float e=.144/${w.bumpAt},h0=hB(vW);vec3 wn=vec3(h0-hB(vW+vec3(e,0.,0.)),0.,h0-hB(vW+vec3(0.,0.,e)))*${w.bump}/e*1.6;normal=normalize(normal+(viewMatrix*vec4(wn,0.)).xyz);}`);
  }
  /* where shoes, paws and the ball rest, the grass and the ground under them darken together: x, z, reach in metres, how dark */
  const press = Array.from({ length: 8 }, () => new T.Vector4(0, 0, 1, 0)), PRESS = 'uniform vec4 uPr[8];float pressed(vec2 p){float k=1.;for(int i=0;i<8;i++){vec2 d=(p-uPr[i].xy)/uPr[i].z;k*=1.-uPr[i].w*exp(-dot(d,d)*2.);}return k;}\n', pressing = () => Real.on && !LITE && !Real.tv;
  function photo(sh, shade, w) {
    for (const k of ['mown', 'rough', 'sand', 'wild']) sh.uniforms['u_' + k] = { value: Real.tex[k] }; sh.uniforms.uS = { value: shade || white() };
    sh.vertexShader = 'varying vec3 vW;varying float vNy;\n' + sh.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nvW=position;vNy=normal.y;');
    sh.fragmentShader = 'varying vec3 vW;varying float vNy;uniform sampler2D u_mown,u_rough,u_sand,u_wild,uS;\n' + NOISE + (w ? w.ground : '') + `vec3 ph(sampler2D s,vec2 p){vec3 t=texture2D(s,p).rgb;return t*t*4.;}
float lum(vec3 c){return dot(c,vec3(.3,.6,.1));}
vec3 lay(sampler2D s,vec2 p,float m){return ${LITE ? 'ph(s,p)' : 'mix(ph(s,p),ph(s,mat2(.78,-.62,.62,.78)*p*.61+.37),m)'};}\n` + sh.fragmentShader.replace('#include <map_fragment>', `
        float dd=length(vW-cameraPosition);vec2 wob=(vec2(nn(vW.xz*1.3),nn(vW.zx*1.3+9.))-.5)*.00026*(1.-smoothstep(12.,90.,dd));
        vec4 mc=texture2D(map,vMapUv+wob);float sand=smoothstep(-.02,.05,mc.r-mc.g),rough=1.-smoothstep(.085,.125,mc.g+mc.r*.15),mud=step(mc.g*1.5,mc.b);
        if(mc.b>mc.r*1.6)mc.rgb=vec3(.03,.055,.045);
        float patchy=smoothstep(.3,.7,nn(vW.xz*.31)),big=nn(vW.xz*.045)*.6+nn(vW.xz*.17)*.4;
        vec3 m=vec3(1.);
        vec2 bmp=vec2(0.);float nb=1.-smoothstep(5.,46.,dd),hgt=1.;
        if(rough<.99&&sand<.99){vec2 p=vW.xz*.93;m=mix(lay(u_mown,p,patchy),lay(u_mown,vW.xz*.31+.6,patchy),.35+.5*smoothstep(10.,45.,dd));${LITE ? '' : 'if(nb>.01){float e=.0035,h0=lum(ph(u_mown,p));bmp=vec2(h0-lum(ph(u_mown,p+vec2(e,0.))),h0-lum(ph(u_mown,p+vec2(0.,e))))*nb*(1.-rough)*(1.-sand)*1.1;hgt=mix(1.,smoothstep(.25,1.15,h0),nb*.6*(1.-rough));}'}}
        if(rough>.01){vec3 q=lay(u_rough,vW.xz*.42,patchy);q*=mix(vec3(1.),ph(u_rough,vW.xz*.071+.2),.55*smoothstep(6.,40.,dd));m=mix(m,q,rough);${LITE ? '' : 'if(nb>.01){vec2 p=vW.xz*.42;float e=.005,h0=lum(ph(u_rough,p));bmp+=vec2(h0-lum(ph(u_rough,p+vec2(e,0.))),h0-lum(ph(u_rough,p+vec2(0.,e))))*nb*rough*1.7;hgt*=mix(1.,smoothstep(.1,1.1,h0),nb*.75*rough);}'}}
        if(sand>.01){m=mix(m,mix(vec3(1.),lay(u_sand,vW.xz*.33,patchy),1.35),sand);vec2 p=vW.xz*.33;float e=.006,h0=lum(ph(u_sand,p));bmp+=vec2(h0-lum(ph(u_sand,p+vec2(e,0.))),h0-lum(ph(u_sand,p+vec2(0.,e))))*nb*sand*2.2;
          float rk=vW.x*.8+vW.z*.6+nn(vW.xz*.6)*1.1,rn=1.-smoothstep(8.,60.,dd);bmp+=vec2(.8,.6)*cos(rk*52.)*.16*sand*rn;m*=mix(vec3(1.),vec3(.93+.1*sin(rk*52.)),sand*rn);}
        vec3 w=ph(u_wild,vW.xz*.047);
        float bare=rough*smoothstep(.6,.86,nn(vW.xz*.075+7.)+.25*(w.r-w.g));
        mc.rgb=mix(mc.rgb,vec3(.13,.12,.055),bare*.4);
        mc.rgb*=m*mix(vec3(1.),w,(1.-sand)*mix(.16,.5,rough));
        mc.rgb*=mix(mix(.92+.16*big,.72+.52*big,rough),1.,sand);
        ${w ? '' : `{float cl=nn(vW.xz*2.1)*.55+nn(vW.xz*6.3+3.)*.45,fa=1.-smoothstep(40.,190.,dd);vec3 g=lum(mc.rgb)*mix(vec3(.80,1.24,.34),vec3(1.04,1.20,.42),smoothstep(.35,.75,big));mc.rgb=mix(mc.rgb,g*1.42*(1.-.55*fa*smoothstep(.62,.25,cl))*(1.+.25*fa*smoothstep(.55,.85,cl)),rough*(1.-sand)*.82*(1.-mud));}`}
        ${w ? `mc.rgb=mix(mc.rgb*mix(${w.grass},${w.sand},sand),wildC(vW,vNy,dd)*mix(vec3(1.),m,.6),rough*(1.-sand));` : ''}
        ${w ? '' : `if(rough<.99&&sand<.99){float dry=smoothstep(.45,.85,nn(vW.xz*.11+3.)*.6+nn(vW.xz*.52)*.4),fk=(1.-rough)*(1.-sand);float l=lum(mc.rgb);mc.rgb=mix(mc.rgb,l*vec3(1.22,1.06,.50),fk*(.34+.36*dry));mc.rgb*=1.+fk*.30*(nn(vW.xz*3.3)*.6+nn(vW.xz*9.)*.4-.5)*(1.-smoothstep(30.,120.,dd));}`}
        float ps=texture2D(uS,vMapUv).r;
        #if defined( USE_SHADOWMAP ) && NUM_DIR_LIGHT_SHADOWS > 1
        ps=mix(ps,1.,inWide());
        #endif
        diffuseColor*=vec4(mc.rgb,1.);`).replace('#include <lights_fragment_end>', '#include <lights_fragment_end>\nreflectedLight.directDiffuse*=ps;\n#if NUM_DIR_LIGHTS > 0\n{vec3 L=directionalLights[0].direction,V=normalize(vViewPosition),H=normalize(L+V);float gz=pow(1.-max(dot(normal,V),0.),3.),bl=(1.-sand)*(.35+.65*hgt),sh=pow(max(dot(normal,H),0.),18.)*(.25+gz);\nfloat wsh=ps;\n#if defined( USE_SHADOWMAP ) && NUM_DIR_LIGHT_SHADOWS > 1\nwsh*=wideShade();\n#endif\nreflectedLight.directDiffuse+=directionalLights[0].color*vec3(.9,1.,.62)*sh*bl*.030*wsh;}\n#endif\nreflectedLight.indirectDiffuse*=mix(.55,1.05,hgt);\n' + THRU(.34, 'ps*(1.-sand)*(.4+.6*hgt)')).replace('#include <normal_fragment_begin>', '#include <normal_fragment_begin>\nnormal=normalize(normal+(viewMatrix*vec4(bmp.x,0.,bmp.y,0.)).xyz);');
    if (pressing()) { sh.uniforms.uPr = { value: press }; sh.fragmentShader = PRESS + sh.fragmentShader.replace('#include <opaque_fragment>', 'outgoingLight*=pressed(vW.xz);\n#include <opaque_fragment>'); }
  }

  /* ---------- trees made of leaf cards ---------- */
  function maker() {
    const P = [], N = [], U = [], C = [], c = new T.Color();
    const quad = (o, ax, ay, cell, nrm, col, bend = 0) => {     // o is the middle; ax and ay are half sides
      const v = [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([a, b]) => [o.x + ax.x * a + ay.x * b, o.y + ax.y * a + ay.y * b, o.z + ax.z * a + ay.z * b]), [u0, v0, u1, v1] = cell, uv = [[u0, v0], [u1, v0], [u1, v1], [u0, v1]];
      for (const i of [0, 1, 2, 0, 2, 3]) { P.push(...v[i]); U.push(...uv[i]); const n = nrm(v[i]); N.push(n.x, n.y, n.z); const k = col(v[i]); C.push(k.r, k.g, k.b); }
    };
    const limb = (a, b, r0, r1, dark, lite, n = 7, own) => { const A = new T.Vector3(...a), B = new T.Vector3(...b), l = A.distanceTo(B), g = new T.CylinderGeometry(r1, r0, l, n, 1, true).toNonIndexed(), q = new T.Quaternion().setFromUnitVectors(new T.Vector3(0, 1, 0), B.clone().sub(A).normalize()); g.applyQuaternion(q).translate((A.x + B.x) / 2, (A.y + B.y) / 2, (A.z + B.z) / 2); const p = g.attributes.position, m = g.attributes.normal, u = g.attributes.uv, [u0, v0, u1, v1] = CELL.bark, D = new T.Color(dark), L = new T.Color(lite); for (let i = 0; i < p.count; i++) { P.push(p.getX(i), p.getY(i), p.getZ(i)); N.push(m.getX(i), m.getY(i), m.getZ(i)); U.push(u0 + (u1 - u0) * u.getX(i), v0 + (v1 - v0) * u.getY(i)); own ? c.set(own) : Real.on ? c.setScalar(.42 + .5 * u.getY(i)) : c.copy(D).lerp(L, u.getY(i)); C.push(c.r, c.g, c.b); } };
    const crown = (R, lobes, count, size, cell, lo, hi, y0, y1) => {
      const Lo = new T.Color(lo), Hi = new T.Color(hi); if (Real.on) { const w = Hi.r / Hi.g; Lo.setRGB(.15, .17, .16); Hi.setRGB(.62 + w * .3, .84, .78 + .2 * w); } const tot = lobes.reduce((s, l) => s + l[3] * l[3], 0), mid = new T.Vector3(...lobes.reduce((s, l) => [s[0] + l[0] / lobes.length, s[1] + l[1] / lobes.length, s[2] + l[2] / lobes.length], [0, 0, 0]));
      for (const [x, y, z, r, sy] of lobes) { const n = Math.max(7, Math.round(count * r * r / tot)), o = new T.Vector3(x, y, z); for (let i = 0; i < n; i++) {
        const h = 1 - 2 * (i + .5) / n, a = i * 2.399 + R(), s = Math.sqrt(1 - h * h), dir = new T.Vector3(Math.cos(a) * s, h, Math.sin(a) * s); if (h < -.55 && R() < .6) continue; const k = r * (Real.on ? .5 + R() * .62 : .7 + R() * .28), p = new T.Vector3(x + dir.x * k, y + dir.y * k * sy, z + dir.z * k);
        const face = dir.clone().multiplyScalar(.9).add(new T.Vector3(R() - .5, R() - .5, R() - .5).multiplyScalar(1.5)).normalize(), ax = new T.Vector3(0, 1, 0).cross(face).normalize(), ay = face.clone().cross(ax), roll = R() * 6.283, sz = size * r * (.75 + R() * .5), X = ax.clone().multiplyScalar(Math.cos(roll) * sz).addScaledVector(ay, Math.sin(roll) * sz), Y = ax.multiplyScalar(-Math.sin(roll) * sz).addScaledVector(ay, Math.cos(roll) * sz);
        const jit = .82 + R() * .36; quad(p, X, Y, CELL[cell], v => new T.Vector3((v[0] - x) / r, (v[1] - y) / (r * sy) + .25, (v[2] - z) / r).normalize().add(new T.Vector3(v[0] - mid.x, (v[1] - mid.y) * 1.4, v[2] - mid.z).normalize().multiplyScalar(.7)).normalize().addScaledVector(face, Real.on ? .75 : 0).normalize(), v => { const t = Math.max(0, Math.min(1, (v[1] - y0) / (y1 - y0))), e = Math.min(1, Math.hypot((v[0] - x) / r, (v[1] - y) / (r * sy), (v[2] - z) / r)); return c.copy(Lo).lerp(Hi, t * .75 + .25 * e).multiplyScalar(jit * (.6 + .4 * e)); });
      } } };
    const done = () => { const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new T.Float32BufferAttribute(N, 3)); g.setAttribute('uv', new T.Float32BufferAttribute(U, 2)); g.setAttribute('color', new T.Float32BufferAttribute(C, 3)); return g; };
    return { quad, limb, crown, done };
  }
  const SPREAD = [6.3, 4.3, 3.6, 1.9, 1.5, 4.2], TALL = [7.4, 7, 9.2, 6.4, .8, 5];     // for the shadows painted under them
  function trees(lod) {                        // rain tree, angsana, coconut palm, casuarina, shrub, oil palm
    const out = [], near = !lod, more = Real.on && !LITE, n = (a, b) => near ? LITE ? Math.round(a * .58) : more ? Math.round(a * 1.5) : a : more ? Math.round(b * 2.3) : b, sz = near ? LITE ? 1.24 : more ? .86 : 1 : more ? 1.25 : 1.8;
    { const m = maker(), R = rng(21); m.limb([0, -.5, 0], [.12, 2.5, .05], .4, .25, '#2a2622', '#565047', 9); const L = []; for (let k = 0; k < 9; k++) { const a = k * .698 + R() * .3, r = 2.9 + R() * 1.9; L.push([Math.cos(a) * r, 5.7 + R() * 1.7, Math.sin(a) * r, 1.3 + R() * .95, .6]); } for (let k = 0; k < 5; k++) { const a = k * 1.257 + .4; L.push([Math.cos(a) * 1.9, 7.3 + R() * 1.1, Math.sin(a) * 1.9, 1.55 + R() * .6, .62]); } L.push([.3, 8.5, -.2, 1.5, .65]);
      if (!near) for (const a of [.3, 2.4, 4.5]) m.limb([.1, 2.2, 0], [Math.cos(a) * 2.6, 6.4, Math.sin(a) * 2.6], .27, .1, '#474139', '#3a342b', 4);
      if (near) for (let k = 0; k < 6; k++) { const a = k * 1.05 + .2, e = [Math.cos(a) * 1.7, 4.7 + R() * .5, Math.sin(a) * 1.7]; m.limb([.12, 2.3, .05], e, .24, .13, '#474139', '#443d33', 6); for (const d of [-.35, .3]) m.limb(e, [Math.cos(a + d) * 2.9, 5.9, Math.sin(a + d) * 2.9], .12, .04, '#463b2e', '#3a3126', 4); }
      m.crown(R, L, n(270, 46), .46 * sz, 'broad', '#1b3012', '#86a048', 5.3, 9); out.push(m.done()); }
    { const m = maker(), R = rng(22); m.limb([0, -.5, 0], [0, 3.2, 0], .28, .17, '#282521', '#514b42', 8); const L = []; for (let k = 0; k < 11; k++) { const h = 1 - 2 * (k + .5) / 11, a = k * 2.399, q = Math.sqrt(1 - h * h); L.push([Math.cos(a) * q * 2.4 * (.75 + R() * .55), 6.3 + h * 2.6 + R() * .5, Math.sin(a) * q * 2.4 * (.75 + R() * .55), 1.05 + R() * .8, .88]); } L.push([0, 6.5, 0, 2.2, .95]);
      if (!near) m.limb([0, 3, 0], [0, 6, 0], .22, .1, '#443829', '#3b3024', 5);
      if (near) for (let k = 0; k < 6; k++) { const a = k * 1.05; m.limb([0, 2.9, 0], [Math.cos(a) * 1.8, 5.4 + (k % 3) * .7, Math.sin(a) * 1.8], .15, .05, '#443829', '#3b3024', 5); }
      m.crown(R, L, n(240, 40), .52 * sz, 'broad', '#16300f', '#6b9240', 3.8, 9.8); out.push(m.done()); }
    const palm = (seed, H, r0, K, len, w, A_, B_, sag, lean) => { const m = maker(), R = rng(seed); let a = [0, -.4, 0]; const S0 = 7; for (let i = 1; i <= S0; i++) { const t = i / S0, b = [lean * t * t, H * t, lean * .3 * t]; m.limb(a, b, r0 * (1.15 - .4 * (t - 1 / S0)), r0 * (1.15 - .4 * t), i % 2 ? '#524b40' : '#5f574b', i % 2 ? '#79705f' : '#716857', 9); a = b; } const top = new T.Vector3(...a), one = new T.Color(), A = new T.Color(A_), B = new T.Color(B_), dry = new T.Color('#8a7440'); if (Real.on) { A.setRGB(.42, .45, .4); B.setRGB(1.2, 1.12, .9); dry.setRGB(1.5, .95, .7); }
      for (let k = 0; k < K; k++) { const az = k * 2.399, u = k / K, up = 1.25 - u * 1.75, S = n(6, 3), l = len * (.85 + R() * .3), d = new T.Vector3(Math.cos(az), 0, Math.sin(az)), side = new T.Vector3(-d.z, 0, d.x), pt = t => top.clone().addScaledVector(d, l * t * Math.cos(up * .75) * (1 - .12 * t)).add(new T.Vector3(0, l * (t * Math.sin(up) - t * t * sag), 0));
        for (let q0 = 0; q0 < S; q0++) { const p0 = pt(q0 / S), p1 = pt((q0 + 1) / S), mid = p0.clone().add(p1).multiplyScalar(.5), ay = p1.clone().sub(p0).multiplyScalar(.5), [u0, v0, u1, v1] = CELL.palm, um = (u0 + u1) / 2, va = v0 + (v1 - v0) * q0 / S, vb = v0 + (v1 - v0) * (q0 + 1) / S; for (const q of [-1, 1]) { const ax = side.clone().multiplyScalar(q * w).add(new T.Vector3(0, -w * .55, 0)), o = mid.clone().add(ax), sh = .62 + .38 * q0 / S; m.quad(o, ax, ay, [um, va, q > 0 ? u1 : u0, vb], () => new T.Vector3(d.x * .45 + side.x * q * .35, .9, d.z * .45 + side.z * q * .35).normalize(), () => one.copy(A).lerp(B, Math.max(0, Math.min(1, up * .5 + .42))).lerp(dry, u > .9 ? .6 : 0).multiplyScalar(sh)); } } } return m; };
    out.push(palm(23, 9, .23, n(24, 13), 4.1, .52, '#3b6420', '#93b04e', .82, .9).done());
    { const m = maker(), R = rng(24); m.limb([0, -.4, 0], [0, 9.6, 0], .25, .04, '#33291f', '#4c3e30'); const L = [[0, 3.2, 0, 1.6, 1], [.35, 4.6, .2, 1.45, 1.05], [-.3, 5.9, -.2, 1.3, 1.1], [.2, 7.2, -.1, 1.1, 1.15], [-.1, 8.4, .1, .88, 1.25], [0, 9.6, 0, .66, 1.4], [0, 10.7, 0, .42, 1.8]]; m.crown(R, L, n(170, 30), .7 * sz, 'needle', '#1f3823', '#6d8c55', 1.6, 11.4); out.push(m.done()); }
    { const m = maker(), R = rng(25); m.crown(R, [[0, .7, 0, 1.05, .8], [.95, .5, .45, .8, .8], [-.9, .5, -.3, .85, .8], [.1, .45, -.95, .75, .8]], n(64, 16), .6 * sz, 'broad', '#1d3813', '#7a9a44', -.2, 1.7); out.push(m.done()); }
    out.push(palm(26, 4.6, .4, n(38, 20), 4.9, .43, '#294f1b', '#7c9c42', .58, .1).done());
    return out;
  }
  /* one lump of distant forest: thousands of these fill the horizon */
  function canopy(detail) {
    const g = new T.IcosahedronGeometry(1, detail), p = g.attributes.position, C = [], N = [], c = new T.Color(), a = new T.Color('#142a10'), b = new T.Color('#5d7f38'), f = (x, y, z) => Math.sin(x * 4.1 + 1) * Math.sin(y * 3.7 + 2) * Math.sin(z * 4.3) * .3 + Math.sin(x * 8.3) * Math.sin(z * 9.1 + y * 7) * .16; const v = new T.Vector3();
    for (let i = 0; i < p.count; i++) { v.fromBufferAttribute(p, i); const k = 1 + f(v.x, v.y, v.z), y = Math.max(-.25, v.y * k); N.push(v.x, v.y + .35, v.z); p.setXYZ(i, v.x * k, y, v.z * k); c.copy(a).lerp(b, Math.max(0, Math.min(1, .15 + y * .75 + (k - 1) * 1.6))); C.push(c.r, c.g, c.b); }
    g.setAttribute('normal', new T.Float32BufferAttribute(N, 3)); g.setAttribute('color', new T.Float32BufferAttribute(C, 3)); g.deleteAttribute('uv'); return g;
  }
  function canopyMat() { const m = new T.MeshLambertMaterial({ vertexColors: true }); m.onBeforeCompile = sh => { sh.vertexShader = 'varying vec3 vQ;\n' + sh.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nvQ=(instanceMatrix*vec4(position,1.)).xyz;'); sh.fragmentShader = 'varying vec3 vQ;\n' + NOISE + sh.fragmentShader.replace('#include <map_fragment>', 'float lf=nn(vQ.xz*.55+vQ.y*.4)*.6+nn(vQ.xz*1.6+vQ.y*1.3)*.4;diffuseColor.rgb*=.45+1.1*lf;').replace('#include <lights_fragment_end>', '#include <lights_fragment_end>\n' + THRU(.5, '.55')); }; m.customProgramCacheKey = () => 'canopy'; return m; }
  /* sunlight coming through leaves and grass when you look towards the sun */
  function THRU(k, shade) { return `
#if NUM_DIR_LIGHTS > 0
{float ta=dot(-normalize(vViewPosition),directionalLights[0].direction);float th=pow(max(ta,0.),3.)+.18;float ts=${shade};
#if defined( USE_SHADOWMAP ) && NUM_DIR_LIGHT_SHADOWS > 1
ts*=receiveShadow?.25+.75*wideShade():1.;
#endif
reflectedLight.directDiffuse+=diffuseColor.rgb*vec3(.92,1.26,.46)*directionalLights[0].color*.35*th*ts*float(${k});}
#endif
`; }
  const oneSided = T.ShaderChunk.normal_fragment_begin.replace(/gl_FrontFacing \? 1\.0 : - ?1\.0/, '1.0');
  /* leaves further off than the picture can show still look like leaves: light and dark specks, always about three pixels wide, take over as the picture blurs */
  const LEAFY = `{float bark=step(.5,vMapUv.x)*step(vMapUv.x,.63)*step(vMapUv.y,.5);vec2 g=vMapUv*${Real.size.leaf}./(2.6*exp2(floor(ll)));float q=mix(nn(g),nn(g*.5+9.),fract(ll)),on=smoothstep(.4,2.2,ll)*(1.-bark);vec3 en=cross(dFdx(vViewPosition),dFdy(vViewPosition));float eg=abs(dot(en,vViewPosition))/max(length(en)*length(vViewPosition),1e-9);diffuseColor.a*=mix(smoothstep(.05,.3,eg),1.,bark);diffuseColor.a+=(q-.47)*1.15*on*smoothstep(.12,.5,diffuseColor.a)*(1.-.75*step(.5,vMapUv.x)*step(.5,vMapUv.y));diffuseColor.rgb*=mix(1.,.42+1.25*q,on);diffuseColor.rgb=mix(diffuseColor.rgb,diffuseColor.rgb*vec3(1.16,1.,.72),on*smoothstep(.55,.8,q));}`;
  /* own: the plant brings its own colours, the picture only light and dark */
  function leafMat(sway, own) {
    const m = new T.MeshLambertMaterial({ map: atlas(), vertexColors: true, side: T.DoubleSide, alphaTest: Real.on ? .46 : .42, alphaToCoverage: true }); if (!Real.touch) m.defines = { A2C: '' };
    m.onBeforeCompile = sh => { sh.uniforms.uT = clock; sh.vertexShader = 'uniform float uT;\n' + sh.vertexShader.replace('#include <begin_vertex>', `#include <begin_vertex>\n#ifdef USE_INSTANCING\nvec2 ip=instanceMatrix[3].xz;float sw=${sway};transformed.x+=sw*sin(uT*1.3+ip.x*.4+position.y*.5+position.z)*max(0.,position.y);transformed.z+=sw*.7*sin(uT*1.7+ip.y*.3+position.x)*max(0.,position.y);\n#endif`); sh.fragmentShader = sh.fragmentShader.replace('#include <normal_fragment_begin>', oneSided).replace('#include <map_fragment>', '#include <map_fragment>\nvec2 lx=dFdx(vMapUv)*' + (Real.on ? Real.size.leaf : 1024) + '.,ly=dFdy(vMapUv)*' + (Real.on ? Real.size.leaf : 1024) + '.;float ll=max(0.,.5*log2(max(dot(lx,lx),dot(ly,ly))));diffuseColor.a*=1.+' + (Real.on ? '.16*(1.-.5*step(.5,vMapUv.x)*step(.5,vMapUv.y))' : '.38') + '*ll;' + (Real.on ? LEAFY + (own || LITE ? '' : 'diffuseColor.rgb*=mix(vec3(.78,1.07,1.),vec3(1.),step(.5,vMapUv.x)*step(vMapUv.x,.63)*step(vMapUv.y,.5));') : '') + (own ? '{float bk=step(.5,vMapUv.x)*step(vMapUv.x,.63)*step(vMapUv.y,.5);diffuseColor.rgb=vec3(dot(diffuseColor.rgb,vec3(.3,.6,.1))*mix(5.2,3.4,bk));}' : '')); if (Real.on) sh.fragmentShader = NOISE + sh.fragmentShader; sh.fragmentShader = sh.fragmentShader.replace('#include <lights_fragment_end>', '#include <lights_fragment_end>\n' + THRU(own ? .5 : 1.05, Real.on ? 'clamp(vColor.g*1.3-.3,.04,1.)*.55' : 'clamp(dot(vColor.rgb,vec3(4.))-.1,.15,1.)')); };
    m.customProgramCacheKey = () => 'leaf' + sway + Real.on + !!own; return m;
  }
  function tuft() {
    const P = [], N = [], C = [], R = rng(31), a = new T.Color(Real.on ? '#2c3a18' : '#1b3512'), b = new T.Color(Real.on ? '#748c40' : '#7c9c48'), c = new T.Color();
    for (let k = 0; k < 7; k++) { const az = R() * 6.283, r = .03 + R() * .13, x = Math.cos(k * 2.399) * r, z = Math.sin(k * 2.399) * r, h = .1 + R() * .1, w = .0055 + R() * .003, lean = .03 + R() * .085, dx = Math.cos(az), dz = Math.sin(az), sx = -dz * w, sz = dx * w, v = .8 + R() * .4;
      const q = [[0, 0], [.55, .32], [1, 1]].map(([t, l]) => [x + dx * lean * l, h * t, z + dz * lean * l, w && (1 - t * .55)]), put = (i, s) => { const e = q[i], t = i / 2; P.push(e[0] + sx * s * e[3], e[1], e[2] + sz * s * e[3]); N.push(dx * .35, 1, dz * .35); c.copy(a).lerp(b, t).multiplyScalar(v); C.push(c.r, c.g, c.b); };
      put(0, -1); put(0, 1); put(1, 1); put(0, -1); put(1, 1); put(1, -1); put(1, -1); put(1, 1); put(2, 0); }
    const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new T.Float32BufferAttribute(N, 3)); g.setAttribute('color', new T.Float32BufferAttribute(C, 3)); return g;
  }
  /* a small patch of mown turf: single short blades, only laid close to the ball on strong computers */
  function turfPatch() {
    const P = [], N = [], C = [], R = rng(77); for (let k = 0; k < 13; k++) { const x = (R() - .5) * .105, z = (R() - .5) * .105, a = R() * 6.283, h = .020 + R() * .020, w = .0019 + R() * .0013, l = .006 + R() * .018, dx = Math.cos(a), dz = Math.sin(a), v = .75 + R() * .5; P.push(x - dz * w, 0, z + dx * w, x + dz * w, 0, z - dx * w, x + dx * l, h, z + dz * l); for (let i = 0; i < 3; i++) N.push(dx * .3, 1, dz * .3); C.push(.085 * v, .125 * v, .036 * v, .085 * v, .125 * v, .036 * v, .19 * v, .265 * v, .078 * v); }
    const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new T.Float32BufferAttribute(N, 3)); g.setAttribute('color', new T.Float32BufferAttribute(C, 3)); return g;
  }
  function bladeMat() { const m = new T.MeshLambertMaterial({ vertexColors: true, side: T.DoubleSide }); m.onBeforeCompile = sh => { sh.uniforms.uT = clock; sh.vertexShader = 'uniform float uT;\n' + sh.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nvec2 ip=instanceMatrix[3].xz;float sw=position.y*position.y*1.9;transformed.x+=sw*(sin(uT*1.9+ip.x*.55+ip.y*.2)+.4*sin(uT*4.3+ip.y*2.));transformed.z+=sw*.7*sin(uT*1.6+ip.y*.6);'); sh.fragmentShader = sh.fragmentShader.replace('#include <normal_fragment_begin>', oneSided).replace('#include <lights_fragment_end>', '#include <lights_fragment_end>\n' + THRU(1., 'clamp(vColor.g*3.5,.2,1.)')); if (pressing()) { sh.uniforms.uPr = { value: press }; sh.vertexShader = 'varying vec2 vPr;\n' + sh.vertexShader.replace('vec2 ip=instanceMatrix[3].xz;', 'vec2 ip=instanceMatrix[3].xz;vPr=ip;'); sh.fragmentShader = 'varying vec2 vPr;\n' + PRESS + sh.fragmentShader.replace('#include <opaque_fragment>', 'outgoingLight*=pressed(vPr);\n#include <opaque_fragment>'); } }; m.customProgramCacheKey = () => 'blade' + pressing(); return m; }

  /* ---------- water and sky ---------- */
  /* shore: a picture of how far each spot is from the bank, so shallow water shows its bed and the edge is soft */
  function water(shore) {
    return new T.ShaderMaterial({ side: T.DoubleSide, fog: true, transparent: !!shore, uniforms: Object.assign(T.UniformsUtils.clone(T.UniformsLib.fog), { uT: clock, ...(shore ? { uSh: { value: shore.tex }, uSb: { value: shore.box } } : {}), uSun: { value: SUN }, ...Effects.mirror.u }, skyU()),
      vertexShader: 'varying vec3 vW;\n#include <fog_pars_vertex>\nvoid main(){vW=position;vec4 mvPosition=modelViewMatrix*vec4(position,1.);gl_Position=projectionMatrix*mvPosition;\n#include <fog_vertex>\n}',
      fragmentShader: 'uniform float uT;varying vec3 vW;' + (shore ? 'uniform sampler2D uSh;uniform vec4 uSb;' : '') + 'uniform sampler2D uMir;uniform mat4 uMat;uniform vec2 uMy;\n#include <common>\n#include <fog_pars_fragment>\n' + NOISE + (Real.on ? PHOTO() : SKY) + `void main(){vec3 v=cameraPosition-vW;float dd=length(v);v/=dd;vec2 p=vW.xz;float e=.12,cl=1./(1.+dd*.05);
${Real.on ? '#define RIP(z) RI((z)*2.1)\n#define RI(q)' : '#define RIP(q)'} (nn(q*.9+vec2(uT*.5,uT*.2))*.55+nn(q*2.3-vec2(uT*.4,-uT*.6))*.3+nn(q*5.7+uT*.8)*.12)
${LITE || Worlds.now && Worlds.now.sea ? `float a=RIP(p),b=RIP(p+vec2(e,0.)),c=RIP(p+vec2(0.,e));vec3 n=normalize(vec3((a-b)*${Worlds.now && Worlds.now.sea ? '.045' : Real.on ? '.011' : '.034'}*cl/e,1.,(a-c)*${Worlds.now && Worlds.now.sea ? '.045' : Real.on ? '.011' : '.034'}*cl/e));` : `float gust=.35+.9*smoothstep(.3,.75,nn(p*.035+uT*vec2(.05,.02)))*(.6+.4*nn(p*.21-uT*.1));vec2 g=vec2(0.);
{vec2 q=p;float am=.021,fr=.9,sp=.9;for(int i=0;i<5;i++){float fd=1./(1.+dd*.011*fr);float h0=nn(q*fr+uT*vec2(sp,sp*.35)),hx=nn(q*fr+vec2(.12,0.)+uT*vec2(sp,sp*.35)),hz=nn(q*fr+vec2(0.,.12)+uT*vec2(sp,sp*.35));g+=vec2(h0-hx,h0-hz)/.12*am*fd;q=mat2(.8,.6,-.6,.8)*q+3.7;fr*=1.9;am*=.8;sp=-sp*1.18;}}
vec3 n=normalize(vec3(g.x*gust,1.,g.y*gust));`}vec3 r=reflect(-v,n);r.y=abs(r.y);
float bank=.10+.07*nn(vec2(atan(r.x,r.z)*22.,1.))+.03*nn(vec2(atan(r.x,r.z)*60.,4.));vec3 s=air(r);s=mix(vec3(.022,.046,.02),s,max(smoothstep(bank-.07,bank+.13,r.y),.5*smoothstep(12.,110.,dd)));
${Real.on ? '' : 'float cld=smoothstep(.48,.7,fbm(r.xz/(r.y+.16)*1.15));s=mix(s,vec3(.85,.89,.92),cld*.55*smoothstep(.12,.35,r.y));'}
float f=.04+.96*pow(1.-max(dot(v,n),0.),4.);vec3 deep=mix(${Worlds.now ? Worlds.now.water : 'vec3(.018,.060,.055),vec3(.035,.085,.06)'},nn(p*.03));${Real.on ? 's*=vec3(.74,.77,.62);' : ''}if(uMy.y>.5&&abs(vW.y-uMy.x)<.06){vec4 q=uMat*vec4(vW,1.);vec2 w=q.xy/q.w+n.xz*vec2(1.1,2.4)*(.35+.65*cl);vec3 m=(texture2D(uMir,w).rgb*2.+texture2D(uMir,w+vec2(0.,.006)).rgb+texture2D(uMir,w-vec2(0.,.006)).rgb)*.25;s=mix(s,m*vec3(.86,.9,.84),smoothstep(1.02,.98,max(abs(w.x-.5),abs(w.y-.5))*2.));}vec3 k=mix(deep,s,clamp(f+${Real.on ? '.05' : '.12'},0.,1.));k+=vec3(1.,.9,.7)*pow(max(dot(r,SUN),0.),420.)*2.5;${Worlds.now && Worlds.now.sea ? '{float wv=nn(p*vec2(.11,.035)+uT*vec2(-.22,.05)),wk=nn(p*vec2(.9,.5)-uT*.3)*.6+nn(p*2.1)*.4;k=mix(k,vec3(.62,.68,.72),smoothstep(.70,.80,wv)*smoothstep(.46,.62,wk)*.8*(1.-smoothstep(500.,1500.,dd)));}' : ''}float al=1.;${shore ? `float far_=texture2D(uSh,(p-uSb.xy)/uSb.zw).r,sd=(1.-far_)*3.2;vec3 bed=vec3(.10,.085,.045)*(.7+.6*nn(p*2.3));k=mix(k,mix(bed,s,clamp(f*1.1+.03,0.,1.)),smoothstep(2.6,.1,sd)*.8);float lap=smoothstep(.16,.0,abs(sd-.42-.12*sin(uT*.9+nn(p*.7)*9.)))*smoothstep(.45,.75,nn(p*3.1+uT*.15));k+=vec3(.30,.27,.22)*lap*.35;al=smoothstep(.02,.34,sd+.12*nn(p*5.));` : ''}gl_FragColor=vec4(k,al);
#include <tonemapping_fragment>
#include <colorspace_fragment>
#include <fog_fragment>
}` });
  }
  function sky() {
    if (Real.on) return new T.Mesh(new T.SphereGeometry(10000, 48, 24), new T.ShaderMaterial({ side: T.BackSide, depthWrite: false, fog: false, uniforms: { uSun: { value: SUN }, ...skyU() }, vertexShader: 'varying vec3 v;void main(){v=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
      fragmentShader: 'varying vec3 v;\n' + PHOTO() + 'void main(){vec3 d=normalize(v),c=air(d);gl_FragColor=vec4(c,1.);\n#include <tonemapping_fragment>\n#include <colorspace_fragment>\n}' }));
    const m = new T.ShaderMaterial({ side: T.BackSide, depthWrite: false, fog: false, uniforms: { uSun: { value: SUN } }, vertexShader: 'varying vec3 v;void main(){v=normalize(position);gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
      fragmentShader: 'varying vec3 v;\n#include <common>\n' + NOISE + SKY + `void main(){vec3 d=normalize(v);vec3 c=air(d);float k=max(dot(d,SUN),0.);c+=vec3(1.,.93,.78)*pow(k,1800.)*12.;
if(d.y>.005){vec2 p=d.xz/(d.y+.16)*1.15;vec2 w=vec2(nn(p*2.4),nn(p*2.4+5.))*.22;float f=fbm(p+w),g=fbm(p+w+SUN.xz*.11);float a=smoothstep(.515,.62,f)*smoothstep(.005,.1,d.y);float lit=clamp(.62+(f-g)*3.4-(f-.55)*.9,0.,1.);
vec3 q=mix(vec3(.50,.58,.70),vec3(1.55,1.43,1.26),lit);q+=vec3(1.,.8,.5)*pow(k,6.)*.7*(1.-a*.6);q=mix(q,vec3(.66,.77,.83),1.-smoothstep(.0,.22,d.y));c=mix(c,q,a*.93);float ci=smoothstep(.5,.8,fbm(p*vec2(.5,2.1)+20.));c=mix(c,vec3(.8,.87,.93),ci*.22*smoothstep(.1,.4,d.y)*(1.-a));}
gl_FragColor=vec4(c,1.);
#include <tonemapping_fragment>
#include <colorspace_fragment>
}` });
    return new T.Mesh(new T.SphereGeometry(10000, 32, 20), m);
  }

  /* ---------- the golfer: arms and club hang from the shoulders and turn on a tilted plane, driven by your swing ---------- */
  function golfer() {
    const g = new T.Group(), M = (c, r = .85, m = 0) => new T.MeshStandardMaterial({ color: c, roughness: r, metalness: m }), skin = M('#9a6240', .62), shirt = M('#a01a22'), trim = M('#f2efe6'), pant = M('#d9d3c4', .95), dark = M('#1c2322', .6), shoe = M('#f1efe9', .5), hair = M('#17110d', .9), steel = M('#c9d0d4', .28, .85), glove = M('#f6f4ee', .8);
    const add = (p, geo, m, x = 0, y = 0, z = 0) => { const o = new T.Mesh(geo, m); o.position.set(x, y, z); o.castShadow = o.receiveShadow = true; p.add(o); return o; }, V = (...a) => new T.Vector3(...a);
    const limb = (p, a, b, r0, r1, m, bulge = 1.06) => { const A = V(...a), B = V(...b), l = A.distanceTo(B), pts = []; for (let i = 0; i <= 5; i++) pts.push(new T.Vector2(r0 * Math.cos(i / 5 * 1.57 + 1.57) * -1 || .0001, -r0 * Math.cos(i / 5 * 1.57))); for (let i = 1; i < 6; i++) { const t = i / 6; pts.push(new T.Vector2((r0 + (r1 - r0) * t) * (1 + (bulge - 1) * Math.sin(Math.PI * t)), l * t)); } for (let i = 0; i <= 5; i++) pts.push(new T.Vector2(Math.max(.0001, r1 * Math.cos(i / 5 * 1.57)), l + r1 * Math.sin(i / 5 * 1.57))); pts[0].x = .0001; const o = add(p, new T.LatheGeometry(pts, 16), m, ...a); o.quaternion.setFromUnitVectors(V(0, 1, 0), B.sub(A).normalize()); return o; };
    for (const s of [-1, 1]) {
      limb(g, [s * .08, .88, -.02], [s * .17, .5, .055], .092, .07, pant, 1.05); limb(g, [s * .17, .5, .055], [s * .2, .12, -.03], .073, .062, pant, 1.1);
      add(g, new T.CylinderGeometry(.064, .075, .07, 16), pant, s * .2, .11, -.03); const f = add(g, new T.SphereGeometry(.06, 16, 12), shoe, s * .212, .055, .045); f.scale.set(.86, .8, 2.25); f.rotation.y = s * .18; const so = add(g, new T.SphereGeometry(.062, 16, 6), dark, s * .212, .018, .045); so.scale.set(.88, .28, 2.27); so.rotation.y = s * .18;
    }
    const body = new T.Group(); body.position.set(0, .92, 0); g.add(body); body.rotation.x = .42;
    const lathe = (pts, m, sz) => { const o = add(body, new T.LatheGeometry(pts.map(p => new T.Vector2(p[0], p[1])), 28), m); o.scale.z = sz; return o; };
    lathe([[.0001, -.16], [.1, -.14], [.155, -.08], [.166, -.02], [.152, .035]], pant, .8); lathe([[.152, .02], [.158, .022], [.158, .055], [.152, .057]], dark, .79); add(body, new T.BoxGeometry(.045, .034, .01), steel, 0, .038, .126);
    lathe([[.15, .05], [.158, .07], [.152, .14], [.158, .23], [.178, .32], [.188, .39], [.176, .44], [.13, .485], [.07, .51], [.055, .515]], shirt, .68);
    lathe([[.062, .5], [.078, .505], [.072, .545], [.06, .55]], trim, .85); limb(body, [0, .5, 0], [0, .62, .025], .052, .05, skin, 1);
    const head = new T.Group(); head.position.set(0, .72, .045); body.add(head); add(head, new T.SphereGeometry(.098, 24, 20), skin, 0, .005, 0).scale.set(.86, 1.12, 1); add(head, new T.SphereGeometry(.06, 16, 12), skin, 0, -.065, .035).scale.set(.95, .8, 1); add(head, new T.SphereGeometry(.101, 20, 14, 0, 6.3, 0, 1.75), hair, 0, .008, -.012).scale.set(.88, 1.08, 1); add(head, new T.ConeGeometry(.016, .05, 8), skin, 0, -.01, .103).rotation.x = -.25;
    for (const s of [-1, 1]) { add(head, new T.SphereGeometry(.02, 10, 8), skin, s * .086, -.005, -.005).scale.set(.45, 1, .8); add(head, new T.SphereGeometry(.009, 8, 6), hair, s * .032, .015, .09); }
    add(head, new T.SphereGeometry(.109, 24, 12, 0, 6.3, 0, 1.42), shirt, 0, .028, -.004).scale.set(.9, 1, 1.02); add(head, new T.CylinderGeometry(.101, .101, .014, 24), trim, 0, .042, -.004).scale.set(.905, 1, 1.02); const br = add(head, new T.CylinderGeometry(.092, .095, .011, 20, 1, false, -1.57, 3.14), shirt, 0, .036, .072); br.scale.set(.9, 1, 1.15); br.rotation.x = .16;
    const plane = new T.Group(); plane.position.set(0, 1.31, .2); g.add(plane); plane.rotation.x = -.62;      // local -y runs from the shoulders to the ball
    const arms = new T.Group(); plane.add(arms); for (const s of [-1, 1]) { const S = [s * .158, .0, 0], E = [s * .112, -.29, .022], Hd = [s * .014, -.55, 0]; limb(arms, S, E, .055, .044, skin, 1.03); limb(arms, S, [s * .13, -.2, .015], .064, .062, shirt, 1); limb(arms, E, Hd, .043, .028, skin, 1.12); }
    add(arms, new T.SphereGeometry(.043, 14, 12), glove, 0, -.565, .004).scale.set(.9, 1.15, 1.05); add(arms, new T.SphereGeometry(.043, 14, 12), skin, 0, -.63, .004).scale.set(.9, 1.15, 1.05);
    const club = new T.Group(); club.position.set(0, -.58, 0); arms.add(club); add(club, new T.CylinderGeometry(.0085, .0065, .95, 10), steel, 0, -.47, 0); add(club, new T.CylinderGeometry(.0145, .012, .27, 10), dark, 0, -.03, 0);
    const wood = add(club, new T.SphereGeometry(.056, 20, 14), dark, 0, -.975, .035); wood.scale.set(1.05, .6, 1.12); const iron = add(club, new T.BoxGeometry(.018, .052, .085), steel, 0, -.97, .035); iron.rotation.z = .12; const put = add(club, new T.BoxGeometry(.03, .026, .115), steel, 0, -.985, .015);
    club.traverse(o => { o.receiveShadow = false; });
    const tip = new T.Object3D(); tip.position.set(0, -.98, 0); club.add(tip);
    g.userData = { set(th, left) { const k = left ? 1 : -1, a = Math.max(-150, Math.min(260, th)) * Math.PI / 180; arms.rotation.z = k * a * .62; club.rotation.z = k * a * .38; body.rotation.y = k * Math.max(-1, Math.min(1.35, a * .42)); head.rotation.y = -body.rotation.y; }, club(id, putt) { put.visible = !!putt; wood.visible = !putt && /^(d|\dw|\dh|w)/i.test(id); iron.visible = !putt && !wood.visible; }, tip };
    g.userData.shirt = c => shirt.color.set(c); g.userData.club('d'); return g;
  }
  const soft = () => { const c = canvas(64, 64), g = c.getContext('2d'), q = g.createRadialGradient(32, 32, 0, 32, 32, 32); q.addColorStop(0, 'rgba(8,16,8,.5)'); q.addColorStop(1, 'rgba(8,16,8,0)'); g.fillStyle = q; g.fillRect(0, 0, 64, 64); return new T.CanvasTexture(c); };
  /* ---------- a smart TV's chip is far weaker than a phone's: light is worked out per corner instead of per dot, and every tree is a picture that turns to face you ---------- */
  const LIT = () => { const d = Real.time, c = h => new T.Color(h), v = (q, k) => `vec3(${[q.r, q.g, q.b].map(n => (n * k / Math.PI).toFixed(4)).join()})`; return `vec3 lit(vec3 n,float th){return mix(${v(c(d.below), d.fill)},${v(c(d.above), d.fill)},n.y*.5+.5)+${v(c(d.sun), d.power)}*(max(dot(n,uSun),0.)+th);}\n`; };
  const vert = (sh, body, head = '') => { sh.uniforms.uSun = { value: SUN }; sh.vertexShader = 'uniform vec3 uSun;varying vec3 vL;varying vec3 vW;' + (head ? 'varying vec3 vWild;' : '') + '\n' + sh.vertexShader.replace('void main() {', LIT() + head + 'void main() {').replace('#include <begin_vertex>', '#include <begin_vertex>\n' + body); };
  function plain(o, key, body, frag, w) {
    const m = new T.MeshBasicMaterial(o); m.onBeforeCompile = sh => { vert(sh, body, w ? NOISE + w.ground : ''); sh.uniforms.uDt = { value: Real.on ? Real.tex.rough : white() }; sh.fragmentShader = 'varying vec3 vL;varying vec3 vW;uniform sampler2D uDt;' + (w ? 'varying vec3 vWild;' : '') + '\n' + sh.fragmentShader.replace('#include <color_fragment>', '#include <color_fragment>\n' + frag); }; m.customProgramCacheKey = () => 'tv' + key + Real.on + Real.time.high + (w ? w.id : ''); return m;
  }
  const flat = {
    /* the painted map already holds the tree shade here. One close-up picture gives the grass its grain */
    ground: map => { const w = Worlds.now; return plain({ map }, 'ground', w ? 'vW=position;vL=lit(normal,0.);vWild=wildC(position,normal.y,length(position-cameraPosition));' : 'vW=position;vL=lit(normal,0.);', `
      if(diffuseColor.b>diffuseColor.r*1.6)diffuseColor.rgb=vec3(.03,.055,.045);float sand=smoothstep(-.02,.05,diffuseColor.r-diffuseColor.g);vec3 q=texture2D(uDt,vW.xz*.3).rgb;q=mix(vec3(1.),q*q*4.,mix(.75,.25,sand));
      ${w ? `float rough=1.-smoothstep(.085,.125,diffuseColor.g+diffuseColor.r*.15);diffuseColor.rgb=mix(diffuseColor.rgb*mix(${w.grass},${w.sand},sand),vWild,rough*(1.-sand));` : ''}diffuseColor.rgb*=q*vL;`, w); },
    far: w => { const W = Worlds.now; return plain({ vertexColors: true }, 'far', W ? 'vW=position;vL=lit(normal,0.);vWild=wildC(position,normal.y,length(position-cameraPosition));' : 'vW=position;vL=lit(normal,0.)*(.62+.5*sin(position.x*.021)*sin(position.z*.017));', W ? 'diffuseColor.rgb=vWild*vL;' : 'diffuseColor.rgb*=vL;', W); },
    lump: () => plain({ vertexColors: true }, 'lump', 'vW=position;vL=lit(normalize(normal),.12);', 'diffuseColor.rgb*=vL;'),
    water: () => { const m = new T.ShaderMaterial({ side: T.DoubleSide, fog: true, uniforms: Object.assign(T.UniformsUtils.clone(T.UniformsLib.fog), { uT: clock, uSun: { value: SUN } }, skyU()), vertexShader: 'varying vec3 vW;\n#include <fog_pars_vertex>\nvoid main(){vW=position;vec4 mvPosition=modelViewMatrix*vec4(position,1.);gl_Position=projectionMatrix*mvPosition;\n#include <fog_vertex>\n}',
      fragmentShader: 'uniform float uT;varying vec3 vW;\n#include <common>\n#include <fog_pars_fragment>\n' + (Real.on ? PHOTO() : NOISE + SKY) + `void main(){vec3 v=normalize(cameraPosition-vW);vec2 p=vW.xz;vec3 n=normalize(vec3(.02*sin(p.x*1.7+p.y*.6+uT*1.3),1.,.03*sin(p.y*2.1-p.x*.5+uT)));vec3 r=reflect(-v,n);r.y=max(abs(r.y),.03);vec3 deep=${Worlds.now ? Worlds.now.lake : 'vec3(.026,.07,.058)'};gl_FragColor=vec4(mix(deep,air(r)*.72,.09+.8*pow(1.-max(dot(v,n),0.),4.)),1.);\n#include <tonemapping_fragment>\n#include <colorspace_fragment>\n#include <fog_fragment>\n}` }); return m; }
  };
  /* photographs every kind of tree once, from the side, and hands back flat shapes that show them. All trees of a kind are then one draw of two triangles each */
  function cards(R, geos, own) {
    const n = geos.length, cols = 4, rows = Math.ceil(n / 4), S = 256, rt = new T.WebGLRenderTarget(cols * S, rows * S, { generateMipmaps: true, minFilter: T.LinearMipmapLinearFilter }), sc = new T.Scene(), cam = new T.OrthographicCamera(), m = leafMat('0.', own), out = [], a = new T.Vector2(), clear = R.getClearColor(new T.Color()), alpha = R.getClearAlpha(), auto = R.autoClear, was = R.getRenderTarget(), d = Real.time;
    const sun = new T.DirectionalLight(d.sun, d.power * 1.5), sk = new T.HemisphereLight(d.above, d.below, d.fill * 1.8); sun.position.set(-.6, .75, .55); sc.add(sun, sk); m.alphaToCoverage = false; m.transparent = true; m.blending = T.NoBlending; const id = new T.Matrix4();
    R.setClearColor(own ? '#30383a' : '#1c2611', 0); R.setRenderTarget(rt); R.clear(); R.autoClear = false;
    geos.forEach((g, i) => {
      g.computeBoundingBox(); const b = g.boundingBox, w = Math.max(-b.min.x, b.max.x, -b.min.z, b.max.z), y0 = Math.max(-.1, b.min.y), y1 = b.max.y, x = i % cols, y = i / cols | 0, o = new T.InstancedMesh(g, m, 1); o.setMatrixAt(0, id); o.setColorAt(0, new T.Color(1, 1, 1)); o.frustumCulled = false; sc.add(o);
      Object.assign(cam, { left: -w * 1.03, right: w * 1.03, bottom: y0, top: y1 + .1, near: .1, far: 60 }); cam.position.set(0, 0, 30); cam.updateProjectionMatrix(); rt.viewport.set(x * S + 1, y * S + 1, S - 2, S - 2); rt.scissor.copy(rt.viewport); rt.scissorTest = true; R.setRenderTarget(rt); R.render(sc, cam); sc.remove(o); o.dispose();
      const q = new T.PlaneGeometry(w * 2.06, y1 + .1 - y0).translate(0, (y1 + .1 + y0) / 2, 0), u = q.attributes.uv; for (let k = 0; k < 4; k++) u.setXY(k, (x + (1 + u.getX(k) * (S - 2)) / S) / cols, (y + (1 + u.getY(k) * (S - 2)) / S) / rows); out.push(q);
    });
    R.setRenderTarget(was); R.autoClear = auto; R.setClearColor(clear, alpha); m.dispose(); sun.dispose(); return { geos: out, tex: rt.texture, rt };
  }
  function cardMat(tex) {
    const m = new T.MeshBasicMaterial({ map: tex, alphaTest: .35, side: T.DoubleSide }); m.color.setScalar(.62);
    m.onBeforeCompile = sh => { sh.vertexShader = sh.vertexShader.replace('#include <project_vertex>', 'vec4 at=instanceMatrix*vec4(0.,0.,0.,1.);vec2 to=normalize(cameraPosition.xz-at.xz+vec2(.0001));vec3 wp=at.xyz+vec3(to.y,0.,-to.x)*position.x*length(instanceMatrix[0].xyz)+vec3(0.,position.y*length(instanceMatrix[1].xyz),0.);vec4 mvPosition=viewMatrix*vec4(wp,1.);gl_Position=projectionMatrix*mvPosition;'); }; m.customProgramCacheKey = () => 'tvcard'; return m;
  }
  return { press, pressing, atlas, NOISE, THRU, flat, cards, cardMat, maker, CELL, soft, canopy, canopyMat, bladeMat, SUN, clock, rng, ground, trees, leafMat, tuft, turfPatch, water, sky, golfer, SPREAD, TALL };
})();
