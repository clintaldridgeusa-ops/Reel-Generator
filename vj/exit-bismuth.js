/* eXit round 5: exBismuth (Clint 12/17: "looks made in paint"; real bismuth has a distinct look; steps bounce; molten floor; dive the centre).
   Hopper crystals the way bismuth actually grows: each crystal is a hollow square spiral staircase. Rims step DOWN
   into the middle, every rim twists a hair against the last, the outside walls are terraced too. Several crystals
   intergrow at odd tilts. Oxide colour shifts hard across faces (gold -> magenta -> violet -> blue -> teal) and the
   worn rim edges show bare silver. The rims bounce on springs, a wave rolling out from the centre on every kick.
   They stand in a pool of molten bismuth (liquid silver with an oxide skin) that mirrors them; the drop melts
   them into it and they regrow. In the 8 beats before a drop the camera dives down the stairwell of the big one.
   Crystals are local height fields (ring index from the Chebyshev radius), so a map() costs a few boxes, not 70. Own code. */
import { build } from "../glsl/chunks.js";

const NR = 9, NC = 5;
const BIS = `uniform float uGrow, uMelt, uOx, uT, uFl, uDive; uniform float uBn[${NR}]; uniform vec4 uC[${NC}]; uniform vec3 uTl[${NC}];
float gRing, gEdge, gCry, gTop;
/* one crystal in its own frame: q.y up, rims of width W stepping down H each toward the middle */
float hopper(vec3 q, float s0, float k){
  const float W=.105, H=.075;
  float n=min(uGrow,${NR}.);
  float r0=max(abs(q.x),abs(q.z));
  float fi=clamp(floor((s0-r0)/W),0.,n-1.);
  int ii=int(fi); float bn=0.; for(int j=0;j<${NR};j++) if(j==ii) bn=uBn[j];
  vec2 xz=rot(fi*.03)*q.xz; float r=max(abs(xz.x),abs(xz.y));             /* each rim turns a little: the spiral */
  fi=clamp(floor((s0-r)/W),0.,n-1.); xz=rot(fi*.03)*q.xz; r=max(abs(xz.x),abs(xz.y));   /* re-pick the rim in the turned frame */
  float melt=1.-uMelt;
  float top=(.14+H*(n-fi)+bn)*melt*min(1.,uGrow*.3);                      /* outer rims tallest: a stepped bowl */
  float rOut=s0-fi*W, rIn=rOut-W;
  float d;
  if(r0>s0){ float tw=(.14+H*n)*melt*min(1.,uGrow*.3);                     /* outside: terraced wall */
    d=length(vec2(max(r0-s0,0.),max(q.y-tw,0.)));
    gRing=0.; gEdge=1.; gTop=tw; return d; }
  else if(fi>=n-1.&&r<rIn){ d=q.y-.06*melt; }                               /* the pit floor */
  else { float dt=q.y-top;                                                  /* on a rim top: distance up, or sideways to the taller outer rim */
    float tOut=top+H*melt; float side=length(vec2(rOut-r, max(q.y-tOut,0.)));
    d=fi>0.?min(dt,side):dt; }
  gRing=fi; gEdge=min(abs(rOut-r),abs(r-rIn)); gTop=top;
  return d; }
vec2 map(vec3 p){ float d=p.y+.02; vec2 res=vec2(d,0.);
  for(int k=0;k<${NC};k++){ vec4 c=uC[k]; vec3 tl=uTl[k];
    vec3 q=p-vec3(c.x,0.,c.y); q.xz=rot(c.z)*q.xz; q.yz=rot(tl.x)*q.yz; q.xy=rot(tl.y)*q.xy; q.y+=tl.z;
    q/=c.w; float bb=sdBox(q-vec3(0.,.6,0.),vec3(1.05,.75,1.05))*c.w;
    if(bb>.15){ if(bb<res.x) res=vec2(bb,0.5); continue; }
    float dk=hopper(q,1.,float(k))*c.w*.7;
    if(dk<res.x){ res=vec2(dk,1.+float(k)*.1); gCry=float(k); } }
  return res; }
vec2 mapS(vec3 p){ vec2 h=map(p); if(h.y==.5) h.y=0.; return h; }
vec3 env(vec3 r){ vec3 c=vec3(.012,.01,.016)+vec3(.09,.08,.11)*smoothstep(-.1,.9,r.y);
  c+=softbox(r,normalize(vec3(-.5,.8,.3)),vec2(.6,.4),vec3(4.,3.8,3.5));
  c+=softbox(r,normalize(vec3(.8,.3,-.4)),vec2(.25,.6),vec3(3.,1.3,.4));
  c+=softbox(r,normalize(vec3(-.7,.2,-.6)),vec2(.25,.6),vec3(.8,.5,3.2));
  c+=softbox(r,normalize(vec3(.1,.45,.95)),vec2(.8,.1),vec3(1.8));
  /* a ring of low light boards round the horizon, so the outer walls catch light from every side */
  float az=atan(r.x,r.z); c+=vec3(1.4,1.3,1.25)*smoothstep(.0,.06,r.y)*smoothstep(.42,.3,r.y)*(.5+.5*smoothstep(-.3,.3,sin(az*3.)));
  return c; }
vec3 oxide(float th){ float ph=fract(th);   /* bismuth oxide order, hard steps between bands */
  vec3 A=vec3(1.,.74,.16),B=vec3(1.,.18,.55),C=vec3(.48,.2,1.),D=vec3(.08,.55,1.),E=vec3(.12,.95,.7);
  float s=ph*5.; float f=smoothstep(.35,.65,fract(s)); int i=int(s);
  vec3 a=i==0?A:i==1?B:i==2?C:i==3?D:E, b=i==0?B:i==1?C:i==2?D:i==3?E:A; return mix(a,b,f); }
float march(vec3 ro, vec3 rd, float tmax, int n, out vec2 h){ float t=.02; for(int i=0;i<180;i++){ if(i>=n) break; h=mapS(ro+rd*t); if(abs(h.x)<.0005*t+.0003) return t; t+=h.x*.6; if(t>tmax) break; } return -1.; }
vec3 nrm(vec3 p){ vec2 e=vec2(.0015,0.); return normalize(vec3(mapS(p+e.xyy).x-mapS(p-e.xyy).x,mapS(p+e.yxy).x-mapS(p-e.yxy).x,mapS(p+e.yyx).x-mapS(p-e.yyx).x)); }
vec3 shadeX(vec3 p, vec3 rd, vec3 n){ vec3 R=reflect(rd,n); float ndv=max(dot(n,-rd),0.);
  float ring=gRing, edge=gEdge;
  float th=.08+ring*.11+uOx+.3*p.y+.06*gnoise(p*2.+gCry)+.14*(1.-abs(n.y));   /* side faces sit a band off the tops */
  vec3 film=pow(oxide(th),vec3(1.4));
  float wall=smoothstep(.6,.9,1.-abs(n.y));
  float band=floor(p.y/.065), fb=fract(p.y/.065); th+=wall*band*.035;                 /* outer walls: stacked growth terraces, each its own colour */
  film=pow(oxide(th),vec3(1.4));
  float silver=max(smoothstep(.012,.0,edge)*.85, wall*smoothstep(.07,.0,fb)*.8);                                    /* worn rim edges: bare silver */
  vec3 tint=mix(film*1.9,vec3(1.,.98,.96),silver);
  vec3 c=env(R)*tint*(.6+.4*fres(ndv,.6))+film*.06;
  c=mix(c,env(R)*vec3(.95,.93,.92),uMelt*.8);
  return c; }
void main(){ vec2 uv=UV(); vec3 ro=uCamPos, rd=camRay(uv);
  vec3 col=mix(vec3(.01,.008,.016),vec3(.05,.03,.07),smoothstep(-.4,.6,uv.y)); vec2 h;
  float tf=rd.y<0.?-(ro.y-.0)/rd.y:1e3;
  float t=march(ro,rd,min(tf,16.),180,h);
  if(t>0.&&h.y>=1.){ vec3 p=ro+rd*t, n=nrm(p); map(p); col=shadeX(p,rd,n); col=mix(col,vec3(.01,.008,.016),sat((t-9.)/8.)); }
  else if(tf<16.){ /* molten bismuth: liquid silver mirror, slow swells, a thin oxide skin swirling on it */
    vec3 p=ro+rd*tf; vec2 w=vec2(gnoise(vec3(p.xz*1.3,uT*.25)),gnoise(vec3(p.xz*1.3+7.,uT*.25)));
    vec3 n=normalize(vec3(w.x*.025,1.,w.y*.025)); vec3 R=reflect(rd,n); float ndv=max(-rd.y,0.);
    vec2 h2; float t2=march(p+n*.01,R,8.,80,h2); vec3 rc=vec3(.012,.01,.016)+vec3(.12,.1,.15)*smoothstep(-.1,.9,R.y);
    if(t2>0.&&h2.y>=1.){ vec3 q=p+R*t2, n2=nrm(q); map(q); rc=shadeX(q,R,n2); }
    float sk=smoothstep(.2,.8,gnoise(vec3(p.xz*.7,uT*.08)));
    vec3 skin=mix(vec3(1.),oxide(.6+.3*gnoise(vec3(p.xz*2.,1.))+uOx*.5),.35*sk);
    col=rc*skin*(.28+.5*fres(ndv,.5));
    col=mix(col,vec3(.01,.008,.016),sat((tf-8.)/9.)); }
  col+=uFl*vec3(.25,.2,.3);
  col=col*(1.+col/6.)/(1.+col);
  o=vec4(pow(clamp(col,0.,1.),vec3(1./2.2)),1.); }`;

