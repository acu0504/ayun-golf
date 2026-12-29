/* The aura of champions: light round the golfer of the month's best three (js/champion.js). 1 gold, 2 silver, 3 bronze. A ring of light on the grass, a thin curtain that climbs from it, a glow behind the body and sparks that rise.
   It is light only: nothing here hides the ball, the club or the golfer, and it dims for a putt */
Moments.part('shine', (K, api) => {
  const { T, V3, mat, add, val, u, small, calm, cam } = K, off = 'uniform vec3 uMt;uniform float uK;varying vec2 q;';
  const INK = [, [1.40, .90, .26], [.88, 1.04, 1.30], [1.36, .58, .24]], SPARK = [, [2.2, 1.5, .5], [1.5, 1.7, 2.0], [2.1, 1.0, .45]], U = () => ({ uK: val(0), uMt: val(new V3()) }), flat = 'varying vec2 q;void main(){q=uv*2.-1.;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}';
  const floor = add(new T.PlaneGeometry(3.2, 3.2, 1, 1).rotateX(-Math.PI / 2), mat(U(), flat, off + `void main(){float r=length(q)*1.6,a=atan(q.y,q.x),n=.5+.5*sin(a*3.-uT*.9),m=.5+.5*sin(a*5.+uT*.6+1.);float ring=exp(-pow((r-.72)/.035,2.))*(.55+.45*n)+exp(-pow((r-.83)/.018,2.))*(.25+.5*m);float ray=pow(.5+.5*cos(a*24.+uT*.25),14.)*smoothstep(.72,.83,r)*smoothstep(1.12,.85,r)*.55;float pool=smoothstep(1.5,.2,r)*.20;gl_FragColor=lit(uMt*(ring*.95+ray+pool)*uK,0.);}`), 17);
  const wall = add(new T.CylinderGeometry(.86, .72, 1.9, small ? 28 : 44, 1, true).translate(0, .95, 0), mat(U(), 'varying vec2 q;varying float f;void main(){q=uv;vec4 m=modelViewMatrix*vec4(position,1.);f=abs(dot(normalize(normalMatrix*normal),normalize(m.xyz)));gl_Position=projectionMatrix*m;}', off + `varying float f;void main(){float a=q.x*6.2832,y=q.y;float w=pow(.5+.5*sin(a*7.+sin(a*3.+uT*.5)*1.6+uT*.55),3.)*.7+pow(.5+.5*sin(a*13.-uT*.8+sin(a*2.-uT*.3)*2.),5.)*.5;float up=exp(-y*3.1)*(1.-smoothstep(.75,1.,y)),pu=.85+.15*sin(uT*1.9);gl_FragColor=lit(uMt*w*up*smoothstep(0.,.45,f)*pu*.42*uK,0.);}`), 24);
  const back = add(new T.PlaneGeometry(2.6, 3), mat(U(), flat, off + `void main(){vec2 p=q*vec2(1.,1.05);float r=length(p),a=atan(p.y,p.x);float ray=.5+.5*sin(a*9.+uT*.35)*sin(a*14.-uT*.5+1.);float g=pow(max(0.,1.-r),2.)*(.55+.45*ray);gl_FragColor=lit(uMt*g*.62*uK,0.);}`), 16);
  const all = [floor, wall, back], hide = () => { for (const m of all) m.visible = false; }, B = new V3(); wall.material.side = T.DoubleSide; let k = 0, next = 0, won = 0; hide();
  return {
    stop() { k = 0; hide(); },
    get rank() { return k > 0 ? won : 0; },
    frame(dt, t, s) {
      const w = K.ult.worn(), r = +(w ? w.shine : api.shine) || 0, G = s.G, m = s.man, go = INK[r] && api.on() && m && m.visible && !s.busy && (G.mode === 'play' || G.mode === 'train'); if (go) won = r;
      const a = api.part.aura, want = go ? (G.club && G.club.putt ? .5 : 1) * (!w && a && a.look >= 0 ? .55 : 1) : 0; k += (want - k) * Math.min(1, dt * (go ? 2.5 : 9)); if (!m || !m.visible || !go && k < .02) { k = go ? k : 0; return hide(); }
      const x = m.position.x, z = m.position.z, y = K.height(x, z), e = .7, gx = (K.height(x + e, z) - K.height(x - e, z)) / (2 * e), gz = (K.height(x, z + e) - K.height(x, z - e)) / (2 * e);
      for (const o of all) { o.visible = true; u(o).uK.value = k; u(o).uMt.value.set(...INK[won]); } floor.position.set(x, y + .045, z); floor.rotation.set(Math.atan(gz), 0, -Math.atan(gx), 'YXZ'); wall.position.set(x, y + .02, z);
      B.set(x - cam.position.x, 0, z - cam.position.z).normalize(); back.position.set(x + B.x * .55, y + 1.05, z + B.z * .55); back.rotation.set(0, Math.atan2(-B.x, -B.z), 0);
      if ((next -= dt) < 0 && go) { next = (calm() ? .3 : .11) * (.6 + .4 * won); K.grit(1, x, y, z, (p, q, o) => ({ x: Math.cos(q) * (.55 + .45 * p), z: Math.sin(q) * (.55 + .45 * p), y: .05 + .5 * o, vy: .28 + .35 * p, life: 1.4 + 1.2 * o, size: .010 + .014 * p, kind: 4, g: .05, drag: .25, c: SPARK[won].map(v => v * k) })); }
    }
  };
});
