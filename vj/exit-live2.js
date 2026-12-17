// eXit live clips, round 3 (Clint's one-at-a-time review, 12/17). His brand (Vague Unit / Sortof Yes), cleared for direct use.
//   exDrops    — pulsing liquid-chrome droplets roam a blank canvas (the cxFerro idea, no spikes), then pull together into his logo:
//                Sortof Yes or Vague Unit, picked at random each time. 16-beat cycle: roam 8, gather 4, hold 2, burst 2.
//                kick = droplets pulse · bass = they swell · hats = glints · drop = they slam straight into the logo.
//                Metaballs as a height field (each drop a true dome), studio strips + an orange/magenta/blue room, thin-film holo.
//                v even = bone canvas with soft contact shadows, v odd = black with the orange/violet sun.
//   exSpiral   — his concentric figure: the figure in chrome, rings in white and red (v odd: white and yellow) born on its outline
//                and flowing off it forever, rounding out as they travel, until the frame is all rings. kick = the rings surge,
//                bass = ring width breathes, drop = a burst of fast thin rings. Field = the figure's signed distance (tools/exit_masks.py).
import { build } from "../glsl/chunks.js";
import { MASKS } from "../assets/img/exit-masks.js";

const N = 28;
const DROPS = `uniform vec4 uD[${N}]; uniform sampler2D tL; uniform float uAsm, uLogo, uHi, uFl, uDark, uT; uniform vec3 uLP;
vec3 holo(float x){ x=fract(x)*4.; vec3 C[5]=vec3[5](vec3(1.,.42,.08),vec3(1.,.18,.66),vec3(.32,.36,1.),vec3(.55,.9,1.),vec3(1.,.42,.08)); int i=int(x); return mix(C[i],C[i+1],smoothstep(0.,1.,fract(x)))*1.5; }   /* thin film without the green: orange, magenta, blue, ice */
float letters(vec2 p){ vec2 lu=(p-uLP.xy)/vec2(uLP.z,uLP.z*.5)+.5; if(lu.x<0.||lu.x>1.||lu.y<0.||lu.y>1.) return 0.; vec2 l=texture(tL,lu).rg; return mix(l.r,l.g,uLogo); }
float field(vec2 p){ float f=0.; for(int i=0;i<${N};i++){ vec2 d=p-uD[i].xy; f+=uD[i].z*uD[i].z/(dot(d,d)+1e-5); }
  float L=letters(p); return f+uAsm*smoothstep(.4,.5,L)*(1.+14.*max(L-.5,0.)); }   /* letters: a rounded dome from their own distance field */
float hgt(vec2 p){ float f=field(p); return sqrt(sat(1.-1./max(f,1e-3))); }    /* f = r^2/d^2 per drop, so this is a true dome */
vec3 env(vec3 r){   /* r.z = toward the camera */
  vec3 c=vec3(.01,.008,.012);
  vec3 rm=mix(mix(vec3(1.,.38,.06),vec3(1.,.16,.62),smoothstep(-.5,.4,r.x-r.y)),vec3(.22,.36,1.),smoothstep(.1,.8,r.x+r.y*.6));
  c+=rm*smoothstep(.0,.9,r.z)*(.3+.7*smoothstep(.15,.6,abs(fract(r.x*.9+r.y*.6+.2)-.5)*2.))*.9;
  c+=softbox(r,normalize(vec3(-.35,.45,1.)),vec2(.18,.6),vec3(3.2,3.,2.8));      /* key strip, upper left */
  c+=softbox(r,normalize(vec3(.55,-.2,1.)),vec2(.12,.5),vec3(1.4,1.2,2.4));       /* fill strip, right */
  c+=vec3(2.4,2.2,2.)*smoothstep(.12,0.,abs(r.z-.08))*(.6+.4*r.y);                /* horizon band: the bright lip on every edge */
  return c; }
void main(){ vec2 p=UV(); float px=1./uRes.y, e=1.5*px;
  float f=field(p), h=sqrt(sat(1.-1./max(f,1e-3)));
  float m=smoothstep(1.-fwidth(f)*.9,1.+fwidth(f)*.9,f);
  /* canvas */
  float sh=smoothstep(.25,1.,field(p+vec2(-.025,.035)));
  vec3 bone=vec3(.84,.82,.78)*(1.-.04*vnoise(p*300.))*(1.-.45*sh)*(1.-.18*length(p*vec2(.6,1.)));
  float r=length(p-vec2(.0,.02)); vec3 sun=mix(vec3(1.,.42,.05),vec3(.42,.08,.75),smoothstep(.36,-.36,p.y));
  vec3 night=vec3(.006,.005,.007)+sun*smoothstep(.405,.395,r)*.55+sun*exp(-max(r-.4,0.)*9.)*.06;
  night=night*(1.-.6*sh);
  vec3 col=mix(bone,night,uDark);
  if(m>0.){ float hx=hgt(p+vec2(e,0.))-hgt(p-vec2(e,0.)), hy=hgt(p+vec2(0.,e))-hgt(p-vec2(0.,e));
    float k=.055/(2.*e); vec3 n=normalize(vec3(-hx*k,-hy*k,1.)), R=reflect(vec3(0.,0.,-1.),n); float ndv=n.z;
    vec3 film=holo(ndv*1.4+.12*gnoise(vec3(p*3.,uT*.15))+.08*uT);
    vec3 c=env(R)*mix(vec3(1.,.97,.93),film,.4+.3*(1.-ndv));
    c+=film*pow(1.-ndv,3.)*.7;
    float gl=step(.9965-.006*uHi,h21(floor(p*240.)+floor(uT*12.)))*smoothstep(.5,.9,h); c+=vec3(1.,.95,.9)*gl*uHi*4.;
    c+=uFl*vec3(1.,.75,.5)*.35;
    c=c*(1.+c/6.)/(1.+c);
    col=mix(col,pow(clamp(c,0.,1.),vec3(1./2.2))*1.,m); }
  o=vec4(col,1.); }`;

