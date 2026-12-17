/* eXit round 4: exDancer. Clint 12/17 picked "B, full reinvention" of the game's red-grid glitch dancer:
   a chrome dancer on a real glowing LED floor. Squares light under the kicks, snares tear the frame in
   scanline glitch bands, a new pose snaps in on every beat (springs, so it overshoots and settles like a
   body), hands leave cyan/magenta laser trails. Small nods to the original: knit beanie, green-tinted face.
   One raymarch pass; floor + LED room are analytic. Own code. */
import { build } from "../glsl/chunks.js";

const NT = 10;   /* trail points per limb (hands + feet = 4 limbs) */
const DAN = `uniform vec3 uJ[15]; uniform vec3 uTr[${4 * NT}]; uniform vec4 uFt; uniform float uT, uK, uKa, uRing, uRingA, uTear, uFl, uBt, uHat, uDr;
const ivec2 BN[11]=ivec2[11](ivec2(1,2),ivec2(3,6),ivec2(3,4),ivec2(4,5),ivec2(6,7),ivec2(7,8),ivec2(9,12),ivec2(9,10),ivec2(10,11),ivec2(12,13),ivec2(13,14));
const float BR[11]=float[11](.055,.075,.062,.05,.062,.05,.09,.08,.062,.08,.062);
float capd(vec3 p, vec3 a, vec3 b, float r){ vec3 pa=p-a, ba=b-a; float h=sat(dot(pa,ba)/dot(ba,ba)); return length(pa-ba*h)-r; }
vec2 map(vec3 p){
  vec3 up=normalize(uJ[1]-uJ[0]);
  float dt=capd(p,uJ[0]+up*.04,uJ[1]-up*.04,.15);                                       /* torso: the shirt */
  dt=smin(dt,capd(p,uJ[3],uJ[6],.085),.06);
  float dl=1e3; for(int i=2;i<11;i++){ dl=smin(dl,capd(p,uJ[BN[i].x],uJ[BN[i].y],BR[i]),.05); }
  dl=min(dl,capd(p,uJ[1],uJ[2],BR[0]));
  float d=smin(dt,dl,.04);
  vec2 r=vec2(d,dt<dl?4.:1.);
  vec3 hu=normalize(uJ[2]-uJ[1]); vec3 hc=uJ[2];
  float hd=length((p-hc)*vec3(1.,.92,1.))-.125; if(hd<r.x) r=vec2(hd,2.);              /* head */
  float bn=max(length(p-hc-hu*.035)-.135,-dot(p-hc-hu*.01,hu));                          /* beanie */
  bn=min(bn,length(p-hc-hu*.17)-.035);                                                    /* pom */
  if(bn<r.x) r=vec2(bn,3.);
  return r; }
vec3 calcNd(vec3 p){ vec2 e=vec2(.0012,0.); return normalize(vec3(map(p+e.xyy).x-map(p-e.xyy).x,map(p+e.yxy).x-map(p-e.yxy).x,map(p+e.yyx).x-map(p-e.yyx).x)); }
float marchD(vec3 ro, vec3 rd, float tmax, int n, out vec2 h){ float t=.02; for(int i=0;i<140;i++){ if(i>=n) break; h=map(ro+rd*t); if(h.x<.0006*t+.0005) return t; t+=h.x*.9; if(t>tmax) break; } return -1.; }
/* the LED floor: rounded square tiles, dim red; kick ring, footfalls, random cells, drop flood */
vec3 floorE(vec2 xz){ vec2 c=floor(xz/.42), l=fract(xz/.42)-.5; vec2 cc=(c+.5)*.42;
  float sq=smoothstep(.43,.36,max(abs(l.x),abs(l.y))), core=smoothstep(.36,.1,max(abs(l.x),abs(l.y)));
  float h=h21(c), hb=h21(c+floor(uBt)*13.1);
  vec2 ctr=.5*(uFt.xy+uFt.zw); float dr=length(cc-ctr);
  float ring=exp(-pow((dr-uRing)/.32,2.))*uRingA;
  float foot=exp(-dot(cc-uFt.xy,cc-uFt.xy)/.05)+exp(-dot(cc-uFt.zw,cc-uFt.zw)/.05);
  float rnd=step(.86,hb)*uK*smoothstep(4.5,1.,dr);
  float far=exp(-dr*.35);
  vec3 red=vec3(1.,.06,.035), cy=vec3(.1,.9,1.), wh=vec3(1.,.85,.8);
  vec3 e=red*(.05+.05*h)*far;
  e+=red*3.2*(ring+rnd*.8)*far + cy*2.2*foot*(.4+.6*uK);
  e+=mix(red,wh,.4)*uFl*2.5*smoothstep(uDr*6.,uDr*6.-1.5,dr)*far;
  return e*(sq*.75+core*.5); }
/* the LED room: a cylinder of red dot-LEDs far out, columns flicker on hats */
vec3 wall(vec3 rd){ float a=atan(rd.x,rd.z), y=rd.y/max(.15,length(rd.xz));
  vec2 g=vec2(a*40./PI, y*26.); vec2 c=floor(g), l=fract(g)-.5;
  float dotm=smoothstep(.26,.14,length(l)), col=step(.7,h11(c.x+floor(uT*7.)))*uHat;
  return vec3(1.,.07,.04)*dotm*(.035+.5*col+.25*uFl)*smoothstep(.9,0.,abs(y)); }
vec3 env(vec3 r){ vec3 c=wall(r);
  c+=softbox(r,normalize(vec3(-.4,.85,.5)),vec2(.5,.3),vec3(3.2,3.1,3.));
  c+=softbox(r,normalize(vec3(.3,.5,.9)),vec2(.7,.12),vec3(1.6,1.6,1.7));                 /* front strip for a clean chrome read */
  c+=vec3(.06,.06,.08)*smoothstep(-.1,.8,r.y);
  c+=softbox(r,normalize(vec3(-.9,.15,-.3)),vec2(.12,.7),vec3(.2,1.8,2.6));             /* cyan strip */
  c+=softbox(r,normalize(vec3(.9,.15,-.2)),vec2(.12,.7),vec3(2.6,.3,1.9));              /* magenta strip */
  c+=vec3(1.,.1,.06)*(.07+.6*uK+.8*uFl)*smoothstep(0.,-.6,r.y);                           /* the floor glows up into the chrome */
  return c; }
vec2 rseg(vec3 ro, vec3 rd, vec3 a, vec3 b){ vec3 ba=b-a, oa=ro-a; float a1=dot(ba,ba), b1=dot(ba,rd), c=dot(ba,oa), e=dot(rd,oa);
  float s=sat((c-b1*e)/max(a1-b1*b1,1e-6)); float t=max(b1*s-e,0.); return vec2(length(oa+rd*t-ba*s),t); }
vec3 trails(vec3 ro, vec3 rd, float tmax){ vec3 g=vec3(0.);
  for(int L=0;L<4;L++){ vec3 tc=L==0?vec3(.15,1.,1.):L==1?vec3(1.,.15,.85):vec3(1.,.25,.1);
    float w=L<2?1.:.55;
    for(int i=0;i<${NT - 1};i++){ vec3 a=uTr[L*${NT}+i], b=uTr[L*${NT}+i+1]; vec2 r=rseg(ro,rd,a,b);
      if(r.y>tmax) continue; float f=1.-float(i)/${NT - 1}.; float wd=.006+.012*f;
      g+=tc*w*f*(exp(-r.x*r.x/(wd*wd))*1.6+exp(-r.x/(wd*6.))*.12); } }
  return g; }
uniform vec3 uCamPos, uCamTa; uniform vec2 uCamLens;
void main(){ vec2 uv=UV(); vec2 fc=gl_FragCoord.xy;
  /* snare: scanline tear bands shove sideways */
  float bh=6.+floor(h11(floor(fc.y/24.))*30.), band=floor(fc.y/bh); float hb=h11(band+floor(uT*24.)*7.3);
  float tear=uTear*step(.55,hb); uv.x+=(hb-.5)*.22*tear;
  vec3 ro=uCamPos, ww=normalize(uCamTa-ro), uu=normalize(cross(ww,vec3(0.,1.,0.))), vv=cross(uu,ww);
  vec3 rd=normalize(uv.x*uu+uv.y*vv+uCamLens.x*ww);
  float tf=rd.y<0.?-ro.y/rd.y:1e3; vec2 h; float t=marchD(ro,rd,min(tf,12.),130,h);
  vec3 col;
  if(t>0.){ vec3 p=ro+rd*t, n=calcNd(p), R=reflect(rd,n); float ndv=max(dot(n,-rd),0.);
    vec3 e=env(R); vec3 tint=h.y==2.?vec3(.55,1.,.45):vec3(1.,.98,.96);
    col=e*tint*(.5+.5*fres(ndv,.65));
    if(h.y==4.){ /* navy tee with his X on the chest */
      vec3 up=normalize(uJ[1]-uJ[0]), rt=normalize(uJ[6]-uJ[3]), fw=normalize(cross(rt,up));
      vec3 c0=uJ[0]+up*.33; vec3 q=p-c0; vec2 l=vec2(dot(q,rt),dot(q,up));
      float xm=step(.0,dot(n,fw))*smoothstep(.026,.018,min(abs(l.x-l.y),abs(l.x+l.y)))*step(max(abs(l.x),abs(l.y)),.12);
      float dif=max(dot(n,normalize(vec3(-.4,.85,.5))),0.);
      vec3 navy=vec3(.025,.04,.12);
      col=navy*(.35+1.4*dif)+navy*e*.25+vec3(1.,.1,.06)*.12*smoothstep(0.,-.6,n.y);
      col=mix(col,vec3(.95,.92,.85)*(.4+.9*dif),xm); }
    if(h.y==3.){ float kn=.5+.5*sin(dot(p,vec3(0.,1.,0.))*90.)*sin(atan(p.x-uJ[2].x,p.z-uJ[2].z)*18.);
      col=vec3(.04,.05,.12)*(.6+.6*kn)+e*.06+vec3(1.,.1,.05)*.08*smoothstep(0.,-.5,R.y); }
    col+=vec3(.15,.9,1.)*pow(1.-ndv,3.)*.5*smoothstep(0.,.5,-n.x)+vec3(1.,.15,.8)*pow(1.-ndv,3.)*.5*smoothstep(0.,.5,n.x);   /* side rims */
  } else if(tf<1e2){ vec3 p=ro+rd*tf; vec3 R=reflect(rd,vec3(0.,1.,0.));
    col=floorE(p.xz);
    float fr=.04+.5*pow(1.-max(-rd.y,0.),5.);
    vec2 h2; float t2=marchD(p,R,6.,60,h2);
    vec3 rc=wall(R)*.6; if(t2>0.){ vec3 q=p+R*t2, n2=calcNd(q); rc=env(reflect(R,n2))*.7; }
    col+=rc*(.25+fr);
    float sh=min(length(p.xz-uFt.xy),length(p.xz-uFt.zw)); col*=.55+.45*smoothstep(.05,.35,sh);
    col=mix(col,wall(rd)*.3,sat((tf-5.)/9.));
    t=tf;
  } else { col=wall(rd); t=1e3; }
  col+=trails(ro,rd,t>0.?t:1e3);
  /* tear bands pick up a cyan/magenta cast and a scanline */
  if(tear>0.){ col=mix(col,col.gbr*vec3(.6,1.,1.4),.45*step(.5,h11(band*3.1))); col=mix(col,col.brg*vec3(1.4,.6,1.2),.35*step(.5,h11(band*5.7))); }
  col*=.92+.08*sin(fc.y*PI*.5)*uTear;
  col*=1.+uK*.12;
  col=col*(1.+col/6.)/(1.+col);
  o=vec4(pow(clamp(col,0.,1.),vec3(1./2.2)),1.); }`;

