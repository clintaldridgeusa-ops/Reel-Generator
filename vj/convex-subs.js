// Convex helper clip cxSubs (Dec 2026, Clint: "2 subwoofers back to back, and the rays were clean, smooth flowing, iridescent rays
// that moved in and out of the speakers"). Replaces the old ray-trace-lens clip.
// Intent: a back-to-back subwoofer pair floats in a black studio and breathes a magnetic field of thin-film light, out of one cone,
// round the cabinet and into the other.
//   cabinet  — raymarched: a short black satin drum, chrome lip rings, a chrome waist band, bolts; paper cones with dust caps and
//              rubber surrounds face left and right. Key light: the overhead strip softbox; the field lights each cone in its own hue.
//   field    — analytic two-pole (source/sink) field lines: for poles at x=-d and x=+d the flux function cos(th1)-cos(th2) is constant
//              along a line, so each line is solved in closed form per vertex (no sim, no trails to go sparse). Drawn as camera-facing
//              strips (6 vertices per segment, attribute-less), additive into a float target, hidden behind the cabinet by its depth.
//              Colour runs orange (source) -> gold -> teal -> violet (sink) with a slow sheen moving along each line.
// Audio: bass = cone excursion (surround flexes) · kick = cone punch + a bright wave launched from the source cone along every line
//        bass "blah"/"hold" note = the field swells and flows faster · highs/hats = glints along the lines · hype = line count, flow speed,
//        camera drift · drop = the cones blast, the field flings wide and twists, then settles on a spring.
// Variants (a.v; debug: window.CX_SUBS_BONE = 1 forces bone): odd = flow starts reversed (it reverses on alternate 32-beat phrases anyway) · v%4 == 3 = bone stock · v%3 picks the camera side.
import { build } from "../glsl/chunks.js";

/* ---------------- shared field-line maths (vertex stage) ---------------- */
const FIELD = `uniform float uD, uSwell, uFling, uT;
/* line id -> point at s (0 = source pole, 1 = sink pole) */
vec3 fieldP(float id, float s){
  float h1=h11(id*1.37+.11), h2=h11(id*7.13+.37), h3=h11(id*3.71+.73);
  float c=mix(.24,.74,pow(h1,.8));                 /* flux constant: small = wide loop */
  float th0=acos(c-1.);
  float th1=th0*(1.-s), th2=acos(clamp(cos(th1)-c,-1.,1.));
  float den=sin(th2-th1); float r1=abs(den)<1e-5?0.:2.*uD*sin(th2)/den;
  float x=-uD+r1*cos(th1), rho=r1*sin(th1);
  float env=sin(PI*s);
  rho*=1.+uSwell*(.6+.5*h3)+.05*sin(s*7.+uT*.55+id*2.1)*env;
  rho*=1.+uFling*(.7+.9*h3)*env;
  x*=1.+.25*uFling*env;
  float phi=id*2.39996+.25*h2+.12*sin(s*4.+uT*.3+id)*env+uFling*1.4*(h2-.5)*env+.04*uT;
  return vec3(x, rho*cos(phi), rho*sin(phi)); }
`;

