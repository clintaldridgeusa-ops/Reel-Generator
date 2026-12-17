// eXit live clips, round 4 (Clint's 12/17 review). Own code; his brand cleared 12/16.
//   exBlob    — the pink riso blob, rebuilt: flat grainy pink on indigo ink with a misregistered cyan/yellow fringe (the print look he
//               likes against the HD chrome), but it moves like the chrome droplets: springs, kick shoves, necking and splitting.
//               The inside is alive: darker grain churning with the bass, smaller blobs swimming, an eye-hole that opens on snares.
//   exTunnel  — the acid-yellow star tunnel, rebuilt in 3D: fly through thick glossy sigil rings; a kick lurches you through the next
//               ring, beats twist it, hype adds chaos, the drop slams it into overdrive. Yellow on black, fog for depth.
//   exBismuth — bismuth hopper crystals (Clint's idea): stair-stepped spiralling square frames with an oil-slick oxide skin (gold,
//               magenta, violet, blue). A step grows on each kick; bass slides the oxide colours; the drop melts it to a chrome
//               puddle and it regrows.
import { build } from "../glsl/chunks.js";

const NB = 12, NI = 6;
const BLOB = `uniform vec4 uB[${NB}], uI[${NI}]; uniform vec3 uHole; uniform float uT, uBass, uK, uFl, uChurn;
float fld(vec2 p){ float f=0.; for(int i=0;i<${NB};i++){ vec4 b=uB[i]; vec2 d=p-b.xy; f+=b.z*b.z/(dot(d,d)+1e-5); } return f; }
float fin(vec2 p){ float f=0.; for(int i=0;i<${NI};i++){ vec4 b=uI[i]; vec2 d=p-b.xy; f+=b.z*b.z/(dot(d,d)+1e-5); } return f; }
float mask(vec2 p){ p.x=abs(p.x); float f=fld(p); float h=length(p-uHole.xy)-uHole.z; return smoothstep(.96,1.04,f)*smoothstep(-.004,.004,h); }
void main(){ vec2 p=UV(); vec2 fc=gl_FragCoord.xy;
  /* ink ground: indigo-black with a faint diamond lattice like the old print */
  vec3 ink=vec3(.035,.025,.07); vec2 dq=abs(fract(vec2(p.x+p.y,p.x-p.y)*2.2)-.5); ink+=vec3(.02,.01,.04)*smoothstep(.06,0.,min(dq.x,dq.y));
  float gr=h21(floor(fc/1.5)+floor(uT*9.)*13.);                               /* riso grain, boils at 9 fps */
  vec3 col=ink*(.85+.3*gr);
  /* misregistration: the cyan and yellow plates slip a little, more on the kick */
  float off=(.0045+.006*uK)*uRes.y/1080.*1.;
  float mC=mask(p+vec2(off,.0015)), mY=mask(p-vec2(off*.8,-.002)), m=mask(p);
  col=mix(col,vec3(.15,.75,1.)*(.85+.3*gr),mC*(1.-m)*.9);
  col=mix(col,vec3(1.,.9,.25)*(.85+.3*gr),mY*(1.-m)*.9);
  /* the pink, dithered, with the churn inside: darker magenta grain where the warped noise runs high */
  vec2 q=vec2(abs(p.x),p.y);
  vec2 w=q*3.+vec2(fbm2(q*2.3+uChurn*.6,3),fbm2(q*2.3-uChurn*.5+7.,3))*1.6;
  float tone=fbm2(w+uChurn*.35,4);
  float dk=step(gr,smoothstep(.45,.75,tone)*.85);
  vec3 pink=vec3(1.,.42,.82), mag=vec3(.72,.08,.5), deep=vec3(.38,.03,.35);
  vec3 fill=mix(pink,mag,dk)*(.9+.2*gr);
  /* swimmers: smaller blobs inside, a darker plate with a light rim */
  float fi=fin(q); float sw=smoothstep(.95,1.05,fi), rim=smoothstep(.75,.95,fi)*(1.-sw);
  fill=mix(fill,mix(deep,mag,step(gr,.35)),sw); fill=mix(fill,vec3(1.,.75,.93),rim*.7);
  fill+=uFl*.2;
  col=mix(col,fill,m);
  /* the hole's ink keyline */
  float h=length(q-uHole.xy)-uHole.z; col=mix(col,vec3(.02,.01,.03),smoothstep(.007,.003,abs(h-.004))*step(.002,uHole.z)*smoothstep(.9,1.1,fld(q)));
  o=vec4(col,1.); }`;