/* pose = [jump, leanX(fwd), leanZ(side), twist, La,Lb,Le, Ra,Rb,Re, Lp,Ls,Lk, Rp,Rs,Rk, headTilt]
   arm a = raise from hanging (0) to overhead (3.1), b = swing forward, e = elbow bend.
   leg p = hip pitch forward, s = out to the side, k = knee bend. */
const POSES = [
  [0, .05, 0, 0, .25, .1, .5, .25, .1, .5, .12, .05, .3, .12, .05, .3, 0],          /* bounce */
  [0, -.05, 0, 0, 2.6, .1, .15, 2.6, .1, .15, 0, .12, .1, 0, .12, .1, -.2],        /* V */
  [0, .08, .1, .3, .6, -.2, 1.9, 1.55, 1.25, .05, .05, .1, .2, .1, .05, .25, .1],  /* point */
  [-.12, .1, 0, 0, 1.55, 0, 1.55, 1.55, 0, 1.55, .35, .45, 1.0, .35, .45, 1.0, 0],  /* goalpost squat */
  [0, -.1, 0, -.2, 1.45, .2, .2, 1.45, -.2, .3, 0, .05, .15, 1.3, 0, .25, 0],       /* kick */
  [0, 0, .28, .6, 2.9, .2, .1, .4, .3, 1.2, .05, .1, .2, .1, .2, .4, .25],          /* lean reach */
  [-.3, .45, 0, 0, 1.0, 1.4, .6, 1.0, 1.4, .6, 1.2, .15, 1.9, 1.2, .15, 1.9, .2],   /* crouch */
  [.28, -.05, 0, 0, 2.3, 0, .1, 2.3, 0, .1, .1, .55, .1, .1, .55, .1, -.15],        /* star jump */
  [0, .05, 0, -.45, .35, 1.4, 1.57, .35, 1.4, 1.57, .1, .05, .3, .1, .05, .3, 0],   /* robot */
  [0, .12, -.18, .35, 1.2, .9, 2.1, 2.4, -.3, .5, .4, .2, .7, 0, .05, .1, .15],      /* vogue */
];
const DROP_POSE = 7;