/* ---------------- ribbons: attribute-less strips ---------------- */
const RIB_VS = `${FIELD}
uniform float uSeg, uW;
out float vS, vX, vHw, vZ, vId;
vec3 proj(vec3 p, vec3 f, vec3 r, vec3 u){ vec3 q=p-uCamPos; float z=dot(q,f); return vec3(vec2(dot(q,r),dot(q,u))*uCamLens.x/max(z,.05)*uRes.y, z); }
void main(){ int per=int(uSeg)*6; int rib=gl_VertexID/per, k=gl_VertexID%per, seg=k/6, cn=k%6;
  float e=(cn==1||cn==4||cn==5)?1.:0., side=(cn==2||cn==3||cn==5)?1.:-1.;
  float id=float(rib), s=(float(seg)+e)/uSeg;
  vec3 f=normalize(uCamTa-uCamPos), r=normalize(cross(f,vec3(sin(uCamLens.y),cos(uCamLens.y),0.))), u=cross(r,f);
  float ds=.5/uSeg; vec3 P=fieldP(id,s);
  vec3 a=proj(fieldP(id,max(s-ds,0.)),f,r,u), b=proj(fieldP(id,min(s+ds,1.)),f,r,u), c=proj(P,f,r,u);
  vec2 tg=b.xy-a.xy; tg=length(tg)>1e-4?normalize(tg):vec2(1.,0.); vec2 nn=vec2(-tg.y,tg.x);
  float hw=max(.8,uW*(.7+.6*h11(id*5.3))*uCamLens.x/max(c.z,.05)*uRes.y);   /* half width in px */
  float ex=hw*3.+2.;
  vec2 px=c.xy+nn*side*ex;
  vS=s; vX=side*ex; vHw=hw; vZ=c.z; vId=id;
  if(c.z<.3){ gl_Position=vec4(2.,2.,2.,1.); return; }
  gl_Position=vec4(px.x*2./uRes.x, px.y*2./uRes.y, 0., 1.); }`;

const RIB_FS = `uniform sampler2D tScene; uniform float uFlow, uDir, uGain, uHi, uT, uBone; uniform vec4 uKick, uKickA;
in float vS, vX, vHw, vZ, vId;
vec3 iri(float x){ x=fract(x)*4.;   /* cyclic orange -> gold -> teal -> violet */
  vec3 A=vec3(1.,.36,.06), B=vec3(1.,.72,.28), C=vec3(.12,.7,.62), D=vec3(.5,.22,1.);
  vec3 c = x<1.?mix(A,B,smoothstep(0.,1.,x)) : x<2.?mix(B,C,smoothstep(1.,2.,x)) : x<3.?mix(C,D,smoothstep(2.,3.,x)) : mix(D,A,smoothstep(3.,4.,x));
  return c; }
void main(){ float d=abs(vX);
  float core=smoothstep(vHw+.75,vHw-.75,d), halo=exp(-d/(vHw*1.3+1.))*.22;
  float sd=texelFetch(tScene,ivec2(gl_FragCoord.xy),0).a; float vis=smoothstep(-.03,.03,sd-vZ);
  float h=h11(vId*9.7+.2);
  /* flow: soft travelling packets along each line; the line itself stays faintly lit */
  float ph=vS*(3.+2.*h)-uFlow*(1.+.4*h)+h*7.;
  float pk=pow(.5+.5*sin(TAU*ph),6.);
  float b=.07+1.1*pk;
  /* kicks: a bright wave launched from the current source cone */
  float sk=uDir>0.?vS:1.-vS;
  for(int i=0;i<4;i++){ float fr=uKick[i]*.9; b+=uKickA[i]*2.2*exp(-pow((sk-fr)*14.,2.))*exp(-uKick[i]*.8); }
  /* highs: glints */
  float cell=floor(vS*160.), g=h21(vec2(cell+vId*31.,floor(uT*18.)));
  b+=step(1.-.08*uHi,g)*uHi*3.*pk;
  float sheen=.18*sin(vS*TAU*1.5-uT*.5+vId*1.7)+.06*sin(uT*.21+vId);
  vec3 col=iri(.02+vS*.8+sheen);
  col=mix(col,vec3(1.,.95,.88),.15*core);   /* white-hot core */
  float fog=exp(-max(vZ-5.,0.)*.12);
  float A=(core*.9+halo)*b*uGain*fog*vis*smoothstep(.02,.1,vS)*smoothstep(.98,.9,vS);
  o=vec4(col*A,1.); }`;

