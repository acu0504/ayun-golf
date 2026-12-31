/* Real-looking golfers: scanned people (Microsoft Rocketbox, MIT) posed by a golf swing worked out from the angle of your own swing. */
const People = (() => {
  const T = THREE, D = Math.PI / 180, V = (x, y, z) => new T.Vector3(x, y, z), clamp = (v, a, b) => Math.max(a, Math.min(b, v)), UP = V(0, 1, 0), X = V(1, 0, 0), Z = V(0, 0, 1);
  const frame = (y, z) => { const a = y.clone().normalize(), c = z.clone().addScaledVector(a, -z.dot(a)).normalize(), b = a.clone().cross(c); return new T.Matrix4().makeBasis(b, a, c); };   // columns: side, along, across
  const turn = (y0, z0, y1, z1) => new T.Quaternion().setFromRotationMatrix(frame(y1, z1).multiply(frame(y0, z0).transpose()));
  const euler = (x, y, z) => new T.Quaternion().setFromEuler(new T.Euler(x * D, y * D, z * D, 'YXZ'));
  const axis = (v, a) => new T.Quaternion().setFromAxisAngle(v, a * D);

  /* the file: a header, then the skin of the person. Pictures sit beside it */
  function read(buf) {
    const n = new DataView(buf).getUint32(0, true), h = JSON.parse(new TextDecoder().decode(new Uint8Array(buf, 4, n))); let o = 4 + n; const take = (A, c) => { const a = new A(buf, o, c); o += Math.ceil(c * A.BYTES_PER_ELEMENT / 4) * 4; return a; };
    const g = new T.BufferGeometry(), uv = take(Float32Array, h.v * 2), we = take(Uint16Array, h.v * 4), ix = take(Uint16Array, h.i), q = take(Uint16Array, h.v * 3), nn = take(Int8Array, h.v * 3), jo = take(Uint8Array, h.v * 4), p = new Float32Array(h.v * 3); for (let i = 0; i < p.length; i++) { const b = h.bb[i % 3]; p[i] = b[0] + q[i] / 65535 * (b[1] - b[0]); }
    g.setAttribute('position', new T.BufferAttribute(p, 3)); g.setAttribute('normal', new T.BufferAttribute(nn, 3, true)); g.setAttribute('uv', new T.BufferAttribute(uv, 2)); g.setAttribute('skinIndex', new T.BufferAttribute(jo, 4)); g.setAttribute('skinWeight', new T.BufferAttribute(we, 4, true)); g.setIndex(new T.BufferAttribute(ix, 1));
    if (h.wide) { const d = take(Int16Array, h.v * 3); g.setAttribute('aWide', new T.BufferAttribute(Float32Array.from(d, x => x * h.wide), 3)); }      // how far out wide trousers hang
    return { h, g };
  }

  /* ---- the swing. Everything is for a right-hander facing +z with the target at +x; left-handers are the mirror image ----
     th: angle of the club round the swing, 0 at the ball, up to about 230 at the top, down to -150 at the finish
     pelvis (pt py pr) and chest (ct cy cr): tilt forward, turn, lean to the side. hx hy hz: where the middle of the hips goes. arm: which way the front arm
     points from the shoulder. d: which way the club points from the hands. lead: how straight the front arm is. turn: how far the hands have rolled round
     with the club since the ball. back, front: heel lift. At the ball, arm and club follow from the club in the hands */
  const KEYS = [
    { th: -170, pt: 4, py: 85, pr: 0, ct: 6, cy: 108, cr: 3, hx: .12, hy: -.022, hz: .015, arm: [.77, .63, 0], d: [-.2, .9, -.4], head: [4, 72, 0], back: 60, front: 0, roll: 12, lead: .7, turn: -112 },
    { th: -150, pt: 4, py: 90, pr: 0, ct: 6, cy: 114, cr: 3, hx: .13, hy: -.022, hz: .015, arm: [.77, .63, 0], d: [-.8, -.08, -.59], head: [4, 72, 0], back: 62, front: 0, roll: 12, lead: .6, turn: -118 },
    { th: -118, pt: 8, py: 76, pr: 2, ct: 18, cy: 94, cr: 8, hx: .115, hy: -.035, hz: 0, arm: [.7, .12, .7], d: [.12, .95, -.28], head: [22, 50, -8], back: 46, front: 0, roll: 8, lead: .88, turn: -100 },
    { th: -80, pt: 14, py: 60, pr: 3, ct: 31, cy: 66, cr: 14, hx: .09, hy: -.052, hz: -.03, arm: [.6, -.42, .66], d: [.95, .22, .2], head: [40, 20, -10], back: 28, front: 0, roll: 5, lead: .95, turn: -88 },
    { th: -40, pt: 18, py: 42, pr: 3, ct: 37, cy: 34, cr: 15, hx: .07, hy: -.063, hz: -.05, arm: [.24, -.86, .45], d: [.62, -.66, .43], head: [47, 4, -8], back: 12, front: 0, roll: 2, lead: .98, turn: -48 },
    { th: 0, pt: 20, py: 2, pr: 0, ct: 39, cy: 4, cr: 12, hx: 0, hy: -.072, hz: -.08, arm: null, d: null, head: [52, 0, 0], back: 0, front: 0, roll: 0, lead: 1, turn: 0 },
    { th: 45, pt: 20, py: -13, pr: 0, ct: 39, cy: -24, cr: 7, hx: -.012, hy: -.071, hz: -.075, arm: [-.5, -.8, .3], d: [-.69, -.61, .4], head: [52, 0, 0], back: 0, front: 0, roll: 0, lead: 1, turn: 46 },
    { th: 90, pt: 20, py: -25, pr: 0, ct: 38, cy: -48, cr: 2, hx: -.022, hy: -.067, hz: -.07, arm: [-.78, -.6, .12], d: [-.98, .02, .12], head: [51, 2, 0], back: 0, front: 4, roll: 0, lead: 1, turn: 88 },
    { th: 150, pt: 19, py: -38, pr: 0, ct: 37, cy: -78, cr: -3, hx: -.03, hy: -.062, hz: -.06, arm: [-.86, -.02, -.3], d: [-.5, .82, -.24], head: [49, 4, 0], back: 0, front: 10, roll: 0, lead: 1, turn: 108 },
    { th: 230, pt: 18, py: -47, pr: 0, ct: 35, cy: -96, cr: -5, hx: -.03, hy: -.06, hz: -.052, arm: [-.5, .63, -.6], d: [.8, .52, -.12], head: [46, 6, 0], back: 0, front: 16, roll: 0, lead: .98, turn: 122 },
    { th: 270, pt: 18, py: -50, pr: 0, ct: 34, cy: -101, cr: -5, hx: -.03, hy: -.06, hz: -.05, arm: [-.42, .68, -.62], d: [.98, .05, .05], head: [45, 8, 0], back: 0, front: 19, roll: 0, lead: .96, turn: 122 }
  ];
  /* How the body moves in a full swing. Recorded from a real golfer: the average of ten swings. BACK goes from the ball to the top, FWD from the finish back through
     the ball to the top, because coming down is not going up in reverse: the hips lead, then the chest, then the arms, and the club comes last.
     Each row: club angle, then turn, bow and lean of the hips, three parts of the back, neck and head, hips moved (mm), heel lift, turn and roll of the front and back foot,
     where the front arm points, how straight it is (%), and which way the elbows and knees point (front, back).
     The data used in this project was obtained from mocap.cs.cmu.edu. The database was created with funding from NSF EIA-0196217 */
  const BACK = [[0,-9,15,-4,-6,20,-8,-2,24,-3,0,25,4,1,39,0,3,50,0,0,0,0,0,0,0,0,0,0,-27,-95,14,99,82,-51,-27,-16,-45,-88,9,-2,100,-10,0,99], [18,-16,15,-7,-15,19,-13,-13,24,-9,-11,26,-3,-4,38,-5,-1,50,-5,-16,-1,-3,0,0,2,0,0,2,-40,-91,11,99,82,-57,-8,-3,-45,-89,3,-4,100,-18,3,98], [52,-24,14,-9,-25,16,-18,-27,20,-17,-28,24,-11,-12,37,-13,-7,48,-10,-37,-2,-4,1,-1,4,0,0,4,-60,-80,5,99,72,-69,8,16,-50,-85,-4,-7,100,-25,5,97], [90,-31,12,-12,-35,13,-23,-41,15,-24,-45,18,-19,-19,36,-19,-12,46,-16,-62,-4,-2,4,-2,6,0,-1,5,-80,-59,-6,99,55,-81,21,31,-63,-71,-10,-11,99,-32,5,95], [122,-37,10,-12,-43,10,-26,-52,10,-28,-58,12,-23,-26,33,-25,-18,43,-21,-86,-4,1,8,-4,8,0,-1,7,-93,-31,-21,99,33,-91,25,28,-80,-52,-16,-14,98,-38,6,92], [148,-42,9,-11,-50,8,-27,-61,5,-30,-67,6,-24,-32,29,-29,-22,39,-25,-110,-5,3,13,-6,9,0,-1,9,-93,1,-36,99,8,-97,24,8,-90,-42,-22,-17,96,-42,5,91], [172,-46,9,-10,-56,7,-26,-67,2,-30,-74,2,-25,-36,25,-32,-26,34,-28,-130,-5,6,16,-7,11,1,-1,10,-84,29,-46,98,-17,-97,20,-17,-89,-42,-26,-20,94,-45,5,89], [197,-50,9,-9,-60,8,-25,-72,1,-29,-78,-1,-24,-39,21,-33,-29,30,-30,-145,-5,8,20,-8,11,1,-1,10,-68,51,-52,97,-39,-91,12,-36,-78,-51,-29,-22,93,-46,5,89], [216,-52,9,-8,-62,8,-24,-75,1,-29,-81,-2,-24,-40,19,-34,-30,28,-31,-155,-3,9,23,-8,12,1,0,11,-54,64,-54,96,-56,-83,6,-46,-65,-61,-31,-23,92,-47,5,88], [228,-53,10,-8,-64,8,-24,-76,1,-29,-82,-2,-24,-40,19,-34,-30,28,-31,-159,-1,10,25,-9,13,2,0,11,-46,71,-53,95,-65,-76,3,-48,-55,-68,-32,-23,92,-47,5,88], [234,-53,10,-8,-64,9,-24,-76,2,-29,-82,-1,-24,-40,19,-33,-30,28,-30,-156,1,10,26,-9,13,2,0,11,-45,72,-52,95,-66,-75,2,-47,-52,-71,-32,-23,92,-47,5,88]];
  const FWD = [[-170,83,14,-5,92,5,9,104,-3,13,110,-5,10,78,-21,20,72,-17,20,203,23,88,0,18,-8,54,23,-20,80,56,-21,91,26,-62,-74,59,-80,-15,83,1,56,69,-37,63], [-163,85,13,-5,95,4,10,107,-4,14,114,-7,10,78,-21,21,71,-17,21,216,21,83,0,18,-9,54,22,-21,62,75,-24,82,26,-52,-81,75,-59,-28,85,1,53,67,-37,64], [-156,90,14,-5,103,1,12,116,-7,13,122,-10,7,79,-22,25,70,-17,25,237,16,73,0,17,-10,55,20,-23,42,83,-34,70,21,-36,-91,82,-19,-54,87,0,50,61,-32,73], [-150,92,13,-5,106,-1,12,121,-9,12,128,-13,4,78,-23,28,69,-16,30,244,14,66,0,14,-11,57,18,-25,34,82,-40,64,32,-20,-93,72,11,-69,87,0,50,56,-30,77], [-146,86,11,-5,97,1,12,112,-8,16,120,-12,10,72,-16,33,63,-9,34,212,17,63,0,14,-9,43,20,-18,42,86,-24,72,49,-33,-81,81,-8,-59,83,2,56,61,-32,73], [-138,77,9,-4,86,1,14,99,-7,21,107,-11,19,64,-5,36,55,3,34,176,19,56,0,13,-8,30,22,-16,61,77,-19,82,51,-61,-60,80,-51,-32,77,3,63,67,-35,65], [-118,63,5,-2,70,-1,13,81,-6,25,87,-9,30,54,12,37,44,21,31,135,17,44,0,12,-6,28,18,-15,99,15,0,90,21,-79,-57,36,-93,-6,69,4,73,61,-32,73], [-92,50,3,2,53,-3,10,58,-5,25,62,-5,36,36,26,27,26,33,18,99,18,37,0,10,-5,25,15,-13,78,-58,25,98,17,-64,-75,-30,-94,-14,60,3,80,52,-27,81], [-76,46,4,3,46,-3,9,48,-3,23,52,0,36,29,29,23,20,36,14,87,20,34,0,10,-5,22,13,-12,60,-75,27,100,34,-55,-76,-44,-81,-39,57,3,82,49,-25,83], [-58,41,6,3,39,-1,7,38,2,21,41,7,35,22,31,19,16,37,10,76,22,29,0,9,-4,19,12,-11,41,-86,29,100,55,-49,-68,-43,-67,-60,53,3,85,45,-23,86], [-35,36,8,3,31,2,6,27,7,19,29,16,31,16,32,15,12,38,7,66,24,24,0,7,-4,15,10,-10,19,-93,31,100,70,-47,-54,-35,-58,-74,50,3,86,40,-20,90], [0,30,11,2,23,7,4,16,13,15,15,23,26,10,33,10,9,39,4,55,22,18,0,6,-4,11,8,-8,-9,-94,33,100,74,-54,-40,-16,-52,-84,46,4,89,33,-17,93], [86,18,16,0,9,15,-1,-3,21,5,-8,30,11,0,33,3,3,40,0,33,17,9,0,4,-4,6,3,-5,-59,-77,24,100,67,-72,-20,16,-61,-78,36,4,93,17,-10,98], [143,1,19,-4,-10,21,-9,-25,25,-8,-32,31,-4,-9,31,-4,-1,38,-3,6,12,3,1,5,-2,3,-1,-2,-91,-41,4,100,48,-88,-4,17,-80,-57,23,2,97,-3,-2,100], [172,-16,19,-7,-28,22,-17,-42,23,-18,-51,26,-13,-15,30,-11,-5,37,-8,-25,9,1,2,5,1,1,-3,2,-99,-6,-16,99,23,-97,5,-2,-89,-45,12,-2,99,-20,3,98], [190,-29,18,-8,-41,21,-21,-55,19,-24,-62,18,-19,-21,28,-18,-9,35,-12,-55,7,2,6,2,4,0,-3,5,-93,21,-30,99,0,-100,10,-21,-87,-45,1,-6,100,-32,5,95], [204,-38,15,-8,-50,18,-23,-63,14,-27,-70,12,-22,-27,27,-23,-14,34,-17,-82,7,4,10,-2,6,0,-2,7,-83,41,-39,98,-20,-97,10,-33,-79,-51,-10,-11,99,-39,6,92], [215,-44,13,-9,-56,15,-24,-69,10,-28,-75,8,-23,-32,25,-27,-19,33,-21,-106,6,7,15,-5,8,0,-2,8,-72,54,-44,97,-36,-93,9,-41,-71,-57,-18,-15,97,-43,6,90], [224,-48,12,-8,-60,13,-24,-72,7,-29,-78,4,-24,-35,23,-30,-23,32,-25,-125,4,8,20,-8,10,1,-1,9,-62,63,-48,96,-49,-87,6,-44,-64,-63,-25,-18,95,-45,6,89], [230,-51,11,-8,-62,11,-24,-74,4,-29,-80,2,-24,-38,22,-32,-27,30,-27,-140,3,9,23,-9,11,2,-1,10,-54,68,-50,96,-57,-82,4,-45,-58,-68,-30,-20,93,-46,5,89], [233,-53,10,-8,-64,10,-24,-76,3,-29,-81,0,-24,-39,20,-33,-29,29,-29,-150,2,10,25,-9,12,2,0,10,-48,71,-51,95,-63,-78,3,-46,-54,-71,-32,-22,92,-47,5,88], [234,-53,10,-8,-64,9,-24,-76,2,-29,-82,-1,-24,-40,19,-33,-30,28,-30,-156,1,10,26,-9,13,2,0,11,-45,72,-52,95,-66,-75,2,-47,-52,-71,-32,-23,92,-47,5,88]];
  const AFTER = [[0, 0], [.033, -35], [.067, -58], [.1, -76], [.133, -92], [.233, -118], [.333, -138], [.433, -146], [.633, -150], [.833, -156], [1.03, -163], [1.35, -170]];      // seconds after the ball, club angle
  const row = (tab, th) => { const n = tab.length; th = clamp(th, tab[0][0], tab[n - 1][0]); let i = 0; while (i < n - 2 && th > tab[i + 1][0]) i++; const a = tab[i], b = tab[i + 1], p = tab[Math.max(0, i - 1)], q = tab[Math.min(n - 1, i + 2)], w = b[0] - a[0], t = (th - a[0]) / w, t2 = t * t, t3 = t2 * t, u = w / (b[0] - p[0]), v = w / (q[0] - a[0]); return a.map((x, j) => (2 * t3 - 3 * t2 + 1) * x + (t3 - 2 * t2 + t) * (b[j] - p[j]) * u + (-2 * t3 + 3 * t2) * b[j] + (t3 - t2) * (q[j] - x) * v); };
  const blend = (a, b, k) => k <= 0 ? a : k >= 1 ? b : a.map((x, j) => x + (b[j] - x) * k);
  /* length of the shaft below the hands, how far in front of the feet the ball sits, and where the hands hang, by kind of club */
  /* standing easy with the club in front: how the golfer waits in the dressing room */
  const STAND = { pt: 0, py: 0, pr: 0, ct: -1, cy: 0, cr: 0, hx: 0, hy: -.008, hz: 0, G: [0, .885, .345], d: [0, -1, .06], f: [1, 0, 0], head: [1, 0, 0], back: 0, front: 0, roll: 0, lead: .5 }; Object.assign(STAND, { a: STAND, b: STAND, p: STAND, n: STAND, t: 0, mix: a => a });
  const CLUB = { wood: [.99, .93, .8, .34], hybrid: [.86, .82, .78, .33], iron: [.79, .72, .765, .32], wedge: [.735, .64, .75, .31], putter: [.72, .5, .77, .27] };
  const kind = (id, putt) => putt ? 'putter' : /^(d|\dw)/i.test(id) ? 'wood' : /^\dh/i.test(id) ? 'hybrid' : /^(pw|gw|sw|lw|aw|w)/i.test(id) ? 'wedge' : 'iron';

  /* a soft edge of sky on cloth and skin, and of sun when it stands behind: dark clothes keep their shape against dark trees */
  const RIM = k => `{float rf=pow(1.-clamp(dot(normal,normalize(vViewPosition)),0.,1.),2.6);vec3 up=normalize((viewMatrix*vec4(0.,1.,0.,0.)).xyz);vec3 rl=vec3(.30,.36,.44)*(.35+.65*clamp(dot(normal,up)*.5+.5,0.,1.));
#if NUM_DIR_LIGHTS > 0
float bk=clamp(dot(-normalize(vViewPosition),directionalLights[0].direction)*.5+.6,0.,1.);rl+=directionalLights[0].color*.17*bk*clamp(dot(normal,directionalLights[0].direction)+.35,0.,1.);
#endif
outgoingLight+=rl*rf*${k.toFixed(2)}*(.22+diffuseColor.rgb);}
`;
  /* patterns are drawn on the cloth by the shader, from where each point sits on the standing body, so they cost no pictures and no memory.
     cl.x goes round the body, arm or leg (0 to 1), cl.y along it in metres, S is the way round in metres */
  const CLOTH = `uniform sampler2D dyeMap;uniform vec3 k0,k1,k2,k3,k4,k5,kShoe,armO,armD;uniform float neckY,cuff,knit;uniform vec4 shoeR;float third=0.;uniform int pt,pl;uniform float isHead;varying vec3 vB;
float sq(float x,float a,float w){float d=abs(fract(x)-.5);return 1.-smoothstep(a*.5-w,a*.5+w,d);}
float h1(vec2 p){return fract(sin(dot(p,vec2(41.3,289.1)))*4375.5);}
float vn(vec2 p){vec2 i=floor(p),f=fract(p);f*=f*(3.-2.*f);return mix(mix(h1(i),h1(i+vec2(1.,0.)),f.x),mix(h1(i+vec2(0.,1.)),h1(i+1.),f.x),f.y);}
float weave(int k,vec3 b,int zone){
 third=0.;if(k==0)return 0.;
 vec3 p=vec3(abs(b.x),b.yz);float px0=length(fwidth(b))*.6;vec2 cl;float S,sg=sign(b.x);bool arm=false;float slv4=0.;
 if(zone==1){vec2 e=vec2(p.x-.105,p.z+.015);cl=vec2(atan(e.y,e.x)/6.28318,p.y);S=.5;}
 else if(zone==2){cl=vec2(atan(b.x,b.z+.02)/6.28318,p.y);S=.62;}
 else{vec3 q=p-armO;float al=dot(q,armD);vec3 e=q-al*armD;slv4=smoothstep(-px0,px0,p.x-armO.x+.035)*step(length(e),.15);arm=al>-.005&&length(e)<.112+.16*max(0.,al-.14);if(arm){cl=vec2(atan(e.z,dot(e,vec3(-armD.y,armD.x,0.)))/6.28318,-al);S=.38;}else{cl=vec2(atan(b.x,b.z+.02)/6.28318,p.y);S=1.02;}}
 float px=length(fwidth(b))*.6;
 if(k==1||k==2){float c=k==1?.076:.03;return sq(cl.y/c,k==1?.5:.32,px/c);}
 if(k==3){float n=floor(S/.03+.5),c=S/n;return sq(cl.x*n,.13,px/c);}
 if(k==4)return zone==0?slv4:smoothstep(.03+px/S,.03-px/S,abs(cl.x));
 if(k==5){float y=arm?abs(cl.y+.15):abs(cl.y-1.255);return 1.-smoothstep(.052-px,.052+px,y)+(1.-smoothstep(.006-px,.006+px,abs(y-.07)));}
 if(k==6)return smoothstep(-px,px,b.x);
 if(k==12)return zone==1?1.-smoothstep(.12,.75,p.y):zone==2?1.-smoothstep(1.3,1.62,p.y):arm?smoothstep(.02,.42,-cl.y):1.-smoothstep(.9,1.36,p.y);
 if(k==14||k==15){float y=b.y-neckY,n=1.-smoothstep(.105,.112,length(vec2(b.x,b.z*.8)));
  float col=max(smoothstep(-.047-px,-.047+px,y+abs(b.x)*.12),step(0.,b.z)*smoothstep(-.105-px,-.105+px,y-abs(b.x)*.95))*n;
  if(k==15)return arm?0.:col;float v=step(0.,b.z)*smoothstep(-px,px,y+.2-abs(b.x)*2.1)*n;return max(slv4,max(v,col));}
 if(k==16){vec2 g=vec2(cl.x*floor(S/.0085+.5),cl.y/.0085);float v=vn(g)*.62+vn(g*1.9+7.)*.38,w=max(.05,px/.0085*.3);return mix(smoothstep(.5-w,.5+w,v),.45,smoothstep(.5,1.3,px/.0085))*.85;}
 float c0=k==17?.052:k==18?.0145:k==7?.026:k==8?.085:k==9?.036:k==10?.125:k==11?.09:.1,n=max(2.,floor(S/c0+.5)),c=S/n,w=px/c;vec2 g=vec2(cl.x*n,cl.y/c);
 if(k==17)return .75*max(sq(g.x,.05,w),sq(g.y,.05,w));
 if(k==7||k==18)return .5*(sq(g.x,.5,w)+sq(g.y,.5,w));
 if(k==8){float l=.8*max(sq(g.x+.5,.09,w),sq(g.y+.5,.09,w));third=l;return min(1.,.42*sq(g.x,.42,w)+.42*sq(g.y,.42,w)+l*.7);}
 if(k==9){g.x+=.5*mod(floor(g.y),2.);vec2 f=fract(g)-.5;return 1.-smoothstep(.2-w,.2+w,length(f));}
 if(k==10){if(arm)return 0.;vec2 f=vec2(g.x,g.y*.68);float a=abs(fract(f.x)-.5)+abs(fract(f.y)-.5),d=smoothstep(.5-w,.5+w,a),l=min(abs(fract(f.x+f.y)-.5),abs(fract(f.x-f.y)-.5));third=d*mod(floor(f.x+f.y)+floor(f.x-f.y),2.);return clamp(d*.82+.35*(1.-smoothstep(.02,.02+w*1.5,l)),0.,1.);}
 if(k==11){float m=0.;vec2 i=floor(g);for(int a=0;a<2;a++){vec2 o=float(a)*vec2(.5),t=g+o,id=floor(t);id.x=mod(id.x,n);float r=h1(id+o*7.),z=a==0?.46:.27;vec2 f=(fract(t)-.5)/z;float d=length(f),A=atan(f.y,f.x)+r*6.28;float pe=a==0?.62+.34*cos(A*5.):.6+.36*abs(cos(A*1.5)),q=w/z;float fl=1.-smoothstep(pe-q,pe+q,d);fl*=smoothstep(.17-q,.17+q,d);fl*=1.-.55*smoothstep(.93,.99,cos(A*(a==0?5.:3.)))*step(d,.75);fl=max(fl,1.-smoothstep(.1-q,.1+q,d));m=max(m,fl*(a==0?1.:.7));}return m;}
 float z=abs(fract(g.x)-.5);return sq(g.y+z*.9,.36,w);
}
`;
  const DYE = `#include <map_fragment>
{vec3 q=texture2D(dyeMap,vMapUv).rgb;float w=smoothstep(.12,.62,q.r+q.g+q.b);int zn=isHead>.5?2:0;
if(w>.02){vec3 top=k0,leg=k1;if(q.r>.02){float m=weave(pt,vB,zn);top=mix(k0,mix(k2,k4,zn==0?third:0.),m);
if(zn==0){if(cuff>0.){vec3 a=vec3(abs(vB.x),vB.yz)-armO;float al=dot(a,armD),f=length(fwidth(vB))*.6;top=mix(top,k2,smoothstep(cuff-.011-f,cuff-.011+f,al)*step(length(a-al*armD),.13));}
if(vB.z>0.&&(pt==0||pt==4||pt==12||pt==14||pt==15)){vec2 c=(vB.xy-vec2(.088,neckY-.15))/.0115;float r=length(c),f=length(fwidth(vB))/.0115;if(r<1.6){float g=1.-smoothstep(.15,.15+f,abs(r-.85));g*=1.-step(c.x,.9)*step(-.05,c.x)*step(c.y,-.35);g=max(g,1.-smoothstep(.2,.2+f,length(c-vec2(.5,-.8))));top=mix(top,k2,g*(1.-smoothstep(.5,1.6,f)));}}
if(knit>.5){float f=length(fwidth(vB));vec2 g=vec2(vB.x+vB.z*.6,vB.y)*620.;top*=1.+(vn(g)+vn(g*vec2(.23,.31))-1.)*.2*(1.-smoothstep(.0008,.004,f));}}}
if(q.g>.02){float m=weave(pl,vB,1);leg=mix(k1,mix(k3,k5,third),m);}vec3 k=(top*q.r+leg*q.g+k2*q.b)/max(.02,q.r+q.g+q.b);diffuseColor.rgb=mix(diffuseColor.rgb,k*.84*pow(diffuseColor.g/.42,1.35),w);}
if(w<.98){float sl=dot(diffuseColor.rgb,vec3(.3,.6,.1)),pr=vn(vMapUv*900.)*.6+vn(vMapUv*2100.)*.4,sk=smoothstep(.0,.12,diffuseColor.r-diffuseColor.b)*(1.-w);diffuseColor.rgb=mix(diffuseColor.rgb,(sl+(diffuseColor.rgb-sl)*.80)*(.93+.14*pr),sk);}
else if(isHead<.5&&vMapUv.x>shoeR.x&&vMapUv.y>shoeR.y&&vMapUv.x<shoeR.x+shoeR.z&&vMapUv.y<shoeR.y+shoeR.w){float hi=max(diffuseColor.r,max(diffuseColor.g,diffuseColor.b)),lo=min(diffuseColor.r,min(diffuseColor.g,diffuseColor.b)),st=smoothstep(.35,.7,(hi-lo)/max(hi,.001))*smoothstep(.02,.06,hi);diffuseColor.rgb=mix(kShoe*clamp(hi*1.25,.03,1.),k2*min(1.,hi*2.4),st);}}`;
  const TRIM = `varying vec3 vB;
`, CUT = `#include <begin_vertex>
vB=position;`;
  /* skin lets a little light through: the edge of the shadow turns warm. Eyes are wet */
  const FLESH = `
#if NUM_DIR_LIGHTS > 0
{float nl=dot(normal,directionalLights[0].direction);outgoingLight+=diffuseColor.rgb*directionalLights[0].color*vec3(.04,.016,.009)*smoothstep(-.45,.05,nl)*(1.-smoothstep(.1,.6,nl));}
#endif
`, WET = `#include <roughnessmap_fragment>
if(vMapUv.x>.205&&vMapUv.x<.33&&vMapUv.y>.865)roughnessFactor=.12;`;
  /* how each hand holds the club, worked out from the shape of the hand itself: where the grip crosses the palm (at, a), and how far each
     finger joint bends until the skin meets the rubber (f: thumb, then first to little finger, three joints each, degrees). The left hand is the front one */
  const GRIP = {
    man: { gap: [-0.04, 0.035], L: { turn: -32, at: [0.0720, 0.0368], a: [0.5017, 0.0000, -0.8650], f: [[16,3,2],[0,1,-8],[0,0,-9],[0,0,47],[0,0,36],[0,0,44],[0,0,59],[0,0,37],[0,0,63],[0,0,65],[0,0,31],[0,0,41],[0,0,59],[0,0,24],[0,0,36]] }, R: { turn: -10, at: [0.0760, 0.0359], a: [0.5145, 0.0000, -0.8575], f: [[-4,7,8],[0,-1,3],[0,0,-9],[0,0,40],[0,0,40],[0,0,47],[0,0,53],[0,0,44],[0,0,63],[0,0,61],[0,0,38],[0,0,46],[0,0,54],[0,0,35],[0,0,34]] } },
    woman: { gap: [-0.04, 0.035], L: { turn: -32, at: [0.0720, 0.0342], a: [0.5017, 0.0000, -0.8650], f: [[18,10,-12],[0,-4,-1],[0,0,-4],[0,0,70],[0,0,50],[0,0,47],[0,0,72],[0,0,45],[0,0,64],[0,0,80],[0,0,34],[0,0,42],[0,0,72],[0,0,11],[0,0,32]] }, R: { turn: -10, at: [0.0760, 0.0324], a: [0.5145, 0.0000, -0.8575], f: [[10,16,-6],[0,-3,6],[0,0,8],[0,0,64],[0,0,56],[0,0,50],[0,0,67],[0,0,56],[0,0,60],[0,0,77],[0,0,42],[0,0,52],[0,0,69],[0,0,17],[0,0,39]] } }
  };
  const PARTS = { long: 'body', short: 'body', shirt: 'body', collar: 'body', placket: 'body', stand: 'body', waist: 'body', thigh: 'body', shorts: 'body', shin: 'body', arms: 'body', hand: 'body', legs: 'body', shoes: 'body' };      // which pieces wear the one cloth picture
  function make(data, clubs) {
    const { h, g, maps, scarf, who } = data, man = new T.Group(), body = new T.Group(); man.add(body);
    /* cloth is stored grey; the kit dyes it. The mask says where: red is the shirt (or the scarf), green the trousers, blue the trim */
    const kit = { shirt: { value: new T.Color('#1a1b1e') }, legs: { value: new T.Color('#26272b') }, trim: { value: new T.Color('#c9a04a') }, scarf: { value: new T.Color('#c4a25a') }, legs2: { value: new T.Color('#c9a04a') }, scarf2: { value: new T.Color('#ffffff') }, shoes: { value: new T.Color('#1b1b1c') }, pt: { value: 0 }, pl: { value: 0 }, ps: { value: 0 }, armO: { value: V(0, 0, 0) }, armD: { value: V(1, 0, 0) }, body: { value: 0 }, head: { value: 1 }, trim3: { value: new T.Color() }, legs3: { value: new T.Color() }, neck: { value: 1.5 }, cuff: { value: 0 }, knit: { value: 0 }, none: { value: 0 }, shoeR: { value: new T.Vector4(...(h.shoe || [2, 2, 0, 0])) }, wide: { value: 0 } };
    const M = (part, o = {}) => { const n = part === 'tail' ? 'body' : part, m = new T.MeshStandardMaterial(Object.assign({ map: maps[n + '_color'], normalMap: maps[n + '_normal'] || null, roughnessMap: maps[n + '_roughness'] || null, roughness: maps[n + '_roughness'] ? 1 : n === 'head' ? .68 : .84, metalness: 0, envMapIntensity: .4, normalScale: n === 'body' ? new T.Vector2(1.15, -1.15) : new T.Vector2(1, -1) }, o)), dye = maps[n + '_mask'];
      if (dye) { const hd = n === 'head'; m.onBeforeCompile = sh => { Object.assign(sh.uniforms, { dyeMap: { value: dye }, k0: hd ? kit.scarf : kit.shirt, k1: kit.legs, k2: hd ? kit.scarf2 : kit.trim, k3: kit.legs2, kShoe: kit.shoes, pt: hd ? kit.ps : kit.pt, pl: kit.pl, armO: kit.armO, armD: kit.armD, isHead: hd ? kit.head : kit.body, k4: kit.trim3, k5: kit.legs3, neckY: kit.neck, cuff: hd ? kit.none : kit.cuff, knit: hd ? kit.none : kit.knit, shoeR: kit.shoeR }); sh.vertexShader = TRIM + sh.vertexShader.replace('#include <begin_vertex>', CUT); if (!hd && h.wide) { sh.uniforms.wide = kit.wide; sh.vertexShader = 'attribute vec3 aWide;uniform float wide;\n' + sh.vertexShader.replace('#include <morphtarget_vertex>', 'transformed+=aWide*wide;\n#include <morphtarget_vertex>'); } const soft = !hd && h.wide; sh.fragmentShader = (soft ? 'uniform float wide;' : '') + CLOTH + sh.fragmentShader.replace('#include <map_fragment>', soft ? DYE.replace('k*pow(diffuseColor.g/.42,1.35)', 'k*pow(mix(diffuseColor.g/.42,1.,q.g*(.35+.5*wide)),1.35)') : DYE).replace('#include <roughnessmap_fragment>', hd ? WET : '#include <roughnessmap_fragment>').replace('#include <lights_physical_fragment>', '#include <lights_physical_fragment>\n{vec3 q=texture2D(dyeMap,vMapUv).rgb;float w=1.-.72*min(1.,q.r+q.g+q.b);material.specularColor*=w;material.specularF90*=w;'+(Real.touch||Real.lite?'':'float cw=min(1.,q.r+q.g);float fz=pow(1.-max(dot(normal,normalize(vViewPosition)),0.),2.5);material.diffuseColor+=cw*fz*(.035+.16*material.diffuseColor);')+'}').replace('#include <opaque_fragment>', RIM(.9) + (hd ? FLESH : '') + '#include <opaque_fragment>'); }; m.customProgramCacheKey = () => hd ? 'dyeh' : h.wide ? 'dyew' : 'dye'; } else { m.onBeforeCompile = sh => { sh.fragmentShader = sh.fragmentShader.replace('#include <roughnessmap_fragment>', n === 'head' ? WET : '#include <roughnessmap_fragment>').replace('#include <opaque_fragment>', RIM(.45) + (n === 'head' ? FLESH : '') + '#include <opaque_fragment>'); }; m.customProgramCacheKey = () => n === 'head' ? 'flesh' : 'rim'; } return m; };
    /* one picture dresses the whole body, in pieces: each golfer shows only the pieces of the outfit it wears, from its own list of triangles over shared points */
    const kinds = [...new Set(h.g.map(q => PARTS[q[0]] || q[0]))], mats = kinds.map(n => n === 'opacity' ? M(n, { alphaTest: .38, side: T.DoubleSide, roughness: .72, alphaToCoverage: true, ...(Real.touch ? {} : { defines: { STANDARD: '', A2C: '' } }) }) : n === 'glove' ? new T.MeshStandardMaterial({ color: '#f1f0ec', roughness: .62, normalMap: maps.body_normal, normalScale: new T.Vector2(.8, -.8), envMapIntensity: .4 }) : n === 'zip' ? new T.MeshStandardMaterial({ roughness: .38, metalness: .5, side: T.DoubleSide, envMapIntensity: .7 }) : M(n, n === 'tail' ? { side: T.DoubleSide } : {})), mat = n => mats[kinds.indexOf(n)] || {}; if (mat('zip').color) mat('zip').color = kit.trim.value;
    const geo = new T.BufferGeometry(), all = g.index.array, list = new T.BufferAttribute(new all.constructor(all.length), 1); for (const k in g.attributes) geo.setAttribute(k, g.attributes[k]); geo.setIndex(list); geo.userData.shared = true; let worn = '';
    const wearing = on => { const key = h.g.filter(q => on(q[0])).map(q => q[0]).join(); if (key === worn) return; worn = key; geo.clearGroups(); let at = 0; kinds.forEach((k, i) => { const from = at; for (const [n, s, c] of h.g) if ((PARTS[n] || n) === k && on(n)) { list.array.set(all.subarray(s, s + c), at); at += c; } if (at > from) geo.addGroup(from, at - from, i); }); list.needsUpdate = true; geo.setDrawRange(0, at); };
    const bones = h.bones.map(b => { const o = new T.Bone(); o.name = b.n; o.position.fromArray(b.t); o.quaternion.fromArray(b.q); return o; }); h.bones.forEach((b, i) => b.p >= 0 && bones[b.p].add(bones[i])); body.add(bones[0]);
    const skin = new T.SkinnedMesh(geo, mats); skin.frustumCulled = false; skin.castShadow = skin.receiveShadow = true; body.add(skin); body.updateMatrixWorld(true);
    skin.bind(new T.Skeleton(bones), new T.Matrix4());
    const B = n => bones[h.bones.findIndex(b => b.n === n)], at = n => B(n).getWorldPosition(new T.Vector3()), rest = new Map(bones.map(b => [b, b.getWorldQuaternion(new T.Quaternion())]));
    const R = {}, need = 'Pelvis,Spine,Spine1,Spine2,Neck,Head'.split(','); for (const s of ['L', 'R']) for (const n of ['Thigh', 'Calf', 'Foot', 'Toe0', 'Clavicle', 'UpperArm', 'Forearm', 'Hand']) need.push(s + ' ' + n); for (const n of need) R[n] = at(n);
    kit.neck.value = R.Neck.y; kit.armO.value.copy(R['L UpperArm']); kit.armD.value.copy(R['L Hand']).sub(R['L UpperArm']).setZ(0).normalize();
    const len = (a, b) => R[a].distanceTo(R[b]), pel0 = R.Pelvis.clone();
    // turn a bone so that, from standing upright, it has rotated by q in the golfer's own space
    const wq = new Map(), wp = new Map(), tq = new T.Quaternion(), tv = new T.Vector3();
    const put = (n, q) => { const b = B(n), w = q.clone().multiply(rest.get(b)); wq.set(b, w); const p = wq.get(b.parent) || rest.get(b.parent) || tq.identity(); b.quaternion.copy(p).invert().multiply(w); };
    const spot = n => { const b = B(n), p = b.parent, pp = wp.get(p); const o = tv.copy(b.position).applyQuaternion(wq.get(p)).add(pp).clone(); wp.set(b, o); return o; };
    const limb2 = (a, b, l1, l2, pole) => {      // where the knee or elbow goes
      const d = b.clone().sub(a), L = clamp(d.length(), .05, (l1 + l2) * .9995); d.normalize(); const x = (l1 * l1 - l2 * l2 + L * L) / (2 * L), y = Math.sqrt(Math.max(0, l1 * l1 - x * x)), p = pole.clone().addScaledVector(d, -pole.dot(d)).normalize(); return { mid: a.clone().addScaledVector(d, x).addScaledVector(p, y), end: a.clone().addScaledVector(d, L), p };
    };
    /* fingers. fit: how this hand closes round the grip. hands(s, open) lets go: 0 holds the club, 1 is the open, easy hand */
    const fit = GRIP[who] || GRIP.woman, E = new T.Euler(), curl = (s, open = 0) => { const f = fit[s].f, m = s === 'L' ? 1 : -1, k = 1 - open; for (let i = 0; i < 15; i++) { const b = B(`${s} Finger${i / 3 | 0}${i % 3 || ''}`); if (!b) continue; const r = b.userData.r || (b.userData.r = b.quaternion.clone()); b.quaternion.copy(r).multiply(tq.setFromEuler(E.set(f[i][0] * m * k * D, f[i][1] * m * k * D, f[i][2] * k * D, 'ZYX'))); } };
    curl('L'); curl('R');

    const hats = {}, glass = new T.Group(); {       // hats that fit the head they go on, with the TrueArc ring on the front, and sunglasses
      const p = g.attributes.position, hp = R.Head, seen = new Set(); let top = -9, w = 0, zf = -9, zb = 9; const hi = h.g.find(q => q[0] === 'head'), ix = g.index.array; for (let i = hi[1]; i < hi[1] + hi[2]; i++) seen.add(ix[i]);
      for (const i of seen) top = Math.max(top, p.getY(i)); for (const i of seen) { const y = p.getY(i), z = p.getZ(i); if (y > top - (scarf ? .078 : .1) && y < top - .045) { w = Math.max(w, Math.abs(p.getX(i))); zf = Math.max(zf, z); zb = Math.min(zb, z); } } if (!scarf) zb = Math.max(zb, zf - .215);
      const cap = new T.Group(), rx = w + .008, rz = (zf - zb) / 2 + .007, cy = top - (scarf ? .062 : .07), ry = .086, cz = (zf + zb) / 2, twill = new T.MeshStandardMaterial({ roughness: .86, side: T.DoubleSide, envMapIntensity: .4 }), gold = new T.MeshStandardMaterial({ roughness: .5, metalness: .15 }); if (!Real.touch && !Real.lite) { twill.onBeforeCompile = sh => { sh.vertexShader = 'varying vec3 vO;\n' + sh.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nvO=position;'); sh.fragmentShader = 'varying vec3 vO;\n' + sh.fragmentShader.replace('#include <map_fragment>', '#include <map_fragment>\n{float f=length(fwidth(vO)),w=sin((vO.x+vO.y*.7+vO.z)*2600.)*sin((vO.x*.6-vO.y+vO.z*.5)*900.);diffuseColor.rgb*=.93+.10*w*(1.-smoothstep(.0004,.0016,f))+.07*sin(vO.x*47.+vO.z*31.)*sin(vO.y*53.+vO.z*19.);diffuseColor.rgb*=mix(.62,1.,smoothstep(.0,.012,vO.y+.002));}'); }; twill.customProgramCacheKey = () => 'twill'; } twill.color = kit.cap = new T.Color('#17181b'); gold.color = kit.badge = new T.Color('#c9a04a');
      const add = (geo, m, to) => { const o = new T.Mesh(geo, m); o.castShadow = true; to.add(o); return o; }, style = k => { const o = hats[k] = new T.Group(); o.visible = false; cap.add(o); return o; };
      /* the crown of a cap: steep at the front, soft over the top, lower at the back, sewn from six panels */
      const crown = (x, y, z, k = 1) => { const h = Math.max(0, y), r = Math.hypot(x, z) || 1e-6, R = y > 0 ? Math.pow(1 - Math.pow(Math.min(1, h), 2.5), 1 / 2.25) : 1, u = x / r * R, v = z / r * R; return [u * rx * k, (y * ry * (1 + .05 * v) + (v < 0 ? .010 * v * h : 0)) * k + (y < 0 ? 0 : 0), v * rz * k]; };
      const dome = (from, to) => { const d = new T.SphereGeometry(1, 48, 22, 0, 6.2832, from, to - from), q = d.attributes.position; for (let i = 0; i < q.count; i++) q.setXYZ(i, ...crown(q.getX(i), q.getY(i), q.getZ(i))); d.computeVertexNormals(); return d; };
      const seams = () => { const pos = [], ix = [], N = 16; for (let s = 0; s < 6; s++) { const a = s * Math.PI / 3 + Math.PI / 2, o = pos.length / 3; for (let j = 0; j <= N; j++) { const t = .06 + j / N * 1.5, p = crown(Math.cos(a) * Math.sin(t), Math.cos(t), Math.sin(a) * Math.sin(t)), q = 1.0125; for (const [w, k] of [[-.0016, 1], [0, q], [.0016, 1]]) pos.push(p[0] * k - Math.sin(a) * w, p[1] * k, p[2] * k + Math.cos(a) * w); if (j) for (const c of [0, 1]) { const m = o + (j - 1) * 3 + c; ix.push(m, m + 1, m + 3, m + 1, m + 4, m + 3); } } } const d = new T.BufferGeometry(); d.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); d.setIndex(ix); d.computeVertexNormals(); return d; };
      /* the peak: curved, a little thick, with an underside */
      const peak = () => { const brim = new T.PlaneGeometry(1, 1, 28, 13), b = brim.attributes.position; for (let i = 0; i < b.count; i++) { const a = b.getX(i) * 2.3, r = Math.min(13, Math.round((.5 - b.getY(i)) * 13)), low = r > 6, f = (low ? 13 - r : r) / 6, sx = Math.sin(a), cs = Math.cos(a), out = .079 * Math.pow(Math.max(0, cs), .72) * f; b.setXYZ(i, sx * (rx * 1.004 + out * .16), .003 - f * .012 - .026 * sx * sx * (.25 + f) - (low ? .003 : 0), cs * rz * 1.004 + out); } brim.computeVertexNormals(); return brim; };
      const badge = (to, y, z, tilt) => { const mark = new T.Group(); to.add(mark); mark.position.set(0, y, z); mark.rotation.x = tilt; const ring = new T.Mesh(new T.TorusGeometry(.0135, .0021, 6, 36, 4.9).rotateZ(-.35).scale(1, 1, .5), gold), dot = new T.Mesh(new T.SphereGeometry(.0034, 10, 8), gold); dot.position.set(.008, -.0145, 0); mark.add(ring, dot); };
      const band = (to, y, k) => { const lip = add(new T.TorusGeometry(1, .012, 5, 60).rotateX(Math.PI / 2).scale(rx * k, .12, rz * k), gold, to); lip.position.y = y; lip.castShadow = false; };
      const c = style('cap'); add(dome(0, 1.62), twill, c); add(peak(), twill, c); add(seams(), twill, c).castShadow = false; add(new T.SphereGeometry(.0065, 12, 6).scale(1, .5, 1), twill, c).position.y = ry; badge(c, ry * .5, rz * .955 + .001, -.24);
      const v = style('visor'); add(dome(1.12, 1.62), twill, v).scale.set(.975, 1, .975); add(peak(), twill, v); badge(v, ry * .26, rz * .98 + .003, -.2); band(v, .001, 1.002);
      /* a soft round hat with a brim that falls all the way round */
      const lathe = pts => { const l = new T.LatheGeometry(pts.map(p => new T.Vector2(...p)), 56), q = l.attributes.position; for (let i = 0; i < q.count; i++) q.setXYZ(i, q.getX(i) * rx, q.getY(i), q.getZ(i) * rz); l.computeVertexNormals(); return l; };
      const b = style('bucket'); add(lathe([[0, .083], [.5, .084], [.8, .078], [.9, .068], [.96, .04], [1.03, .012], [1.045, .004]]), twill, b); add(lathe([[1.045, .004], [1.16, -.008], [1.34, -.03], [1.44, -.044]]), twill, b); badge(b, .035, rz * .985 + .004, -.12); band(b, .009, 1.043);
      const k = style('back'); add(dome(0, 1.62), twill, k); { const o = add(peak(), twill, k); o.rotation.y = Math.PI; o.position.y = -.006; } add(new T.SphereGeometry(.006, 10, 6).scale(1, .5, 1), twill, k).position.y = ry; add(seams(), twill, k).castShadow = false;
      /* a soft flat cap worn the wrong way round */
      const f = style('flat'); { const d = new T.SphereGeometry(1, 48, 22, 0, 6.2832, 0, 1.72), q = d.attributes.position; for (let i = 0; i < q.count; i++) { const x = q.getX(i), y = q.getY(i), z = q.getZ(i), puff = 1.02 + .13 * Math.max(0, 1 - Math.abs(y - .28) * 2.2) * (z < 0 ? 1.15 : .55); q.setXYZ(i, x * rx * puff, (y > 0 ? Math.pow(y, .75) : y) * .076 - Math.max(0, -z) * .024 + (z > 0 ? .004 * z : 0), z * rz * puff - .004); } d.computeVertexNormals(); add(d, twill, f); const o = add(peak(), twill, f); o.scale.set(.96, 1, .92); o.rotation.y = Math.PI; o.position.y = -.026; add(new T.SphereGeometry(.007, 10, 6).scale(1, .5, 1), twill, f).position.y = .077; }
      /* a wide straw-style sun hat */
      const s = style('sun'); add(lathe([[0, .092], [.55, .09], [.84, .08], [.97, .055], [1.03, .012], [1.045, .002]]), twill, s); add(lathe([[1.045, .002], [1.3, -.002], [1.62, -.006], [1.92, -.018], [1.97, -.024]]), twill, s); const rib = add(lathe([[1.0, .036], [1.055, .02], [1.06, .004]]), gold, s); rib.castShadow = false;
      const hb = B('Head'), hang = (o, y, z, tilt) => { o.position.set(0, y, z); o.rotation.x = tilt; o.updateMatrix(); const mm = hb.matrixWorld.clone().invert().multiply(o.matrix); mm.decompose(o.position, o.quaternion, o.scale); hb.add(o); };
      hang(cap, cy, cz, .06);
      const eye = h.bones.findIndex(b => /L ?Eye$/i.test(b.n)), E = eye >= 0 ? bones[eye].getWorldPosition(new T.Vector3()) : V(.032, hp.y + .075, zf - .03); let nose = -9; for (const i of seen) if (Math.abs(p.getX(i)) < .012 && Math.abs(p.getY(i) - E.y) < .012) nose = Math.max(nose, p.getZ(i));
      const dark = new T.MeshStandardMaterial({ color: '#0c0d10', roughness: .12, metalness: .35, envMapIntensity: 1.2 }), rim = new T.MeshStandardMaterial({ roughness: .35 }); rim.color = kit.rim = new T.Color('#17181b'); const half = .067;
      for (const m of [-1, 1]) { const sh = new T.Shape(); sh.moveTo(-.025, .013); sh.quadraticCurveTo(0, .019, .027, .014); sh.quadraticCurveTo(.029, -.012, .008, -.019); sh.quadraticCurveTo(-.018, -.02, -.025, .013); const lens = new T.ExtrudeGeometry(sh, { depth: .002, bevelEnabled: true, bevelSize: .0012, bevelThickness: .001, bevelSegments: 1, curveSegments: 10 }), o = add(lens, dark, glass); o.scale.x = m; o.position.set(m * .034, 0, 0); o.rotation.y = m * .2; const arm = add(new T.BoxGeometry(.0028, .005, .1), rim, glass); arm.position.set(m * half, .008, -.058); arm.rotation.y = m * -.07; }
      const bar = add(new T.BoxGeometry(.124, .0032, .0036), rim, glass); bar.position.set(0, .0135, .0005); hang(glass, E.y + .001, Math.max(nose + .004, E.z + .018), -.04); glass.visible = false;
    }

    /* a short pleated skirt that follows the hips and both thighs */
    let skirt = null; if (who === 'woman') {
      const N = 112, M = 12, pos = [], si = [], sw = [], ix = [], id = n => h.bones.findIndex(b => b.n === n), P0 = id('Pelvis'), LT = id('L Thigh'), RT = id('R Thigh'), top = .985, low = .6;
      for (let j = 0; j <= M; j++) for (let i = 0; i <= N; i++) { const a = i / N * Math.PI * 2, t = j / M, f = Math.pow(t, 1.05), pl = (i % 4 < 2 ? 1 : -1) * .0085 * Math.min(1, Math.max(0, t - .24) * 2.6), rx = .146 + f * .098 + pl, rz = .11 + f * .1 + pl, x = Math.sin(a) * rx, z = Math.cos(a) * rz - .022, k = .92 * T.MathUtils.smoothstep(t, .05, .75), l = T.MathUtils.smoothstep(x, -.12, .12); pos.push(x, top + (low - top) * t, z); si.push(P0, LT, RT, 0); sw.push(1 - k, k * l, k * (1 - l), 0); if (j < M && i < N) { const q = j * (N + 1) + i; ix.push(q, q + N + 1, q + 1, q + 1, q + N + 1, q + N + 2); } }
      const sg = new T.BufferGeometry(); sg.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); sg.setAttribute('skinIndex', new T.Uint8BufferAttribute(si, 4)); sg.setAttribute('skinWeight', new T.Float32BufferAttribute(sw, 4)); sg.setIndex(ix); sg.computeVertexNormals();
      const m = new T.MeshStandardMaterial({ roughness: .85, side: T.DoubleSide, envMapIntensity: .4 }); m.color = kit.legs.value; skirt = new T.SkinnedMesh(sg, m); skirt.frustumCulled = false; skirt.castShadow = skirt.receiveShadow = true; skirt.visible = false; body.add(skirt); skirt.bind(skin.skeleton, new T.Matrix4());
    }

    /* clubs, hung from the hands. Local: the grip's end is up, the shaft runs down -y, the face looks along +x */
    const club = new T.Group(); body.add(club); const heads = Clubs(club);
    const BOW = 9, HIPY = .072, HIPZ = .085; const nudge = {}; let last = null, probe = null, kd = 'wood', shaft = CLUB.wood[0], state = { th: 0, left: false }, breath = 0, easy = false; const hold = {};      // hold: how each club sits in the hands, worked out once
    const lerpKey = th => { let i = 0; while (i < KEYS.length - 2 && th > KEYS[i + 1].th) i++; const a = KEYS[i], b = KEYS[i + 1], p = KEYS[Math.max(0, i - 1)], n = KEYS[Math.min(KEYS.length - 1, i + 2)], t = clamp((th - a.th) / (b.th - a.th), 0, 1); 
      const cr = (p0, p1, p2, p3) => { const m1 = (p2 - p0) / (b.th - p.th || 1) * (b.th - a.th), m2 = (p3 - p1) / (n.th - a.th || 1) * (b.th - a.th), t2 = t * t, t3 = t2 * t; return (2 * t3 - 3 * t2 + 1) * p1 + (t3 - 2 * t2 + t) * m1 + (-2 * t3 + 3 * t2) * p2 + (t3 - t2) * m2; };
      const o = {}; for (const k of ['pt', 'py', 'pr', 'ct', 'cy', 'cr', 'hx', 'hy', 'hz', 'back', 'front', 'roll', 'lead', 'turn']) o[k] = cr(p[k], a[k], b[k], n[k]); o.head = a.head.map((_, j) => cr(p.head[j], a.head[j], b.head[j], n.head[j])); return Object.assign(o, { a, b, t, p, n, mix: cr }); };
    /* th: club angle. down: 0 going back, 1 coming down and through. size: 1 a full swing, less for chips. from: a pose we are still leaving */
    function pose(th, left, down = th < 0 ? 1 : 0, live = null, size = 1, from = null) {
      /* coming down, the hands are nudged so that the club meets the ball exactly. How much is worked out once for each kind of club */
      let meet = null; if (down > 0 && !probe && !easy && kd !== 'putter' && Math.abs(th) < 120) { const z = Math.round(size * 4), key = kd + z; if (!nudge[key]) { const l = last; probe = V(0, 0, 0); pose(0, left, 1, null, z / 4); nudge[key] = probe; probe = null; last = l; } meet = nudge[key]; } const near0 = meet ? (1 - T.MathUtils.smoothstep(Math.abs(th), 0, 120)) * down : 0;
      const C = CLUB[kd], putt = !easy && kd === 'putter', still = easy || putt, K = easy ? { ...STAND } : lerpKey(putt ? 0 : clamp(th, -170, 270)), rock = putt ? clamp(th, -70, 90) * .34 : 0;
      const bend = easy ? 0 : kd === 'putter' ? 7 : kd === 'wood' ? BOW : kd === 'wedge' ? BOW + 6 : BOW + 4;        // shorter clubs need a deeper bow
      const br = Math.sin(breath * 1.5) * .5, eu = (y, x, z) => axis(UP, y).multiply(axis(X, x)).multiply(axis(Z, z)); let M = null, bowed = 0, Q, hips, foot, knee = null;
      if (still) {
        if (live) { K.hx += live.sway * .007; K.py += live.sway * 1.6; K.cy += live.sway * .8 + live.look * 5; K.head = [K.head[0] - live.look * 17, K.head[1] + live.look * 58, K.head[2]]; }
        const qp = axis(X, K.pt + bend * .5).multiply(axis(UP, K.py)).multiply(axis(Z, K.pr)), qc = axis(X, K.ct + bend + br * .5).multiply(axis(Z, putt ? 3 - rock * .8 : 0)).multiply(axis(UP, K.cy)); qc.premultiply(axis(Z, putt ? 0 : K.cr)); const qh = axis(UP, K.head[1]).multiply(axis(X, K.head[0] + bend)).multiply(axis(Z, K.head[2]));
        Q = [qp, qp.clone().slerp(qc, .3), qp.clone().slerp(qc, .65), qc, qc.clone().slerp(qh, .22), qh]; hips = V(K.hx, K.hy, K.hz - bend * .003); foot = { L: [K.front, 0, 0], R: [K.back, 0, 0] };
      } else {
        const A0 = BACK[0]; M = th < 0 ? A0.map((x, j) => x - (row(BACK, Math.min(-th, 40))[j] - x) * .8) : row(BACK, th);
        if (down > 0) { const f = row(FWD, th), s = (1 - size) * .5, k = th > 0 ? s * clamp(1 - th / 200, 0, 1) + s * 0 : s; M = blend(M, f.map((x, j) => j < 28 ? x + (A0[j] - x) * k : x), down); }
        if (from) M = blend(from.row, M, from.k);
        const e = i => [M[i], M[i + 1], M[i + 2]], bow0 = bend * (down > 0 ? 1 - down * clamp(-th / 110, 0, 1) : 1), bow = from ? from.bow + (bow0 - from.bow) * from.k : bow0, q = (i, w) => { const [y, x, z] = e(i); return eu(y, x, z).premultiply(axis(X, bow * w)); };
        if (live) { M[19] += live.sway * 9; M[1] += live.sway * 2.4; M[4] += live.sway * 1.8; M[10] += live.sway * .9 + live.look * 7; M[13] += live.look * 26; M[14] -= live.look * 8; M[16] += live.look * 60; M[17] -= live.look * 20; M[11] += br; }
        bowed = bow; Q = [q(1, .5), q(4, .7), q(7, .9), q(10, 1), q(13, .8), q(16, .6)]; hips = V(M[19] * .00085, M[20] * .001 - HIPY, M[21] * .001 - HIPZ - bow * .003); foot = { L: e(22), R: e(25) }; knee = { L: V(...e(38)), R: V(...e(41)) };
      }
      const qc = Q[3]; hips.add(pel0);
      wq.clear(); wp.clear(); const root = B('root'); wq.set(root, rest.get(root)); wp.set(root, V(0, 0, 0)); const pb = B('Pelvis'); wp.set(pb, hips); pb.position.copy(hips).applyQuaternion(tq.copy(rest.get(root)).invert()); put('Pelvis', Q[0]);
      ['Spine', 'Spine1', 'Spine2', 'Neck', 'Head'].forEach((n, i) => { spot(n); put(n, Q[i + 1]); });
      // legs: the ball of the foot stays where it is, the heel lifts and the foot turns on it
      for (const s of ['L', 'R']) {
        const m = s === 'L' ? 1 : -1, [lift, spin, roll] = foot[s], wide = easy ? .125 : putt ? .145 : kd === 'wood' ? .24 : kd === 'wedge' ? .17 : .2, hip = spot(s + ' Thigh'), yaw = m * (s === 'L' ? 22 : 12) + spin;
        const toe0 = R[s + ' Toe0'], foot0 = R[s + ' Foot'], ball0 = V(m * wide + (toe0.x - foot0.x), toe0.y, .0 + (toe0.z - foot0.z) - .02), qf = eu(yaw, lift, roll), ank = ball0.clone().add(foot0.clone().sub(toe0).applyQuaternion(qf));
        const l1 = len(s + ' Thigh', s + ' Calf'), l2 = len(s + ' Calf', s + ' Foot'), kn = knee ? knee[s] : V(Math.sin(yaw * D) + m * .12, 0, 1.0), J = limb2(hip, ank, l1, l2, kn), k0 = R[s + ' Calf'], h0 = R[s + ' Thigh'], f0 = foot0;
        put(s + ' Thigh', turn(k0.clone().sub(h0), Z, J.mid.clone().sub(hip), J.p)); spot(s + ' Calf'); put(s + ' Calf', turn(f0.clone().sub(k0), Z, J.end.clone().sub(J.mid), J.p)); spot(s + ' Foot'); put(s + ' Foot', qf); spot(s + ' Toe0'); put(s + ' Toe0', eu(yaw, 0, roll * .5));
      }
      /* The arms and the club. Both hands stay closed on the grip all the way round. The front arm leads: its wrist stays as flat as a good player's, so the hand
         turns with the forearm, the club turns with the hand, and the face opens and closes by itself. The back arm folds to wherever its hand is */
      const a1 = len('L UpperArm', 'L Forearm'), a2 = len('L Forearm', 'L Hand'), full = (a1 + a2) * .992, back = clamp(th / 200, 0, 1), thru = clamp(-th / 150, 0, 1), sway = axis(UP, K.cy * .45), head0 = V(putt ? .02 : kd === 'wood' ? .09 : .02, .02, C[1]), H0 = hold[kd + (easy ? 1 : 0)];
      const pole = { L: V(.75, -.55, -.35).lerp(V(.35, -.9, .15), thru).applyQuaternion(sway), R: V(-.7, -.65, -.3).lerp(V(-.2, -.95, -.35), back).lerp(V(.1, -.95, .35), thru).applyQuaternion(sway) }; if (M) { pole.L.set(M[32], M[33], M[34]); pole.R.set(M[35], M[36], M[37]); } const clubQ = (d, f) => turn(V(0, -1, 0), X, d, f), A = { L: {}, R: {} };
      const across = { L: V(...fit.L.a), R: V(fit.R.a[0], fit.R.a[1], -fit.R.a[2]) }, seat = s => V(fit[s].at[0], fit[s].at[1], 0).applyQuaternion(A[s].w), gap = { L: fit.gap[0], R: fit.gap[1] };
      for (const s of ['L', 'R']) spot(s + ' Clavicle');
      let choke = 0; const G = new T.Vector3(), dir = new T.Vector3(), face = X.clone(), curve = (K, f) => V(...[0, 1, 2].map(j => K.mix(f(K.p)[j], f(K.a)[j], f(K.b)[j], f(K.n)[j]))).normalize();
      const shoulder = s => { const a = A[s], c = wp.get(B(s + ' Clavicle')), o = R[s + ' UpperArm'].clone().sub(R[s + ' Clavicle']).applyQuaternion(qc).normalize(), to = a.wrist.clone().sub(c).normalize(), j = clamp(1 - to.dot(o), 0, 2) * .16; put(s + ' Clavicle', new T.Quaternion().setFromUnitVectors(o, o.clone().lerp(to, j).normalize()).multiply(qc)); a.sh = spot(s + ' UpperArm').clone(); };
      const wristAt = s => { A[s].wrist = G.clone().addScaledVector(dir, gap[s]).sub(seat(s)); shoulder(s); }, fold = s => { const a = A[s]; a.J = limb2(a.sh, a.wrist, a1, a2, pole[s]); a.f = a.J.end.clone().sub(a.J.mid).normalize(); };
      const near = (s, k) => { const m = A[s].wrist.clone().sub(A[s].sh), l = m.length(); if (l > full) G.addScaledVector(m, (full - l) / l * k); }, tilt = V(0, -.5, -.87), hug = (s, roll) => {   // the hand on the shaft, turned round it by so many degrees. 0: straight over the top
        const n = tilt.clone().addScaledVector(dir, -tilt.dot(dir)).normalize(), on = n.clone().cross(dir); return n.multiplyScalar(Math.cos(roll * D)).addScaledVector(on, -Math.sin(roll * D)); }, lay = (s, to) => turn(across[s], X, dir, to);
      if (easy) {                                  // one hand on the club, standing beside the front foot, the other arm hanging free
        const sx = Math.sin(breath * .9) * .003, tip = V(.33, .03, .36); G.set(who === 'man' ? .305 : .262, .835 - Math.max(0, .9 - shaft) * .35, .075); dir.copy(tip).sub(G).normalize(); choke = clamp(shaft - tip.distanceTo(G), 0, .12); if (shaft < .9) choke = .02;
        const hang = (s, to) => turn(R[s + ' Hand'].clone().sub(R[s + ' Forearm']), V(0, 0, -1), to, V(0, 0, -1).applyQuaternion(sway)).multiply(rest.get(B(s + ' Hand')));
        pole.L.set(.55, -.1, -.85); pole.R.set(-.45, -.1, -.9); A.L.w = hang('L', V(.05, -1, .15)); if (!H0) { let best = null; for (let a = 0; a < 360; a += 5) { const w = lay('L', hug('L', a)), e = w.angleTo(A.L.w); if (!best || e < best.e) best = { e, a }; } hold[kd + 1] = H0 || best; }
        A.L.w = lay('L', hug('L', hold[kd + 1].a)); gap.L = 0; wristAt('L'); near('L', 1); wristAt('L'); fold('L'); face.copy(X);
        A.R.wrist = R['R UpperArm'].clone().add(V(who === 'man' ? -.055 : -.045, -(a1 + a2) * .965, .055 + sx)); shoulder('R'); fold('R'); A.R.w = hang('R', V(.10, -1, .12)); G.addScaledVector(dir, -choke);
      } else {
      if (!H0) {                                   // setting up: the club head behind the ball, the face square, and both arms able to reach
        const C0 = CLUB[kd]; if (easy) { G.set(...STAND.G); if (who !== 'man') G.z += .05; dir.set(...STAND.d).normalize(); } else G.set(putt ? 0 : .03, C0[2], C0[3]);
        for (const s of ['L', 'R']) { if (!easy) dir.copy(head0).sub(G).normalize(); A[s].w = lay(s, hug(s, fit[s].turn)); }
        for (let i = 0; i < 40; i++) { for (const s of ['L', 'R']) { wristAt(s); near(s, .6); } if (!easy) { dir.copy(head0).sub(G).normalize(); if (i < 34) G.copy(head0).addScaledVector(dir, -shaft); } for (const s of ['L', 'R']) { wristAt(s); fold(s); A[s].w = lay(s, hug(s, fit[s].turn)); } }
        const q = clubQ(dir, X).invert(); hold[kd + +easy] = { L: q.clone().multiply(A.L.w), R: q.multiply(A.R.w), G: G.clone(), d: dir.toArray(), arm: A.L.wrist.clone().sub(A.L.sh).normalize().toArray(), far: A.L.wrist.distanceTo(A.L.sh) / full }; return pose(th, left, down, live, size, from);
      }
      if (still) { G.copy(H0.G); dir.set(...H0.d); if (putt) { const piv = V(0, 1.36, .2), n = V(0, CLUB[kd][1] - piv.z, piv.y).normalize(), q = axis(n, -rock); G.sub(piv).applyQuaternion(q).add(piv); dir.applyQuaternion(q); face.applyQuaternion(q); } const q = clubQ(dir, face); for (const s of ['L', 'R']) { A[s].w = q.clone().multiply(H0[s]); wristAt(s); } for (const s of ['L', 'R']) near(s, 1); for (const s of ['L', 'R']) { wristAt(s); fold(s); } }
      else {
        /* near the ball the arms go to where the club meets it, whatever the club */
        const B0 = BACK[0], k = Math.max(0, 1 - Math.abs(th) / 80) * (1 - down) * (from ? from.k : 1), arm = V(M[28] + (H0.arm[0] * 100 - B0[28]) * k, M[29] + (H0.arm[1] * 100 - B0[29]) * k, M[30] + (H0.arm[2] * 100 - B0[30]) * k).normalize(), far = M[31] / 100 + (H0.far - B0[31] / 100) * k; let roll = K.turn;
        dir.copy(curve(K, k => k.d || H0.d));
        if (from) { const q = 1 - from.k, w = 2 * q * from.k * from.far, a = q * q, b = from.k * from.k + 2 * q * from.k * (1 - from.far); dir.multiplyScalar(b).addScaledVector(from.d, a).add(V(.95 * w, .35 * w, .3 * w)).normalize(); arm.multiplyScalar(b).addScaledVector(from.arm, a).add(V(.3 * w, -.35 * w, .85 * w)).normalize(); roll = roll * from.k + from.turn * q; }
        if (!easy) last = { d: dir.clone(), arm: arm.clone(), turn: roll, row: M, bow: bowed, push: meet ? meet.clone().multiplyScalar(near0) : V(0, 0, 0) };
        A.L.w = lay('L', hug('L', fit.L.turn + roll)); G.copy(A.L.wrist = R['L UpperArm'].clone());
        for (let i = 0; i < 8; i++) {
          shoulder('L'); A.L.wrist = A.L.sh.clone().addScaledVector(arm, full * far); G.copy(A.L.wrist).add(seat('L')).addScaledVector(dir, -gap.L); if (A.R.pull) G.add(A.R.pull); if (near0) G.addScaledVector(meet, near0); if (from) G.addScaledVector(from.push, 1 - from.k); if (probe) { G.add(probe); const q = head0.clone().addScaledVector(dir, -shaft).sub(G); probe.add(q); G.add(q); } wristAt('L'); near('L', 1); wristAt('L'); fold('L');
          A.L.w = lay('L', hug('L', fit.L.turn + roll)); face.copy(X).applyQuaternion(A.L.w.clone().multiply(H0.L.clone().invert())); A.R.w = clubQ(dir, face).multiply(H0.R); wristAt('R'); if (i > 2) { const g = G.clone(); near('R', 1); (A.R.pull = A.R.pull || V(0, 0, 0)).add(G).sub(g); G.copy(g); } fold('R');
        }
      }
      }
      for (const s of ['L', 'R']) {
        const { J, sh, wrist, w } = A[s], u0 = R[s + ' UpperArm'], e0 = R[s + ' Forearm'], w0 = R[s + ' Hand'], bk = V(0, 0, -1);
        put(s + ' UpperArm', turn(e0.clone().sub(u0), bk, J.mid.clone().sub(sh), J.p)); spot(s + ' Forearm'); const qf = turn(w0.clone().sub(e0), bk, J.end.clone().sub(J.mid), J.p);
        const hb = B(s + ' Hand'), rel = w.clone().multiply(rest.get(hb).clone().invert()).premultiply(qf.clone().invert()), ax = w0.clone().sub(e0).normalize(), tw = 2 * Math.atan2(V(rel.x, rel.y, rel.z).dot(ax), rel.w), mid = s === 'L' ? 0 : 1, twist = ((tw - mid + Math.PI) % (2 * Math.PI) + 2 * Math.PI) % (2 * Math.PI) - Math.PI + mid; qf.multiply(new T.Quaternion().setFromAxisAngle(ax, twist * .62));
        put(s + ' Forearm', qf); spot(s + ' Hand'); wq.set(hb, w); hb.quaternion.copy(wq.get(hb.parent)).invert().multiply(w);
      }
      club.quaternion.copy(turn(V(0, -1, 0), X, dir, face)); club.position.copy(G); club.scale.setScalar(1);
      body.scale.x = left ? -1 : 1; state = { th, left };
    }
    /* Moving. set() puts the golfer in a pose at once. go(), swing(), rest() and flow() move there the way a body does: with weight, no jumps, and a finish that slows
       down by itself. Only the picture is smoothed; how the swing is read and scored is not touched */
    const mo = { at: 0, v: 0, to: 0, way: 'still', top: 0, end: 0, t: 0, down: 0, size: 1, tt: 0, from: null, ease: 0 }, bell = (t, a, b) => t < 0 || t > a + b + a ? 0 : T.MathUtils.smoothstep(Math.min(t, a + b + a - t), 0, a);
    const after = t => { let i = 0; while (i < AFTER.length - 2 && t > AFTER[i + 1][0]) i++; const [a, x] = AFTER[i], [b, y] = AFTER[i + 1], p = AFTER[Math.max(0, i - 1)], n = AFTER[Math.min(AFTER.length - 1, i + 2)], w = b - a, u = clamp((t - a) / w, 0, 1), u2 = u * u, u3 = u2 * u; return (2 * u3 - 3 * u2 + 1) * x + (u3 - 2 * u2 + u) * (y - p[1]) / (b - p[0]) * w + (-2 * u3 + 3 * u2) * y + (u3 - u2) * (n[1] - x) / (n[0] - a) * w; };
    /* leaving the finish: the arms come down in front and the feet settle, instead of running the swing backwards */
    const leave = secs => { if (last && kd !== 'putter' && mo.at < -20) { mo.from = { ...last, k: 0, u: 0, secs, far: clamp(-mo.at / 110, 0, 1) }; mo.at = mo.v = 0; mo.down = 0; } };
    function flow(dt, t) {
      dt = Math.min(dt, .1); breath = t; mo.t += dt; if (mo.way === 'still') { if (Math.abs(mo.at) > .5) return; mo.way = 'rest'; mo.to = 0; }
      if (mo.way === 'through' && mo.t > 2.1) { mo.way = 'rest'; mo.to = 0; mo.top = 0; leave(1.5); }
      const p = kd === 'putter';
      for (let left = dt; left > 1e-5; left -= .004) { const h = Math.min(left, .004);
        if (mo.way === 'through') { if (p) mo.v += (-(mo.at - mo.end) * 6.5 - mo.v) * (1 - Math.exp(-h * 34)), mo.at += mo.v * h; else if (mo.at > 0) { mo.v += (-(500 + 1300 * mo.size) - mo.v) * (1 - Math.exp(-h * 30)); mo.at += mo.v * h; if (mo.at <= 0) mo.at = 0; } else { mo.tt += h * (.7 + .3 * mo.size); mo.at = after(mo.tt) * mo.end / -150; } }
        else { const w = mo.way === 'live' ? 22 + Math.min(62, Math.abs(mo.v) * .07) : 6; mo.v += (w * w * (mo.to - mo.at) - 2 * w * mo.v) * h; mo.at += mo.v * h; } }
      const thr = mo.way === 'through', goal = thr ? 1 : mo.way === 'rest' ? 0 : clamp((-mo.v - 60) / 260, 0, 1); mo.down += (goal - mo.down) * (1 - Math.exp(-dt * (goal > mo.down ? 8 + 8 * mo.size : 5)));
      if (mo.from) { mo.from.u += dt / (mo.way === 'rest' ? mo.from.secs : .35); const u = Math.min(1, mo.from.u); mo.from.k = u * u * (3 - 2 * u); if (u >= 1) mo.from = null; }
      const home = mo.way === 'rest' && Math.abs(mo.at) < 1.5 && !mo.from; mo.ease += ((home ? 1 : 0) - mo.ease) * (1 - Math.exp(-dt * (home ? 1.6 : 12)));
      const e = mo.ease, w = t % 11, live = { sway: (Math.sin(t * .8) + .45 * Math.sin(t * 1.37 + 1)) * e, look: bell(t % 17 - 4, .7, 1.1) * e + (p && thr ? T.MathUtils.smoothstep(mo.t, .35, 1) * (1 - T.MathUtils.smoothstep(mo.t, 1.5, 2.1)) : 0) }, wag = (bell(w - 8, .28, .02) + .7 * bell(w - 8.75, .26, .02)) * 12 * e; pose(mo.at + wag, state.left, mo.down, live, mo.size, mo.from); state.th = mo.at;
    }
    man.userData = {
      set(th, left) { Object.assign(mo, { at: th, to: th, v: 0, way: 'still', top: Math.max(0, th), down: th < 0 ? 1 : 0, size: 1, from: null, ease: 0 }); pose(th, left); },
      go(th, left) { if (mo.way === 'through' && (mo.t < .6 || th < 5)) return; if (!!left !== !!state.left) this.set(0, left); if (mo.way !== 'live') { leave(.35); mo.way = 'live'; mo.top = 0; } mo.to = th; mo.top = Math.max(mo.top, th); mo.size = clamp((mo.top - 20) / 150, .15, 1); },
      swing() { const p = kd === 'putter', big = mo.top > 8 ? mo.top : p ? 40 : 230; if (!p) { mo.size = clamp((big - 20) / 150, .15, 1); if (mo.at < 0) mo.at = 0; mo.tt = 0; } Object.assign(mo, { way: 'through', t: 0, end: p ? -clamp(big, 14, 70) : -clamp(big * .75, 42, 150) }); }, rest(left) { if (!!left !== !!state.left) return this.set(0, left); leave(1.5); mo.way = 'rest'; mo.to = 0; mo.top = 0; }, flow, now: () => mo.at,
      club(id, putt) { const k = kind(id || 'd', putt); if (k !== kd) { kd = k; shaft = CLUB[k][0]; } heads(kd, id); pose(state.th, state.left); }, reach: () => CLUB[kd][1] + (kd === 'putter' ? .035 : .05), stand(v) { easy = !!v; curl('R', easy ? .72 : 0); pose(0, state.left); }, idle(t) { breath = t; if (Math.abs(state.th) < .5) pose(state.th, state.left, 0, easy ? { sway: 1.8 * Math.sin(t * .55) + .5 * Math.sin(t * 1.3), look: .45 * bell(t % 9 - 3, .8, 1.2) - .4 * bell(t % 13 - 7, .8, .9) } : null); },
      kit(o) {
        const c = (k, v) => k.set(v); c(kit.shirt.value, o.shirt); c(kit.legs.value, o.legs); c(kit.trim.value, o.trim); c(kit.scarf.value, o.scarf); c(kit.scarf2.value, o.scarf2 || o.trim); c(kit.legs2.value, o.legs2 || o.trim); c(kit.shoes.value, o.shoes || '#1b1b1c'); c(kit.cap, o.cap); c(kit.badge, o.badge || o.trim); c(kit.rim, o.rim || '#17181b'); c(mat('glove').color, o.glove || '#f1f0ec');
        kit.pt.value = o.pt | 0; kit.pl.value = o.pl | 0; kit.ps.value = o.ps | 0; c(kit.trim3.value, o.trim3 || o.trim); c(kit.legs3.value, o.legs3 || o.legs2 || o.trim); const lg = scarf ? o.lg === 'wide' ? 'wide' : 'long' : o.lg === 'skirt' && !skirt ? 'shorts' : o.lg; kit.wide.value = lg === 'wide' ? 1 : 0; if (skirt) skirt.visible = lg === 'skirt';
        const short = !scarf && o.sl !== 'long', high = scarf ? o.neck !== 'round' : !short && ![10, 14, 15].includes(kit.pt.value), bare = lg === 'shorts' || lg === 'skirt'; kit.cuff.value = short ? h.cuff : 0; kit.knit.value = short ? 0 : 1;
        const off = { long: short, short: !short, arms: !short, collar: scarf || high, placket: !short, stand: !high, zip: !high, tail: !o.tail, thigh: bare, shin: bare, shorts: lg !== 'shorts', legs: !bare }; wearing(n => !off[n]); const hat = o.hat || (scarf ? 'none' : 'cap'); for (const k in hats) hats[k].visible = k === hat; glass.visible = !!o.glasses;
      }, bones, skin, club3: club, hands(s, open) { curl(s, open); }
    };
    man.userData.club('d'); man.userData.set(0, false); return man;
  }

  function Clubs(parent) {
    const std = (c, r, m) => new T.MeshStandardMaterial({ color: c, roughness: r, metalness: m }), steel = std('#cfd3d6', .22, 1), rubber = std('#17191a', .92, 0), black = std('#0b0c0e', .18, .35), satin = std('#aeb3b6', .36, 1), white = std('#f4f4f2', .5, 0), all = {}, shafts = {};
    const mk = (geo, m, p) => { const o = new T.Mesh(geo, m); o.castShadow = true; p.add(o); return o; };
    for (const k in CLUB) { const L = CLUB[k][0], g = new T.Group(); parent.add(g); all[k] = g; const top = .115;
      mk(new T.CylinderGeometry(.0136, .0098, .27, 14).translate(0, top - .135, 0), rubber, g); mk(new T.SphereGeometry(.0137, 12, 6, 0, 6.3, 0, 1.57).scale(1, .35, 1).translate(0, top, 0), rubber, g);
      mk(new T.CylinderGeometry(.0072, .0046, L - .14, 10).translate(0, -.14 - (L - .14) / 2, 0), k === 'wood' || k === 'hybrid' ? std('#26282b', .35, .3) : steel, g);
      const hd = new T.Group(); hd.position.y = -L; g.add(hd); const up = CLUB[k], lie = Math.atan2(up[2], up[1] - up[3]); hd.rotation.x = Math.PI / 2 - lie;      // the sole sits flat when the shaft is at its address angle
      if (k === 'wood' || k === 'hybrid') { const s = k === 'wood' ? 1 : .62, sh = new T.SphereGeometry(1, 40, 24), p = sh.attributes.position; for (let i = 0; i < p.count; i++) { let x = p.getX(i), y = p.getY(i), z = p.getZ(i); const fr = x > 0 ? 1 : 0; x = fr ? Math.min(x, .5) * .9 : x * 1.02; y = y < 0 ? y * .55 : y * (fr ? .9 : .8 - x * -.05); z *= 1 - .12 * Math.max(0, -x); p.setXYZ(i, x * .056 * s, y * .033 * s + .006 * s, z * .06 * s); } sh.computeVertexNormals(); const o = mk(sh, black, hd); o.position.set(-.006 * s, .012 * s, .052 * s); const f = mk(new T.CircleGeometry(1, 28).scale(.047 * s, .021 * s, 1).rotateY(Math.PI / 2), satin, hd); f.position.set(.0206 * s, .018 * s, .052 * s); mk(new T.CylinderGeometry(.0065, .009, .05, 12).translate(0, .024, 0), black, hd); }
      else if (k === 'putter') { const o = mk(new T.BoxGeometry(.024, .024, .105), satin, hd); o.position.set(0, .012, .035); const b = mk(new T.BoxGeometry(.03, .012, .07), std('#8f9498', .3, 1), hd); b.position.set(-.026, .006, .035); const l = mk(new T.BoxGeometry(.05, .0015, .003), white, hd); l.position.set(-.014, .0245, .035); }
      else { const loft = k === 'wedge' ? 54 : 34, s = new T.Shape(); s.moveTo(-.004, 0); s.lineTo(.066, .0); s.quadraticCurveTo(.086, .004, .087, .03); s.quadraticCurveTo(.088, .058, .076, .06); s.lineTo(.006, .03); s.quadraticCurveTo(-.006, .022, -.004, 0); const e = new T.ExtrudeGeometry(s, { depth: .007, bevelEnabled: true, bevelThickness: .0022, bevelSize: .002, bevelSegments: 2, curveSegments: 10 }); e.rotateY(-Math.PI / 2).translate(.004, 0, 0); const o = mk(e, satin, hd); o.rotation.z = loft * D * .9; o.position.y = .002; const w = mk(new T.BoxGeometry(.02, .012, .075), satin, hd); w.position.set(-.004, .006, .042); mk(new T.CylinderGeometry(.0066, .0066, .06, 12).translate(0, .03, 0), steel, hd); }
    }
    return k => { for (const q in all) all[q].visible = q === k; };
  }
  /* the files of one golfer in the size that suits the device */
  const WHO = { man: 'Man', woman: 'Woman', hijab: 'Hijab' }, ready = {};
  const SIZE = { light: [1024, 512, 0, 512], standard: [2048, 1024, 1, 1024], ultra: [2048, 2048, 1, 1024] };
  const busy = {}, twins = {};
  const load = who => ready[who] ? Promise.resolve(ready[who]) : busy[who] = busy[who] || fetchOne(who).finally(() => { delete busy[who]; });
  async function fetchOne(who) {
    const [c, n, r, a] = SIZE[Real.level], P = 'people/' + who + '_', from = q => who === 'hijab' && q === 'body' ? 'people/woman_' : P, maps = {}, col = { flipY: false, colorSpace: T.SRGBColorSpace }, raw = { flipY: false }, get = async (k, f, o) => { maps[k] = await Real.texture(from(f.slice(0, 4)) + f, o); };      // the hijab golfer has the woman's hands, trousers and shoes
    const jobs = [Real.bytes(P.slice(0, -1) + '.bin')]; for (const q of ['body', 'head']) { jobs.push(get(q + '_color', `${q}_c${c}`, col), ...Real.tv ? [] : [get(q + '_normal', `${q}_n${n}`, raw)]); if (r && !Real.tv && q === 'head') jobs.push(get(q + '_roughness', q + '_r', raw)); }
    jobs.push(get('body_mask', 'body_m', raw)); if (who === 'hijab') jobs.push(get('head_mask', 'head_m', raw)); if (who !== 'man') jobs.push(get('opacity_color', 'opacity_c' + a, col));
    const [buf] = await Promise.all(jobs), data = { ...read(buf), maps, who, scarf: who === 'hijab' }, man = make(data); man.userData.data = data; man.userData.free = () => { if (twins[who]) return; delete ready[who]; for (const k in maps) maps[k].dispose(); man.traverse(o => { if (o.geometry) o.geometry.dispose(); }); }; return ready[who] = man;
  }
  /* one more golfer of the same kind, for other players: its own body and clothes, the same skin and pictures. dispose() when it goes */
  async function double(who) {
    who = WHO[who] ? who : 'man'; twins[who] = (twins[who] || 0) + 1; let one; try { one = await load(who); } catch (e) { twins[who]--; throw e; }
    const { data } = one.userData, o = make(data); let gone = false;
    o.userData.dispose = () => {
      if (gone) return; gone = true; if (o.parent) o.parent.remove(o); o.traverse(q => { if (q.geometry) { if (q.geometry.userData.shared) q.geometry.attributes = {}; q.geometry.dispose(); } if (q.isSkinnedMesh) q.skeleton.dispose(); if (q.material) for (const m of [].concat(q.material)) m.dispose(); });
      if (!--twins[who] && Real.lite && ready[who] === one && !one.parent) one.userData.free();      // nobody wears this one any more
    };
    return o;
  }
  return { read, make, load, double, WHO, CLUB, KEYS, GRIP };
})();
