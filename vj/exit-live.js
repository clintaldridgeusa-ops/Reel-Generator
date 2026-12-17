// eXit live clips, round 1 (Clint 12/16 "Go" on his own Vague Unit / Sortof Yes refs; his brand, cleared for direct use).
// Palette: black, cream ink, orange + violet; holo thin-film colour lives only on the liquid chrome.
//   exSplash  — the star: a mirrored liquid-chrome splash creature (spine of drops, four teardrop arms a side, loose drops),
//               raymarched; holo thin-film over chrome, an orange/violet sun disc behind. kick = the bulbs swell, bass = scale,
//               bass notes = the arms curl, hats = glints, drop = the loose drops spray out and spring home, arms fling.
//               v%3 == 2: the engraved night version (cream/ink stipple, stars, a desert ridge).
//   exStickers — Clint's own sticker kit (wordmarks, concentric figure, drip snowflake, tube sigil) slapped onto the wall on the
//               bar; spring slap, drop shadow, the oldest peels off; drop = wipe + the sigil slams in big. Canvas2D at output size.
//   exFlourish — his flat 70s flourish grows out from the centre over the phrase (radial reveal with a cream rim), breathes on the
//               kick, hue drifts a little either side of orange/violet; v odd = the wordmark version.
import { build } from "../glsl/chunks.js";
import { STICKERS } from "../assets/img/exit-stickers.js";