const RINGS = `uniform sampler2D tS, tH, tG; uniform vec2 uHB; uniform float uPh, uW, uT, uFl, uYel, uBurst, uSc, uBass, uSn, uSnB, uSpin;
uniform vec4 uKw;   /* ages (s) of the last four kick shockwaves; <0 = none */
float dec(vec4 t, float lo, float span){ return (t.r*255.*256.+t.g*255.)/65535.*span+lo; }
float sdFrame(vec2 p){   /* whole-frame field (rings), 16 bits with a manual bilinear */
  vec2 ts=vec2(textureSize(tS,0)); vec2 q=(p/uSc)*vec2(ts.y/ts.x,1.)+.5; q=q*ts-.5; vec2 i=floor(q), f=fract(q);
  float v[4]; for(int k=0;k<4;k++){ ivec2 c=clamp(ivec2(i)+ivec2(k&1,k>>1),ivec2(0),ivec2(ts)-1); v[k]=dec(texelFetch(tS,c,0),-.25,1.75); }
  float d=mix(mix(v[0],v[1],f.x),mix(v[2],v[3],f.x),f.y);
  vec2 o=abs(q/ts-.5)-.5; if(max(o.x,o.y)>0.) d+=length(max(o,0.))*uSc; return d*uSc; }
float sdHi(vec2 p){      /* tight sharp field of the figure (1024 texels tall) */
  vec2 ts=vec2(textureSize(tH,0)); vec2 q=(p/uSc)/uHB+.5; q=q*ts-.5; vec2 i=floor(q), f=fract(q);
  float v[4]; for(int k=0;k<4;k++){ ivec2 c=clamp(ivec2(i)+ivec2(k&1,k>>1),ivec2(0),ivec2(ts)-1); v[k]=dec(texelFetch(tH,c,0),-.08,.16); }
  return mix(mix(v[0],v[1],f.x),mix(v[2],v[3],f.x),f.y)*uSc; }
float hgt(vec2 p){      /* smooth pillow height of the figure (same box as tH) */
  vec2 ts=vec2(textureSize(tG,0)); vec2 q=(p/uSc)/uHB+.5; if(q.x<0.||q.y<0.||q.x>1.||q.y>1.) return 0.; q=q*ts-.5; vec2 i=floor(q), f=fract(q);
  float v[4]; for(int k=0;k<4;k++){ ivec2 c=clamp(ivec2(i)+ivec2(k&1,k>>1),ivec2(0),ivec2(ts)-1); v[k]=dec(texelFetch(tG,c,0),0.,1.); }
  return mix(mix(v[0],v[1],f.x),mix(v[2],v[3],f.x),f.y); }
float sd(vec2 p){ float a=sdFrame(p); vec2 b=abs(p/uSc)-uHB*.5; if(max(b.x,b.y)>0.) return a; float h=sdHi(p); return mix(a,h,smoothstep(.015,.004,h)); }   /* sharp field only near the outline, so no seam */
vec3 env(vec3 r){   /* studio: two big softboxes, a hard top strip, a horizon line, red bounce from the rings */
  vec3 c=vec3(.015);
  c+=softbox(r,normalize(vec3(-.55,.45,1.)),vec2(.22,.8),vec3(3.2,3.1,3.));
  c+=softbox(r,normalize(vec3(.65,.1,1.)),vec2(.12,.6),vec3(2.6,2.5,2.4));
  c+=vec3(2.4)*smoothstep(.04,0.,abs(r.y-.62))*smoothstep(.2,.6,r.z);
  c+=mix(vec3(.02,.02,.03),vec3(.85,.87,.92),smoothstep(-.06,.06,r.y+.18*r.x))*smoothstep(-.2,.8,r.z)*mix(.35,1.,smoothstep(-.1,.6,r.y));   /* hard horizon: dark floor, bright sky */
  c+=vec3(2.2,2.15,2.1)*smoothstep(.1,.02,abs(r.x*.55+r.y-.28))*smoothstep(.3,.8,r.z);                                                   /* a diagonal strip light sweeps the flats */
  c+=uRing*.18*smoothstep(.3,-.2,r.z);
  return c; }
`.replace('uRing', 'mix(vec3(.9,.06,.05),vec3(1.,.8,.04),uYel)');
const RINGS_MAIN = `
void main(){ vec2 p=UV(); float px=1./uRes.y;
  float d=sd(p);
  /* bass: the rings bend like a cone breathing (grows with distance, the figure itself stays put) */
  float an=atan(p.y,p.x); float dd=d+uBass*.016*smoothstep(.0,.35,d)*(sin(an*3.+uT*1.3)+.6*sin(an*5.-uT*1.9));
  /* kicks: each launches a fat shockwave off the outline that shoves the rings outward as it travels */
  float sh=0., glow=0.;
  for(int i=0;i<4;i++){ float ag=uKw[i]; if(ag<0.) continue; float r=ag*.62, wv=.028+ag*.03, fade=exp(-ag*1.1);
    float g=exp(-pow((dd-r)/wv,2.)); sh+=g*.05*fade; glow+=g*fade; }
  float w=uW*(1.+.5*smoothstep(0.,.6,dd)), x=(dd-uPh-sh)/w;
  float s=abs(fract(x*.5)-.5)*2., aa=fwidth(x)*.5+.002; float band=smoothstep(.5-aa,.5+aa,s);
  vec3 wht=vec3(.96,.93,.87), acc=mix(vec3(.9,.06,.05),vec3(1.,.8,.04),uYel);
  /* snare: one ring band flips colours for a moment */
  float bi=floor(x*.5); float fl=uSn*step(abs(bi-uSnB),.5);
  vec3 col=mix(acc,wht,abs(band-fl));
  col=mix(col,col*1.25+vec3(.08,.03,.02),sat(glow)*.5);                   /* the shockwave front glows */
  col=mix(col,vec3(1.),uFl*.25);
  /* the figure: clean chrome pillow, black keyline, no sparkle */
  float m=smoothstep(px*.8,-px*.8,d), k=smoothstep(.0105+px,.0105,abs(d+.0015));
  col=mix(col,vec3(.02),k*(1.-m));
  if(d<.002){ float e=px*1.5;
    float hx=hgt(p+vec2(e,0.))-hgt(p-vec2(e,0.)), hy=hgt(p+vec2(0.,e))-hgt(p-vec2(0.,e));
    vec3 n=normalize(vec3(-vec2(hx,hy)/(2.*e)*.022,1.));
    float ca=cos(uSpin), sa=sin(uSpin); n.xz=mat2(ca,-sa,sa,ca)*n.xz;   /* the studio swings a little on the beat */
    vec3 R=reflect(vec3(0.,0.,-1.),n); vec3 c=env(R);
    c=c*(1.+c/8.)/(1.+c); c=pow(clamp(c,0.,1.),vec3(1./2.2));
    col=mix(col,c,m); }
  o=vec4(col,1.); }`;
