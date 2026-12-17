// eXit live clip exSplash (Clint's own Vague Unit / Sortof Yes brand, cleared 12/16). Round 3 (12/17): the splat star from his
// Sortof Yes collage — a glossy hub, seven uneven teardrop arms, loose drops; no spine, no mirror (round 1 read as a bug).
// Raymarched liquid chrome, thin-film holo in orange/magenta/blue/ice over a studio of hard strips and a coloured room.
// kick = the bulbs swell · bass = scale · bass notes = the arms curl · hats = glints · drop = the loose drops spray out, arms fling.
// v%3 == 2: the engraved night version (cream/ink stipple, stars, a desert ridge).
// The rest of the eXit live set (droplet logos, collage, flourish, rings) lives in vj/exit-live2.js.
import { build } from "../glsl/chunks.js";

const SPLASH = `uniform float uBulb, uScale, uCurl, uSpray, uFling, uHi, uBW, uT, uFl;
float rc(vec3 p, vec3 a, vec3 b, float ra, float rb){ return sdCone(p,a,b,ra,rb); }
/* the splat star (Clint's Sortof Yes collage, 12/17): a glossy hub, seven teardrop arms of uneven length and size, thrown flat in xy.
   No spine, no mirror: nothing a bug can grow from. Arm table: angle, length, bulb radius, bend. */
const vec4 ARM[7]=vec4[7](vec4(1.58,1.6,.28,.10), vec4(2.3,.92,.15,-.3), vec4(2.9,1.5,.34,.08), vec4(3.95,1.62,.36,-.14), vec4(4.66,1.42,.26,.18), vec4(5.5,1.,.16,.3), vec4(.14,1.34,.27,-.12));
vec3 armP(int k, float s){ vec4 A=ARM[k]; float i=float(k);
  float an=A.x+.07*sin(uT*.6+i*2.1)+uCurl*.35*s*(mod(i,2.)<.5?1.:-1.);
  float L=A.y*(1.+.12*uFling)*(1.+.04*sin(uT*.9+i));
  float a=an+(A.w+.08*sin(uT*.45+i*1.3))*s*(1.+uCurl);   /* each arm bends a little as it throws out */
  return vec3(vec2(cos(a),sin(a))*L*s, .08*sin(i*2.3+uT*.3)*s); }
vec2 map(vec3 p){ p/=uScale;
  float d=length(p*vec3(1.,1.,1.7))-.34*(1.+.08*uBulb);                     /* hub: a flattened glossy bead */
  for(int k=0;k<7;k++){ float i=float(k); vec4 A=ARM[k];
    float rb=A.z*(1.+.3*uBulb*(.6+.4*h11(i*5.3))), r0=.07, da=1e3; vec3 a=armP(k,0.);
    for(int j=1;j<=3;j++){ float s1=float(j)/3., s0=s1-1./3.; vec3 b=armP(k,s1*(1.-.55*rb/A.y));   /* the neck stops short of the bulb */
      float ra=mix(r0,rb*.75,pow(s0,2.6)), rr=mix(r0,rb*.75,pow(s1,2.6)); da=min(da,rc(p,a,b,ra,rr)); a=b; }
    da=smin(da,length(p-armP(k,1.-.5*rb/A.y))-rb,.12);                                   /* the teardrop bulb */
    d=smin(d,da,.16); }
  /* loose drops beyond three of the tips; they spray out on the drop and spring home */
  for(int k=0;k<3;k++){ int ai=k*2+1; float i=float(k); vec3 b=armP(ai,1.); vec3 dir=normalize(vec3(b.xy,0.)+1e-4);
    vec3 c=b+dir*(.3+.8*uSpray*(.6+.5*h11(i*4.3)))+vec3(0.,.06*sin(uT*.9+i*2.),0.);
    d=min(d,length(p-c)-(.06+.03*h11(i*9.1))*(1.+.4*uBulb)); }
  return vec2(d*uScale*.8,1.); }
vec3 holo(float x){ x=fract(x)*4.; vec3 C[5]=vec3[5](vec3(1.,.42,.08),vec3(1.,.18,.66),vec3(.32,.36,1.),vec3(.55,.9,1.),vec3(1.,.42,.08)); int i=int(x); return mix(C[i],C[i+1],smoothstep(0.,1.,fract(x)))*1.5; }   /* thin film without the green: orange, magenta, blue, ice */
vec3 env(vec3 r){   /* a dark studio of hard strips: chrome is the reflection of contrast, so most of it stays black */
  vec3 c=vec3(.006,.005,.008);
  c+=softbox(r,normalize(vec3(0.,1.,.35)),vec2(1.3,.45),vec3(3.,2.8,2.5));          /* key: overhead cream softbox */
  c+=softbox(r,normalize(vec3(-1.,.25,.45)),vec2(.22,.9),vec3(3.2,1.05,.2));      /* orange strip, left */
  c+=softbox(r,normalize(vec3(1.,-.05,.35)),vec2(.2,.9),vec3(1.1,.4,3.));          /* violet strip, right */
  c+=vec3(2.4,2.2,2.)*smoothstep(.03,0.,abs(r.y-.42))*smoothstep(0.,.6,r.z);       /* thin cream band, upper front */
  c+=vec3(.9,.3,1.6)*smoothstep(.06,0.,abs(r.y+.28))*smoothstep(0.,.6,r.z);        /* violet band, lower front */
  c+=vec3(.06,.05,.05)*smoothstep(0.,1.,r.z);
  vec3 rm=mix(mix(vec3(1.,.38,.06),vec3(1.,.16,.62),smoothstep(-.5,.4,r.x-r.y)),vec3(.22,.36,1.),smoothstep(.1,.8,r.x+r.y*.6)); c+=rm*smoothstep(-.1,.9,r.z)*(.35+.65*smoothstep(.15,.6,abs(fract(r.x*.9+r.y*.6+.2)-.5)*2.));   /* coloured room in front (orange, magenta, blue): the splat drinks it */   /* coloured room in front: the splat drinks it */
  c+=vec3(2.2,.8,.15)*exp(-pow(length(r.xy-vec2(0.,.05))*2.5,2.))*smoothstep(0.,.5,-r.z);  /* the sun behind, on the rims */
  return c; }
void main(){ vec2 uv=UV(); vec3 ro=uCamPos, rd=camRay(uv), f=normalize(uCamTa-uCamPos);
  /* background: black + the orange/violet sun disc behind the creature */
  float r=length(uv-vec2(0.,.02));
  vec3 sun=mix(vec3(1.,.42,.05),vec3(.42,.08,.75),smoothstep(.38,-.36,uv.y));
  vec3 bg=vec3(.006,.005,.007)+sun*smoothstep(.405,.395,r)*.8*(1.-uBW);
  bg+=sun*exp(-max(r-.4,0.)*9.)*.08*(1.-uBW);
  float ring=smoothstep(.003,0.,abs(r-.47))*.4+smoothstep(.003,0.,abs(r-.52))*.18; bg+=vec3(1.,.5,.2)*ring*(1.-uBW);
  vec3 col=bg; float hit=0., lum=0.;
  float bb=dot(ro,rd), cc=dot(ro,ro)-9.*uScale*uScale, disc=bb*bb-cc;
  if(disc>0.){ float t=max(-bb-sqrt(disc),0.), t1=-bb+sqrt(disc);
    for(int i=0;i<110;i++){ float h=map(ro+rd*t).x; if(h<.0006*t){ hit=1.; break; } t+=h; if(t>t1) break; }
    if(hit>0.){ vec3 p=ro+rd*t, n=calcN(p,.002), R=reflect(rd,n); float ndv=max(dot(n,-rd),0.);
      float scr=.85+.15*h21(floor(vec2(dot(p.xy,vec2(.7,.7))*220.,p.z*9.)));   /* fine scratches */
      vec3 film=holo(ndv*1.6+.25*gnoise(p*3.+uT*.1)+.1*uT);
      vec3 c=env(R)*mix(vec3(1.,.96,.92),film,.7+.25*(1.-ndv))*scr;
      c*=.55+.45*fres(ndv,.6);
      c+=film*pow(1.-ndv,3.)*.9;                                                  /* holo rim */
      float gl=step(.9975-.004*uHi,h31(floor(p*60.)+floor(uT*14.)))*pow(max(R.y,0.),6.); c+=vec3(1.,.95,.9)*gl*uHi*5.;
      c+=uFl*vec3(1.,.7,.5)*.4;
      col=c*1.5; } }
  if(uBW>.5){   /* engraved night: stipple in cream on ink; stars; a desert ridge */
    float L=dot(col,vec3(.3,.55,.15)); L=L/(1.+L);
    float g=h21(floor(gl_FragCoord.xy/1.5)+floor(uT*8.));
    vec3 ink=vec3(.035,.03,.028), cream=vec3(.93,.88,.78);
    vec3 e=mix(ink,cream,step(g,pow(L,.8)*1.15));
    if(hit<.5){ float st=step(.9985,h21(floor(gl_FragCoord.xy/2.)))*(.5+.5*sin(uT*2.+h21(floor(gl_FragCoord.xy/2.))*40.));
      float ridge=-.33+.05*sin(uv.x*3.1+1.)+.03*sin(uv.x*7.3)+.015*sin(uv.x*17.);
      float land=step(uv.y,ridge); float sh=step(h21(floor(gl_FragCoord.xy/1.5)),.28*smoothstep(ridge-.25,ridge,uv.y));
      e=mix(ink+cream*st, mix(ink,cream*.8,sh), land);
      float rock=step(.993,h21(floor(gl_FragCoord.xy/vec2(9.,5.))))*step(uv.y,ridge-.08); e=mix(e,ink,rock); }
    col=pow(e,vec3(2.2)); }
  col=col*(1.+col/6.)/(1.+col);
  o=vec4(pow(clamp(col,0.,1.),vec3(1./2.2)),1.); }`;