const SPLASH = `uniform float uBulb, uScale, uCurl, uSpray, uFling, uHi, uBW, uT, uFl;
float rc(vec3 p, vec3 a, vec3 b, float ra, float rb){ return sdCone(p,a,b,ra,rb); }
vec3 armP(float i, float s){   /* arm i, point at s along a gentle arc (0 = root at the spine, 1 = the bulb) */
  float an=mix(.68,-.8,i/3.)+.06*sin(uT*.7+i*1.9)+uCurl*.5*s*(i<1.5?1.:-1.);
  float L=(1.15+.25*h11(i*3.1+.4))*(1.+.12*uFling);
  float a=an+(.22+.1*sin(uT*.5+i))*s*(i<1.5?-1.:1.)*(1.+uCurl);   /* the arc sweeps outward like thrown liquid */
  vec2 q=vec2(.06,-.05+.12*(1.5-i))+vec2(cos(mix(an,a,.5)),sin(mix(an,a,.5)))*L*s;
  return vec3(q, .1*sin(i*2.3)*s); }
vec2 map(vec3 p){ p/=uScale; p.x=abs(p.x);
  /* spine: three drops on a neck */
  float d=length(p-vec3(0.,.55,0.))-.24*(1.+.15*uBulb);
  d=smin(d,length(p-vec3(0.,-.02,0.))-.2,.18);
  d=smin(d,length((p-vec3(0.,-.62,0.))*vec3(1.,.8,1.))-.26*(1.+.12*uBulb),.2);
  d=smin(d,rc(p,vec3(0.,.55,0.),vec3(0.,-.95,0.),.11,.06),.14);
  d=smin(d,length(p-vec3(0.,-1.12,0.))-.09*(1.+.3*uBulb),.12);   /* bottom bead */
  d=smin(d,length(p-vec3(0.,1.02,0.))-.08,.14);   /* top bead */
  /* four arms a side: thin root, teardrop bulb */
  for(int k=0;k<4;k++){ float i=float(k);
    float rb=(.16+.06*h11(i*7.7))*(1.+.35*uBulb), r0=.035, da=1e3;
    vec3 a=armP(i,0.);
    for(int j=1;j<=3;j++){ float s1=float(j)/3., s0=s1-1./3.; vec3 b=armP(i,s1);   /* three segments on the arc: radius eases thin -> bulb */
      float ra=mix(r0,rb,pow(s0,2.2)), rr=mix(r0,rb,pow(s1,2.2)); da=min(da,rc(p,a,b,ra,rr)); a=b; }
    d=smin(d,da,.2); }
  /* loose drops: sit beyond the tips, spray out on the drop */
  for(int k=0;k<4;k++){ float i=float(k);
    vec3 b=armP(i+.5,1.); vec3 dir=normalize(vec3(b.xy,0.)+1e-4);
    vec3 c=b+dir*(.32+.9*uSpray*(.6+.5*h11(i*4.3)))+vec3(0.,.1*sin(uT*.9+i*2.),0.);
    d=min(d,length(p-c)-(.07+.035*h11(i*9.1))*(1.+.4*uBulb)); }
  return vec2(d*uScale*.8,1.); }
vec3 holo(float x){ vec3 c=.5+.5*cos(TAU*(x+vec3(0.,.33,.67))); return c*c*1.8; }
vec3 env(vec3 r){   /* a dark studio of hard strips: chrome is the reflection of contrast, so most of it stays black */
  vec3 c=vec3(.006,.005,.008);
  c+=softbox(r,normalize(vec3(0.,1.,.35)),vec2(1.3,.45),vec3(3.,2.8,2.5));          /* key: overhead cream softbox */
  c+=softbox(r,normalize(vec3(-1.,.25,.45)),vec2(.22,.9),vec3(3.2,1.05,.2));      /* orange strip, left */
  c+=softbox(r,normalize(vec3(1.,-.05,.35)),vec2(.2,.9),vec3(1.1,.4,3.));          /* violet strip, right */
  c+=vec3(2.4,2.2,2.)*smoothstep(.03,0.,abs(r.y-.42))*smoothstep(0.,.6,r.z);       /* thin cream band, upper front */
  c+=vec3(.9,.3,1.6)*smoothstep(.06,0.,abs(r.y+.28))*smoothstep(0.,.6,r.z);        /* violet band, lower front */
  c+=vec3(.06,.05,.05)*smoothstep(0.,1.,r.z);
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
      vec3 c=env(R)*mix(vec3(1.,.96,.92),film,.55+.3*(1.-ndv))*scr;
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

const FLOUR = `uniform sampler2D tF; uniform vec2 uAsp; uniform float uRev, uSc, uHue, uFl, uRim;
vec3 hueRot(vec3 c, float a){ const vec3 k=vec3(.57735); float co=cos(a); return c*co+cross(k,c)*sin(a)+k*dot(k,c)*(1.-co); }
void main(){ vec2 uv=UV();
  vec2 q=uv/uSc; vec2 tuv=vec2(q.x/uAsp.x, q.y/uAsp.y)+.5;
  vec3 c=vec3(0.);
  if(all(greaterThan(tuv,vec2(0.)))&&all(lessThan(tuv,vec2(1.)))) c=texture(tF,vec2(tuv.x,tuv.y)).rgb;
  float r=length(q*vec2(1.,1.6));
  float m=smoothstep(uRev,uRev-.04,r);
  float cr=max(c.r,max(c.g,c.b))-min(c.r,min(c.g,c.b));            /* chroma: the cream stays cream */
  c=mix(c,hueRot(c,uHue),sat(cr*2.));
  vec3 o3=c*m;
  o3+=vec3(1.,.93,.82)*smoothstep(.02,0.,abs(r-uRev))*uRim*step(.02,max(c.r,max(c.g,c.b)));  /* cream growth rim on the art */
  o3=mix(o3,vec3(1.)-o3,uFl);
  o=vec4(o3,1.); }`;


const HOLO = `uniform sampler2D tH, tW; uniform vec2 uWS; uniform float uT, uK, uRip[6], uDrip, uHi, uFl, uWob;
vec3 holo(float x){ float t=TAU*x; vec3 c=vec3(.62+.38*cos(t), .32+.3*cos(t+2.2), .66+.34*cos(t+4.1)); return c*c*1.9; }   /* holo leaning magenta / orange / violet, a little cyan in the turns */
float H(vec2 q){ return texture(tH,q).r; }
void main(){ vec2 uv=UV(); vec3 col=vec3(.004,.003,.006);
  /* faint violet contour lines behind, warped like the cover backgrounds */
  float cl=sin((uv.y*18.+3.*sin(uv.x*2.3+uT*.2))*1.)*.5+.5; col+=vec3(.25,.06,.5)*pow(cl,40.)*.12*smoothstep(.9,.2,length(uv*vec2(.6,1.)));
  /* the wordmark: embossed liquid holo chrome */
  vec2 wc=vec2(0.,.12+.012*sin(uT*.8)); vec2 q=(uv-wc)/uWS+.5; q.x+=.004*uWob*sin(q.y*40.+uT*9.);
  float hh=0.;
  if(q.x>0.&&q.x<1.&&q.y>0.&&q.y<1.){ vec2 e=vec2(1.5/1024.,1.5/400.);
    hh=H(q); float hx=H(q+vec2(e.x,0.))-H(q-vec2(e.x,0.)), hy=H(q+vec2(0.,e.y))-H(q-vec2(0.,e.y));
    vec3 n=normalize(vec3(-hx*9.,-hy*9.,1.)); vec4 w=texture(tW,q);
    float ink=1.-dot(w.rgb,vec3(.33)); float m=w.a*smoothstep(.02,.2,hh);
    vec3 v=vec3(0.,0.,1.); vec3 R=reflect(-v,n);
    vec3 film=holo(.35*R.x+.55*R.y+.15*uT+hh*.8);
    float spec=pow(max(dot(R,normalize(vec3(-.3,.6,.75))),0.),40.)*2.5+pow(max(dot(R,normalize(vec3(.5,-.2,.84))),0.),60.)*1.5;
    vec3 c=film*(.35+.65*hh)+vec3(1.,.96,.9)*spec;
    c=mix(c,c*.12,ink*.9);                               /* the dark letter lines stay as grooves */
    col=mix(col,c,m); }
  /* drips off the letters: tapered necks smooth-joined to a bead, lengths grow with the bass */
  float dd=1e3; float top=wc.y-uWS.y*.36;
  for(int i=0;i<7;i++){ float fi=float(i), x=-.5+fi*.165+.035*sin(fi*7.1);
    float L=(.05+.2*h11(fi*3.3))*(.35+uDrip)+.015*sin(uT*1.3+fi), w0=.014+.009*h11(fi*5.1);
    vec2 pa=vec2(x,top+.02), pb=vec2(x,top-L); vec2 d=uv-pa, ba=pb-pa; float hh2=sat(dot(d,ba)/dot(ba,ba));
    float r=mix(w0*1.1,w0*.55,pow(hh2,.6)); float cap=length(d-ba*hh2)-r;
    float bead=length(uv-pb-vec2(0.,-w0*.6))-w0*1.55;
    float sm=.012; float hq=sat(.5+.5*(bead-cap)/sm); dd=min(dd,mix(bead,cap,hq)-sm*hq*(1.-hq)); }
  float dm=smoothstep(.0025,-.0025,dd);
  if(dm>0.){ float e=sat(-dd*45.); vec3 n=normalize(vec3(dFdx(dd),dFdy(dd),.0015)*vec3(1.,1.,1.)); n=normalize(vec3(n.xy*(1.-e),e+.2));
    vec3 c=holo(n.x*.35+n.y*.25+uv.y*1.5+.15*uT)*(.45+.55*e)+vec3(1.,.95,.9)*pow(max(dot(n,normalize(vec3(-.4,.5,.75))),0.),30.)*1.6;
    col=mix(col,c,dm); }
  /* the pool: concentric holo ripples launched on the kick */
  vec2 pc=vec2(0.,-.34); vec2 pq=(uv-pc)*vec2(1.,3.4); float pr=length(pq);
  float pool=smoothstep(.62,.58,pr);
  float rp=0.; for(int i=0;i<6;i++){ float a=uRip[i]; if(a<0.) continue; float r=a*.35; rp+=smoothstep(.012,0.,abs(pr-r))*exp(-a*1.2); }
  float base=pow(.5+.5*sin(pr*42.-uT*2.),18.)*.25;
  col+=holo(pr*1.5+.12*uT+atan(pq.y,pq.x)*.08)*(rp*1.6+base)*pool;
  col+=vec3(.9,.3,.05)*exp(-pr*5.)*.08*pool;
  col+=uFl*vec3(1.,.8,.6)*.3;
  col=col*(1.+col/5.)/(1.+col);
  o=vec4(pow(clamp(col,0.,1.),vec3(1./2.2)),1.); }`;


const SPIRAL = `uniform sampler2D tFH; uniform vec2 uFS; uniform float uT, uSpin, uRing, uFl, uHi, uK;
vec3 grad(float x){ return x<.5?mix(vec3(.30,.05,.75),vec3(1.,.15,.55),x*2.):mix(vec3(1.,.15,.55),vec3(1.,.55,.1),x*2.-1.); }   /* violet -> magenta -> orange */
float hud(vec2 uv, vec2 a, vec2 b){ return smoothstep(.0018,0.,abs(sdBox2(uv-(a+b)*.5,(b-a)*.5))); }
void main(){ vec2 uv=UV(); float asp=uRes.x/uRes.y; vec3 col=vec3(.006,.005,.008);
  /* the figure: his concentric-figure glyph as a lit relief, printed in halftone dots */
  vec2 fc=vec2(.18,-.04); vec2 q=(uv-fc)/uFS+.5; float lit=0., a=0.;
  if(q.x>0.&&q.x<1.&&q.y>0.&&q.y<1.){ vec2 e=vec2(2./512.,2./660.); float h=texture(tFH,q).r;
    float hx=texture(tFH,q+vec2(e.x,0.)).r-texture(tFH,q-vec2(e.x,0.)).r, hy=texture(tFH,q+vec2(0.,e.y)).r-texture(tFH,q-vec2(0.,e.y)).r;
    vec3 n=normalize(vec3(-hx*6.,-hy*6.,1.)); lit=sat(dot(n,normalize(vec3(.55,.5,.67))))*h; a=smoothstep(.05,.25,h); }
  float cell=uRes.y/95.; vec2 g=rot(.5)*gl_FragCoord.xy/cell; vec2 gi=fract(g)-.5;
  float dotR=sqrt(lit)*.62; float dt=smoothstep(dotR+.08,dotR-.08,length(gi))*a;
  float side=sat(.5+.9*(uv.x-fc.x)+.6*(uv.y-fc.y));
  col=mix(col,grad(side*.8+lit*.4)*1.15,dt);
  /* the spiral ring around the head: a flat disc seen at a tilt, arms wound in, hot white core */
  vec2 hc=fc+vec2(0.,uFS.y*.2); vec2 d=(uv-hc)*vec2(1.,1./.2)*rot(.0); d=rot(-.08)*d; float R=.52*uRing;
  float r=length(d)/R, th=atan(d.y,d.x);
  float arms=pow(.5+.5*cos(2.*th-r*9.*TAU*.3*3.-uSpin),24.)+pow(.5+.5*cos(2.*th-r*9.*TAU*.3*3.-uSpin+PI),24.)*.7;
  float rings=pow(.5+.5*cos(r*TAU*14.-uSpin*.5),30.)*.35;
  float disc=smoothstep(1.,.95,r)*smoothstep(0.,.08,r);
  vec3 sc=mix(vec3(1.,.95,.75),mix(vec3(1.,.45,.08),vec3(.5,.1,1.),sat(r*1.5-.3)),smoothstep(0.,.25,r));
  float behind=step(0.,d.y)*a;   /* the far half of the disc passes behind the head */
  vec3 ring=sc*(arms*1.6+rings+exp(-r*9.)*3.)*disc*(1.-behind*.95);
  col+=ring*(1.+uK*.5);
  /* HUD: frame lines, corner crosses, moon phases, a barcode, a wireframe hourglass, magenta wave lines */
  float x0=-.5*asp+.05, x1=.5*asp-.05;
  col+=vec3(.9,.86,.78)*(smoothstep(.0016,0.,abs(uv.y-.44))*step(x0+.25,uv.x)*step(uv.x,x0+1.1)+smoothstep(.0016,0.,abs(uv.x-(x1-.08)))*step(-.3,uv.y)*step(uv.y,.1))*.55;
  for(int i=0;i<2;i++){ vec2 c=i==0?vec2(x0,.44):vec2(x1,-.44); col+=vec3(.9,.86,.78)*.7*(smoothstep(.0018,0.,abs(uv.x-c.x))*step(abs(uv.y-c.y),.03)+smoothstep(.0018,0.,abs(uv.y-c.y))*step(abs(uv.x-c.x),.03)); }
  for(int i=0;i<5;i++){ float fi=float(i); vec2 mc=vec2(x0+.04,.2-fi*.075); float m=smoothstep(.024,.02,length(uv-mc)); float ph=(fi-2.)*.017+.012*sin(uT*.5);
    m*=1.-smoothstep(.024,.02,length(uv-mc-vec2(ph,0.)))*step(.001,abs(fi-2.)); col=mix(col,vec3(.93,.88,.78),m); }
  vec2 bc=uv-vec2(x1-.2,.1); if(abs(bc.x)<.05&&abs(bc.y)<.12){ float bar=step(.45,h11(floor(bc.y*260.)+floor(uT*2.)*0.)); col=mix(col,vec3(.93,.88,.78),bar*.85); }
  vec2 hg=uv-vec2(x0+.42,-.22); if(abs(hg.x)<.14&&abs(hg.y)<.2){ float yy=hg.y/.2, w=.03+.11*yy*yy; float vl=0.; for(int k=-4;k<=4;k++){ vl+=smoothstep(.0022,0.,abs(hg.x-float(k)/4.*w)); }
    float hl=smoothstep(.0022,0.,abs(fract(yy*4.+uT*.25)-.5)*.05)*step(abs(hg.x),w); col+=vec3(.9,.86,.8)*(vl*.6+hl*.5)*(1.-.5*yy*yy); col+=vec3(1.,.4,.05)*smoothstep(-.2,-.05,-hg.y-.15)*.25*step(abs(hg.x),w); }
  vec2 wq=uv-vec2(x1-.45,-.3); if(wq.x>-.25&&wq.x<.3&&abs(wq.y)<.14){ float wl=0.; for(int k=0;k<9;k++){ float fk=float(k); wl+=smoothstep(.003,0.,abs(wq.y-(fk-4.)*.025-.04*sin(wq.x*14.+fk*.4+uT*1.5)*(.5+uHi))); }
    col+=vec3(.9,.15,.8)*wl*.55*smoothstep(-.25,0.,wq.x); }
  col+=uFl*vec3(1.,.75,.5)*.35;
  col=col*(1.+col/5.)/(1.+col);
  o=vec4(pow(clamp(col,0.,1.),vec3(1./2.2)),1.); }`;

export function ExitLive(gx) {
  const pS = gx.program(build(SPLASH, ["hash", "noise", "sdf", "rm", "cam", "light"]), "exSplash");
  const pF = gx.program(build(FLOUR, []), "exFlourish");
  const pC = gx.program(build(`uniform sampler2D tC; void main(){ o=vec4(texture(tC,vUv).rgb,1.); }`, []), "exCopy");
  const pH = gx.program(build(HOLO, ["hash"]), "exHolo");
  const pP = gx.program(build(SPIRAL, ["hash", "sdf"]), "exSpiral");
  const progs = [pS, pF, pC, pH, pP];
  const spr = (x, v, tgt, f, z, dt) => { const w = 6.283 * f; v += (-w * w * (x - tgt) - 2 * z * w * v) * dt; return [x + v * dt, v]; };
  const rnd = s => () => (s = (s * 16807) % 2147483647) / 2147483647;
  /* images: Clint's own art, embedded as data URLs */
  const IM = {}; let loaded = 0; const NAMES = Object.keys(STICKERS);
  for (const k of NAMES) { const im = new Image(); im.onload = () => { loaded++; }; im.src = STICKERS[k]; IM[k] = im; }
  const texF = {}; const flourTex = k => { if (!texF[k] && IM[k].complete && IM[k].naturalWidth) texF[k] = gx.texture(IM[k]); return texF[k]; };
  const cv = document.createElement("canvas"), g = cv.getContext("2d"), tex = gx.texture(null);
  let sp = null, sk = null, fl = null, ho = null, texH = null, texW = null, sr = null, texFH = null;
  const figTex = () => { if (texFH) return true; const im = IM.figure; if (!im.complete || !im.naturalWidth) return false;
    const c = document.createElement("canvas"); c.width = 512; c.height = Math.round(512 * im.naturalHeight / im.naturalWidth); const x = c.getContext("2d");
    x.fillStyle = "#000"; x.fillRect(0, 0, c.width, c.height); x.filter = "blur(4px)"; x.drawImage(im, 0, 0, c.width, c.height); x.filter = "none"; texFH = gx.texture(c); return true; };
  const holoTex = () => { if (texH) return true; const im = IM.wordUnit; if (!im.complete || !im.naturalWidth) return false;
    const c = document.createElement("canvas"); c.width = 1024; c.height = Math.round(1024 * im.naturalHeight / im.naturalWidth); const x = c.getContext("2d");
    x.fillStyle = "#000"; x.fillRect(0, 0, c.width, c.height); x.filter = "blur(5px)"; x.drawImage(im, 0, 0, c.width, c.height); x.filter = "none";
    texH = gx.texture(c); texW = gx.texture(im); return true; };
  const KIT = ["wordUnit", "wordApq", "figure", "flake", "sigil"];
  const grain = (() => { const c = document.createElement("canvas"); c.width = c.height = 256; const x = c.getContext("2d"), d = x.createImageData(256, 256);
    for (let i = 0; i < d.data.length; i += 4) { const v = Math.random() * 255; d.data[i] = d.data[i + 1] = d.data[i + 2] = v; d.data[i + 3] = 22; } x.putImageData(d, 0, 0); return c; })();
  const clips = {
    exSplash(T, a) { const S = a.S, t = a.now, bt = Math.floor(S.beat), hy = a.hy;
      if (!sp || sp.v !== a.v) sp = { v: a.v, lt: t, lb: bt, ld: S.drop, bu: 0, buv: 0, sc: 1, scv: 0, cu: 0, cuv: 0, spr: 0, sprv: 0, fli: 0, fliv: 0, yaw: 0, fl: 0, hi: 0 };
      const dt = Math.min(1 / 20, Math.max(1 / 240, t - sp.lt)); sp.lt = t;
      const blah = (S.noteK === "blah" || S.noteK === "hold") && S.note > .05, bass = S.bass || 0;
      if (bt !== sp.lb) { sp.lb = bt; sp.buv += 2.2 + 2.5 * hy; }
      if (S.drop < sp.ld - .5) { sp.sprv += 7; sp.fliv += 6; sp.buv += 6; sp.fl = 1; } sp.ld = S.drop;
      [sp.bu, sp.buv] = spr(sp.bu, sp.buv, .1 * bass, 3.2, .3, dt); sp.bu = Math.max(-.2, Math.min(.8, sp.bu));
      [sp.sc, sp.scv] = spr(sp.sc, sp.scv, .92 + .08 * bass + .06 * hy, 1.2, .6, dt);
      [sp.cu, sp.cuv] = spr(sp.cu, sp.cuv, blah ? .9 * S.note : .12 * Math.sin(t * .3), .8, .5, dt);
      [sp.spr, sp.sprv] = spr(sp.spr, sp.sprv, 0, .35, .45, dt); sp.spr = Math.max(-.2, sp.spr);
      [sp.fli, sp.fliv] = spr(sp.fli, sp.fliv, 0, .5, .4, dt); sp.fli = Math.max(-.2, sp.fli);
      sp.hi += ((S.high || 0) * (.5 + hy) + (S.hatP || 0) * .7 - sp.hi) * Math.min(1, dt * 12); sp.fl *= Math.exp(-dt * 4);
      sp.yaw += dt * (.05 + .12 * hy);
      const yaw = .32 * Math.sin(sp.yaw) + .04 * Math.sin(t * .41), el = .06 + .05 * Math.sin(t * .23), dist = 8.3 - .4 * hy;
      gx.pass(pS, T, { uRes: [T.w, T.h], uTime: t, uFrame: 0, uCamPos: [Math.sin(yaw) * dist, Math.sin(el) * dist, Math.cos(yaw) * dist], uCamTa: [0, .05, 0], uCamLens: [2.4, .02 * Math.sin(t * .13)],
        uBulb: sp.bu, uScale: sp.sc, uCurl: sp.cu, uSpray: Math.max(0, sp.spr), uFling: Math.max(0, sp.fli), uHi: sp.hi, uBW: a.v % 3 === 2 ? 1 : 0, uT: t, uFl: sp.fl }); },
    exHolo(T, a) { const S = a.S, t = a.now, bt = Math.floor(S.beat), hy = a.hy; if (!holoTex()) return;
      if (!ho || ho.v !== a.v) ho = { v: a.v, lt: t, lb: bt, ld: S.drop, rip: [-1, -1, -1, -1, -1, -1], k: 0, dr: 0, fl: 0, wob: 0 };
      const dt = Math.min(1 / 20, Math.max(1 / 240, t - ho.lt)); ho.lt = t;
      if (bt !== ho.lb) { ho.lb = bt; ho.rip.unshift(0); ho.rip.length = 6; ho.k = 1; }
      if (S.drop < ho.ld - .5) { ho.fl = 1; ho.wob = 1; for (let i = 0; i < 3; i++) { ho.rip.unshift(-i * .15); ho.rip.length = 6; } } ho.ld = S.drop;
      ho.rip = ho.rip.map(r => r < -.9 ? -1 : r + dt * (1.1 + .8 * hy)); ho.rip = ho.rip.map(r => r > 3 ? -1 : r);
      ho.dr += ((S.bass || 0) * .9 + hy * .5 - ho.dr) * Math.min(1, dt * 3); ho.fl *= Math.exp(-dt * 5); ho.wob *= Math.exp(-dt * 2.5);
      const im = IM.wordUnit, ws = 1.28, asp = im.naturalWidth / im.naturalHeight;
      gx.pass(pH, T, { uRes: [T.w, T.h], tH: texH, tW: texW, uWS: [ws, ws / asp], uT: t, uK: ho.k, uRip: ho.rip.map(r => r < 0 ? -1 : r), uDrip: ho.dr, uHi: S.high || 0, uFl: ho.fl, uWob: ho.wob + .15 * (S.hatP || 0) }); },
    exSpiral(T, a) { const S = a.S, t = a.now, bt = Math.floor(S.beat), hy = a.hy; if (!figTex()) return;
      if (!sr || sr.v !== a.v) sr = { v: a.v, lt: t, lb: bt, ld: S.drop, spin: 0, ring: 1, rv: 0, fl: 0, k: 0 };
      const dt = Math.min(1 / 20, Math.max(1 / 240, t - sr.lt)); sr.lt = t;
      if (bt !== sr.lb) { sr.lb = bt; sr.rv += .6 + .8 * hy; sr.k = 1; }
      if (S.drop < sr.ld - .5) { sr.rv += 4; sr.fl = 1; } sr.ld = S.drop;
      [sr.ring, sr.rv] = spr(sr.ring, sr.rv, 1 + .06 * (S.bass || 0), 1.8, .3, dt); sr.k *= Math.exp(-dt * 6); sr.fl *= Math.exp(-dt * 5);
      sr.spin += dt * (1.2 + 2.5 * hy + ((S.noteK === "blah" || S.noteK === "hold") ? 3 * S.note : 0));
      const im = IM.figure, fh = .86, asp = im.naturalWidth / im.naturalHeight;
      gx.pass(pP, T, { uRes: [T.w, T.h], tFH: texFH, uFS: [fh * asp, fh], uT: t, uSpin: sr.spin, uRing: sr.ring, uFl: sr.fl, uHi: S.high || 0, uK: sr.k }); },
    exStickers(T, a) { const S = a.S, t = a.now, bt = Math.floor(S.beat), hy = a.hy, W = Math.min(T.w, 1920), H = Math.round(W * T.h / T.w);
      if (cv.width !== W || cv.height !== H) { cv.width = W; cv.height = H; }
      if (!sk || sk.v !== a.v) { const R = rnd(a.v * 977 + 13); sk = { v: a.v, R, lb: bt, ld: S.drop, lt: t, list: [], peel: [], bg: [["#e8ff1a", "#0b0a0c"], ["#0b0a0c", "#f4ecd8"], ["#ff6a1a", "#0b0a0c"]][a.v % 3], slot: 0, big: null, kick: 0 };
        for (let i = 0; i < 2; i++) sk.list.push(newSt(sk, W, H, t - 1)); }
      const dt = Math.min(1 / 20, Math.max(1 / 240, t - sk.lt)); sk.lt = t;
      if (bt !== sk.lb) { sk.lb = bt; sk.kick = 1; for (const s of sk.list) s.v += (s.sg = -(s.sg || 1)) * .9 * (.4 + hy);
        if (bt % 4 === 0 || (hy > .6 && bt % 2 === 0)) { sk.list.push(newSt(sk, W, H, t)); if (sk.list.length > 6) sk.peel.push(Object.assign(sk.list.shift(), { pt: t })); } }
      if (S.drop < sk.ld - .5) { for (const s of sk.list) sk.peel.push(Object.assign(s, { pt: t })); sk.list = []; sk.big = { t, k: "sigil" }; } sk.ld = S.drop;
      if (sk.big && t - sk.big.t > 16 * 60 / (S.bpm || 140)) { sk.big = null; sk.list.push(newSt(sk, W, H, t)); }
      sk.kick *= Math.exp(-dt * 8);
      const [bg, ink] = sk.bg; g.fillStyle = bg; g.fillRect(0, 0, W, H);
      g.fillStyle = ink; const dr = H * .012; for (const [x, y] of [[.03, .05], [.97, .05], [.03, .95], [.97, .95]]) { g.beginPath(); g.arc(x * W, y * H, dr, 0, 6.283); g.fill(); }
      const draw1 = (s, sc, alpha, extraRot) => { const im = IM[s.k]; if (!im.complete || !im.naturalWidth) return; const w = s.w * sc, h = w * im.naturalHeight / im.naturalWidth;
        g.save(); g.globalAlpha = alpha; g.translate(s.x, s.y); g.rotate(s.rot + extraRot);
        g.globalCompositeOperation = "multiply"; g.globalAlpha = alpha * .35; g.drawImage(im, -w / 2 + w * .025, -h / 2 + w * .03, w, h);   /* drop shadow */
        g.globalCompositeOperation = "source-over"; g.globalAlpha = alpha; g.drawImage(im, -w / 2, -h / 2, w, h); g.restore(); };
      for (const s of sk.list) { const age = t - s.t; [s.s, s.sv] = spr(s.s, s.sv, 1, 3.5, .35, dt); [s.wb, s.v] = spr(s.wb || 0, s.v || 0, 0, 2.5, .25, dt);
        draw1(s, s.s * (1 + .03 * sk.kick), Math.min(1, age * 12), .05 * s.wb); }
      sk.peel = sk.peel.filter(s => t - s.pt < .6); for (const s of sk.peel) { const q = (t - s.pt) / .6; draw1(s, s.s * (1 - .3 * q), 1 - q, q * .8 * (s.rot > 0 ? 1 : -1)); }
      if (sk.big) { const q = t - sk.big.t; sk.big.s = sk.big.s ?? 1.6; sk.big.sv = sk.big.sv ?? 0; [sk.big.s, sk.big.sv] = spr(sk.big.s, sk.big.sv, 1, 2.2, .3, dt);
        draw1({ k: "sigil", x: W / 2, y: H * .45, w: W * .78, rot: 0 }, sk.big.s * (1 + .04 * sk.kick), Math.min(1, q * 10), 0);
        if (q > 1) draw1({ k: "wordUnit", x: W / 2, y: H * .85, w: W * .26, rot: -.04 }, 1, Math.min(1, (q - 1) * 6), 0); }
      g.globalCompositeOperation = "overlay"; g.fillStyle = g.createPattern(grain, "repeat"); g.fillRect(0, 0, W, H); g.globalCompositeOperation = "source-over";
      gx.upload(tex, cv); gx.pass(pC, T, { tC: tex }); },
    exFlourish(T, a) { const S = a.S, t = a.now, bt = Math.floor(S.beat), hy = a.hy, k = a.v % 2 ? "flourishUnit" : "flourish", tf = flourTex(k);
      if (!tf) return;
      if (!fl || fl.v !== a.v) fl = { v: a.v, b0: S.beat, lb: bt, ld: S.drop, lt: t, s: 1, sv: 0, fl: 0 };
      const dt = Math.min(1 / 20, Math.max(1 / 240, t - fl.lt)); fl.lt = t;
      if (bt !== fl.lb) { fl.lb = bt; fl.sv += .5 + .6 * hy; }
      if (S.drop < fl.ld - .5) { fl.sv += 2.5; fl.fl = 1; } fl.ld = S.drop; fl.fl *= Math.exp(-dt * 7);
      [fl.s, fl.sv] = spr(fl.s, fl.sv, 1 + .04 * (S.bass || 0), 2.6, .32, dt);
      const grow = Math.min(1, Math.max(0, (S.beat - fl.b0) / 16)), ease = Math.pow(grow, 1.4);
      const im = IM[k], asp = im.naturalWidth / im.naturalHeight, fh = k === "flourish" ? .9 : 1.18;
      gx.pass(pF, T, { uRes: [T.w, T.h], tF: tf, uAsp: [fh * asp, fh], uRev: .03 + 1.45 * ease, uSc: fl.s * (k === "flourish" ? 1 : .95), uHue: .35 * Math.sin(t * .11 + a.v), uFl: fl.fl * .6, uRim: 1 - ease * .85 }); },
  };
  function newSt(s, W, H, t) { const R = s.R; let k; do k = KIT[R() * KIT.length | 0]; while (s.list.length && s.list[s.list.length - 1].k === k);
    const cols = 3, rows = 2; s.slot = (s.slot + 1 + (R() * 2 | 0)) % (cols * rows); const cx = s.slot % cols, cy = (s.slot / cols) | 0;
    const wide = k === "sigil" || k === "wordUnit" || k === "wordApq";
    return { k, t, x: (.1 + .8 * (cx + .5 + (R() - .5) * .4) / cols) * W, y: (.12 + .76 * (cy + .5 + (R() - .5) * .35) / rows) * H, w: W * (wide ? .23 + R() * .06 : .12 + R() * .04), rot: (R() - .5) * .4, s: 1.45, sv: 0, wb: 0, v: 0 }; }
  const ok = n => progs.every(p => p.done && p.ok) && (n === "exSplash" || loaded >= NAMES.length);
  return { progs, ok, clips };
}