/* ---------------- cabinet: raymarched ---------------- */
const CAB = `uniform vec2 uEx; uniform float uRoll, uGL, uGR, uBone, uFl;
float Hf(float r, float e){   /* outward face profile: x of the surface at radius r */
  if(r<.3) return .36+e+.1*sqrt(max(0.,1.-r*r/.09));
  if(r<.76) return .36+e+(r-.3)/.46*.22;
  if(r<.9){ float q=(r-.76)/.14; return mix(.58+e,.6,q)+(.045+e*.3)*sin(PI*q); }
  return .63; }
vec2 map(vec3 p){ float sd=p.x<0.?0.:1.; float e=p.x<0.?uEx.x:uEx.y; vec2 yz=rot(uRoll)*p.yz; float px=abs(p.x), r=length(yz);
  float dc=(px-Hf(r,e))*.78;
  float body=smax(r-1.,dc,.03);
  float mat= r<.3?3.:r<.76?2.:r<.9?4.:1.; if(r>.985) mat=1.;
  vec2 res=vec2(body,mat);
  float lip=length(vec2(r-.955,px-.635))-.035; res=opU(res,vec2(lip,5.));
  float band=sdBox2(vec2(p.x,r-1.),vec2(.07,.018))-.006; res=opU(res,vec2(band,5.));
  float id; vec2 q=pmod(yz,12.,id); float bolt=length(vec3(q.x-.91,q.y,px-.64))-.022; res=opU(res,vec2(bolt,5.));
  return res; }
vec3 env(vec3 r){
  float strip=exp(-pow(r.z*3.5,2.))*smoothstep(.45,.95,r.y)*3.;               /* key: overhead strip softbox along the axis */
  float rim=exp(-pow((r.y-.15)*3.,2.))*smoothstep(.55,.95,-r.z)*1.1;           /* back softbox */
  float fill=smoothstep(.3,1.,r.z)*smoothstep(-.2,.4,r.y)*.12;
  vec3 c=vec3(strip+rim+fill)+mix(vec3(.01),vec3(.55,.52,.47),uBone)*(.4+.6*smoothstep(-1.,.2,r.y));
  c+=vec3(1.,.42,.1)*smoothstep(.2,1.,-r.x)*.25*uGL+vec3(.55,.25,1.)*smoothstep(.2,1.,r.x)*.25*uGR;   /* the field, seen in the chrome */
  return c; }
void main(){ vec2 uv=UV(); vec3 ro=uCamPos, rd=camRay(uv), f=normalize(uCamTa-uCamPos);
  vec3 bone=vec3(.80,.76,.68), bg=mix(vec3(.006,.006,.008)+vec3(.018,.016,.02)*exp(-dot(uv,uv)*2.5), bone*(1.-.35*dot(uv,uv)), uBone);
  bg+=mix(vec3(.02,.014,.01),vec3(-.06),uBone)*exp(-pow((uv.y+.38)*4.,2.))*exp(-uv.x*uv.x*3.);   /* a faint pool under it */
  vec3 col=bg; float dep=1e3;
  /* bound: the cabinet fits in a sphere of radius 1.3 */
  float bb=dot(ro,rd), cc=dot(ro,ro)-1.69, disc=bb*bb-cc;
  if(disc>0.){ float t0=max(-bb-sqrt(disc),0.), t1=-bb+sqrt(disc); float t=t0; vec2 h=vec2(0.,-1.); float m=-1.;
    for(int i=0;i<120;i++){ h=map(ro+rd*t); if(h.x<.0004*t){ m=h.y; break; } t+=h.x*.9; if(t>t1) break; }
    if(m>0.){ vec3 p=ro+rd*t, n=calcN(p,.0015), R=reflect(rd,n); float ao=calcAO(p,n,.04);
      float fr=fres(max(dot(-rd,n),0.),.04); vec3 L=normalize(vec3(.1,1.,.25)); float dif=max(dot(n,L),0.);
      float sx=p.x<0.?-1.:1.; vec3 gc=sx<0.?vec3(1.,.42,.1)*uGL:vec3(.55,.25,1.)*uGR;
      vec3 lp=vec3(sx*1.3,0.,0.); float gl=max(dot(n,normalize(lp-p)),0.)/(1.+dot(lp-p,lp-p)*2.);
      vec2 yz=rot(uRoll)*p.yz; float r=length(yz), an=atan(yz.y,yz.x);
      vec3 c;
      if(m==5.) c=env(R)*vec3(.9,.88,.86)*(.7+.3*ao);
      else if(m==2.){ float rib=.75+.25*smoothstep(.2,.8,sin(an*36.)); c=vec3(.03,.028,.03)*rib*(.3+dif)+env(R)*.035+gc*gl*.7*rib; }
      else if(m==3.) c=vec3(.01)*(.3+dif)+env(R)*(.04+.6*fr)+gc*gl*.6;
      else if(m==4.) c=vec3(.016)*(.4+dif)+env(R)*(.03+.25*fr)+gc*gl*.45;
      else c=vec3(.014,.014,.016)*(.4+dif)+env(R)*(.025+.4*fr);
      c*=ao; c+=vec3(1.,.6,.3)*uFl*.12*gl;
      col=c; dep=t*dot(rd,f); } }
  o=vec4(col,dep); }`;