const v3 = { add: (a, b) => [a[0] + b[0], a[1] + b[1], a[2] + b[2]], mul: (a, s) => [a[0] * s, a[1] * s, a[2] * s],
  dot: (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2], norm: a => { const l = Math.hypot(...a) || 1; return [a[0] / l, a[1] / l, a[2] / l]; } };
const rx = (v, a) => { const c = Math.cos(a), s = Math.sin(a); return [v[0], v[1] * c - v[2] * s, v[1] * s + v[2] * c]; };
const ry = (v, a) => { const c = Math.cos(a), s = Math.sin(a); return [v[0] * c + v[2] * s, v[1], -v[0] * s + v[2] * c]; };
const rz = (v, a) => { const c = Math.cos(a), s = Math.sin(a); return [v[0] * c - v[1] * s, v[0] * s + v[1] * c, v[2]]; };
const perp = (d, w) => v3.norm(v3.add(w, v3.mul(d, -v3.dot(w, d))));
function fk(P) {
  const [jump, lx, lz, tw, La, Lb, Le, Ra, Rb, Re, Lp, Ls, Lk, Rp, Rs, Rk, ht] = P;
  const M = v => rz(rx(ry(v, tw), lx), lz);
  const hipM = v => ry(v, tw * .35);                       /* hips follow the twist a little */
  const pel = [0, 0, 0], up = M([0, 1, 0]);
  const chest = v3.add(pel, v3.mul(up, .5)), head = v3.add(chest, M(rx([0, .27, 0], ht)));
  const J = [pel, chest, head];
  for (const s of [-1, 1]) {   /* arms: -1 = left */
    const [a, b, e] = s < 0 ? [La, Lb, Le] : [Ra, Rb, Re];
    const sh = v3.add(chest, M([s * .21, -.03, 0]));
    let d = [s * Math.sin(a), -Math.cos(a), 0]; d = rx(d, -b);
    const f = v3.norm(v3.add(v3.mul(d, Math.cos(e)), v3.mul(perp(d, [0, .6, 1]), Math.sin(e))));
    const el = v3.add(sh, v3.mul(M(d), .29)), ha = v3.add(el, v3.mul(M(f), .27));
    J.push(sh, el, ha);
  }
  for (const s of [-1, 1]) {   /* legs */
    const [p, sd, k] = s < 0 ? [Lp, Ls, Lk] : [Rp, Rs, Rk];
    const hip = v3.add(pel, hipM([s * .11, -.05, 0]));
    let d = rz([0, -1, 0], s * sd); d = rx(d, -p);
    const sh = v3.norm(v3.add(v3.mul(d, Math.cos(k)), v3.mul(perp(d, [0, -.15, -1]), Math.sin(k))));
    const kn = v3.add(hip, v3.mul(hipM(d), .45)), ft = v3.add(kn, v3.mul(hipM(sh), .45));
    J.push(hip, kn, ft);
  }
  const low = Math.min(J[11][1], J[14][1]), lift = .07 - low + Math.max(0, jump) * 1.2;
  return J.map(j => [j[0], j[1] + lift, j[2]]);
}