const TUN = `uniform float uZ, uTw, uChaos, uFov, uT, uFl, uK, uLob;
float ringId;
vec2 map(vec3 p){ float sp=1.6; float id=floor(p.z/sp+.5); float zl=p.z-id*sp; ringId=id;
  float a0=id*uTw+uT*.2*(mod(id,2.)<.5?1.:-1.);
  vec2 xy=rot(a0)*p.xy; float an=atan(xy.y,xy.x), r=length(xy);
  float lob=uLob+floor(h11(id*3.7)*3.*uChaos);
  float R=1.55+.22*cos(lob*an)+.08*uChaos*sin(an*(lob+2.)+id);                 /* a sigil ring: lobed, thick, tube-like */
  float th=.13+.05*h11(id*7.1);
  vec2 q=vec2(r-R,zl); float d=(length(q*vec2(1.,1.25))-th)*.62;
  /* a thin inner echo ring on every third */
  if(mod(id,3.)<.5){ vec2 q2=vec2(r-R*.62,zl-.35); d=min(d,(length(q2)-.035)*.7); }
  return vec2(d, mod(id,4.)<.5?2.:1.); }
void main(){ vec2 uv=UV(); vec3 ro=vec3(0.,0.,uZ), rd=normalize(vec3(uv*uFov,1.));
  rd.xy=rot(.12*sin(uT*.3)+uK*.05)*rd.xy;
  float t=.05, hit=0.; vec2 h=vec2(0.);
  for(int i=0;i<110;i++){ h=map(ro+rd*t); if(h.x<.0015*t){ hit=1.; break; } t+=h.x; if(t>34.) break; }
  vec3 col=vec3(0.);
  if(hit>.5){ vec3 p=ro+rd*t; vec3 n=calcN(p,.003); vec3 L=normalize(vec3(.3,.6,-.7)), V=-rd;
    vec3 base=h.y>1.5?vec3(.96,.93,.84):vec3(1.,.92,.02);
    float dif=max(dot(n,L),0.)*.75+.25*max(dot(n,normalize(vec3(-.5,-.3,-.6))),0.);
    float sp=pow(max(dot(reflect(-L,n),V),0.),60.)*1.5+pow(max(dot(reflect(-normalize(vec3(-.4,.7,-.4)),n),V),0.),24.)*.5;
    float fr=pow(1.-max(dot(n,V),0.),4.);
    col=base*(.08+dif)+vec3(1.)*sp+base*fr*.6;
    col*=exp(-t*.075);                                                       /* black fog: depth */
    col+=vec3(1.,.95,.3)*uFl*.15*exp(-t*.1); }
  col=col/(1.+col*.25);
  o=vec4(pow(clamp(col,0.,1.),vec3(1./2.2)),1.); }`;