export function ExitBismuth(gx) {
  const pX = gx.program(build(BIS, ["hash", "noise", "sdf", "light", "cam"]), "exBismuth");
  const progs = [pX];
  const spr = (x, v, tgt, f, z, dt) => { const w = 6.283 * f; v += (-w * w * (x - tgt) - 2 * z * w * v) * dt; return [x + v * dt, v]; };
  const R = Math.random;
  let bi = null;
  const clips = {
    exBismuth(Tg, a) { const S = a.S, t = a.now, hy = a.hy, bt = Math.floor(S.beat), bass = S.bass || 0;
      if (!bi || bi.v !== a.v) {
        const C = [[0, 0, R() * 6.28, 1.0, 0, 0, 0], [1.4, -.55, R() * 6.28, .6, .1, -.08, 0], [-1.35, .5, R() * 6.28, .55, -.08, .1, 0],
                   [.65, 1.3, R() * 6.28, .45, .12, .05, 0], [-.85, -1.15, R() * 6.28, .4, -.1, -.12, 0]];   /* x, z, yaw, scale, tiltX, tiltZ, sink */
        bi = { v: a.v, lt: t, lb: bt, ld: S.drop, g: 7, gt: 7, melt: 0, meltv: 0, ox: R(), fl: 0, cam: R() * 6.28, C, B: new Array(NR).fill(0), BV: new Array(NR).fill(0), q: [] };
      }
      const dt = Math.min(1 / 20, Math.max(1 / 240, t - bi.lt)); bi.lt = t;
      if (bt !== bi.lb) { bi.lb = bt; if (bi.melt < .3) bi.gt = Math.min(NR, bi.gt + 1);
        const amp = .045 + .05 * hy; for (let i = 0; i < NR; i++) bi.q.push([t + (NR - 1 - i) * .035, i, amp]); }   /* the kick bounce rolls out from the centre rim */
      for (let k = bi.q.length - 1; k >= 0; k--) if (t >= bi.q[k][0]) { bi.BV[bi.q[k][1]] += bi.q[k][2] * 14; bi.q.splice(k, 1); }
      for (let i = 0; i < NR; i++) [bi.B[i], bi.BV[i]] = spr(bi.B[i], bi.BV[i], .02 * bass * Math.sin(i * 1.3 + t * 2), 3.2, .22, dt);
      if (S.drop < bi.ld - .5) { bi.meltv += 7; bi.fl = 1; } bi.ld = S.drop;
      [bi.melt, bi.meltv] = spr(bi.melt, bi.meltv, 0, .28, .7, dt); bi.melt = Math.max(0, Math.min(1, bi.melt));
      if (bi.melt > .6) bi.gt = 3;
      if (bi.gt >= NR && bt % 32 === 0 && bi.melt < .05) bi.gt = 5;
      bi.g += (bi.gt - bi.g) * Math.min(1, dt * 6);
      bi.ox += dt * (.03 + .5 * bass); bi.fl *= Math.exp(-dt * 4); bi.cam += dt * (.07 + .08 * hy);
      /* the dive: 8 beats before a drop the camera rises over the big crystal and drops down its stairwell */
      const toDrop = (S.nextDrop ?? 999) * (S.bpm || 140) / 60, dv = Math.max(0, Math.min(1, 1 - toDrop / 8)), dz = dv * dv * (3 - 2 * dv);
      const d = 6.6, el = .48 + .08 * Math.sin(t * .2), C0 = bi.C[0];
      const orbit = [Math.sin(bi.cam) * d * Math.cos(el), d * Math.sin(el) + .2, Math.cos(bi.cam) * d * Math.cos(el)];
      const over = [C0[0] + .05 * Math.sin(bi.cam), 3.2 - 3.05 * dz, C0[1] + .05 * Math.cos(bi.cam)];
      const pos = orbit.map((v, i) => v + (over[i] - v) * Math.min(1, dz * 1.6));
      const tgt = [C0[0] * dz, .55 * (1 - dz) - .2 * dz, C0[1] * dz];
      const tilt = dz > .02 ? [tgt[0] + .001, tgt[1], tgt[2] + .001] : tgt;
      const Cf = [], Tl = []; for (const c of bi.C) { Cf.push(c[0], c[1], c[2], c[3]); Tl.push(c[4], c[5], c[6]); }
      gx.pass(pX, Tg, { uRes: [Tg.w, Tg.h], uCamPos: pos, uCamTa: tilt, uCamLens: [2.0 - .7 * dz, dz * (.6 + bi.cam * .5)],
        uGrow: bi.g, uMelt: bi.melt, uOx: bi.ox, uT: t, uFl: bi.fl, uDive: dz, uBn: bi.B, uC: Cf, uTl: Tl }); },
  };
  const ok = () => progs.every(p => p.done && p.ok);
  return { progs, ok, clips };
}