export function ExitDancer(gx) {
  const pD = gx.program(build(DAN, ["hash", "noise", "sdf", "light"]), "exDancer");
  const progs = [pD];
  const spr = (x, v, tgt, f, z, dt) => { const w = 6.283 * f; v += (-w * w * (x - tgt) - 2 * z * w * v) * dt; return [x + v * dt, v]; };
  const R = Math.random;
  let st = null;
  const clips = {
    exDancer(Tg, a) { const S = a.S, t = a.now, hy = a.hy, bt = Math.floor(S.beat), bass = S.bass || 0;
      if (!st || st.v !== a.v) st = { v: a.v, lt: t, lb: bt, ld: S.drop, P: POSES[0].slice(), V: POSES[0].map(() => 0), T: POSES[0].slice(), last: 0,
        k: 0, ka: 9, ring: 0, ringA: 0, tear: 0, ls: 0, fl: 0, dr: 9, hat: 0, cam: (R() - .5) * 1.2, camv: 0, camT: 0, zoom: 0, zv: 0, tr: [[], [], [], []], tacc: 0 };
      const dt = Math.min(1 / 20, Math.max(1 / 240, t - st.lt)); st.lt = t;
      const pick = n => { let i; do { i = Math.floor(R() * POSES.length); } while (i === st.last); st.last = n ?? i;
        let p = POSES[n ?? i].slice(); if (R() < .5) {   /* mirror: swap left/right, flip side lean + twist */
          p = [p[0], p[1], -p[2], -p[3], p[7], p[8], p[9], p[4], p[5], p[6], p[13], p[14], p[15], p[10], p[11], p[12], p[16]]; }
        st.T = p; };
      if (bt !== st.lb) { st.lb = bt; st.k = 1; st.ka = 0; st.zv += .9 + .8 * hy;
        if (hy > .35 || bt % 2 === 0) pick();                     /* a new pose per beat once it's moving; every other beat when quiet */
        if (bt % 8 === 0) st.camT = (R() - .5) * 1.4; }
      if (S.drop < st.ld - .5) { st.fl = 1; st.dr = 0; pick(DROP_POSE); st.zv += 3; } st.ld = S.drop;
      if (S.snare && !st.ls) st.tear = 1; st.ls = S.snare ? 1 : 0;
      st.hat = Math.max(st.hat * Math.exp(-dt * 10), S.hatP || 0);
      const f = 2.6 + 2.2 * hy, T = st.T.slice();
      T[0] -= .05 * bass; T[12] += .35 * bass; T[15] += .35 * bass;   /* bass sinks into the knees */
      for (let i = 0; i < T.length; i++) [st.P[i], st.V[i]] = spr(st.P[i], st.V[i], T[i], f, .32, dt);
      st.ka += dt; st.ring = st.ka * (3.2 + 2 * hy); st.ringA = Math.exp(-st.ka * 1.6);
      st.k *= Math.exp(-dt * 7); st.tear *= Math.exp(-dt * 9); st.fl *= Math.exp(-dt * 1.4); st.dr += dt;
      [st.cam, st.camv] = spr(st.cam, st.camv, st.camT + .1 * Math.sin(t * .3), .25, .6, dt);
      [st.zoom, st.zv] = spr(st.zoom, st.zv, 0, 1.6, .45, dt);
      const J = fk(st.P);
      st.tacc += dt; if (st.tacc > 1 / 45) { st.tacc = 0; [5, 8, 11, 14].forEach((j, i) => { st.tr[i].unshift(J[j]); if (st.tr[i].length > NT) st.tr[i].pop(); }); }
      const Tr = []; for (let i = 0; i < 4; i++) for (let k = 0; k < NT; k++) { const p = st.tr[i][Math.min(k, st.tr[i].length - 1)] || J[[5, 8, 11, 14][i]]; Tr.push(...p); }
      const d = 4.7 - .4 * st.zoom, el = .1 + .06 * Math.sin(t * .23);
      gx.pass(pD, Tg, { uRes: [Tg.w, Tg.h], uJ: J.flat(), uTr: Tr, uFt: [J[11][0], J[11][2], J[14][0], J[14][2]],
        uCamPos: [Math.sin(st.cam) * d, .45 + d * Math.sin(el), Math.cos(st.cam) * d], uCamTa: [0, 1.0, 0], uCamLens: [1.9, 0],
        uT: t, uK: st.k, uKa: st.ka, uRing: st.ring, uRingA: st.ringA, uTear: st.tear, uFl: st.fl, uBt: bt, uHat: st.hat, uDr: st.dr }); },
  };
  const ok = () => progs.every(p => p.done && p.ok);
  return { progs, ok, clips };
}