const BIS = `uniform float uGrow, uMelt, uOx, uT, uK, uFl; uniform vec3 uCr[3];   /* crystals: x, z, yaw */
float lvl;
float hopper(vec3 p, float yaw, float sc){ p.xz=rot(yaw)*p.xz; p/=sc; float d=1e3, n=min(uGrow,14.);
  /* a hopper crystal: nested square rims, each one wider and taller than the last, so the middle is a stepped bowl.
     A new rim grows on the outside per kick; the whole thing twists a little per step like the real thing. */
  for(int i=0;i<14;i++){ float fi=float(i); if(fi>=n) break; float g=sat(n-fi);
    float s=.2+fi*.058*g, top=(.07+fi*.048)*g*(1.-uMelt*.9);
    vec3 q=p; q.xz=rot(fi*.04)*q.xz;
    float wall=.05+.012*h11(fi*3.1);
    float ob=sdBox(q-vec3(0.,top*.5,0.),vec3(s,top*.5,s)), ib=sdBox(q-vec3(0.,top*.5+.02,0.),vec3(s-wall,top*.5+.05,s-wall));
    float f=max(ob,-ib)-.003; if(f<d){ d=f; lvl=fi; } }
  return d*sc; }
vec2 map(vec3 p){ lvl=0.; float d=p.y+.002; float dc=1e3; float l0=0.;
  for(int k=0;k<3;k++){ vec3 c=uCr[k]; float sc=k==0?1.:.62-.08*float(k); float dk=hopper(p-vec3(c.x,0.,c.y),c.z,sc); if(dk<dc){ dc=dk; l0=lvl; } }
  lvl=l0; dc=mix(dc,smin(dc,p.y-.02,.25),uMelt);                                        /* the drop melts it into the pool */
  return dc<d?vec2(dc,1.+lvl*.01):vec2(d,0.); }
vec3 env(vec3 r){ vec3 c=vec3(.02)+vec3(.35,.33,.4)*smoothstep(-.1,.9,r.y);           /* a soft bright dome so the metal never reads black */
  c+=softbox(r,normalize(vec3(-.5,.8,.3)),vec2(.6,.4),vec3(4.,3.8,3.5));
  c+=softbox(r,normalize(vec3(.8,.3,-.4)),vec2(.25,.6),vec3(3.,1.3,.4));
  c+=softbox(r,normalize(vec3(-.7,.2,-.6)),vec2(.25,.6),vec3(.8,.5,3.2));
  c+=vec3(.12,.09,.14)*smoothstep(-.3,.1,r.y)*smoothstep(.4,0.,r.y); return c; }
void main(){ vec2 uv=UV(); vec3 ro=uCamPos, rd=camRay(uv);
  vec3 col=mix(vec3(.02,.015,.03),vec3(.07,.04,.09),smoothstep(-.4,.5,uv.y)); float hit=0.; float t=.1; vec2 h;
  for(int i=0;i<150;i++){ h=map(ro+rd*t); if(h.x<.0008*t){ hit=1.; break; } t+=h.x*.8; if(t>14.) break; }
  if(hit>.5){ vec3 p=ro+rd*t, n=calcN(p,.0015), R=reflect(rd,n); float ndv=max(dot(n,-rd),0.);
    if(h.y<.5){ /* dark pool floor: a soft mirror */
      col=env(R)*.12*fres(ndv,.04)+vec3(.008,.006,.012); }
    else { float lv=(h.y-1.)*100.;
      float th=.1+lv*.13+uOx+.15*gnoise(p*4.+uT*.05)+.25*p.y;                              /* oxide thickness: climbs with the steps, slides with the bass */
      /* bismuth oxide order: gold -> magenta -> violet/blue -> teal -> green-gold, saturated */
      float ph=fract(th);
      vec3 film=ph<.2?mix(vec3(1.,.72,.15),vec3(1.,.2,.55),ph/.2):ph<.4?mix(vec3(1.,.2,.55),vec3(.45,.2,1.),(ph-.2)/.2):ph<.6?mix(vec3(.45,.2,1.),vec3(.1,.6,1.),(ph-.4)/.2):ph<.8?mix(vec3(.1,.6,1.),vec3(.15,.95,.6),(ph-.6)/.2):mix(vec3(.15,.95,.6),vec3(1.,.72,.15),(ph-.8)/.2);
      film=pow(film,vec3(1.6)); vec3 c=env(R)*film*1.9*(.55+.45*fres(ndv,.6));
      c+=film*.12*max(dot(n,normalize(vec3(-.5,.8,.3))),0.);
      c=mix(c,env(R)*vec3(1.,.98,.95),uMelt*.7);                                           /* melted: plain liquid chrome */
      col=c+uFl*.15; }
    col=mix(col,vec3(.02,.015,.03),sat((t-7.)/7.)); }
  col=col*(1.+col/6.)/(1.+col);
  o=vec4(pow(clamp(col,0.,1.),vec3(1./2.2)),1.); }`;

