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
  vec2 dv=q-uHole.xy; float va=(2.2*sin(uChurn*.45)+1.2)*exp(-dot(dv,dv)*5.)+uChurn*.2*exp(-length(dv)*2.5); dv=rot(va)*dv;   /* a slow vortex at the body's heart */
  vec2 w=dv*3.+vec2(fbm2(dv*2.3+uChurn*.6,3),fbm2(dv*2.3-uChurn*.5+7.,3))*1.6;
  float tone=fbm2(w+uChurn*.35,4);
  float dk=step(gr,smoothstep(.45,.75,tone)*.85);
  vec3 pink=vec3(1.,.42,.82), mag=vec3(.72,.08,.5), deep=vec3(.38,.03,.35);
  vec3 fill=mix(pink,mag,dk)*(.9+.2*gr);
  /* marbled ink: contour bands of the churned field, dark plum bands and thin cream hairlines that swirl */
  float bnd=fract(tone*7.+uChurn*.25);
  fill=mix(fill,deep*(.9+.25*gr),step(gr*.5+.25,smoothstep(.55,.75,bnd)*smoothstep(.98,.85,bnd)));
  fill=mix(fill,vec3(1.,.86,.94),smoothstep(.06,.0,abs(bnd-.5))*.8);
  fill=mix(fill,vec3(1.,.88,.3)*(.9+.2*gr),step(.82,tone)*step(gr,.6));     /* yellow plate peeks through the hottest swirls */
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

export function ExitLive3(gx) {
  const pB = gx.program(build(BLOB, ["hash", "noise"]), "exBlob");
  const pT = gx.program(build(TUN, ["hash", "noise", "rm"]), "exTunnel");
  const progs = [pB, pT];
  const spr = (x, v, tgt, f, z, dt) => { const w = 6.283 * f; v += (-w * w * (x - tgt) - 2 * z * w * v) * dt; return [x + v * dt, v]; };
  const R = Math.random;
  let bl = null, tu = null;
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
  };
  const ok = n => progs.every(p => p.done && p.ok);
  return { progs, ok, clips };
}