const RINGS2 = RINGS + RINGS_MAIN;


/* exFlourish: Clint's 70s flourish (refs/flourish_target.png), drawn live so it can roam and its arms can reach and curl.
   Mirrored left/right (the drop flips it to four-way). Each element is a quadratic curve: lobes are fat gradient strokes that swell
   into a bulb, tendrils are cream lines that end in a dot; everything keeps a black keyline gap like the print. */
const NL = 6, NT = 7;
const FLOWER = `uniform vec4 uLa[${NL}], uLb[${NL}], uTa[${NT}], uTb[${NT}]; uniform vec3 uC; uniform float uRot, uQuad, uK, uFl, uHue, uT;
uniform vec3 uCA[${NL}], uCB[${NL}], uCC[${NL}];
vec2 bez(vec2 a, vec2 b, vec2 c, float t){ return mix(mix(a,b,t),mix(b,c,t),t); }
vec2 sdB(vec2 p, vec2 a, vec2 b, vec2 c){   /* distance to a quadratic curve and its parameter, by a 14-segment polyline */
  float bd=1e9, bt=0.; vec2 q0=a;
  for(int i=1;i<=14;i++){ float t1=float(i)/14.; vec2 q1=bez(a,b,c,t1); vec2 pa=p-q0, ba=q1-q0; float h=sat(dot(pa,ba)/dot(ba,ba)); float d=length(pa-ba*h);
    if(d<bd){ bd=d; bt=(float(i-1)+h)/14.; } q0=q1; }
  return vec2(bd,bt); }
const vec3 CREAM=vec3(.96,.92,.83), INK=vec3(.012,.01,.014);
vec3 hueRot(vec3 c, float a){ const vec3 k=vec3(.57735); float co=cos(a); return c*co+cross(k,c)*sin(a)+k*dot(k,c)*(1.-co); }
void main(){ vec2 p=UV(), px=vec2(1.5/uRes.y);
  vec2 q=p-uC.xy; q=rot(uRot)*q; q/=uC.z; float aa=fwidth(q.x)*1.2;
  q.x=abs(q.x); if(uQuad>.5) q.y=abs(q.y);
  vec3 col=INK;
  /* the sun disc behind it all */
  float dd=length(q-vec2(0.,.06))-.17; vec3 sun=mix(vec3(1.,.55,.05),vec3(.85,.1,.55),smoothstep(.28,-.1,q.y));
  sun=mix(sun,vec3(.1,.75,.9),smoothstep(-.05,-.2,q.y)); col=mix(col,sun,smoothstep(aa,-aa,dd));
  /* lobes, back to front */
  for(int i=0;i<${NL};i++){ vec2 b=sdB(q,uLa[i].xy,uLa[i].zw,uLb[i].xy); float t=b.y, r=mix(uLb[i].z,uLb[i].w,smoothstep(0.,1.,t))*(1.+.12*uK*t);
    float d=b.x-r;
    col=mix(col,INK,smoothstep(aa,-aa,d-.016));                                  /* keyline gap */
    vec3 c=mix(uCA[i],uCB[i],smoothstep(.0,1.,t)); c=hueRot(c,uHue);
    float sh=-d/max(r,.001), cream=step(.9,uCA[i].r*uCA[i].g*uCA[i].b+.1), cz=smoothstep(.15,.5,t)*(1.-cream);
    vec3 core=hueRot(mix(uCC[i],uCC[i]*1.5,t),uHue);                                           /* the curl's inner core: a second gradient */
    c=mix(c,core,smoothstep(.55*r-aa,.55*r+aa,-d)*cz);
    c=mix(c,INK,smoothstep(.011+aa,.011,abs(d+r*.55))*cz);                                              /* keyline round the core */
    c*=.82+.18*smoothstep(0.,.5,sh);
    col=mix(col,c,smoothstep(aa,-aa,d)); }
  /* cream tendrils with dot ends */
  for(int i=0;i<${NT};i++){ vec2 b=sdB(q,uTa[i].xy,uTa[i].zw,uTb[i].xy); float w=uTb[i].z*(1.-.25*b.y);
    float d=b.x-w, de=length(q-uTb[i].xy)-uTb[i].w*(1.+.35*uK); d=min(d,de);
    col=mix(col,INK,smoothstep(aa,-aa,d-.014));
    col=mix(col,CREAM,smoothstep(aa,-aa,d)); }
  /* centre bead and the dotted axes */
  float dc=length(q)-.055*(1.+.2*uK); col=mix(col,INK,smoothstep(aa,-aa,dc-.014)); col=mix(col,CREAM,smoothstep(aa,-aa,dc));
  for(int i=0;i<4;i++){ float fi=float(i); vec2 c1=vec2(1.02+fi*.07,0.), c2=vec2(0.,.5+fi*.065); float r1=.028-fi*.006;
    col=mix(col,CREAM,smoothstep(aa,-aa,length(q-c1)-r1)); col=mix(col,CREAM,smoothstep(aa,-aa,length(vec2(q.x,abs(q.y))-c2)-r1*.9)); }
  col=mix(col,vec3(1.)-col,uFl*.0)+uFl*.08;
  o=vec4(col,1.); }`;