export function ExitLive3(gx) {
  const pB = gx.program(build(BLOB, ["hash", "noise"]), "exBlob");
  const pT = gx.program(build(TUN, ["hash", "noise", "rm"]), "exTunnel");
  const pX = gx.program(build(BIS, ["hash", "noise", "sdf", "rm", "cam", "light"]), "exBismuth");
  const progs = [pB, pT, pX];
  const spr = (x, v, tgt, f, z, dt) => { const w = 6.283 * f; v += (-w * w * (x - tgt) - 2 * z * w * v) * dt; return [x + v * dt, v]; };
  const R = Math.random;
  let bl = null, tu = null, bi = null;
  const clips = {
    exBlob(Tg, a) { const S = a.S, t = a.now, hy = a.hy, bt = Math.floor(S.beat), bass = S.bass || 0;
      if (!bl || bl.v !== a.v) bl = { v: a.v, lt: t, lb: bt, ld: S.drop, B: Array.from({ length: NB }, (_, i) => ({ x: .1 + R() * .5, y: (R() - .5) * .6, vx: 0, vy: 0, r: .05 + R() * .05, tx: 0, ty: 0 })),
        I: Array.from({ length: NI }, (_, i) => ({ ph: R() * 6.28, sp: .4 + R() * .5 })), mode: 0, k: 0, fl: 0, ch: 0, hole: 0, holev: 0, ls: 0, sc: 1, scv: 0 };
      const dt = Math.min(1 / 20, Math.max(1 / 240, t - bl.lt)); bl.lt = t;
      const retarget = () => { bl.mode = (bt >> 2) % 3;   /* every bar: gather into one big body / split into a few / scatter */
        const C = bl.mode === 0 ? [[.12, 0]] : bl.mode === 1 ? [[.3, .14], [.25, -.18], [.08, 0]] : Array.from({ length: 5 }, () => [.08 + R() * .6, (R() - .5) * .62]);
        bl.B.forEach((b, i) => { const c = C[i % C.length], sp = bl.mode === 0 ? .17 : .09; b.tx = c[0] + (R() - .5) * sp; b.ty = c[1] + (R() - .5) * sp * 1.4; }); };
      if (bt !== bl.lb) { bl.lb = bt; bl.k = 1; if (bt % 4 === 0) retarget();
        for (const b of bl.B) { b.vx += (R() - .5) * (.6 + .9 * hy); b.vy += (R() - .5) * (.6 + .9 * hy); } bl.scv += 1.5 + hy; }   /* kick: everything gets shoved */
      if (bl.B[0].tx === 0 && bl.B[0].ty === 0) retarget();
      if (S.drop < bl.ld - .5) { bl.fl = 1; for (const b of bl.B) { const an = Math.atan2(b.y, b.x - .05); b.vx += Math.cos(an) * 3.5; b.vy += Math.sin(an) * 3.5; } } bl.ld = S.drop;
      if (S.snare && !bl.ls) bl.holev += 1.2 + hy; bl.ls = S.snare ? 1 : 0;
      for (const b of bl.B) { [b.x, b.vx] = spr(b.x, b.vx, b.tx, 1.1, .32, dt); [b.y, b.vy] = spr(b.y, b.vy, b.ty, 1.1, .32, dt); b.x = Math.max(-.02, b.x); }
      [bl.sc, bl.scv] = spr(bl.sc, bl.scv, 1 + .25 * bass, 2.4, .3, dt);
      [bl.hole, bl.holev] = spr(bl.hole, bl.holev, 0, .9, .4, dt);
      bl.k *= Math.exp(-dt * 7); bl.fl *= Math.exp(-dt * 4); bl.ch += dt * (.15 + 1.2 * bass + .4 * hy);
      let cx = 0, cy = 0; for (const b of bl.B) { cx += b.x; cy += b.y; } cx /= NB; cy /= NB;
      const B = []; for (const b of bl.B) B.push(b.x, b.y, (.07 + .02 * Math.sin(t * 1.3 + b.x * 9)) * bl.sc, 0);
      const I = []; bl.I.forEach((s, i) => { s.ph += dt * s.sp * (1 + 2 * bass); const c = bl.B[(i * 2) % NB]; I.push(c.x + .05 * Math.cos(s.ph), c.y + .05 * Math.sin(s.ph * 1.3), .028 * bl.sc, 0); });
      gx.pass(pB, Tg, { uRes: [Tg.w, Tg.h], uB: B, uI: I, uHole: [cx + .02, cy + .03, Math.max(0, bl.hole) * .07], uT: t, uBass: bass, uK: bl.k, uFl: bl.fl, uChurn: bl.ch }); },

    exTunnel(Tg, a) { const S = a.S, t = a.now, hy = a.hy, bt = Math.floor(S.beat);
      if (!tu || tu.v !== a.v) tu = { v: a.v, lt: t, lb: bt, ld: S.drop, z: 0, sp: 2, spv: 0, tw: 0, twv: 0, k: 0, fl: 0, od: 0, fov: 1, fovv: 0 };
      const dt = Math.min(1 / 20, Math.max(1 / 240, t - tu.lt)); tu.lt = t;
      if (bt !== tu.lb) { tu.lb = bt; tu.k = 1; tu.spv += 9 + 8 * hy; tu.twv += (bt % 2 ? 1 : -1) * (.5 + .6 * hy); }   /* kick: lurch through the next ring; beats twist it */
      if (S.drop < tu.ld - .5) { tu.od = 1; tu.fl = 1; tu.fovv += 3; } tu.ld = S.drop;
      const base = 2.2 + 3 * hy + 6 * tu.od;
      [tu.sp, tu.spv] = spr(tu.sp, tu.spv, base, .9, .5, dt); [tu.tw, tu.twv] = spr(tu.tw, tu.twv, .12 * Math.sin(t * .2), .7, .35, dt);
      [tu.fov, tu.fovv] = spr(tu.fov, tu.fovv, 1 + .25 * tu.od, 1.2, .5, dt);
      tu.z += Math.max(.3, tu.sp) * dt; tu.k *= Math.exp(-dt * 6); tu.fl *= Math.exp(-dt * 4); tu.od *= Math.exp(-dt * .35);
      gx.pass(pT, Tg, { uRes: [Tg.w, Tg.h], uZ: tu.z, uTw: tu.tw, uChaos: Math.min(1, hy * 1.2 + tu.od), uFov: tu.fov, uT: t, uFl: tu.fl, uK: tu.k, uLob: 5 }); },

    exBismuth(Tg, a) { const S = a.S, t = a.now, hy = a.hy, bt = Math.floor(S.beat), bass = S.bass || 0;
      if (!bi || bi.v !== a.v) bi = { v: a.v, lt: t, lb: bt, ld: S.drop, g: 6, gt: 6, melt: 0, meltv: 0, ox: 0, k: 0, fl: 0, cam: R() * 6.28, yaw: [R() * 3, R() * 3, R() * 3] };
      const dt = Math.min(1 / 20, Math.max(1 / 240, t - bi.lt)); bi.lt = t;
      if (bt !== bi.lb) { bi.lb = bt; bi.k = 1; if (bi.melt < .3) bi.gt = Math.min(14, bi.gt + 1); }          /* a step per kick */
      if (S.drop < bi.ld - .5) { bi.meltv += 7; bi.fl = 1; } bi.ld = S.drop;
      [bi.melt, bi.meltv] = spr(bi.melt, bi.meltv, 0, .28, .7, dt); bi.melt = Math.max(0, Math.min(1, bi.melt));
      if (bi.melt > .6) bi.gt = 2;                                                                              /* melted: it regrows from the pool */
      if (bi.gt >= 14 && bt % 32 === 0 && bi.melt < .05) bi.gt = 3;                                             /* fully grown for a while: reset the cycle */
      bi.g += (bi.gt - bi.g) * Math.min(1, dt * 6);
      bi.ox += dt * (.03 + .5 * bass); bi.k *= Math.exp(-dt * 6); bi.fl *= Math.exp(-dt * 4); bi.cam += dt * (.08 + .1 * hy);
      const d = 3.3, el = .78 + .1 * Math.sin(t * .2);
      gx.pass(pX, Tg, { uRes: [Tg.w, Tg.h], uCamPos: [Math.sin(bi.cam) * d * Math.cos(el), d * Math.sin(el) + .3, Math.cos(bi.cam) * d * Math.cos(el)], uCamTa: [0, .25, 0], uCamLens: [2.1, 0],
        uGrow: bi.g, uMelt: bi.melt, uOx: bi.ox, uT: t, uK: bi.k, uFl: bi.fl, uCr: [0, 0, bi.yaw[0], 1.0, -.35, bi.yaw[1], -.85, .45, bi.yaw[2]] }); },
  };
  const ok = n => progs.every(p => p.done && p.ok);
  return { progs, ok, clips };
}