const COMP = `uniform sampler2D tS, tR; uniform float uBone, uFl;
void main(){ vec3 s=texture(tS,vUv).rgb, r=texture(tR,vUv).rgb;
  vec3 c;
  if(uBone>.5){ float l=max(r.r,max(r.g,r.b)); vec3 hue=r/max(l,1e-3); c=mix(s,hue*hue*.5,sat(l*1.6)*.92); }   /* the lines turn to deep coloured ink on bone stock */
  else c=s+r;
  c+=uFl*vec3(.05,.03,.02);
  c=c*(1.+c/4.)/(1.+c);                 /* soft shoulder, white at 2 */
  o=vec4(pow(clamp(c,0.,1.),vec3(1./2.2)),1.); }`;

export function ConvexSubs(gx) {
  const gl = gx.gl, SEG = 110, NMAX = 170;
  const pR = gx.program(build(RIB_FS, ["hash"]), "cxSubsRib", build(RIB_VS, ["hash", "cam"], { vert: true }));
  const pC = gx.program(build(CAB, ["hash", "sdf", "rm", "cam", "light"]), "cxSubsCab");
  const pK = gx.program(build(COMP, []), "cxSubsComp");
  const progs = [pR, pC, pK];
  let st = null, tS = null, tR = null;
  const spr = (x, v, tgt, f, z, dt) => { const w = 6.283 * f; v += (-w * w * (x - tgt) - 2 * z * w * v) * dt; return [x + v * dt, v]; };
  const clips = {
    cxSubs(T, a) { const S = a.S, t = a.now, bt = Math.floor(S.beat), hy = a.hy;
      if (!tS || tS.w !== T.w || tS.h !== T.h) { tS && tS.dispose(); tR && tR.dispose(); tS = gx.target(T.w, T.h); tR = gx.target(T.w, T.h); }
      if (!st || st.v !== a.v) st = { v: a.v, lt: t, lb: bt, ld: S.drop, ex: 0, exv: 0, sw: 0, swv: 0, fl: 0, flv: 0, flow: 0, dir: a.v % 2 ? -1 : 1, kick: [9, 9, 9, 9], kA: [0, 0, 0, 0],
        az: a.v * 1.7, el: .2, dist: 6.4, push: 0, pushv: 0, gain: .5, flash: 0, side: a.v % 3 === 1 ? -1 : 1, bone: (window.CX_SUBS_BONE ?? (a.v % 4 === 3)) ? 1 : 0, hi: 0, n: 60 };
      const dt = Math.min(1 / 20, Math.max(1 / 240, t - st.lt)); st.lt = t;   // seeks can send time backwards: clamp
      const blah = (S.noteK === "blah" || S.noteK === "hold") && S.note > .05, bass = S.bass || 0;
      // kick: cone punch + a bright wave from the source cone
      if (bt !== st.lb) { st.lb = bt; st.exv += .9 + 1.2 * hy; st.kick.unshift(0); st.kick.length = 4; st.kA.unshift(.35 + .65 * hy); st.kA.length = 4; }
      for (let i = 0; i < 4; i++) st.kick[i] += dt;
      // drop: the one big event
      if (S.drop < st.ld - .5) { st.exv += 6; st.flv += 5.5; st.pushv += 4; st.flash = 1; st.kick.unshift(0); st.kick.length = 4; st.kA.unshift(2); st.kA.length = 4; }
      st.ld = S.drop;
      [st.ex, st.exv] = spr(st.ex, st.exv, .045 * bass + (blah ? .03 * S.note : 0), 7, .32, dt); st.ex = Math.max(-.05, Math.min(.1, st.ex));
      [st.sw, st.swv] = spr(st.sw, st.swv, (blah ? .28 * S.note : 0) + .08 * bass, .9, .7, dt);
      [st.fl, st.flv] = spr(st.fl, st.flv, 0, .35, .55, dt); st.fl = Math.max(-.3, st.fl);
      [st.push, st.pushv] = spr(st.push, st.pushv, 0, .4, .7, dt);
      // flow: reverses on alternate 32-beat phrases, through a slow stall (never a jump)
      const dirT = (Math.floor(S.beat / 32) % 2 ? -1 : 1) * (a.v % 2 ? -1 : 1); st.dir += (dirT - st.dir) * Math.min(1, dt * .9);
      st.flow += dt * st.dir * (.18 + .3 * hy + (blah ? .45 * S.note : 0) + 1.2 * Math.max(0, st.fl));
      st.hi += ((S.high || 0) * (.4 + hy) + (S.hatP || 0) * .6 - st.hi) * Math.min(1, dt * 12);
      st.gain += ((.32 + .5 * hy + .25 * bass + (blah ? .3 * S.note : 0)) - st.gain) * Math.min(1, dt * 2);
      st.n += ((34 + 86 * hy + (S.drop < 8 ? 30 : 0)) - st.n) * Math.min(1, dt * .5);
      st.flash *= Math.exp(-dt * 3);
      // camera: slow 3/4 orbit, drifting faster with hype; the drop pushes in then lets go
      st.az += dt * (.025 + .06 * hy);
      const az = st.side * (.2 + .55 * Math.sin(st.az) + .05 * Math.sin(t * .13)), el = .2 + .1 * Math.sin(t * .041 + 1) + .03 * Math.sin(t * .23);
      const dist = 9.2 - .8 * hy - 1.6 * st.push + .4 * Math.sin(t * .05);
      const cp = [Math.sin(az) * Math.cos(el) * dist, Math.sin(el) * dist, Math.cos(az) * Math.cos(el) * dist];
      const ta = [.08 * Math.sin(t * .17), .12 + .06 * Math.sin(t * .11), 0];
      const glow = st.gain * (.6 + .4 * Math.min(1, st.n / 120));
      const c = { uTime: t, uFrame: 0, uCamPos: cp, uCamTa: ta, uCamLens: [2.3, .04 * Math.sin(t * .09)] };
      gx.pass(pC, tS, { ...c, uEx: [st.ex, st.ex * .96], uRoll: t * .02, uGL: glow * (st.dir > 0 ? 1.1 : .8), uGR: glow * (st.dir > 0 ? .8 : 1.1), uBone: st.bone, uFl: st.flash });
      gx.clear(tR, [0, 0, 0, 0]);
      const n = Math.max(8, Math.min(NMAX, Math.round(st.n)));
      gx.draw(pR, tR, { ...c, tScene: tS, uSeg: SEG, uW: .007, uD: .42, uSwell: st.sw, uFling: Math.max(0, st.fl), uT: t, uFlow: st.flow, uDir: st.dir, uGain: st.gain * (1 + st.flash), uHi: st.hi, uKick: st.kick, uKickA: st.kA, uBone: st.bone }, gl.TRIANGLES, n * SEG * 6, "add");
      gx.pass(pK, T, { tS, tR, uBone: st.bone, uFl: st.flash }); },
  };
  const ok = n => progs.every(p => p.done && p.ok);
  return { progs, ok, clips };
}