/* flourish layout, right half (mirrored): [root x,y, ctrl x,y, end x,y, r0, r1] for lobes; [.., width, dot r] for tendrils */
const LOBES = [[.08, .2, .18, .5, .36, .38, .03, .15], [.2, .1, .55, .36, .82, .26, .03, .16], [.25, .0, .6, -.02, .98, .05, .02, .09], [.2, -.1, .55, -.36, .82, -.28, .03, .16], [.08, -.2, .2, -.5, .38, -.4, .03, .15], [.45, .44, .98, .5, .92, .2, .02, .065]];
const LCC = [[.4, .05, .55], [.04, .07, .3], [1, .55, .1], [.8, .08, .45], [.8, .12, .1], [0, 0, 0]];
const LCA = [[1, .55, .05], [.08, .82, .95], [.85, .1, .6], [1, .45, .05], [1, .78, .15], [.96, .92, .83]], LCB = [[.85, .1, .6], [.1, .1, .4], [1, .5, .08], [.5, .1, .72], [.95, .22, .12], [.96, .92, .83]];
const TENDS = [[.06, .06, .3, .06, .42, .2, .022, .042], [.06, .02, .45, .0, .62, .12, .02, .038], [.06, -.03, .4, -.06, .58, -.15, .021, .04], [.06, -.07, .25, -.08, .36, -.22, .022, .042], [.03, .1, .03, .25, .1, .33, .02, .036], [.03, -.1, .03, -.25, .1, -.33, .02, .036], [.55, .22, .75, .1, .9, .13, .016, .03]];

/* exStickers: a live version of his Sortof Yes collage cover. Panels slap in one per beat until the frame is packed, then live:
   the swirl panel flows, the checker waves, the pink splat's grain boils, neon outlines flicker on the hats, the wordmark sticker
   bounces on the kick. Every 16 beats the wall peels and re-slaps in the other layout. Drop = everything slams in at once. */
