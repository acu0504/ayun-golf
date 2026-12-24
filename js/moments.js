/* Moments: splashes, sand and turf, the coloured ball trail, the close call, the aura, the curse, the weather and the party at the end.
   Every effect is a part: Moments.part(name, kit => ({ frame(dt, t, s), stop(), ... })). Parts share one set of flying bits (grit) and the
   tools of js/ultimate.js. All of it is drawn in code. */
const Moments = (() => {
  const T = THREE, V3 = T.Vector3, parts = {}, lazy = new Set(['dragon', 'cyclone', 'stink', 'heist', 'skybreaker']);
  function make(o) {
    const K = Object.assign({}, o.ult.kit, { ult: o.ult, audio: o.audio, height: (x, z) => o.height()(x, z), T, V3 }), { mat, add, small, U } = K;

    /* flying bits with their own colour, lit like the course. kind: 0 water drop, 1 soft puff, 2 grain or clod, 3 blade of grass or petal, 4 glowing spark */
    const NP = small ? 700 : 1800, ig = new T.InstancedBufferGeometry(), q = new T.PlaneGeometry(2, 2); ig.setAttribute('position', q.attributes.position); ig.setIndex(q.index); ig.instanceCount = NP;
    const at = (n, s) => { const a = new T.InstancedBufferAttribute(new Float32Array(NP * s), s); a.setUsage(T.DynamicDrawUsage); ig.setAttribute(n, a); return a; }, iP = at('aP', 3), iV = at('aV', 3), iT = at('aT', 4), iG = at('aG', 3), iC = at('aC', 4), clock = K.val(0);
    const bits = add(ig, mat({ uN: clock }, `uniform float uN;attribute vec3 aP,aV,aG;attribute vec4 aT,aC;varying vec2 q;varying vec4 c;varying float ty,sd,lf;void main(){q=position.xy;float t=uN-aT.x,l=t/max(aT.y,.001);ty=aT.w;lf=l;c=aC;sd=h1(aT.x*91.+aP.x*7.+aV.x);if(t<0.||l>1.||aT.y<=0.){gl_Position=vec4(9.,9.,9.,1.);return;}
float d=max(aG.y,.001),e=exp(-d*t);vec3 w=aP+aV*(1.-e)/d+vec3(0.,aG.x*t*t*.5,0.),v=aV*e+vec3(0.,aG.x*t,0.);if(w.y<aG.z)w.y=aG.z;vec4 m=viewMatrix*vec4(w,1.);float z=aT.z;
if(ty<.5||ty>3.5){vec3 vv=(viewMatrix*vec4(v,0.)).xyz;float L=length(vv.xy);vec2 s=L>.001?vv.xy/L:vec2(0.,1.);m.xy+=s*q.y*(z+L*(ty<.5?.02:.035))+vec2(-s.y,s.x)*q.x*z*.6;}
else if(ty<1.5){z*=.45+1.5*sqrt(l);float a=sd*6.28+l*.5;m.xy+=mat2(cos(a),-sin(a),sin(a),cos(a))*q*z;}
else{float a=sd*6.28+t*(sd-.5)*22.;vec2 p=ty<2.5?q:q*vec2(.24*(.35+abs(sin(t*9.+sd*9.))),1.);m.xy+=mat2(cos(a),-sin(a),sin(a),cos(a))*p*z;}gl_Position=projectionMatrix*m;}`,
      `varying vec2 q;varying vec4 c;varying float ty,sd,lf;void main(){float r=length(q),a;vec3 k=c.rgb;float out_=smoothstep(1.,.7,lf);
if(ty<.5){a=smoothstep(1.,.35,r)*out_*c.a;k*=.75+.9*smoothstep(.55,.1,length(q-vec2(-.25,.3)));}
else if(ty<1.5){float n=fbm(q*2.1+sd*40.);a=smoothstep(1.,.1,r+(n-.45)*1.3)*c.a*pow(1.-lf,1.4)*smoothstep(0.,.06,lf);k*=.72+.5*smoothstep(-.8,.8,q.y*.6-q.x*.5+n);}
else if(ty<2.5){a=smoothstep(1.,.8,r+.35*nn(q*2.+sd*30.))*out_*c.a;k*=.55+.75*smoothstep(-.7,.7,q.y-q.x*.4);}
else if(ty<3.5){a=(1.-smoothstep(.75,1.,abs(q.x)+q.y*q.y*.55))*out_*c.a;k*=.7+.5*sd;}
else{float s=max(0.,1.-r);a=0.;k*=s*s*out_*c.a*2.;gl_FragColor=lit(k,0.);return;}
if(a<.004)discard;gl_FragColor=lit(k*a,a);}`), 19); bits.visible = true; let pi = 0;
    /* f(r, a, s): three random numbers (a is an angle) in, one bit out: x y z (offset), vx vy vz, life, size, kind, c [r,g,b,alpha], g, drag, wait, floor */
    K.grit = (n, x, y, z, f) => { n = Math.max(1, Math.round(n * (small ? .45 : 1) * (K.calm() ? .6 : 1))); for (let i = 0; i < n; i++) { const p = f(Math.random(), Math.random() * 6.283, Math.random()), k = pi++ % NP, c = p.c; iP.setXYZ(k, x + (p.x || 0), y + (p.y || 0), z + (p.z || 0)); iV.setXYZ(k, p.vx || 0, p.vy || 0, p.vz || 0); iT.setXYZW(k, clock.value + (p.wait || 0), p.life, p.size, p.kind || 0); iG.setXYZ(k, p.g == null ? -9.8 : p.g, p.drag || .8, p.floor == null ? -1e4 : p.floor); iC.setXYZW(k, c[0], c[1], c[2], c[3] == null ? 1 : c[3]); } for (const a of [iP, iV, iT, iG, iC]) a.needsUpdate = true; };
    o.ult.grit = K.grit; K.clearGrit = () => { iT.array.fill(0); iT.needsUpdate = true; };

    const api = { pace: 1, kit: K, part: {}, on: () => o.ult.level !== 'off' }; const skip = () => Effects.mirror.skip = K.root.children.filter(m => m.material && (!m.material.depthTest || m.userData.flat));      // what is painted on the lens has no reflection in a lake
    /* on a phone a scene with a play() of its own is only made the first time it is needed, to save memory */
    const later = n => ({ play: (...a) => { if (!api.on()) return false; try { api.part[n] = parts[n](K, api); skip(); return api.part[n].play(...a); } catch (e) { console.error(n, e); api.part[n] = { broken: true }; return false; } } });
    for (const n in parts) api.part[n] = Real.touch && lazy.has(n) ? later(n) : parts[n](K, api);
    skip();
    /* one part in trouble is switched off and never stops the round. A part may slow the game (part.pace) and move the camera after the game has placed it */
    const AHEAD = { full: ['whoosh', 'drum', 'thud', 'debris', 'fire-whoosh', 'wind-gust', 'roar', 'monkey', 'splash-big'], putt: ['whoosh', 'drum', 'thud', 'debris', 'fire-whoosh', 'heartbeat', 'crowd-gasp', 'growl', 'roar', 'splash-big', 'wind-gust'] }; let was = '';
    api.frame = (dt, t, s) => { const now = s.phase === 'address' && s.G.mode === 'play' && api.on() ? s.G.club && s.G.club.putt ? 'putt' : 'full' : ''; if (now && now !== was) { was = now; K.ready(AHEAD[now]); } bits.visible = true; bits.renderOrder = s.busy ? 23.5 : 19; let p = 1; for (const n in api.part) { const x = api.part[n]; if (x.frame && !x.broken) try { x.frame(dt, t, s); } catch (e) { x.broken = true; x.pace = 1; console.error('effect ' + n, e); try { x.stop && x.stop(); } catch (e2) { } }       if (x.pace) p = Math.min(p, x.pace); } api.pace = p; clock.value += dt * (s.busy ? o.ult.gritPace || 1 : p); };
    api.stop = () => { for (const n in api.part) if (api.part[n].stop) api.part[n].stop(); K.clearGrit(); };
    return api;
  }
  return { make, part(n, f) { parts[n] = f; } };
})();