export function ExitLive(gx) {
  const pS = gx.program(build(SPLASH, ["hash", "noise", "sdf", "rm", "cam", "light"]), "exSplash");
  const progs = [pS];
  const spr = (x, v, tgt, f, z, dt) => { const w = 6.283 * f; v += (-w * w * (x - tgt) - 2 * z * w * v) * dt; return [x + v * dt, v]; };
  let sp = null;
  const clips = {
    exSplash(T, a) { const S = a.S, t = a.now, bt = Math.floor(S.beat), hy = a.hy;
      if (!sp || sp.v !== a.v) sp = { v: a.v, lt: t, lb: bt, ld: S.drop, bu: 0, buv: 0, sc: 1, scv: 0, cu: 0, cuv: 0, spr: 0, sprv: 0, fli: 0, fliv: 0, yaw: 0, fl: 0, hi: 0 };
      const dt = Math.min(1 / 20, Math.max(1 / 240, t - sp.lt)); sp.lt = t;
      const blah = (S.noteK === "blah" || S.noteK === "hold") && S.note > .05, bass = S.bass || 0;
      if (bt !== sp.lb) { sp.lb = bt; sp.buv += 2.2 + 2.5 * hy; }
      if (S.drop < sp.ld - .5) { sp.sprv += 7; sp.fliv += 6; sp.buv += 6; sp.fl = 1; } sp.ld = S.drop;
      [sp.bu, sp.buv] = spr(sp.bu, sp.buv, .1 * bass, 3.2, .3, dt); sp.bu = Math.max(-.2, Math.min(.8, sp.bu));
      [sp.sc, sp.scv] = spr(sp.sc, sp.scv, .8 + .07 * bass + .05 * hy, 1.2, .6, dt);
      [sp.cu, sp.cuv] = spr(sp.cu, sp.cuv, blah ? .9 * S.note : .12 * Math.sin(t * .3), .8, .5, dt);
      [sp.spr, sp.sprv] = spr(sp.spr, sp.sprv, 0, .35, .45, dt); sp.spr = Math.max(-.2, sp.spr);
      [sp.fli, sp.fliv] = spr(sp.fli, sp.fliv, 0, .5, .4, dt); sp.fli = Math.max(-.2, sp.fli);
      sp.hi += ((S.high || 0) * (.5 + hy) + (S.hatP || 0) * .7 - sp.hi) * Math.min(1, dt * 12); sp.fl *= Math.exp(-dt * 4);
      sp.yaw += dt * (.05 + .12 * hy);
      const yaw = .32 * Math.sin(sp.yaw) + .04 * Math.sin(t * .41), el = .06 + .05 * Math.sin(t * .23), dist = 8.3 - .4 * hy;
      gx.pass(pS, T, { uRes: [T.w, T.h], uTime: t, uFrame: 0, uCamPos: [Math.sin(yaw) * dist, Math.sin(el) * dist, Math.cos(yaw) * dist], uCamTa: [0, .05, 0], uCamLens: [2.4, .02 * Math.sin(t * .13)],
        uBulb: sp.bu, uScale: sp.sc, uCurl: sp.cu, uSpray: Math.max(0, sp.spr), uFling: Math.max(0, sp.fli), uHi: sp.hi, uBW: a.v % 3 === 2 ? 1 : 0, uT: t, uFl: sp.fl }); },
  };
  const ok = () => progs.every(p => p.done && p.ok);
  return { progs, ok, clips };
}