const NE = 8;
const COLL = `uniform vec4 uE[${NE}]; uniform float uA[${NE}]; uniform sampler2D tL, tS; uniform float uLogo, uT, uK, uHi, uFl, uSw;
const vec3 INK=vec3(.03,.025,.03), CREAM=vec3(.95,.9,.8), NEON=vec3(1.,.42,.12);
float sdBox(vec2 p, vec2 b, float r){ vec2 q=abs(p)-b+r; return length(max(q,0.))+min(max(q.x,q.y),0.)-r; }
float grain(vec2 p, float s){ return h21(floor(gl_FragCoord.xy/1.5)+floor(uT*9.)*17.); }   /* screen-space print grain */
vec2 loc(int i, vec2 p){ vec4 e=uE[i]; float a=uA[i]; float sc=mix(1.35,1.,sat(a))*(1.+.04*sin(a*9.)*(1.-sat(a))); return rot(e.w*(1.-.6*sat(a)))*(p-e.xy)/(sc*e.z); }
float sdFig(vec2 p){ vec2 ts=vec2(textureSize(tS,0)); vec2 q=p*vec2(ts.y/ts.x,1.)+.5; vec4 t=texture(tS,q); return (t.r*255.*256.+t.g*255.)/65535.*1.75-.25; }
float splat(vec2 p){ float d=length(p)-.18; for(int i=0;i<6;i++){ float a=float(i)*1.047+.3*sin(float(i)*3.1)+.15*sin(uT*.5+float(i));
  vec2 dir=vec2(cos(a),sin(a)); float L=.32+.1*sin(float(i)*2.3); vec2 q=p-dir*L; d=smin(d,length(q)-(.07+.03*sin(float(i)*1.7)),.12);
  vec2 pa=p, ba=dir*L; float h=sat(dot(pa,ba)/dot(ba,ba)); d=smin(d,length(pa-ba*h)-.045,.1); } return d+.012*(vnoise(p*30.+uT)-.5); }
vec3 neon(vec3 col, float d, float px){ float fl=.85+.15*sin(uT*31.)*uHi; col=mix(col,NEON*1.15,smoothstep(px*1.5,0.,abs(d))*fl); col+=NEON*exp(-abs(d)*55.)*.35*fl; return col; }
void main(){ vec2 p=UV(); float px=1./uRes.y; vec3 col=INK*(.8+.4*grain(p,180.));
  col*=1.-.25*smoothstep(.3,1.2,length(p*vec2(.7,1.)));
  for(int i=0;i<${NE};i++){ if(uA[i]<=.01) continue; vec2 q=loc(i,p); float al=sat(uA[i]*4.); float ps=px/uE[i].z; vec3 c=col;
    if(i==0){ float d=sdBox(q,vec2(.42,.3),.04); vec3 f=mix(vec3(.25,.2,1.),vec3(.55,.2,.95),q.y+.5)*(.75+.5*grain(q,140.)); c=mix(c,f,smoothstep(ps,-ps,d)); c=neon(c,d,ps); col=mix(col,c,al); }
    if(i==1){ float d=sdBox(q,vec2(.36,.2),.03); vec2 w=q+vec2(.04*sin(q.y*9.+uT*1.3),.05*sin(q.x*6.+uT*1.1+uSw)); vec2 g=w*vec2(9.,8.);
      float ch=step(0.,sin(g.x*PI)*sin(g.y*PI)); vec3 f=mix(INK,CREAM*.95,ch)*(.85+.25*grain(q,120.)); c=mix(c,f,smoothstep(ps,-ps,d)); c=neon(c,d,ps); col=mix(col,c,al); }
    if(i==2){ float d=sdBox(q,vec2(.6,.13),.03); vec2 w=q*vec2(2.,3.); w+=vec2(fbm2(w+uT*.18,4),fbm2(w*1.3-uT*.15+4.,4))*1.6;
      float b=fract(w.x*1.8+w.y*1.2+uT*.08); vec3 f=mix(mix(vec3(1.,.2,.6),vec3(.15,.35,1.),smoothstep(.1,.4,b)),mix(vec3(1.,.5,.1),vec3(.1,.85,.95),smoothstep(.6,.9,b)),smoothstep(.35,.65,b));
      f=mix(INK,f,smoothstep(.0,.04,abs(b-.5))*smoothstep(.0,.04,min(b,1.-b))); c=mix(c,f*(.85+.25*grain(q,140.)),smoothstep(ps,-ps,d)); c=neon(c,d,ps); col=mix(col,c,al); }
    if(i==3){ float d=splat(q); vec3 f=vec3(1.,.15,.75)*(.35+.9*step(.45,grain(q,90.)*.6+vnoise(q*14.)*.5)); c=mix(c,f,smoothstep(ps,-ps,d)); c=neon(c,d-.012,ps); col=mix(col,c,al); }
    if(i==4){ vec2 lu=q/vec2(1.,.5)+.5; float L=0.; if(all(greaterThan(lu,vec2(0.)))&&all(lessThan(lu,vec2(1.)))){ vec2 l=texture(tL,lu).rg; L=mix(l.r,l.g,uLogo); }
      vec3 f=c; f=mix(f,CREAM,smoothstep(.335,.355,L)); f=mix(f,INK,smoothstep(.425,.445,L)); f=mix(f,CREAM*(.92+.12*grain(q,160.)),smoothstep(.49,.51,L));
      col=mix(col,f,al); }
    if(i==5){ float d=sdBox(q,vec2(.36,.08),.02); c=mix(c,INK*1.5,smoothstep(ps,-ps,d)); for(int k=0;k<4;k++){ vec2 r=q-vec2(-.27+float(k)*.18,0.); float a=atan(r.y,r.x)+uT*(1.+uK), l=length(r);
        float sw=step(.5,fract(a/1.047+l*9.)); c=mix(c,CREAM,smoothstep(.055+ps,.055,l)*mix(1.,sw,step(.018,l))); } c=neon(c,d,ps); col=mix(col,c,al); }
    if(i==6){ for(int k=0;k<3;k++){ vec2 r=q-vec2(0.,.2-float(k)*.2); float ph=float(k)*.35+.15*sin(uT*.4); float m=smoothstep(ps,-ps,length(r)-.08)*smoothstep(-ps,ps,length(r-vec2(.08*(1.-2.*ph),.02))-.075);
        c=mix(c,CREAM,m); } col=mix(col,c,al); }
    if(i==7){ float d=sdFig(q*.5); float ln=smoothstep(ps*2.,0.,abs(d-.012))+smoothstep(ps*2.,0.,abs(d-.045))*.8+smoothstep(ps*2.,0.,abs(d-.08))*.6;
      vec3 vi=vec3(.6,.3,1.); c=c+vi*ln*(.8+.2*sin(uT*23.)*uHi)+vi*exp(-abs(d-.012)*60.)*.15; col=mix(col,c,al); } }
  col=mix(col,vec3(1.,.9,.8),uFl*.3);
  o=vec4(col,1.); }`;
/* two layouts (x, y, scale, rot): blue panel, checker, swirl strip, pink splat, wordmark, icon strip, moons, neon figure */
const LAY = [[[-.58, .1, .78, -.02], [.74, -.2, .7, .03], [.1, -.36, .72, 0], [.26, .1, .8, .2], [-.5, .1, .88, -.05], [-.74, -.4, .6, 0], [.64, .3, .55, -.2], [.98, .2, .6, 0]],
  [[.58, .12, .78, .02], [-.74, -.18, .7, -.03], [-.1, -.36, .72, 0], [-.26, .1, .8, -.3], [.5, .08, .88, .04], [.74, -.4, .6, 0], [-.64, .32, .55, .2], [-.98, .2, .6, 0]]];

