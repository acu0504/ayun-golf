/* Beast Mode: every full swing calls an animal. How pure it was picks one, a clear miss picks the one that moves like the ball did.
   The bodies are modelled in code (the maker is kept with the project's files) and packed in real/wild.bin: corners, triangles, bones and three coats each.
   One shader draws all of them. A part of js/moments.js; it stays out of the way of the great tiger, of chips and of putts. */
{
  const T = THREE, V3 = T.Vector3, X = new V3(1, 0, 0), Y = new V3(0, 1, 0);
  /* ball: where it holds the ball, in its own space, and on: the bone that holds it, so that the two never part. rot: how it is turned in its picture. go: which way it travels there (none: the way it faces). climb: how much of the ball's climb its body takes. at: when it comes, in seconds of flight. q: how much bigger than its picture */
  const CAST = {
    goat: { key: 'goat', len: 1.5, at: .55, on: 'head', climb: .8, ball: [0, .74, 1.13], dn: .3, sub: 'It still goes', hit: .5 },
    wolf: { key: 'wolf', len: 1.7, at: .55, on: 'head', climb: .8, ball: [0, 1.02, 1.32], dn: .25, sub: 'A steady swing', pack: [[2.6, .1, -4.6], [-4.2, .05, -5.6]] },
    rhino: { key: 'rhino', len: 1.9, at: .55, on: 'head', climb: .8, ball: [0, 1.12, 1.62], dn: .55, sub: 'A strong swing', hit: .75 },
    elephant: { key: 'elephant', len: 2.3, at: .6, on: 'head', climb: .7, ball: [0, 1.0, 1.72], dn: .5, sub: 'A solid swing', hit: 1.15 },
    eagle: { key: 'hawk', len: 2.5, at: .6, climb: .35, ball: [0, -.4, .62], sub: 'A soaring swing' },
    gorilla: { key: 'gorilla', len: 2.8, at: .6, on: 'chest', climb: .8, rot: [-.02, -.85, 0], pos: [-.5, .2, -8.6], ball: [0, 1.0, 1.12], up: .3, sub: 'A huge swing', hit: 1.75 },
    dragon: { key: 'wyrm', len: 3.1, at: .6, climb: .8, ball: [0, 0, -.62], sub: 'Nearly perfect' },
    monitor: { key: 'monitor', len: 1.9, at: .5, on: 'head', climb: .8, ball: [.02, .42, 1.3], sub: 'Topped shot', land: 1, q: 1.05 },
    boar: { key: 'boar', len: 1.7, at: .5, on: 'head', climb: .7, ball: [0, .3, 1.28], sub: 'Hit the ground first', land: 1, q: 1.05, hit: .35 },
    cheetah: { key: 'cheetah', len: 1.7, at: .5, on: 'head', climb: .9, ball: [0, .9, 1.2], sub: 'Thin shot, low and fast' },
    crab: { key: 'crab', len: 1.9, at: .6, on: 'hr', climb: .5, go: [1, 0, 0], ball: [.33, 1.33, 1.02], sub: 'Slice', hit: .5 },
    cobra: { key: 'cobra', len: 2.3, at: .6, on: 'head', climb: .9, ball: [0, 1.4, .72], sub: 'Hook', hit: .5 },
    frog: { key: 'frog', len: 1.8, at: .6, on: 'al', climb: .7, ball: [.53, 1.62, .42], sub: 'Way too high', hit: .15 }
  };
  const NOISE = `
vec3 h3(vec3 p){p=fract(p*vec3(.1031,.1030,.0973));p+=dot(p,p.yxz+33.33);return fract((p.xxy+p.yxx)*p.zyx);}
float h31(vec3 p){p=fract(p*.1031);p+=dot(p,p.zyx+31.32);return fract((p.x+p.y)*p.z);}
float n3(vec3 p){vec3 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(mix(h31(i),h31(i+vec3(1,0,0)),f.x),mix(h31(i+vec3(0,1,0)),h31(i+vec3(1,1,0)),f.x),f.y),mix(mix(h31(i+vec3(0,0,1)),h31(i+vec3(1,0,1)),f.x),mix(h31(i+vec3(0,1,1)),h31(i+vec3(1,1,1)),f.x),f.y),f.z);}
float fb(vec3 p){
#ifdef LITE
return .62*n3(p)+.38*n3(p*2.3+3.);
#else
return .5*n3(p)+.27*n3(p*2.1+3.)+.23*n3(p*4.5+7.);
#endif
}
vec3 vor(vec3 p){float a=9.,b=9.,id=0.;
#ifdef LITE
vec3 i=floor(p-.5),f=p-i;for(int x=0;x<2;x++)for(int y=0;y<2;y++)for(int z=0;z<2;z++){vec3 g=vec3(x,y,z),h=h3(i+g),q=g+.24+.52*h-f;
#else
vec3 i=floor(p),f=fract(p);for(int x=-1;x<2;x++)for(int y=-1;y<2;y++)for(int z=-1;z<2;z++){vec3 g=vec3(x,y,z),h=h3(i+g),q=g+.15+.7*h-f;
#endif
float d=dot(q,q);if(d<a){b=a;a=d;id=h.x;}else if(d<b)b=d;}return vec3(sqrt(a),sqrt(b),id);}\n`;
  const NB = 24, BONE = `attribute vec4 aC,aS;uniform mat4 uM[${NB}];uniform vec4 uWv;uniform float uSz;varying vec4 c4;varying float mth;varying vec3 r,n,w;
vec4 stand(out vec3 N){vec3 p=position*uSz;r=p;c4=vec4(aS.x,aC.x,aC.y,aC.z);mth=aC.w;float k=aS.w/255.;mat4 b=uM[int(aS.y+.5)]*k+uM[int(aS.z+.5)]*(1.-k);vec4 m=b*vec4(p,1.);float g=.25+max(0.,.5-p.z);m.x+=uWv.x*g*sin(p.z*uWv.y-uWv.z);m.y+=uWv.w*g*cos(p.z*uWv.y*.8-uWv.z);N=normalize(mat3(modelMatrix)*mat3(b)*normal);return modelMatrix*m;}\n`;
  const VS = BONE + 'void main(){vec4 m=stand(n);w=m.xyz-cameraPosition;gl_Position=projectionMatrix*viewMatrix*m;}';
  /* the coats. uSk: 0 fur, 1 thick hide with glowing cracks, 2 scales, 3 spotted fur, 4 shell, 5 wet skin, 6 feathers, 7 banded scales */
  const FS = `varying vec4 c4;varying float mth;varying vec3 r,n,w;uniform vec3 wA,wB,wS,wG,wR,wE,wH,uKey;uniform float uSk,uF,uGl,uLid,uCut,uQ;uniform vec2 uEnd;` + NOISE + `
vec3 bump(vec3 N,float h,float k){vec3 dx=dFdx(w),dy=dFdy(w);vec3 a=cross(dy,N),b=cross(N,dx);float d=dot(dx,a);vec3 g=(dFdx(h)*a+dFdy(h)*b)*sign(d);return normalize(max(abs(d),1e-9)*N-k*g);}
void main(){float edge=9.;if(uCut<1.6){edge=uCut-.85*(uEnd.y-r.z)/(uEnd.y-uEnd.x)-.45*n3(r*7.);if(edge<0.)discard;}
float kd=floor(c4.x+.5);vec3 N=normalize(n),V=-normalize(w);if(kd>4.5&&dot(N,V)<0.)N=-N;
float sec=clamp(c4.y,0.,1.),dk=clamp(c4.z,0.,1.),gl=0.,mk=0.,h=0.,sp=.25,gs=30.;vec3 q=r*uF;
if(kd<.5){
if(uSk<.5||uSk==3.){h=(n3(vec3(r.x*90.,r.y*90.,r.z*26.))*.6+n3(vec3(r.x*200.,r.y*200.,r.z*50.))*.4)*.007;gl=smoothstep(.60,.78,fb(vec3(q.x,q.y,q.z*.6)))*.8;
if(uSk==3.){vec3 u=vor(r*vec3(13.,13.,11.)*uF);mk=smoothstep(.40,.30,u.x)*(1.-sec*.85);gl=smoothstep(.30,.38,u.x)*smoothstep(.46,.40,u.x)*(1.-sec)*.15;}}
else if(uSk==1.){vec3 u=vor(q+.35*n3(q*2.));float e=u.y-u.x;float f=n3(r*vec3(22.,60.,22.))*.5+n3(r*60.)*.35;h=smoothstep(0.,.16,e)*.012+f*.010;float zz=smoothstep(.47,.60,fb(q*.45+4.));gl=smoothstep(.055,.0,e)*zz*1.2;mk=smoothstep(.10,.0,e)*(.18+.6*zz);sp=.35;gs=18.;}
else if(uSk==2.||uSk==7.){vec3 u=vor(q);float e=u.y-u.x;h=smoothstep(0.,.35,e)*.0144*(8./uF);mk=smoothstep(.16,.02,e)*.75;gl=mk*smoothstep(.46,.64,fb(r*4.+2.))*.6;sp=.9;gs=42.;
if(uSk==7.){float b=sin(r.z*17.+2.*nn(vec2(r.z*3.,1.)));float s=smoothstep(.45,.25,vor(r*9.).x)*smoothstep(-.1,.45,b);sec=max(sec,s);gl=max(gl*.35,s*.16);}}
else if(uSk==4.){h=n3(r*55.)*.0035+smoothstep(.36,.2,vor(r*15.).x)*.010;gl=smoothstep(.62,.8,fb(q))*.5;sp=1.2;gs=60.;}
else if(uSk==5.){vec3 u=vor(q);h=smoothstep(.5,.2,u.x)*.010+n3(r*70.)*.002;mk=smoothstep(.42,.34,u.x)*(1.-sec);gl=smoothstep(.30,.40,u.x)*smoothstep(.52,.44,u.x)*(1.-sec)*.4;sp=1.6;gs=80.;}
else if(uSk==6.){float a=fract(r.z*13.+.5*sin(r.x*46.)*sin(r.y*46.));h=a*.012;mk=smoothstep(.25,.0,a)*.5;gl=smoothstep(.12,.0,a)*.35;}
N=bump(N,h,uQ);}
float NV=clamp(dot(N,V),0.,1.),f=1.-NV,L=.5+.5*dot(N,uKey);vec3 H=normalize(uKey+V);float S=pow(max(0.,dot(N,H)),gs);
float ao=.45+.55*smoothstep(-.9,.5,N.y);vec3 b=mix(wA,wB,L*L);b=mix(b,wS*(.25+.85*L),sec);b=mix(b,wA*.16,max(dk,mk*.85));vec3 c=b*(.30+.95*L*L)*ao;
if(kd<.5){if(uSk<.5||uSk==3.)c*=.62+70.*h;c+=(wB+.25)*S*sp*.55;c=mix(c,wH*.6*vec3(1.,.16,.14)*(.25+L),smoothstep(.45,.7,mth));gl*=1.-smoothstep(.3,.6,mth);c+=wG*gl*uGl*(.55+.6*f)*(.85+.3*sin(uT*7.+r.z*4.));}
else if(kd==6.){c*=.55+.95*c4.w;c+=mix(wG,wR,.5)*uGl*.34*pow(c4.w,2.5);}
else if(kd==1.||kd==2.){float t=c4.w;c=mix(wH*.35,wH,smoothstep(0.,.8,t))*(.18+.95*L*L)*ao;c+=vec3(1.)*pow(max(0.,dot(N,H)),50.)*.7;c+=wG*uGl*.55*smoothstep(.45,1.,t)*(kd==1.?1.:.25);}
else if(kd==3.){float d=c4.y,s=c4.z;float ir=smoothstep(.50,.60,d);float pu=c4.w>.5?smoothstep(.16,.10,abs(s))*ir:smoothstep(.90,.925,d);c=mix(vec3(.012,.008,.008),wE*(.12+.55*smoothstep(.55,.92,d))*(.8+.3*nn(vec2(s*60.,1.))),ir);c=mix(c,vec3(.0),pu);c+=vec3(2.2)*pow(max(0.,dot(N,normalize(H+vec3(0.,.12,0.)))),160.);float ld=smoothstep(uLid,uLid+.05,N.y)+smoothstep(-.62,-.68,N.y);c=mix(c,mix(wA,wB,.25)*(.25+.5*L),clamp(ld,0.,1.));f=0.;}
else if(kd==5.){float x=c4.y,t=c4.w;float br=.5+.5*sin((t*46.-abs(x)*9.)*2.);vec3 fA=mix(wB,wS,c4.z);c=mix(fA*.55,fA*1.1,L)*(.38+.8*L)*(.8+.25*br);c=mix(c,wA*.35,smoothstep(.55,1.,t)*(1.-c4.z)*.85);c+=wG*uGl*(smoothstep(.10,.0,abs(x))*.55+smoothstep(.72,1.,abs(x))*.38)*(.35+t);f*=.35;}
else if(kd==7.){float t=c4.y,ry=abs(fract(c4.z+.5)-.5);c=mix(wB,wS,.4)*(.35+.75*L)+wG*uGl*(smoothstep(.09,.0,ry)*.7*(1.-t*.5)+smoothstep(.86,1.,t)*.9);f*=.5;}
c+=mix(wG,wR,f)*pow(f,2.9)*.72;c+=wR*1.3*smoothstep(.12,.0,edge);gl_FragColor=lit(c,1.);}`;
  /* its fire: the same skin blown back in tongues */
  const VF = 'varying float q;uniform float uFl;uniform vec3 uBk;' + NOISE + BONE + 'void main(){vec4 m=stand(n);vec3 bk=normalize(mat3(modelMatrix)*uBk);float t=uT*3.;float k=n3(r*5.5+vec3(1.,1.,1.+t)),k2=n3(r*13.+vec3(5.,5.,5.+t*2.));q=smoothstep(.40,.86,k*.56+k2*.34+n3(r*31.)*.2);float up=.4+.6*max(0.,n.y);float sc=length(modelMatrix[1].xyz);m.xyz+=(n*(.012+.05*q)+bk*q*.42*up)*sc*uFl;w=m.xyz-cameraPosition;gl_Position=projectionMatrix*viewMatrix*m;}';
  const FF = 'varying vec4 c4;varying vec3 r,n,w;varying float q;uniform vec3 wG,wR;uniform float uK,uCut;uniform vec2 uEnd;' + NOISE + 'void main(){if(c4.x>.5&&c4.x<5.5)discard;float f=1.-abs(dot(normalize(n),normalize(w)));float c=n3(vec3(r.x*14.,r.y*20.,r.z*11.+uT*9.));float a=smoothstep(.05,.5,q)*smoothstep(q,q-.35,c*.9+.1)*(.25+.75*f);vec3 k=mix(wR*1.1,wG*.55,smoothstep(.1,.9,q));a*=1.-smoothstep(.45,.98,q)*.85;a*=smoothstep(0.,.15,uCut-.85*(uEnd.y-r.z)/(uEnd.y-uEnd.x)-.4)*.62*uK;if(a<.004)discard;gl_FragColor=lit(k*a,a*.5);}';

  Moments.part('wild', (K, api) => {
    const { mat, add, val, u, ss, mix, clamp, calm, cam, small, glow } = K, LITE = small || Real.touch || Real.lite;
    const c3 = () => val(new V3()), un = { uM: val(Array.from({ length: NB }, () => new T.Matrix4())), uWv: val(new T.Vector4()), uSz: val(1), wA: c3(), wB: c3(), wS: c3(), wG: c3(), wR: c3(), wE: c3(), wH: c3(), uKey: c3(), uSk: val(0), uF: val(6), uGl: val(1), uLid: val(.2), uCut: val(9), uQ: val(1.6), uEnd: val(new T.Vector2(-1, 1)), uFl: val(1), uBk: c3(), uK: val(1) }, M = un.uM.value;
    const me = { pace: 1, active: false, CAST, un, get bodies() { return bodies; } };

    /* ---------- which animal ---------- */
    /* s: score, mark (Swing.pure: one hard ruler for every level), pw, putt, contact, club, left and b0, the ball as it left the club. The same sum on every device, so all players of a match see the same one */
    me.pick = r => {
      const c = r.club, b = r.b0; if (!c || c.putt || r.putt || !b) return null; const far = c.carry * (r.pw || 0), miss = r.contact || '';
      if (/top/i.test(miss)) return far > 18 ? 'monitor' : null; if (/chunk/i.test(miss)) return far > 22 ? 'boar' : null; if (/fat/i.test(miss) && r.score < 65) return far > 35 ? 'boar' : null;
      if (far < 55) return null; if (/thin/i.test(miss) && r.score < 65) return 'cheetah';      // a slightly heavy or thin one that still scored goes by its score
      const bend = Math.atan2(-b.ay, Math.hypot(b.ax, b.az)) * 57.3, loft = Math.atan2(b.vy, Math.hypot(b.vx, b.vz)) * 57.3 / c.a;
      if (loft > 1.085 && Math.abs(bend) < 14) return 'frog'; if (Math.abs(bend) >= 10) return bend > 0 !== !!r.left ? 'crab' : 'cobra';
      const n = r.mark || 0; return n < 60 ? null : n < 72 ? 'goat' : n < 78 ? 'wolf' : n < 85 ? 'rhino' : n < 91 ? 'elephant' : n < 95 ? 'eagle' : n < 98 ? 'gorilla' : 'dragon';
    };
    const facts = (G, r, left) => ({ score: r.score, mark: r.mark, pw: r.pw, putt: r.putt, contact: G.contact, club: G.club, left, b0: r.b0 }), tiger = (G, r) => { const p = api.part.predator; return !!(p && !p.broken && p.fits({ G, last: r })); };
    /* my own shot, asked the moment it is struck: the name of the animal that will come, or null. Fetches its body too */
    me.call = (G, r, left) => { if (!api.on() || G.mode !== 'play' || !file || tiger(G, r)) return null; const n = me.pick(facts(G, r, left)); if (n) body(n); return n; };

    /* ---------- the bodies ---------- */
    let file = null, asked = false; const bodies = {}, order = [];
    const undo = (d, at, n, k, bits) => { const A = bits === 16 ? new Uint16Array(n) : new Uint8Array(n); let w = at; for (let c = 0; c < k; c++) { let p = 0; for (let i = c; i < n; i += k) { const z = bits === 16 ? d[w] | d[w + n] << 8 : d[w]; p += z >> 1 ^ -(z & 1); A[i] = p; w++; } } return A; };
    async function fetch_() {
      asked = true; if (typeof DecompressionStream === 'undefined') return;
      try { let b; if (window.AYUN_REAL) { const s = atob(AYUN_REAL['wild.bin'].split(',').pop()); b = new Uint8Array(s.length); for (let i = 0; i < b.length; i++) b[i] = s.charCodeAt(i); b = b.buffer; } else { const r = await fetch('real/wild.bin' + ((document.querySelector('meta[name=version]') || {}).content ? '?v=' + document.querySelector('meta[name=version]').content : '')); if (!r.ok) throw r.status; b = await r.arrayBuffer(); } const n = new DataView(b).getUint32(0, true); file = { b, at: 4 + n, dir: JSON.parse(new TextDecoder().decode(new Uint8Array(b, 4, n))) }; } catch (e) { console.warn('beasts', e); setTimeout(() => { asked = false; }, 20000); }
    }
    function body(n) {
      const h = bodies[n]; if (h) return h; const o = bodies[n] = { geo: null }, d = file.dir[n]; o.d = d;
      new Response(new Blob([new Uint8Array(file.b, file.at + d.at, d.len)]).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer().then(b => {
        const q = new Uint8Array(b), N = d.n, g = new T.BufferGeometry(); let at = 0; const get = (n, k, bits) => { const a = undo(q, at, n, k, bits); at += n * bits / 8; return a; };
        g.setAttribute('position', new T.BufferAttribute(new Int16Array(get(N * 3, 3, 16).buffer), 3, true)); g.setAttribute('normal', new T.BufferAttribute(new Int8Array(get(N * 3, 3, 8).buffer), 3, true)); g.setAttribute('aC', new T.BufferAttribute(new Int8Array(get(N * 4, 4, 8).buffer), 4, true)); g.setAttribute('aS', new T.BufferAttribute(get(N * 4, 4, 8), 4, false)); g.setIndex(new T.BufferAttribute(get(d.t, 1, 16), 1)); o.geo = g;
        d.ix = {}; d.bones.forEach((x, i) => d.ix[x[0]] = i); d.rig = d.bones.map(([n, p, a, b]) => { const A = new V3(...a), D = new V3(...b).sub(A); return { n, p: p ? d.ix[p] : -1, a: A, d: D.clone().normalize(), up: Math.atan2(D.z, -D.y), q: new T.Quaternion(), abs: null }; });
        order.push(n); if (order.length > 3) { const k = order.find(x => x !== n && x !== now); if (k) { order.splice(order.indexOf(k), 1); bodies[k].geo.dispose(); delete bodies[k]; } }
      }).catch(e => { console.warn('beast', n, e); delete bodies[n]; });
      return o;
    }

    /* ---------- what is drawn ---------- */
    const tex = new T.BufferGeometry().setAttribute('position', new T.Float32BufferAttribute([0, 0, 0, 0, 0, 0, 0, 0, 0], 3)), one = new T.Mesh(), SK = mat(un, VS, FS, { depthWrite: true }), FI = mat(un, VF, FF); if (LITE) for (const m of [SK, FI]) m.defines.LITE = 1;
    const skins = [0, 1, 2].map(i => add(tex, SK, 24)), fires = [0, 1, 2].map(i => add(tex, FI, 24.2)); for (const m of [...skins, ...fires]) m.matrixAutoUpdate = false;
    /* light on whatever it stands on. uP: 0 a ring that opens, 1 cracks, 2 a soft pool */
    const flat = [...Array(7)].map(() => { const m = add(new T.PlaneGeometry(2, 2).rotateX(-Math.PI / 2), mat({ uP: val(0), uL: val(0), uI: val(1), uS: val(0), wG: un.wG, wR: un.wR }, 'varying vec2 q;void main(){q=position.xz;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}', 'varying vec2 q;uniform float uP,uL,uI,uS;uniform vec3 wG,wR;' + (LITE ? '\n#define LITE 1\n' : '') + NOISE + `void main(){float r=length(q),a=atan(q.y,q.x);if(r>1.)discard;vec3 c;float d=0.;
if(uP<.5){float R=.18+.72*sqrt(uL),n=nn(vec2(a*6.+uS,r*4.));float g=exp(-pow((r-R-.05*(n-.5))/(.03+.05*uL),2.))+.3*exp(-pow((r-R*.66)/.03,2.))*smoothstep(.4,.7,nn(vec2(a*3.+uS,2.)));c=mix(wR,wG,uL)*g*pow(1.-uL,1.4);}
else if(uP<1.5){vec3 u=vor(vec3(q*3.4+.5*nn(q*5.+uS),1.+uS));float e=u.y-u.x,o=smoothstep(uL*4.,uL*4.-.35,r)*smoothstep(1.,.25,r);float g=smoothstep(.07,.0,e)*o;d=smoothstep(.16,.0,e)*o*.7*(1.-uL);c=wG*g*(1.3-r)*(1.-uL);}
else c=wG*exp(-r*r*4.5)*smoothstep(1.,.7,r)*.12*(.7+.6*nn(q*7.+uS));gl_FragColor=lit(c*uI,d*uI);}`), 23); return { m, t: 9, d: 1 }; }); let fi = 0;
    /* light that faces the eye. uP: 0 the ball's halo, 1 a ring of sound or force, 2 a burst, 3 the streak behind the ball */
    const face = [...Array(6)].map((_, i) => { const m = add(new T.PlaneGeometry(2, 2), mat({ uP: val(0), uL: val(0), uI: val(1), wG: un.wG, wR: un.wR }, 'varying vec2 q;void main(){q=position.xy;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}', `varying vec2 q;uniform float uP,uL,uI;uniform vec3 wG,wR;void main(){float r=length(q),a=atan(q.y,q.x);vec3 c;
if(uP<.5){float g=max(0.,1.-r);c=mix(wG,wR,g)*(g*g*g*1.1+g*g*.22)*mix(.22,1.,smoothstep(.14,.24,r))+vec3(.35)*smoothstep(.19,.16,r);}
else if(uP<1.5){float R=.2+.72*sqrt(uL);c=wR*(exp(-pow((r-R)/.035,2.))+.4*pow(nn(vec2(a*14.,1.)),5.)*smoothstep(R-.5,R,r)*smoothstep(R+.05,R,r))*pow(1.-uL,1.5)*.5;}
else if(uP<2.5){float s=pow(nn(vec2(a*11.+3.,1.)),4.)*3.;float g=max(0.,1.-r);c=mix(wG,wR,g)*(g*g*1.2+s*smoothstep(1.,.2,r/(.35+.65*uL))*.8)*pow(1.-uL,2.);}
else{float y=1.-abs(q.y)/(.12+.88*(q.x*.5+.5));c=y<0.?vec3(0.):mix(wG,wR,y)*y*y*pow(q.x*.5+.5,2.2)*.55;}
gl_FragColor=lit(c*uI,0.);}`), 25); return { m, t: 9, d: 1 }; }); let ci = 0; const halo = face[0], tail = face[1]; tail.m.material.uniforms.uP.value = 3; tail.m.matrixAutoUpdate = false;
    const disc = (p, size, kind, d, k = 1) => { const f = flat[1 + fi++ % (flat.length - 1)], q = u(f.m); f.t = 0; f.d = d; f.at = p.clone(); f.m.scale.setScalar(size); q.uP.value = kind; q.uI.value = k; q.uS.value = fi * 3.7; }, wave = (p, size, kind, d, k = 1) => { const f = face[2 + ci++ % (face.length - 2)], q = u(f.m); f.t = 0; f.d = d; f.at = p.clone(); f.s = size; q.uP.value = kind; q.uI.value = k; };
    const all = [...skins, ...fires, ...flat.map(f => f.m), ...face.map(f => f.m)];

    /* ---------- bones ---------- */
    const mA = new T.Matrix4(), mB = new T.Matrix4(), v1 = new V3(), q1 = new T.Quaternion(), eu = new T.Euler(); let D = null;
    const bone = n => D.rig[D.ix[n]], rot = (n, x, y = 0, z = 0) => { bone(n).q.setFromEuler(eu.set(x, y, z)); }, aim = (n, to, k) => { const b = bone(n); q1.setFromUnitVectors(b.d, v1.set(...to).normalize()); b.q.identity().slerp(q1, clamp(k, 0, 1)); }, swing = (n, a) => { const b = bone(n); b.abs = b.up - a; };
    const settle = () => { D.rig.forEach((b, i) => { const m = M[i], par = b.p < 0 ? null : M[b.p]; if (b.abs != null) { v1.copy(b.a); if (par) v1.applyMatrix4(par); m.makeTranslation(v1.x, v1.y, v1.z).multiply(mA.makeRotationX(b.abs)); } else { m.makeTranslation(b.a.x, b.a.y, b.a.z).multiply(mA.makeRotationFromQuaternion(b.q)); if (par) m.premultiply(par); } m.multiply(mB.makeTranslation(-b.a.x, -b.a.y, -b.a.z)); }); };
    /* one stride. h runs once round it: fore legs reach while hind legs push. A: how far the legs go, B: how high the feet come up */
    const run = (h, A, B, flex) => {
      const c = Math.cos(h); rot('rear', flex * c); rot('front', -flex * c); rot('neck', flex * c * .8); rot('head', flex * c * .25);
      for (const [n, d] of [['a', .38], ['b', -.38]]) { const f = h + d, w = Math.max(0, -Math.sin(f)), p = Math.cos(f); swing(n + 'u', .05 + A * p); swing(n + 'l', .02 + A * p - 1.25 * B * w); swing(n + 'm', A * p - 2.0 * B * w + .25 * Math.max(0, p)); }
      for (const [n, d] of [['c', .34], ['d', -.34]]) { const f = h + Math.PI + d, w = Math.max(0, -Math.sin(f)), p = Math.cos(f); swing(n + 'u', .26 + A * .85 * p + .2 * B * w); swing(n + 'l', -.42 + A * .8 * p - .75 * B * w); swing(n + 'm', .02 + A * .85 * p - .55 * B * w); }
      for (let i = 0; D.ix['t' + i] != null; i++) rot('t' + i, .16 * Math.sin(h - 1 - i * .9), .18 * Math.sin(h * .5 - i * .7));
    };
    const G_ = { goat: [13, .62, .8, .10], wolf: [13, .82, .85, .14], rhino: [11.5, .55, .6, .06], elephant: [9, .34, .45, .03], boar: [15, .6, .7, .07], cheetah: [14.5, 1.0, .8, .26] };
    /* what each one does at time t of its scene: moves the bones, returns { z back or forward, y up, x pitch } in its own size */
    const st = { z: 0, y: 0, x: 0, r: 0 };
    const act = (n, t, L, h) => {
      st.z = st.y = st.x = st.r = 0; un.uWv.value.set(0, 0, 0, 0); const go = ss(L - .5, L, t), g = G_[n];
      if (g) {
        const rear = n === 'elephant' ? ss(.62, 1.0, t) * (1 - ss(1.08, 1.18, t)) : 0, still = n === 'elephant' ? ss(.6, .9, t) : 0; run(h, g[1] * (1 - .75 * still), g[2] * (1 - .8 * still), g[3]); st.y = .045 * Math.cos(h * 2 + .6) * (1 - still); st.x = .05 * Math.sin(h) * (1 - still); st.z = go * .5;
        if (n === 'goat' || n === 'rhino' || n === 'boar') { const H = CAST[n].hit, w = ss(H - .3, H - .08, t), k = ss(H - .08, H, t), o = 1 - ss(H + .1, H + .5, t); st.z += -.45 * (1 - k); const s = bone('neck').q; s.multiply(q1.setFromAxisAngle(X, n === 'goat' ? -.45 * w * (1 - k) + .3 * k * o : .25 * w * (1 - k) - .35 * k * o)); }
        if (n === 'elephant') { st.x -= .24 * rear; rot('neck', -.14 * rear); const up = ss(.9, 1.3, t); rot('k0', .5 * (1 - up) + .10 * Math.sin(t * 9)); rot('k1', .7 * (1 - up) + .16 * Math.sin(t * 9 - .8)); const e = .28 * Math.sin(t * 7); rot('er', 0, -e, 0); rot('el', 0, e, 0); if (rear > 0) { swing('au', .9 * rear); swing('bu', .75 * rear); swing('al', -.2 * rear); swing('bl', -.35 * rear); swing('am', -.5 * rear); swing('bm', -.7 * rear); } }
      } else if (n === 'monitor') { for (const [k, sg, o] of [['a', 1, 0], ['b', -1, Math.PI], ['c', 1, Math.PI], ['d', -1, 0]]) { const f = h + o; rot(k, 0, -sg * .55 * Math.sin(f), sg * .3 * Math.max(0, Math.cos(f))); } un.uWv.value.set(.13, 3.1, h, 0); rot('neck', 0, .10 * Math.sin(h + .6)); rot('head', .06 * Math.sin(h * 2), .12 * Math.sin(h + 1.2)); st.z = .35 * go; }
      else if (n === 'eagle') { const p = 1 - ss(.0, .55, t), f = Math.sin(h) * (1 - .55 * ss(.9, 1.3, t) * (1 - ss(1.7, 2, t))); rot('r1', 0, 0, .42 * f - .08 + .5 * p); rot('l1', 0, 0, -.42 * f + .08 - .5 * p); const f2 = Math.sin(h - .8) * .4; rot('r2', 0, 0, f2); rot('l2', 0, 0, -f2); rot('head', .08 * Math.sin(h - 1)); st.y = -.10 * Math.sin(h - .3) + 1.4 * p; st.z = -1.2 * p + 1.2 * go * go; st.x = .5 * p - .2 * go; }
      else if (n === 'gorilla') { const H = CAST.gorilla.hit, b = t * 3.1, on = ss(.2, .4, t) * (1 - ss(H - .55, H - .4, t)), k = Math.pow(Math.max(0, Math.sin(b * Math.PI)), .7), j = Math.pow(Math.max(0, -Math.sin(b * Math.PI)), .7), lift = ss(H - .5, H - .15, t), slam = ss(H - .1, H, t), up = lift * (1 - slam), dn = slam * (1 - .5 * ss(H + .4, H + .9, t));
        if (lift > 0) { aim('au', up > dn ? [.5, .55, .1] : [.55, -.2, .75], up > dn ? up : dn); aim('al', up > dn ? [-.1, 1, .1] : [-.1, -.5, .85], up > dn ? up : dn); aim('bu', up > dn ? [-.5, .55, .1] : [-.55, -.2, .75], up > dn ? up : dn); aim('bl', up > dn ? [.1, 1, .1] : [.1, -.5, .85], up > dn ? up : dn); } else { aim('al', [.35, .8, .45], k * on); aim('au', [.5, -.1, .2], k * on); aim('bu', [-.55, -.55, .35], j * on); aim('bl', [.82, .28, .42], j * on); }
        rot('chest', -.10 * on - .16 * up + .34 * dn, .10 * (k - j) * on); rot('head', -.12 * on - .1 * up - .2 * dn, -.08 * (k - j) * on); st.y = .05 * Math.abs(Math.sin(b * Math.PI)) * on ; st.z = -.8 * (1 - ss(0, .4, t)); }
      else if (n === 'dragon') { un.uWv.value.set(.05, 3.4, t * 4.4, .05); st.r = .32 * Math.sin(t * 1.7); rot('head', .10 * Math.sin(t * 3) - .05, .10 * Math.sin(t * 2.2)); st.z = -1.6 * (1 - ss(0, .6, t)) + .5 * go * go; }
      else if (n === 'crab') { for (let i = 0; i < 4; i++) { const f = h + i * 1.9; rot('r' + i, 0, .22 * Math.sin(f), .20 * Math.max(0, Math.cos(f))); rot('l' + i, 0, .22 * Math.sin(f + 1.4), -.20 * Math.max(0, Math.cos(f + 1.4))); } const H = CAST.crab.hit, op = 1 - ss(H - .12, H, t); rot('fl', 0, 0, .55 * op); rot('hl', 0, 0, -.18 * op); rot('fr', 0, 0, -.22 - .28 * Math.sin(t * 15)); rot('ar', 0, 0, .10 * Math.sin(t * 7)); st.y = .03 * Math.sin(h * 2); }
      else if (n === 'cobra') { const H = CAST.cobra.hit, w = 1 - ss(H - .16, H, t), o = ss(H, H + .1, t) * (1 - ss(H + .2, H + .8, t)); un.uWv.value.set(.17, 2.9, t * 7.5, .03); rot('neck', -.10 * w + .16 * o, .05 * Math.sin(t * 3)); rot('head', -.16 * w + .12 * o); st.z = -1.3 * (1 - ss(0, .5, t)) + .8 * go * go; }
      else if (n === 'frog') { const c = 1 - ss(.02, .32, t), k = .10 * Math.sin(t * 8) * (1 - c); for (const s of [1, -1]) { const q = s > 0 ? 'r' : 'l'; aim(q + 'u', [s * .45, .25, .55], c); aim(q + 'l', [-s * .2, -.5, -.75], c); aim(q + 'm', [s * .2, -.25, .9], c); if (c <= 0) { rot(q + 'u', k * s); rot(q + 'l', -k * s); } } rot('au', 0, 0, -.5 * c + .12 * Math.sin(t * 7)); rot('bu', 0, 0, .5 * c - .12 * Math.sin(t * 7 + 1)); st.y = -.9 * c; }
    };

    /* ---------- the scene ---------- */
    const F = new V3(1, 0, 0), R = new V3(), O = new V3(), eye = new V3(), at = new V3(), a0 = new V3(), p1 = new V3(), p2 = new V3(), go = new V3(), side = new V3(), was = new T.Color(), W = new T.Matrix4(), lab = new T.Matrix4(), basis = new T.Matrix4(), Rl = new T.Matrix4(); const view = { x: 0, w: 3, h: 3 }, dir = new V3(), ax = new V3(), hold = new V3(), Rt = new T.Matrix4(); let tip = 0, lean = 0, now = null, C = null, t = 0, h = 0, h0 = 0, ball = null, used = null, lk = null, flip = 1, floor = 0, said = false, done = false, seen = 0, warm = 0, lastB = 0, Q = 1.6;
    const hide = () => { for (const m of all) m.visible = false; for (const f of [...flat, ...face]) f.t = 9; };
    me.stop = () => { if (me.active) { K.dim.visible = false; glow.color.copy(was); } me.active = false; me.pace = 1; ball = null; now = null; hide(); };
    /* a point of the animal's own picture, put on the course */
    const place = (x, y, z, o) => { const X_ = x - D.pos[0], Z_ = z - D.pos[2], f = X_ * go.x + Z_ * go.z, r = (X_ * side.x + Z_ * side.z) * flip; return o.copy(O).addScaledVector(F, f * Q).addScaledVector(R, r * Q).addScaledVector(Y, (y - D.pos[1]) * Q); }, onIt = (a, o) => o.set(a[0], a[1], a[2]).applyMatrix4(W);
    const dress = (n, i) => { const d = D = { ...body(n).d, ...(C.rot && { rot: C.rot }), ...(C.pos && { pos: C.pos }) }, L = lk = d.looks[i]; for (const [k, a] of [['wA', 'a'], ['wB', 'b'], ['wS', 's'], ['wG', 'g'], ['wR', 'r'], ['wE', 'e']]) un[k].value.set(...L[a]); un.wH.value.set(...(L.h || [1.1, .9, .65])); un.uSz.value = d.m; un.uSk.value = d.sk; un.uF.value = d.f; un.uGl.value = L.gl == null ? 1 : L.gl; un.uLid.value = d.lid; un.uBk.value.set(...d.bk); un.uEnd.value.set(d.lo[2], d.hi[2]); const g = bodies[n].geo; skins.forEach(m => m.geometry = g); fires.forEach(m => m.geometry = g);
      if (C.go) go.set(...C.go); else go.set(Math.sin(d.rot[1]), 0, Math.cos(d.rot[1])); side.set(-go.z, 0, go.x); flip = go.x > 0 ? 1 : -1; lab.makeRotationFromEuler(eu.set(d.rot[0], d.rot[1], d.rot[2], 'YXZ')); eu.order = 'XYZ';
      /* how much room animal and ball take from side to side */
      const P = []; for (let i = 0; i < 9; i++) { const q = new V3(); if (i < 8) q.set(d[i & 1 ? 'hi' : 'lo'][0] * .8, d[i & 2 ? 'hi' : 'lo'][1] + (i & 2 ? C.up || .05 : 0), d[i & 4 ? 'hi' : 'lo'][2]); else q.set(...C.ball); P.push(q.multiplyScalar(d.sc).applyMatrix4(lab).add(p1.set(...d.pos))); if (i > 7) P.push(q.clone().add(p1.set(.4, .3, 0)), q.clone().add(p1.set(-.4, .3, 0))); }
      const near = q => -d.pos[2] / Math.max(1, -q.z); let a = 99, z = -99; for (const q of P) { const x = q.x * near(q); a = Math.min(a, x); z = Math.max(z, x); } view.x = (a + z) / 2; view.w = view.h = 0; for (const q of P) { view.w = Math.max(view.w, Math.abs(q.x - view.x) * near(q)); view.h = Math.max(view.h, (q.y - 2.3) * near(q)); } };
    const spray = (n, p, f) => { const b = ball, vx = b.vx, vy = b.vy, vz = b.vz; K.grit(n, p.x, p.y, p.z, (a, r, c) => { const o = f(a, r, c); o.vx = (o.vx || 0) + vx * .92; o.vy = (o.vy || 0) + vy * .92; o.vz = (o.vz || 0) + vz * .92; return o; }); };
    const sparks = (p, n, v) => spray(n, p, (a, r, c) => ({ vx: Math.cos(r) * v * a, vz: Math.sin(r) * v * a, vy: v * (c - .3), life: .12 + .22 * a, size: (.03 + .05 * c) * Q, kind: 4, c: c > .5 ? lk.r : lk.g, g: -6, drag: 1 }));
    /* earth when it is down on the grass, lit mist when it runs on air */
    const low = () => floor - K.height(O.x, O.z) < 1.2, kick = (p, n, v) => { const e = low(), g = K.height(p.x, p.z); K.grit(n * (e ? 1 : .5), p.x, e ? g + .05 : p.y, p.z, (a, r, c) => ({ x: Math.cos(r) * .5 * a, z: Math.sin(r) * .5 * a, vx: Math.cos(r) * v * c + F.x * v, vz: Math.sin(r) * v * c + F.z * v, vy: v * (.3 + .9 * a), life: e && a < .6 ? .5 + .4 * a : .35 + .4 * a, size: e && a < .6 ? .05 + .10 * c : (.35 + .6 * c) * (e ? 1 : .7), kind: e && a < .6 ? c < .55 ? 2 : 3 : 1, c: e ? a < .6 ? c < .55 ? [.12, .065, .028] : [.06, .17, .02] : [.42, .37, .28, .30] : [.5 + lk.g[0] * .06, .5 + lk.g[1] * .06, .5 + lk.g[2] * .06, .10], g: e && a < .6 ? -9.8 : .2, drag: 1.1, floor: g })); };
    const strike = () => { p1.set(ball.x, ball.y, ball.z); wave(p1, 2.3 * Q, 2, .5, calm() ? .35 : .62); sparks(p1, 40, 16); };
    /* ---------- voices: recordings where there are some, otherwise worked out here ---------- */
    const sing = (type, pts, vol, o = {}) => { const a = K.audio(); if (!a) return; const s = a.createOscillator(), f = a.createBiquadFilter(), t0 = a.currentTime + (o.at || 0), d = pts[pts.length - 1][0]; s.type = type; pts.forEach(([x, hz], i) => i ? s.frequency.exponentialRampToValueAtTime(hz, t0 + x) : s.frequency.setValueAtTime(hz, t0)); if (o.vib) { const l = a.createOscillator(), g = a.createGain(); l.frequency.value = o.vib[0]; g.gain.value = o.vib[1]; l.connect(g).connect(s.frequency); l.start(t0); l.stop(t0 + d); } f.type = o.band ? 'bandpass' : 'lowpass'; f.frequency.value = o.lp || o.band || 2400; f.Q.value = o.q || .8; K.shape(s, d, vol, { at: o.at || 0, atk: o.atk || .05, hold: d * .55, into: f }); };
    const CRY = {
      goat: () => { sing('sawtooth', [[0, 430], [.12, 520], [.55, 400]], .10, { vib: [11, 38], band: 1150, q: 1.4 }); }, wolf: () => { sing('triangle', [[0, 290], [.28, 560], [.8, 540], [1.25, 330]], .20, { vib: [5, 7], lp: 1700, atk: .12 }); sing('triangle', [[0, 350], [.3, 660], [.7, 640], [1.05, 420]], .09, { at: .28, vib: [5.6, 8], lp: 1700, atk: .12 }); K.clip('growl', .35, { rate: 1.25 }); },
      rhino: () => { K.clip('growl', .6, { rate: .62 }); K.air('bandpass', 420, 160, .5, .3, { at: .35, atk: .05 }); }, elephant: () => { for (const [m, v] of [[1, .13], [1.5, .06], [2.02, .05]]) sing('sawtooth', [[0, 330 * m], [.16, 620 * m], [.55, 700 * m], [.95, 480 * m]], v, { at: .85, vib: [24, 26], band: 1300, q: .7 }); K.air('bandpass', 1500, 900, .8, .07, { at: .88, atk: .1 }); },
      eagle: () => { for (const at of [.25, .95]) sing('triangle', [[0, 2100], [.08, 3000], [.55, 1900]], .09, { at, vib: [28, 130], band: 2500, q: 1.1, atk: .02 }); K.clip('whoosh', .5, { rate: .8 }); }, gorilla: () => { K.clip('roar', .6, { rate: .78, at: .15 }); }, dragon: () => { K.clip('roar', .85, { rate: .62, at: .05 }); K.clip('fire-whoosh', .6, { at: .75, rate: .85 }); K.clip('fire-crackle', .35, { at: .8, atk: .2, d: 1.6 }); },
      monitor: () => { K.air('highpass', 3200, 2400, .7, .10, { atk: .12 }); K.clip('growl', .22, { rate: 1.7 }); }, boar: () => { for (const at of [0, .16, .38]) sing('sawtooth', [[0, 95], [.05, 150], [.14, 80]], .22, { at, vib: [34, 30], band: 620, q: 1.2, atk: .01 }); }, cheetah: () => { K.clip('growl', .4, { rate: 1.4 }); K.clip('whoosh', .5, { rate: 1.3, at: .2 }); },
      crab: () => { for (let i = 0; i < 7; i++) K.air('bandpass', 2600, 1700, .035, .16, { at: .08 + i * .085, atk: .002, q: 2 }); }, cobra: () => { K.air('highpass', 4200, 3400, 1.0, .11, { atk: .15 }); K.clip('whoosh', .7, { at: .42, rate: 1.35 }); }, frog: () => { for (const at of [0, .2]) sing('sawtooth', [[0, 120], [.06, 210], [.16, 150]], .20, { at, vib: [46, 40], band: 760, q: 1.6, atk: .01 }); K.osc('sine', 180, 760, .3, .16, { at: .1 }); }
    };
    const FEET = { goat: 13, wolf: 13, rhino: 11.5, elephant: 9, boar: 15, cheetah: 14.5, monitor: 13, eagle: 7.5, crab: 16 }, thud = v => K.clip('thud', v, { rate: .9 + .3 * Math.random() }) || K.air('lowpass', 210, 60, .2, v * 1.6, { q: .5 });

    me.frame = (dt, tm, s) => {
      const b = s.live, G = s.G; if (!api.on() || G.mode !== 'play' || s.busy) { if (me.active) me.stop(); return; }
      if (!asked && !Real.tv && s.phase === 'address' && ++seen > 60) fetch_();
      /* its shader is made ready while the player stands over the ball: one animal, too small to see, for two pictures */
      if (warm < 3 && file && s.phase === 'address' && !me.active) { const o = body('goat'); if (o.geo) { if (!warm) { C = CAST.goat; dress('goat', 0); W.makeScale(1e-6, 1e-6, 1e-6).setPosition(cam.position.x, cam.position.y - 50, cam.position.z); D.rig.forEach((_, i) => M[i].identity()); for (const m of all) { m.visible = true; if (!m.matrixAutoUpdate) m.matrix.copy(W); else { m.scale.setScalar(1e-6); m.position.setFromMatrixPosition(W); } } } if (++warm === 3) hide(); } }
      if (!me.active) {
        if (s.phase !== 'flight' || !b || b === used || !s.last || !file) return; if (warm < 3 && warm) { warm = 3; hide(); }
        if (b !== lastB) { lastB = b; me.next = tiger(G, s.last) ? null : me.pick(facts(G, s.last, s.left)); if (me.next) body(me.next); } const n = me.next; if (!n) return; C = CAST[n]; if (G.flyT < C.at || G.flyT > 1.3) return; const o = body(n); if (!o.geo) return;
        used = b; if (b.done || !C.land && b.landed || Math.hypot(b.vx, b.vz) < 3) return; me.active = true; now = n; ball = b; t = 0; h = 1; said = done = false; Q = C.q || 1.6; was.copy(glow.color); dress(n, K.look('wild', 3)); const v = Math.hypot(b.vx, b.vz); F.set(b.vx / v, 0, b.vz / v); tip = lean = 0; un.uQ.value = Q; K.open(); K.clip('wind-gust', .25, { atk: .2, d: 1.6, rel: .8 }); CRY[n](); const m = Math.max(...lk.g); glow.color.setRGB(lk.g[0] / m, lk.g[1] / m, lk.g[2] / m, T.LinearSRGBColorSpace);
      }
      if (b !== ball || s.phase !== 'flight' || b.done || !C.land && b.landed) { me.stop(); return; }
      const L = C.len; me.t = t += dt; if (t >= L) { me.stop(); return; } const E = calm(), z = ss(0, .22, t) * (1 - ss(L - .4, L, t)); me.pace = mix(1, E ? .6 : C.land ? .42 : .34, z);
      const v = Math.hypot(b.vx, b.vz) || 1; dir.copy(F); if (v > 2) F.lerp(p1.set(b.vx / v, 0, b.vz / v), C.land ? Math.min(1, dt * 10) : 1).normalize(); R.set(-F.z, 0, F.x); if (dt > 0) lean = mix(lean, clamp((dir.z * F.x - dir.x * F.z) / dt * -2.2, -.4, .4), Math.min(1, dt * 5));
      K.dim.visible = true; u(K.dim).uK.value = (E ? .2 : .42) * z; if (K.drama) K.drama.shade((E ? .35 : .7) * z);
      h0 = h; h += dt * (FEET[now] || 6) * (E ? .75 : 1); act(now, t, L, h);
      /* it goes where the ball goes: the ball stays in its hold, and its body climbs, turns and leans the way the ball does. Down low it is smaller, so that its feet clear the grass */
      const d = D, gr = K.height(b.x, b.z) + .03, high = Math.max(0, b.y - gr), q0 = C.q || 1.6, foot = Math.max(.05, C.ball[1] - Math.max(0, d.lo[1])) * d.sc; Q = q0 * clamp(high / (foot * q0) * .92, C.land ? .8 : .5, 1); un.uQ.value = Q; const S = d.sc * Q;
      p1.set(...C.ball).multiplyScalar(d.sc).applyMatrix4(lab); const f = p1.x * go.x + p1.z * go.z, r = (p1.x * side.x + p1.z * side.z) * flip; O.set(b.x, b.y, b.z).addScaledVector(F, -f * Q).addScaledVector(R, -r * Q).addScaledVector(Y, -p1.y * Q); const under = Math.max(0, gr - (O.y - d.pos[1] * Q)); O.y += under; floor = O.y - d.pos[1] * Q;
      const clear = Math.max(0, high + under - foot * Q), back = Math.max(.2, C.ball[2] - d.lo[2]) * S, want = clamp(Math.atan2(b.vy, v) * C.climb, -.7, .8); tip = mix(tip, Math.min(want, Math.asin(Math.min(1, clear / back))), Math.min(1, dt * 14));
      /* the way it is turned in its picture, mirrored if need be, then set on the ball's own line */
      basis.set(go.x * F.x + side.x * R.x * flip, 0, go.z * F.x + side.z * R.x * flip, 0, 0, 1, 0, 0, go.x * F.z + side.x * R.z * flip, 0, go.z * F.z + side.z * R.z * flip, 0, 0, 0, 0, 1);
      settle(); hold.set(...C.ball); if (C.on) hold.applyMatrix4(M[d.ix[C.on]]); ax.copy(F).multiplyScalar(Math.cos(tip)).addScaledVector(Y, Math.sin(tip));
      Rt.makeRotationAxis(R, tip); W.makeTranslation(b.x, b.y + under, b.z).multiply(mA.makeRotationAxis(ax, lean)).multiply(Rt).multiply(basis).multiply(lab).multiply(mA.makeScale(S, S, S)).multiply(mA.makeTranslation(0, st.y, st.z)); if (st.x || st.r) W.multiply(mA.makeRotationFromEuler(eu.set(st.x, 0, st.r))); W.multiply(mA.makeTranslation(-hold.x, -hold.y, -hold.z));
      skins.forEach((m, i) => { const w = i && C.pack && !E && !(LITE && i > 1) ? C.pack[i - 1] : null; m.visible = !i || !!w; fires[i].visible = m.visible && d.fl > 0 && !(LITE && i); if (!i) m.matrix.copy(W); else if (w) { place(d.pos[0] + w[0], d.pos[1] + w[1], d.pos[2] + w[2], p1).sub(O).applyMatrix4(Rt).add(p2.setFromMatrixPosition(W)); m.matrix.copy(W).setPosition(p1.addScaledVector(Y, .15 * Math.sin(h + i * 2))); } fires[i].matrix.copy(m.matrix); m.matrixWorldNeedsUpdate = fires[i].matrixWorldNeedsUpdate = true; });
      un.uCut.value = t < L * .5 ? mix(-.05, 1.65, ss(.02, .42, t)) : mix(1.65, -.05, ss(L - .45, L - .06, t)); un.uFl.value = d.fl * (E ? .6 : 1); un.uK.value = 1; un.uKey.value.set(0, 0, 0).addScaledVector(F, -.45 * go.x + .55 * go.z).addScaledVector(R, (-.45 * side.x + .55 * side.z) * flip).addScaledVector(Y, .75).normalize();
      /* the eye: where it stood when the picture was made, drawn a little closer as it goes, further off on a tall screen */
      const vo = cam.view, ox = vo ? vo.offsetX : 0, oy = vo ? vo.offsetY : 0, tn = Math.tan(cam.fov * Math.PI / 360) * (vo ? 1 - 2 * Math.abs(oy) / vo.fullHeight : 1), wide = tn * (vo ? (vo.fullWidth - 2 * Math.abs(ox)) / Math.max(1, vo.fullHeight - 2 * Math.abs(oy)) : cam.aspect), far = Math.max(.384 / tn, view.w / -d.pos[2] / (wide * .9), view.h / -d.pos[2] / (tn * (innerHeight < 560 ? .62 : .92))) * mix(1.05, .97, t / L), k = ss(0, .32, t) * (1 - ss(L - .4, L - .01, t)); const dn = C.dn || 0; place(view.x, 2.2 - dn + .5 * -d.pos[2] / 20, d.pos[2], at); place(view.x, 2.2 - dn, 0, eye); if (C.land) at.y += clamp((b.y - floor) * .25, 0, now === 'boar' ? .3 : 1.4); eye.sub(at).multiplyScalar(far).add(at); if (C.land) eye.y += clamp((b.y - floor) * .15, 0, now === 'boar' ? 1.2 : .8);
      const sh = C.hit != null && t > C.hit && !E ? Math.exp(-(t - C.hit) * 9) * (/ele|gor|rhi/.test(now) ? .28 : .13) * Q : 0; eye.y = Math.max(eye.y, K.height(eye.x, eye.z) + .9); if (sh) { eye.y += Math.sin(t * 71) * sh; at.y += Math.sin(t * 57 + 1) * sh * .6; }
      a0.set(0, 0, -20).applyQuaternion(cam.quaternion).add(cam.position); cam.position.lerp(eye, k); at.lerp(a0, 1 - k); cam.lookAt(at);
      /* the ball, bigger while the scene lasts, in its own light */
      const far_ = cam.position.distanceTo(s.ballM.position), big = mix(clamp(far_ * .24, 1, 7), .115 * Q / .0214, z); s.ballM.scale.setScalar(big); if (s.lead) s.ballM.userData.zoom = big / Math.max(1, far_); const bp = s.ballM.position; halo.m.visible = true; halo.m.position.copy(bp).addScaledVector(p1.copy(cam.position).sub(bp).normalize(), .16 * Q); halo.m.quaternion.copy(cam.quaternion); halo.m.scale.setScalar(.62 * Q); u(halo.m).uI.value = z * .8;
      if (now !== 'crab') { const len = (now === 'cheetah' || now === 'dragon' ? 3.4 : 2.2) * Q; p1.set(b.vx, b.vy, b.vz).normalize(); p2.copy(cam.position).sub(bp).cross(p1).normalize(); a0.crossVectors(p1, p2); tail.m.visible = true; tail.m.matrix.makeBasis(p1.multiplyScalar(len / 2), p2.multiplyScalar(.12 * Q), a0).setPosition(bp.x - p1.x, bp.y - p1.y, bp.z - p1.z); tail.m.matrixWorldNeedsUpdate = true; u(tail.m).uI.value = z; }
      /* the light under it, rings, bursts */
      const pool = flat[0]; pool.m.visible = true; pool.m.position.set(O.x, floor + .05, O.z); pool.m.scale.setScalar(S * 1.5); u(pool.m).uP.value = 2; u(pool.m).uI.value = z;
      for (const [l, up] of [[flat, 0], [face, 1]]) l.forEach((f, i) => { if (i < 1 + up || f.t >= f.d) { if (i > up) f.m.visible = false; return; } f.t += dt; const q = u(f.m), x = Math.min(1, f.t / f.d); f.m.visible = x < 1; q.uL.value = x; f.at.x += b.vx * me.pace * dt * (f.stay ? 0 : 1); f.at.z += b.vz * me.pace * dt * (f.stay ? 0 : 1); if (up) f.at.y += b.vy * me.pace * dt; f.m.position.copy(f.at); if (up) { f.m.quaternion.copy(cam.quaternion); f.m.scale.setScalar(f.s); } else f.m.position.y = Math.max(floor, K.height(f.at.x, f.at.z)) + .06; });
      if (C.hit != null && !done && t >= C.hit) { done = true; const e = now === 'elephant' || now === 'gorilla'; if (now === 'frog') { p1.set(O.x, floor, O.z); disc(p1, 2.4 * Q, 0, .8, .9); disc(p1, 3.4 * Q, 0, 1.1, .5); kick(p1, 26, 5); } else if (e) { onIt(now === 'elephant' ? [.25, 0, .74] : [.1, 0, .5], p1); p1.y = floor; disc(p1, 4.6 * Q, 1, 1.4, 1); disc(p1, 3.6 * Q, 0, .8, .9); kick(p1, 60, 7); thud(.9); K.clip('debris', .5); if (now === 'gorilla') { p1.set(ball.x, ball.y, ball.z); wave(p1, 4.4 * Q, 1, .8, 1); strike(); } } else { strike(); thud(.7); if (now === 'boar' || now === 'rhino') { onIt([0, 0, 1.1], p1); p1.y = floor; kick(p1, now === 'boar' ? 80 : 30, 7); disc(p1, 3 * Q, 1, 1, .8); } if (now === 'goat') { p1.set(O.x, floor, O.z); disc(p1, 2.4 * Q, 0, .7, .7); } } }
      if (now === 'elephant' && t > 1.0 && t < 1.8 && Math.floor(t * 3) > Math.floor((t - dt) * 3)) { p1.set(0, 1.72, 1.28).applyMatrix4(M[D.ix.k1]).applyMatrix4(W); wave(p1, 1.5 * Q, 1, .6, .7); }
      if (now === 'gorilla' && t > .3 && t < 1.2 && Math.floor(t * 2.6) > Math.floor((t - dt) * 2.6)) { onIt([0, 1.2, .55], p1); wave(p1, 2.2 * Q, 1, .5, .55); thud(.45); }
      /* feet */
      if (G_[now] && !(now === 'elephant' && t > .8)) for (const [n, ph] of [['a', -.4], ['b', .4], ['c', 2.8], ['d', 3.5]]) if (Math.floor((h - ph) / 6.2832) > Math.floor((h0 - ph) / 6.2832) && t > .2 && t < L - .35) { const q = D.bones[D.ix[n + 'm']]; p1.set(...q[3]).applyMatrix4(M[D.ix[n + 'm']]).applyMatrix4(W); p1.y = floor; disc(p1, (now === 'elephant' || now === 'rhino' ? 1.1 : .8) * Q, 0, .45, .7); kick(p1, 9, 4); thud(now === 'rhino' || now === 'elephant' ? .35 : .16); }
      const busy = dt * (E ? .5 : 1) * z;
      if (now === 'monitor' && Math.random() < busy * 40) { onIt([(Math.random() - .5) * .9, .03, -.4 - Math.random()], p1); kick(p1, 5, 3.5); } if (now === 'boar' && t > .3 && Math.random() < busy * 45) { onIt([(Math.random() - .5) * .4, .05, 1.15], p1); kick(p1, 7, 5); } if (now === 'crab' && Math.random() < busy * 30) { onIt([-1 + Math.random() * .6, .03, (Math.random() - .5)], p1); kick(p1, 4, 3); }
      if (now === 'dragon' && t > .7 && t < L - .7) for (let i = 0, n = Math.ceil(dt * 110 * (E ? .5 : 1)); i < n; i++) { p1.set(0, .36, 1.66).applyMatrix4(M[D.ix.head]).applyMatrix4(W); p2.set(0, .2, 3).applyMatrix4(M[D.ix.head]).applyMatrix4(W).sub(p1).normalize(); const V = 30; spray(1, p1, (a, r, c) => ({ vx: p2.x * V + Math.cos(r) * 6 * a, vy: p2.y * V + (c - .5) * 9, vz: p2.z * V + Math.sin(r) * 6 * a, life: .16 + .14 * a, size: (.28 + .5 * c) * Q, kind: 1, c: [mix(lk.r[0], lk.g[0], a) * 1.1, mix(lk.r[1], lk.g[1], a) * 1.1, mix(lk.r[2], lk.g[2], a) * 1.1, .5], g: 3, drag: 2.2 })); }
      if (Math.random() < busy * 50) { onIt([(Math.random() - .5) * .9, mix(d.lo[1], d.hi[1], Math.random()), mix(d.lo[2], d.hi[2], Math.random() * .7)], p1); spray(2, p1, (a, r, c) => ({ vx: -F.x * (6 + 14 * a), vz: -F.z * (6 + 14 * a), vy: 2 * c, life: .15 + .2 * c, size: (.018 + .03 * c * c) * Q, kind: 4, c: c > .5 ? lk.r : lk.g, g: 1, drag: .5 })); }
      glow.position.copy(O).addScaledVector(Y, 1.6 * Q);
      if (!said && t > .28) { said = true; K.words(K.named(C.key, 0), C.sub, lk.u, Math.max(1.5, L - .5)); const e = document.getElementById('ult'); if (e) e.classList.add('beast'); }
    };
    return me;
  });
}