export function ExitLive2(gx) {
  const pD = gx.program(build(DROPS, ["hash", "noise", "light"]), "exDrops");
  const pR = gx.program(build(RINGS2, ["hash", "noise", "light"]), "exSpiral");
  const pF = gx.program(build(FLOWER, []), "exFlourish");
  const pC = gx.program(build(COLL, ["hash", "noise", "sdf"]), "exStickers");
  const progs = [pD, pR, pF, pC];
  const spr = (x, v, tgt, f, z, dt) => { const w = 6.283 * f; v += (-w * w * (x - tgt) - 2 * z * w * v) * dt; return [x + v * dt, v]; };
  const IM = {}; let loaded = 0; for (const k of Object.keys(MASKS).filter(k => typeof MASKS[k] === "string")) { const im = new Image(); im.onload = () => { loaded++; }; im.src = MASKS[k]; IM[k] = im; }
  const tex = {}; const T = k => { if (!tex[k] && IM[k].complete && IM[k].naturalWidth) tex[k] = gx.texture(IM[k]); return tex[k]; };
  /* letter targets: points inside each logo, read once from the field */
  let PTS = null; const pts = () => { if (PTS) return PTS; const im = IM.logos; if (!im.complete || !im.naturalWidth) return null;
    const c = document.createElement("canvas"); c.width = im.naturalWidth; c.height = im.naturalHeight; const x = c.getContext("2d"); x.drawImage(im, 0, 0);
    const d = x.getImageData(0, 0, c.width, c.height).data; PTS = [[], []];
    for (let y = 0; y < c.height; y += 3) for (let i = 0; i < c.width; i += 3) { const o = (y * c.width + i) * 4; for (let ch = 0; ch < 2; ch++) if (d[o + ch] > 168) PTS[ch].push([i / c.width - .5, .5 - y / c.height]); }
    return PTS; };
  let dr = null, rg = null, fw = null, ck = null;
  const clips = {
    exStickers(Tg, a) { const S = a.S, t = a.now, hy = a.hy, bt = Math.floor(S.beat); if (!T("logos") || !T("figsdf")) return;
      if (!ck || ck.v !== a.v) ck = { v: a.v, lt: t, lb: bt, ld: S.drop, b0: bt, lay: a.v % 2, logo: Math.random() < .5 ? 0 : 1, A: Array(8).fill(0), V: Array(8).fill(0), on: Array(8).fill(0), order: [0, 3, 4, 1, 2, 6, 5, 7], k: 0, fl: 0 };
      const dt = Math.min(1 / 20, Math.max(1 / 240, t - ck.lt)); ck.lt = t;
      if (bt !== ck.lb) { ck.lb = bt; ck.k = 1; const n = bt - ck.b0;
        if (n % 16 === 0 && n > 0) { ck.lay = 1 - ck.lay; ck.logo = Math.random() < .5 ? 0 : 1; ck.on.fill(0); }      /* peel and re-slap */
        const nOn = Math.min(8, (n % 16) + 1); for (let i = 0; i < nOn; i++) { const e = ck.order[i]; if (!ck.on[e]) { ck.on[e] = 1; ck.A[e] = .02; ck.V[e] = 0; } }
        ck.V[4] += .7 * (.5 + hy); }
      if (S.drop < ck.ld - .5) { ck.on.fill(1); ck.A.fill(.02); ck.V.fill(0); ck.fl = 1; } ck.ld = S.drop;
      for (let i = 0; i < 8; i++) { if (!ck.on[i]) { ck.A[i] = Math.max(0, ck.A[i] - dt * 8); continue; } [ck.A[i], ck.V[i]] = spr(ck.A[i], ck.V[i], 1, 2.4, .32, dt); }
      ck.k *= Math.exp(-dt * 8); ck.fl *= Math.exp(-dt * 4);
      const L = LAY[ck.lay], E = []; L.forEach(e => E.push(e[0], e[1], e[2], e[3]));
      gx.pass(pC, Tg, { uRes: [Tg.w, Tg.h], uE: E, uA: ck.A, tL: tex.logos, tS: tex.figsdf, uLogo: ck.logo, uT: t, uK: ck.k, uHi: S.high || 0, uFl: ck.fl, uSw: hy }); },

    exFlourish(Tg, a) { const S = a.S, t = a.now, hy = a.hy, asp = Tg.w / Tg.h, bt = Math.floor(S.beat);
      if (!fw || fw.v !== a.v) { fw = { v: a.v, lt: t, lb: bt, ld: S.drop, cx: 0, cxv: 0, cy: 0, cyv: 0, sc: .2, scv: 0, ro: 0, rov: 0, k: 0, fl: 0, quad: 0, qT: -1, L: LOBES.map(() => ({ re: 0, rev: 0, cu: 0, cuv: 0 })), T: TENDS.map(() => ({ re: 0, rev: 0, cu: 0, cuv: 0 })) }; }
      const dt = Math.min(1 / 20, Math.max(1 / 240, t - fw.lt)); fw.lt = t; const bass = S.bass || 0, blah = (S.noteK === "blah" || S.noteK === "hold") && S.note > .05;
      if (bt !== fw.lb) { fw.lb = bt; fw.k = 1; const all = fw.L.concat(fw.T); all[(bt * 5) % all.length].rev += 2.5 + 2 * hy; all[(bt * 7 + 3) % all.length].cuv += (bt % 2 ? 1 : -1) * (1.5 + hy); }
      if (S.drop < fw.ld - .5) { fw.quad = 1; fw.qT = S.beat + 16; fw.fl = 1; fw.scv += 3; for (const e of fw.L.concat(fw.T)) e.rev += 4; } fw.ld = S.drop;
      if (fw.quad && S.beat > fw.qT) fw.quad = 0;
      const wx = Math.sin(t * .13) * .55 + Math.sin(t * .071 + 1) * .25, wy = Math.sin(t * .17 + 2) * .1;
      [fw.cx, fw.cxv] = spr(fw.cx, fw.cxv, wx * (asp - 1.6) / .6, .12, .9, dt); [fw.cy, fw.cyv] = spr(fw.cy, fw.cyv, wy, .15, .9, dt);
      [fw.sc, fw.scv] = spr(fw.sc, fw.scv, .78 + .06 * bass + .05 * hy, .6, .45, dt); [fw.ro, fw.rov] = spr(fw.ro, fw.rov, .07 * Math.sin(t * .09), .2, .8, dt);
      fw.k *= Math.exp(-dt * 6); fw.fl *= Math.exp(-dt * 4);
      const pack = (src, st, isL) => { const A = [], B = [];
        src.forEach((e, i) => { const s2 = st[i]; const n = Math.sin(t * (.21 + .05 * i) + i * 1.7), reT = .1 * bass + .08 * hy + .05 * n, cuT = .35 * n + (blah ? .6 * S.note * (i % 2 ? 1 : -1) : 0);
          [s2.re, s2.rev] = spr(s2.re, s2.rev, reT, .9, .35, dt); [s2.cu, s2.cuv] = spr(s2.cu, s2.cuv, cuT, .5, .4, dt);
          const [x0, y0, x1, y1, x2, y2] = e, k = 1 + s2.re, c = Math.cos(s2.cu * .5), sn = Math.sin(s2.cu * .5);
          const ex = x0 + (x2 - x0) * k, ey = y0 + (y2 - y0) * k, mx = x0 + (x1 - x0) * k, my = y0 + (y1 - y0) * k;   /* reach: the arm extends from its root */
          const cx2 = x0 + (mx - x0) * c - (my - y0) * sn, cy2 = y0 + (mx - x0) * sn + (my - y0) * c;                 /* curl: the control point swings */
          const ex2 = x0 + (ex - x0) * Math.cos(s2.cu * .18) - (ey - y0) * Math.sin(s2.cu * .18), ey2 = y0 + (ex - x0) * Math.sin(s2.cu * .18) + (ey - y0) * Math.cos(s2.cu * .18);
          A.push(x0, y0, cx2, cy2); B.push(ex2, ey2, e[6], e[7] * (isL ? 1 + .15 * fw.k * (i % 2) : 1)); });
        return [A, B]; };
      const [La, Lb] = pack(LOBES, fw.L, 1), [Ta, Tb] = pack(TENDS, fw.T, 0);
      gx.pass(pF, Tg, { uRes: [Tg.w, Tg.h], uLa: La, uLb: Lb, uTa: Ta, uTb: Tb, uCA: LCA.flat(), uCB: LCB.flat(), uCC: LCC.flat(), uC: [fw.cx, fw.cy, fw.sc], uRot: fw.ro, uQuad: fw.quad, uK: fw.k, uFl: fw.fl, uHue: .25 * Math.sin(t * .05 + a.v), uT: t }); },
    exDrops(Tg, a) { const S = a.S, t = a.now, hy = a.hy, P = pts(); if (!P || !T("logos")) return; const asp = Tg.w / Tg.h, LW = 1.75;
      if (!dr || dr.v !== a.v) { const R = (s => () => (s = (s * 16807) % 2147483647) / 2147483647)(a.v * 131 + 7);
        dr = { v: a.v, R, lt: t, lb: Math.floor(S.beat), ld: S.drop, b0: S.beat, cyc: -1, logo: 0, asm: 0, asmv: 0, fl: 0, hi: 0, d: [] };
        for (let i = 0; i < N; i++) dr.d.push({ x: (R() - .5) * asp * .8, y: (R() - .5) * .7, vx: 0, vy: 0, r0: .026 + .05 * Math.pow(R(), 1.6), g: i % 3, ph: R() * 6.28, pu: 0, tx: 0, ty: 0 }); }
      const dt = Math.min(1 / 20, Math.max(1 / 240, t - dr.lt)); dr.lt = t; const bt = Math.floor(S.beat);
      if (S.drop < dr.ld - .5) { dr.b0 = S.beat - 9.5; dr.cyc = -1; dr.fl = 1; dr.asmv += 6; } dr.ld = S.drop;
      const pb = S.beat - dr.b0, cyc = Math.floor(pb / 16), ph = pb - cyc * 16;
      if (cyc !== dr.cyc) { dr.cyc = cyc; dr.logo = dr.R() < .5 ? 0 : 1; const L = P[dr.logo]; for (const q of dr.d) { const k = L[(dr.R() * L.length) | 0]; q.tx = k[0] * LW; q.ty = k[1] * LW * .5; } }
      if (bt !== dr.lb) { dr.lb = bt; for (let i = 0; i < N; i++) if ((i + bt) % 2 === 0) dr.d[i].pu += .9 + .8 * hy; if (ph >= 14 && ph < 15) for (const q of dr.d) { const a2 = Math.atan2(q.y, q.x) + (dr.R() - .5); q.vx += Math.cos(a2) * (1.6 + dr.R()); q.vy += Math.sin(a2) * (1.6 + dr.R()); } }
      const gather = ph >= 8 && ph < 14, asmT = ph >= 10 && ph < 14 ? 1 : 0;
      [dr.asm, dr.asmv] = spr(dr.asm, dr.asmv, asmT, ph >= 14 ? 1.4 : .8, .75, dt); const asm = Math.max(0, Math.min(1.1, dr.asm));
      const bass = S.bass || 0;
      for (let i = 0; i < N; i++) { const q = dr.d[i]; let gx2, gy2;
        if (gather) { gx2 = q.tx; gy2 = q.ty; } else { const g = q.g, c = [Math.sin(t * .23 + g * 2.1) * asp * .3 + Math.sin(t * .11 + g) * .2, Math.sin(t * .31 + g * 4.2) * .22];
          const o = .1 + .07 * Math.sin(t * .4 + q.ph); gx2 = c[0] + Math.cos(q.ph + t * (.35 + .1 * g)) * o * (1 + i % 4 * .5); gy2 = c[1] + Math.sin(q.ph * 1.3 + t * (.3 + .1 * g)) * o * (1 + i % 4 * .5) * .8; }
        const w = gather ? 1.1 : .35; [q.x, q.vx] = spr(q.x, q.vx, gx2, w, .55, dt); [q.y, q.vy] = spr(q.y, q.vy, gy2, w, .55, dt);
        q.pu *= Math.exp(-dt * 7); }
      dr.fl *= Math.exp(-dt * 4); dr.hi += ((S.high || 0) * (.5 + hy) + (S.hatP || 0) * .7 - dr.hi) * Math.min(1, dt * 12);
      const D = []; for (const q of dr.d) D.push(q.x, q.y, q.r0 * (1 + .25 * q.pu + .25 * bass) * Math.max(.04, 1 - Math.max(0, Math.min(1, (asm - .2) / .7))), 0);
      gx.pass(pD, Tg, { uRes: [Tg.w, Tg.h], uD: D, tL: tex.logos, uAsm: asm, uLogo: dr.logo, uLP: [0, 0, LW], uHi: dr.hi, uFl: dr.fl, uDark: a.v % 2, uT: t }); },
    exSpiral(Tg, a) { const S = a.S, t = a.now, hy = a.hy; if (!T("figsdf") || !T("fighi") || !T("fighgt")) return;
      if (!rg || rg.v !== a.v) rg = { v: a.v, lt: t, lb: Math.floor(S.beat), ld: S.drop, ph: 0, sp: 0, spv: 0, w: .045, wv: 0, fl: 0, bu: 0, kw: [-1, -1, -1, -1], sn: 0, snB: 0, ls: 0, rot: 0, rotv: 0, bs: 0 };
      const dt = Math.min(1 / 20, Math.max(1 / 240, t - rg.lt)); rg.lt = t; const bt = Math.floor(S.beat);
      for (let i = 0; i < 4; i++) if (rg.kw[i] >= 0) { rg.kw[i] += dt; if (rg.kw[i] > 3) rg.kw[i] = -1; }
      if (bt !== rg.lb) { rg.lb = bt; rg.spv += .8 + 1.2 * hy; rg.kw.pop(); rg.kw.unshift(0); rg.rotv += (bt % 2 ? 1 : -1) * (.6 + hy); }   /* kick: a shockwave leaves the outline */
      if (S.snare && !rg.ls) { rg.sn = 1; rg.snB = Math.floor(((.18 + Math.random() * .2) - rg.ph) / (2 * rg.w)); } rg.ls = S.snare ? 1 : 0;
      if (S.drop < rg.ld - .5) { rg.spv += 6; rg.fl = 1; rg.bu = 1; } rg.ld = S.drop;
      const build = S.sect === "build" ? 1 : 0, pre = S.drop > 0 && S.drop < 99 ? 0 : 0;
      [rg.sp, rg.spv] = spr(rg.sp, rg.spv, 0, .9, .5, dt); [rg.rot, rg.rotv] = spr(rg.rot, rg.rotv, 0, 1.1, .45, dt);
      rg.ph += dt * (.07 + .05 * hy + .1 * build + .12 * Math.max(0, rg.sp));            /* rings flow off the figure; builds run faster */
      [rg.w, rg.wv] = spr(rg.w, rg.wv, .042 * (1 - .22 * build) * (1 - .45 * rg.bu), 1.4, .5, dt);   /* builds pack the rings tighter */
      rg.bs += ((S.bass || 0) - rg.bs) * Math.min(1, dt * 10);
      rg.fl *= Math.exp(-dt * 5); rg.bu *= Math.exp(-dt * .8); rg.sn *= Math.exp(-dt * 7);
      gx.pass(pR, Tg, { uRes: [Tg.w, Tg.h], tS: tex.figsdf, tH: tex.fighi, tG: tex.fighgt, uHB: MASKS.fighiBox, uPh: rg.ph, uW: rg.w, uT: t, uFl: rg.fl, uYel: a.v % 2, uBurst: rg.bu, uSc: 1, uBass: rg.bs, uKw: rg.kw, uSn: rg.sn, uSnB: rg.snB, uSpin: rg.rot * .25 }); },
  };
  const ok = n => progs.every(p => p.done && p.ok) && loaded >= 4;
  return { progs, ok, clips, logoTex: () => T("logos") };
}
