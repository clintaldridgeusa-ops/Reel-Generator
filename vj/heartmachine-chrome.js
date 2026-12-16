// Heart Machine, chrome + fluid pass (Dec 2026, Clint's third ref set): sharp GPU clips that tie the gritty print set together.
// One shared look: a black studio void, long softbox strips, a glossy black floor that mirrors everything, ACES tonemap in-shader
// (the decks are 8-bit display-referred). Accent rim light in the pass colour. All shapes are our own SDFs.
//   hmBox      — the Heart Machine: a heart glowing through its veins, clamp band + pistons, braided and red hoses, in a machined acrylic box
//   hmChrome   — liquid chrome heart with vessels; its right half is a circuit board with a chip; signals race the traces
//   hmInk      — stable-fluids ink in blood red / acid yellow / rust; kicks punch splats in, drops blow it apart
//   hmSigilChip— black chip with our engraved sigil; light pulses run out along the board traces on every beat
//   hmBone     — silver bone lattice (gyroid web) growing from a chip, mushrooms on stalks; creeps on the build, spreads on the drop
//   hmBillet   — a machined billet horn cabinet that explodes into its parts on the bass
//   hmArteries — a welded chromoly truss bent like a vascular system; glass sections pump red light on the beat
import { build } from "../glsl/chunks.js";
import { Fluid } from "../sim/fluid.js";

const CH = ["hash", "noise", "sdf", "rm", "cam", "light"];
export const STUDIO = `uniform float uP, uHy, uB, uDr, uPh, uBeatS, uV, uRot, uX; uniform vec3 uAcc;
const vec3 RED=vec3(1.,.07,.035);
vec3 env(vec3 d){ vec3 c=vec3(.0012)+vec3(.16,.16,.17)*pow(sat(d.y*.8+.35),2.)+vec3(.03)*sat(-d.z)+vec3(.11,.11,.12)*pow(sat(d.z),3.);   /* broad overhead gradient so polished metal shows its form */
  c+=softbox(d,normalize(vec3(0.,1.,.35)),vec2(1.7,.2),vec3(4.2));                       // long top strip
  c+=softbox(d,normalize(vec3(-1.,.2,.45)),vec2(.1,.9),vec3(1.7));                        // side strip
  c+=softbox(d,normalize(vec3(1.,.15,-.4)),vec2(.09,.9),uAcc*(1.4+4.*uP*uHy));            // accent rim strip, kicks with the music
  c+=softbox(d,normalize(vec3(.3,.5,1.)),vec2(.5,.07),vec3(2.5));                          // a thin front strip for the chrome to catch
  c+=vec3(.06)*smoothstep(.12,0.,abs(d.y))+vec3(.012)*max(-d.y,0.);                        // studio horizon and the floor's glow
  c+=softbox(d,normalize(vec3(-.55,.35,-1.)),vec2(.05,.7),vec3(2.2))+softbox(d,normalize(vec3(-.35,.35,-1.)),vec2(.05,.7),vec3(1.6));   /* twin back strips */
  c+=vec3(2.6)*smoothstep(.025,0.,abs(length(d.xz)-.42))*step(.85,d.y);                                                        /* overhead ring light */
  c+=softbox(d,normalize(vec3(.8,-.05,.6)),vec2(.5,.04),vec3(1.1,.75,.6));                                                      /* low warm kicker */
  c+=vec3(.05)*step(.92,fract(atan(d.x,d.z)*3.)) *smoothstep(.0,.3,d.y);                                                      /* dim panel seams round the room */
  return c; }
vec3 aces(vec3 x){ return clamp((x*(2.51*x+.03))/(x*(2.43*x+.59)+.14),0.,1.); }
vec3 outc(vec3 c, vec2 uv){ c*=1.-.3*dot(uv,uv); return pow(aces(c*1.15),vec3(1./2.2)); }
float sdRCone(vec3 p,vec3 a,vec3 b,float r1,float r2){ vec3 ba=b-a; float l2=dot(ba,ba), rr=r1-r2, a2=l2-rr*rr, il2=1./l2; vec3 pa=p-a; float y=dot(pa,ba), z=y-l2;
  vec3 xv=pa*l2-ba*y; float x2=dot(xv,xv), y2=y*y*l2, z2=z*z*l2, k=sign(rr)*rr*rr*x2; if(sign(z)*a2*z2>k) return sqrt(x2+z2)*il2-r2; if(sign(y)*a2*y2<k) return sqrt(x2+y2)*il2-r1; return (sqrt(x2*a2*il2)+y*rr)*il2-r1; }
float heartSD(vec3 p){ vec3 q=p; q.x=abs(q.x); q.z*=1.35; q.xy=rot(-.05)*q.xy;   // two lobes and a point, a little flattened front to back
  float d=smin(length(q-vec3(.12,.06,0.))-.21,sdRCone(q,vec3(.11,.03,0.),vec3(0.,-.34,0.),.2,.03),.12); return smin(d,length(q-vec3(0.,-.02,0.))-.2,.1); }
float sdBoxFrame(vec3 p,vec3 b,float e){ p=abs(p)-b; vec3 q=abs(p+e)-e;
  return min(min(length(max(vec3(p.x,q.y,q.z),0.))+min(max(p.x,max(q.y,q.z)),0.),length(max(vec3(q.x,p.y,q.z),0.))+min(max(q.x,max(p.y,q.z)),0.)),length(max(vec3(q.x,q.y,p.z),0.))+min(max(q.x,max(q.y,p.z)),0.)); }
vec3 metal(vec3 rd, vec3 n, float c, vec3 tint, float brush){ vec3 rf=reflect(rd,n); return env(normalize(rf+vec3(0.,brush*.12,0.)))*(1.-brush*.35)*tint*fres(c,.55); }   /* one env() per call: it is inlined at every call site */
`;
// floor reflection + fog + per-clip post; each clip supplies map(), shade(), floorGlow(), post()
const MAIN = (tmax, steps, fog, floorRef = .9) => `
uniform float uW; uniform vec2 uJit;
vec3 render(vec2 uv){ vec3 ro=uCamPos, rd=camRay(uv); vec3 col=env(rd)*.006; float tHit=1e9;
  vec2 h=march(ro,rd,${tmax.toFixed(1)},.9,${steps});
  if(h.x>0.){ vec3 p=ro+rd*h.x; tHit=h.x;
    if(h.y==9.){ vec3 n=vec3(0.,1.,0.), r=reflect(rd,n); vec2 h2=march(p+n*.004,r,9.,.9,64); vec3 rc=h2.x>0.&&h2.y!=9.?shade(p+r*h2.x,r,h2.y):env(r)*.015;
      float f=fres(max(dot(-rd,n),0.),.04); col=vec3(.0025)+rc*mix(.2,1.,f)*${floorRef.toFixed(2)}*exp(-length(p.xz)*.15)+floorGlow(p); }
    else col=shade(p,rd,h.y);
    col=mix(col,vec3(0.),1.-exp(-h.x*${fog.toFixed(3)})); }
  return post(col,ro,rd,tHit,uv); }
void main(){ vec2 uv=UV(); vec3 col=render(uv+uJit/uRes.y); col=aces(col*1.15)*(1.-.3*dot(uv,uv)); o=vec4(pow(col,vec3(1./2.2))*uW,1.); }`;

/* ---------------- hmBox: the Heart Machine ---------------- */
const BOX = STUDIO + `
const vec3 BC=vec3(0.,1.15,0.), BB=vec3(1.05,1.05,.72);
float glowK(){ return 1.5+uP*2.6*(.4+uHy)+3.5*exp(-uDr*2.); }
float heartAt(vec3 p){ float s=1.25*uBeatS; return heartSD((p-vec3(0.,1.2,0.))/s)*s; }
float hoses(vec3 p, float red){ float d=1e3; for(int i=0;i<4;i++){ float fi=float(i)-1.5; if(mod(float(i),2.)==red) continue;
    vec3 a=vec3(fi*.1,1.5,-.03*fi), m=vec3(fi*.22,1.9,.06*fi), e=vec3(fi*.34,2.4,0.); d=min(d,min(sdCap(p,a,m,red>.5?.03:.042),sdCap(p,m,e,red>.5?.03:.042)));
    d=min(d,sdCyl(p-a-vec3(0.,.03,0.),.06,.035)); } return d; }   // each hose has a metal fitting where it meets the heart
vec2 map(vec3 p){
  vec2 r=vec2(heartAt(p),1.);
  vec3 q=p-vec3(0.,1.12,0.);
  float band=max(abs(length(q.xz*vec2(1.,1.42))-.47)-.03,abs(q.y)-.075);                                   // the clamp band round the heart, outside it
  float pist=min(sdCap(q,vec3(.47,0.,0.),vec3(.97,0.,0.),.04),sdCap(q,vec3(-.47,0.,0.),vec3(-.97,0.,0.),.04));   // pistons out to the box walls
  float blk=min(sdRBox(q-vec3(.78,0.,0.),vec3(.1,.12,.12),.02),sdRBox(q+vec3(.78,0.,0.),vec3(.1,.12,.12),.02));
  r=opU(r,vec2(min(min(band,pist),blk),2.));
  vec3 b=p-BC; float fr=sdBoxFrame(b,BB,.04)-.004, corners=sdRBox(abs(b)-(BB-vec3(.1)),vec3(.14),.025);   // the machined frame and chamfered corner blocks
  r=opU(r,vec2(min(fr,corners),3.));
  r=opU(r,vec2(hoses(p,1.),4.)); r=opU(r,vec2(hoses(p,0.),6.));
  float base=min(sdCyl(p-vec3(0.,.17,0.),.64,.07),min(sdCyl(p-vec3(0.,.29,0.),.46,.05),sdCyl(p-vec3(0.,.5,0.),.07,.22)));
  r=opU(r,vec2(base,5.));
  r=opU(r,vec2(p.y,9.)); return r; }
vec3 shade(vec3 p, vec3 rd, float m){ vec3 n=calcN(p,.0015); float c=max(dot(-rd,n),0.); vec3 rf=reflect(rd,n); float g=glowK();
  vec3 hl=RED*g*1.4/(1.+dot(p-vec3(0.,1.2,0.),p-vec3(0.,1.2,0.))*5.);
  if(m==1.){ float v=ridged3(p*8.+vec3(0.,0.,uV*.3),4), vein=smoothstep(.5,.85,v);
    vec3 alb=mix(vec3(.3,.015,.015),vec3(.7,.06,.04),thick(p,-n,.06));
    vec3 col=alb*(.25+.9*max(dot(n,normalize(vec3(-.3,1.,.5))),0.))+env(rf)*fres(c,.045)*1.1;
    col+=RED*vein*g*2.2+RED*pow(1.-c,2.5)*g*.6; return col; }
  if(m==2.||m==3.||m==5.){ vec3 col=metal(rd,n,c,vec3(.86,.87,.9),.6)*1.5+hl*(m==3.?.6:1.2);
    if(m==5.){ col*=.75; float ring=smoothstep(.015,0.,abs(length(p.xz)-.52))*step(abs(p.y-.24),.025); col+=RED*ring*g*5.; }
    return col; }
  if(m==4.){ float br=.5+.5*sin(atan(p.x,p.z)*36.+p.y*90.); return vec3(.012)*(.4+br)+env(rf)*.05*br+hl*.25; }   // braided black hose
  if(m==6.){ return RED*g*(1.+.7*sin(p.y*24.-uX*10.))+env(rf)*fres(c,.04); }                                       // red glass tube, pumping
  return vec3(0.); }
vec3 floorGlow(vec3 p){ return RED*glowK()*.35*exp(-length(p.xz)*2.2); }
vec3 post(vec3 col, vec3 ro, vec3 rd, float tHit, vec2 uv){   // the acrylic box: front and back panes reflect the softboxes, their edges glow red
  vec3 b=ro-BC, iv=1./rd, t1=(-BB-b)*iv, t2=(BB-b)*iv, tn=min(t1,t2), tf=max(t1,t2); float tN=max(max(tn.x,tn.y),tn.z), tF=min(min(tf.x,tf.y),tf.z);
  if(tF>max(tN,0.)){ float g=.5+uP*1.4*uHy+5.*exp(-uDr*1.5);
    for(int s=0;s<2;s++){ float t=s==0?tN:tF; if(t<0.||t>tHit) continue; vec3 q=b+rd*t, aq=abs(q)/BB;
      vec3 n=aq.x>aq.y&&aq.x>aq.z?vec3(sign(q.x),0.,0.):aq.y>aq.z?vec3(0.,sign(q.y),0.):vec3(0.,0.,sign(q.z));
      float c=abs(dot(rd,n)); col=col*.93+env(reflect(rd,n))*fres(c,.05)*(s==0?.8:.25);
      vec2 f=n.x!=0.?q.yz/BB.yz:n.y!=0.?q.xz/BB.xz:q.xy/BB.xy; float e=max(abs(f.x),abs(f.y)); col+=RED*g*smoothstep(.88,1.,e)*.3*(s==0?1.:.6); } }
  return col; }
` + MAIN(14, 140, .03);

/* ---------------- hmChrome: chrome heart, half circuit board ---------------- */
const CHROME = STUDIO + `
vec3 toObj(vec3 p){ vec3 q=p-vec3(0.,1.25,0.); q.xz=rot(uRot)*q.xz; return q; }
float vessels(vec3 q){ float d=1e3;
  d=min(d,sdCap(q,vec3(-.1,.3,0.),vec3(-.14,.82,-.02),.075)); d=min(d,sdCap(q,vec3(.04,.32,.02),vec3(.05,.86,.0),.06));
  d=min(d,sdCap(q,vec3(.14,.3,-.04),vec3(.3,.74,-.06),.055)); d=min(d,sdCap(q,vec3(.3,.74,-.06),vec3(.52,.66,-.06),.05));   // the arch bends out to the side
  d=min(d,sdCap(q,vec3(-.22,.22,.05),vec3(-.36,.6,.1),.045));
  return d; }
float collars(vec3 q){ return min(min(sdTorus(q-vec3(-.14,.78,-.02),vec2(.08,.018)),sdTorus(q-vec3(.05,.82,0.),vec2(.065,.016))),sdTorus((q-vec3(.5,.66,-.06)).yxz,vec2(.055,.015))); }
vec2 map(vec3 p){ vec3 q=toObj(p); float s=1.95*uBeatS;
  float h=heartSD(q/s)*s; h=smin(h,vessels(q),.05);
  vec2 r=vec2(h,1.); r=opU(r,vec2(collars(q),2.));
  r=opU(r,vec2(sdRBox(q-vec3(.2,-.05,.34),vec3(.085,.085,.025),.006),3.));   // the chip on the circuit side
  r=opU(r,vec2(p.y+.0,9.)); return r; }
float traces(vec2 u, out float pulse){ vec2 g=floor(u), f=fract(u); float h=h21(g), d;
  d=h<.45?abs(f.y-.5):h<.9?abs(f.x-.5):abs(length(f-.5)-.2);
  pulse=exp(-fract(g.x*.37+g.y*.61-uX*1.6)*7.); return d; }
vec3 shade(vec3 p, vec3 rd, float m){ vec3 n=calcN(p,.0012); float c=max(dot(-rd,n),0.); vec3 q=toObj(p), nq=n; nq.xz=rot(uRot)*nq.xz;
  if(m==1.){ float side=smoothstep(-.02,.06,q.x)*smoothstep(-.1,.2,nq.z);   // circuit on the right front
    float pu; float d=traces(q.xy*13.+vec2(0.,q.z*4.),pu), line=smoothstep(.09,.04,d);
    vec3 chrome=metal(rd,n,c,vec3(1.05,1.06,1.1),.05)*1.7;
    vec3 board=vec3(.006)+env(reflect(rd,n))*.05; vec3 tr=metal(rd,n,c,vec3(.8),.2)+RED*pu*line*(.4+2.5*uP*uHy+3.*exp(-uDr*2.));
    vec3 col=mix(chrome,mix(board,tr,line),side);
    col+=RED*pow(1.-c,4.)*.18; return col; }
  if(m==2.) return metal(rd,n,c,vec3(.9),.4);
  if(m==3.){ vec3 col=vec3(.004)+env(reflect(rd,n))*.08; float pins=step(.5,fract((q.x+q.y)*60.)); col+=RED*(uP*uHy*2.+3.*exp(-uDr*2.))*step(.97,nq.z)*smoothstep(.04,.0,length(q.xy-vec2(.2,-.05))-.02); return col; }
  return vec3(0.); }
vec3 floorGlow(vec3 p){ return uAcc*.05*exp(-length(p.xz)*1.5); }
vec3 post(vec3 col, vec3 ro, vec3 rd, float tHit, vec2 uv){ return col; }
` + MAIN(14, 150, .025);

/* ---------------- hmSigilChip: engraved chip, signal traces ---------------- */
const CHIP = STUDIO + `
float sigil(vec2 u){ float d=abs(length(u)-.34)-.006;                       // ring, triangle, a thin inverted triangle, the eye circle
  vec2 t=u; t.y+=.04; float tri=max(abs(t.x)*.866+t.y*.5,-t.y)-.2; d=min(d,abs(tri)-.012);
  vec2 v=u; v.y=-v.y-.04; float tri2=max(abs(v.x)*.866+v.y*.5,-v.y)-.25; d=min(d,abs(tri2)-.004);
  d=min(d,abs(length(u-vec2(0.,.0))-.085)-.01); d=min(d,max(abs(u.x)-.004,abs(u.y)-.36)); return d; }
vec2 map(vec3 p){ vec2 r=vec2(p.y,9.);
  vec3 q=p; float slab=sdRBox(q-vec3(0.,.06,0.),vec3(.62,.06,.62),.015);
  float eng=sigil(q.xz/1.3)*1.3; slab=max(slab,-(max(eng-.004,-(q.y-.105))));   // grooves cut into the top face
  r=opU(r,vec2(slab,1.));
  vec3 pp=q; pp.xz=abs(pp.xz); if(pp.z>pp.x) pp.xz=pp.zx; pp.z=mod(pp.z+.025,.05)-.025;   // gull-wing pins on all four sides
  float pins=sdRBox(pp-vec3(.68,.02,0.),vec3(.07,.012,.011),.003); pins=max(pins,min(abs(q.z),abs(q.x))-.57); r=opU(r,vec2(pins,2.));
  float smd=1e3; for(int i=0;i<6;i++){ float a=float(i)*1.05+.4; vec2 c=vec2(cos(a),sin(a))*vec2(1.05,.95); smd=min(smd,sdRBox(q-vec3(c.x,.02,c.y),vec3(.05,.02,.03),.004)); }
  r=opU(r,vec2(smd,3.)); return r; }
float traceField(vec2 u, out float pulse){ vec2 a=abs(u); float horiz=step(a.y,a.x), coord=horiz>.5?u.y:u.x, along=horiz>.5?a.x:a.y;
  float lane=floor(coord/.055), fr=fract(coord/.055); float h=h11(lane+horiz*31.); float on=step(.25,h)*step(.72,along);
  float d=abs(fr-.5)*.055; pulse=exp(-abs(fract((along-uX*.9-h*3.)*.6)-.5)*30.)*on; return mix(1.,d,on); }
vec3 shade(vec3 p, vec3 rd, float m){ vec3 n=calcN(p,.001); float c=max(dot(-rd,n),0.); float g=uP*uHy*2.+3.*exp(-uDr*1.5);
  if(m==1.){ float eng=sigil(p.xz/1.3)*1.3, cut=smoothstep(.006,.0,eng)*step(.1,p.y);
    vec3 col=vec3(.006)+env(reflect(rd,n))*.12*(1.-cut)+metal(rd,n,c,vec3(.75),.7)*cut*.8;
    col+=uAcc*cut*(.15+g*.9); col+=vec3(.02)*fbm2(p.xz*30.,3); return col; }
  if(m==2.||m==3.) return metal(rd,n,c,vec3(.82),.3)+(m==3.?vec3(.01):vec3(0.));
  return vec3(0.); }
vec3 floorGlow(vec3 p){ float pu; float d=traceField(p.xz,pu); float line=smoothstep(.006,.002,d); return vec3(.18)*line*.25+line*uAcc*pu*(1.+3.*uP+4.*exp(-uDr*1.5)); }
vec3 post(vec3 col, vec3 ro, vec3 rd, float tHit, vec2 uv){ return col; }
` + MAIN(10, 120, .04, .5);

/* ---------------- hmBone: bone mycelium lattice ---------------- */
const BONE = STUDIO + `
float gyr(vec3 p){ return dot(sin(p),cos(p.yzx)); }
float growR(){ return .5+uHy*.4+.45*exp(-uDr*1.2); }
vec2 map(vec3 p){ vec3 q=p-vec3(0.,1.15,0.); q.xz=rot(uRot)*q.xz;
  float env2=length(q*vec3(.75,1.,1.6))-growR();                      // a wide, flat envelope like a moth's wings
  float web=abs(gyr(q*6.+vec3(0.,uV*.1,0.)))/6.-.016-.01*uB-.007*uP*uHy;   // thin bone web; the kick swells it
  float bone=max(web,env2); bone=max(bone,-(length(q)-.16));             // clear the chip
  vec2 r=vec2(bone,1.);
  r=opU(r,vec2(length(q)-.085-.02*uP*uHy,2.));                          // a red-hot core in the middle; its light comes out through every hole
  r=opU(r,vec2(p.y,9.)); return r; }
vec3 shade(vec3 p, vec3 rd, float m){ vec3 n=calcN(p,.0012); float c=max(dot(-rd,n),0.); float ao=calcAO(p,n,.03);
  if(m==1.){ vec3 key=normalize(vec3(-.3,1.,.6)); float dif=.3+.7*sat(dot(n,key)*.6+.4);   // pearl: soft wrapped light, an iridescent sheen that shifts with the view angle, one broad soft highlight
    vec3 iri=.5+.5*cos(6.2832*(vec3(0.,.33,.67)+(1.-c)*1.15+n.y*.18+uV*.02));
    vec3 base=mix(vec3(.86,.84,.8),iri*vec3(1.,.95,.98),.22+.4*pow(1.-c,1.5));
    base*=.93+.07*sin(length(p-vec3(0.,1.15,0.))*150.+gyr(p*24.)*2.);   // nacre growth lines
    vec3 Rf=reflect(rd,n); float w=sin(16.*Rf.x+5.*sin(8.*Rf.y+uV*.7)+uV*1.3+3.*uB), pat=smoothstep(.45,.95,w)*smoothstep(-.3,.5,Rf.y);   // the light boards around it run a moving marbled pattern; it slides across the pearl
    vec3 col=base*dif*ao*.36+vec3(1.,.97,.95)*pow(sat(dot(Rf,key)),18.)*.2*ao+mix(vec3(1.,.93,.95),RED,.78+.2*sin(uV*.3))*pat*(.45+.5*uP*uHy)*ao;
    col+=vec3(1.,.85,.9)*pow(1.-c,4.)*.12*ao; col+=uAcc*pow(1.-c,3.)*.12*uP*uHy;
    vec3 lc=vec3(0.,1.15,0.)-p; float ld=length(lc); float core=(1.2+3.*uP*uHy+uB*.8+5.*exp(-uDr*1.5))/(1.+ld*ld*14.);   // the core lights the lattice from inside: hot red on faces that see it, glowing through the thin web
    col+=RED*core*(sat(dot(n,lc/ld))*1.4+.35)*(.6+.4*ao); return col; }
  if(m==3.){ vec3 col=metal(rd,n,c,vec3(.95,.94,.92),.5)*ao+vec3(.09,.085,.08)*(.3+max(dot(n,normalize(vec3(-.3,1.,.6))),0.))*ao; col+=uAcc*pow(1.-c,3.)*.5*(.3+uP*uHy); return col; }
  if(m==2.){ return RED*(3.+6.*uP*uHy+uB*3.+12.*exp(-uDr*1.5)); }
  return vec3(0.); }
vec3 floorGlow(vec3 p){ return RED*(.03+.08*uP*uHy)*exp(-length(p.xz)*1.4); }
vec3 post(vec3 col, vec3 ro, vec3 rd, float tHit, vec2 uv){ return col; }
` + MAIN(12, 150, .03, .6);

/* ---------------- hmBillet: machined horn cabinet, exploding ---------------- */
const BILLET = STUDIO + `
vec2 map(vec3 p){ vec2 r=vec2(p.y,9.); vec3 q=p-vec3(0.,.75,0.); q.xz=rot(uRot)*q.xz; float ex=uX;
  float cab=sdRBox(q,vec3(.42,.7,.5),.03);
  vec3 hq=q-vec3(0.,.3,.5); float dz=sat(-hq.z/.55); float horn=sdBox2(hq.xy,mix(vec2(.36,.24),vec2(.04,.03),dz)); cab=max(cab,-max(horn,-(hq.z+.55)));   // pyramid horn cut into the face
  vec3 lq=q-vec3(0.,-.32,.5); cab=max(cab,-max(length(lq.xy)-.3,-(lq.z+.25)));                                     // LF cavity
  r=opU(r,vec2(cab,1.));
  vec3 dq=q-vec3(0.,-.32,.5+ex*.45); float cone=max(abs(length(dq.xy)*.45-(dq.z+.08))-.008,length(dq.xy)-.28); cone=min(cone,sdTorus(dq.xzy,vec2(.28,.022)));
  r=opU(r,vec2(cone,2.));
  vec3 mq=q-vec3(0.,-.32,.5+ex*.95); r=opU(r,vec2(min(sdCyl(mq.xzy,.14,.06),sdCyl(mq.xzy-vec3(0.,.09,0.),.06,.05)),1.));   // magnet
  vec3 cq=q-vec3(0.,.3,.62+ex*.7); r=opU(r,vec2(min(sdCyl(cq.xzy,.08,.07),sdTorus(cq.xzy,vec2(.08,.012))),1.));             // compression driver
  vec3 gq=q-vec3(0.,0.,.58+ex*1.35); float grille=max(sdRBox(gq,vec3(.4,.68,.012),.01),-sdRBox(gq-vec3(0.,.3,0.),vec3(.3,.18,.05),.02));
  vec2 gc=mod(gq.xy+.03,.06)-.03; grille=max(grille,-(length(gc)-.018)); r=opU(r,vec2(grille*.45,3.));   /* the perforations break the bound, so step short */
  r=opU(r,vec2(sdCyl((q-vec3(sign(q.x)*.37,sign(q.y)*.65,.52)).xzy,.018,.012),4.));   // torx screws in the corners
  return r; }
vec3 shade(vec3 p, vec3 rd, float m){ vec3 n=calcN(p,.0012); float c=max(dot(-rd,n),0.); float ao=calcAO(p,n,.04);
  if(m==1.){ vec3 col=(metal(rd,n,c,vec3(.95,.96,1.),.35)*2.2+vec3(.035)*(.5+.5*n.y))*ao; float brush=.9+.1*sin(dot(p,vec3(300.,0.,170.))); return col*brush; }
  if(m==2.){ vec3 col=vec3(.008)+env(reflect(rd,n))*.2; float rings=.5+.5*sin(length(p.xy-vec2(0.,.43))*160.); col+=vec3(.01)*rings; col+=uAcc*uB*.4*pow(1.-c,2.); return col*ao; }
  if(m==3.) return metal(rd,n,c,vec3(.8,.81,.85),.5)*ao*1.3;
  return metal(rd,n,c,vec3(.6),.2); }
vec3 floorGlow(vec3 p){ return uAcc*.03*exp(-length(p.xz)*1.4); }
vec3 post(vec3 col, vec3 ro, vec3 rd, float tHit, vec2 uv){ return col; }
` + MAIN(12, 140, .03, .7);

/* ---------------- hmArteries: welded chromoly truss, alive ---------------- */
const ARTS = STUDIO + `
vec3 bend(vec3 p){ p.y+=sin(p.x*.9+uV*.6)*.35*(.4+uB)+sin(p.x*2.3-uV)*.08; p.z+=cos(p.x*.7+uV*.4)*.4; return p; }
float truss(vec3 p, out float glassy){ vec3 q=bend(p-vec3(0.,1.2,0.)); float cell=.7; float id=floor(q.x/cell+.5); vec3 c=q; c.x-=id*cell;
  vec3 A=vec3(-cell*.5,.25,.22), B=vec3(cell*.5,.25,.22), C=vec3(-cell*.5,-.25,.0), D=vec3(cell*.5,-.25,0.), E=vec3(-cell*.5,.25,-.22), F=vec3(cell*.5,.25,-.22);
  float r=.045; float chords=min(min(sdCap(c,A,B,r),sdCap(c,C,D,r)),sdCap(c,E,F,r));
  float diag=min(min(sdCap(c,A,D,r*.8),sdCap(c,E,D,r*.8)),min(sdCap(c,A,E,r*.7),sdCap(c,B,F,r*.7)));
  float welds=min(min(length(c-A),length(c-E)),length(c-C))-r*1.7;
  glassy=step(.7,h11(id))*step(diag,chords)*0.+step(chords,diag)*step(.6,h11(id*1.7));   // some chord bays are glass
  return min(min(chords,diag),welds); }
vec2 map(vec3 p){ float g; float d=truss(p,g); vec2 r=vec2(d,1.+g); r=opU(r,vec2(p.y,9.)); return r; }
vec3 shade(vec3 p, vec3 rd, float m){ vec3 n=calcN(p,.0012); float c=max(dot(-rd,n),0.);
  vec3 q=bend(p-vec3(0.,1.2,0.)); float pump=exp(-fract(q.x*.35-uX*.5)*5.)*(.4+2.*uP*uHy)+3.*exp(-uDr*1.5);
  if(m==2.) return RED*(.5+pump*2.)+env(reflect(rd,n))*fres(c,.05);   // glass bay: blood light pumping along the line
  vec3 col=metal(rd,n,c,vec3(.95,.95,.98),.15)*1.4+vec3(.02); col+=RED*pump*.25*pow(1.-c,2.); return col; }
vec3 floorGlow(vec3 p){ return RED*.03*exp(-abs(p.z)*1.5); }
vec3 post(vec3 col, vec3 ro, vec3 rd, float tHit, vec2 uv){ return col; }
` + MAIN(16, 130, .06, .6);

/* ---------------- hmInk: fluid display ---------------- */
const INK = `uniform sampler2D tDye; uniform float uP, uHy;
vec3 aces(vec3 x){ return clamp((x*(2.51*x+.03))/(x*(2.43*x+.59)+.14),0.,1.); }
void main(){ vec2 e=1./uRes; vec3 d=texture(tDye,vUv).rgb; float a=dot(d,vec3(.33));
  float gx=dot(texture(tDye,vUv+vec2(e.x*2.,0.)).rgb-texture(tDye,vUv-vec2(e.x*2.,0.)).rgb,vec3(.33)), gy=dot(texture(tDye,vUv+vec2(0.,e.y*2.)).rgb-texture(tDye,vUv-vec2(0.,e.y*2.)).rgb,vec3(.33));
  vec3 n=normalize(vec3(-gx*3.,-gy*3.,1.)); float spec=pow(max(dot(reflect(vec3(0.,0.,-1.),n),normalize(vec3(-.4,.6,1.))),0.),60.);   // glossy wet highlight
  vec3 col=d*.9+vec3(spec)*min(a*2.,1.)*1.4+vec3(.002); col*=1.-.3*dot(vUv-.5,vUv-.5)*2.;
  o=vec4(pow(aces(col),vec3(1./2.2)),1.); }`;

const hex = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16) / 255);
const ACC = ["#e81c1c", "#ffd21e", "#ff5a1a"].map(hex);
const INKC = [[.9, .03, .02], [1, .7, .02], [1, .25, .02], [.5, .01, .01]];

export function HeartMachineChrome(gx, skip = []) {
  const P = (src, nm) => skip.includes(nm) ? null : gx.program(build(src, CH), nm);   // clips replaced elsewhere (hero models) are not compiled
  const pBox = P(BOX, "hmBox"), pChrome = P(CHROME, "hmChrome"), pChip = P(CHIP, "hmSigilChip"), pBone = P(BONE, "hmBone"), pBillet = P(BILLET, "hmBillet"), pArt = P(ARTS, "hmArteries");
  const pInk = gx.program(build(INK, ["hash"]), "hmInk");
  const fluid = new Fluid(gx, 128, 58, 960, 432), getFluid = () => fluid, fluidProgs = fluid.progs;   // built up front so its programs compile in parallel with the rest
  const beat2 = ph => Math.exp(-ph * 9) + .6 * (ph > .2 ? Math.exp(-(ph - .2) * 9) : 0);
  const common = (T, a, extra) => ({ uRes: [T.w, T.h], uTime: a.now, uFrame: 0, uP: a.P, uHy: a.hy, uB: a.b, uDr: a.S.drop < 900 ? a.S.drop : 99, uPh: a.phase, uAcc: ACC[a.v % 3], uV: a.now, uRot: 0, uX: a.beat + a.phase, uBeatS: 1, ...extra });
  const cam = (pos, ta, focal = 1.6, roll = 0) => ({ uCamPos: pos, uCamTa: ta, uCamLens: [focal, roll] });
  const shake = (a, k) => { const d = a.S.drop < 900 ? Math.exp(-a.S.drop * 4) : 0, s = (a.P * a.hy * .015 + d * .06) * k; return [(Math.random() - .5) * s, (Math.random() - .5) * s, 0]; };
  const add = (u, v) => u.map((x, i) => x + v[i]);
  // supersampling as two cheap passes (a 2-sample loop in one shader doubles the inlined raymarch and the compile time)
  const rm = (p, T, a, u) => { if ((a.aa || 1) < 2) return gx.pass(p, T, { ...u, uW: 1, uJit: [0, 0] });
    gx.pass(p, T, { ...u, uW: .5, uJit: [.25, -.25] }); gx.pass(p, T, { ...u, uW: .5, uJit: [-.25, .25] }, "add"); };
  let lastBeat = -1, lastDrop = 999, boneT0 = 0, boneLast = -9;
  const clips = {
    hmBox(T, a) { const o = Math.sin(a.now * .13) * .5, R = 5.4 - a.hy * .5 - a.P * .08;
      rm(pBox, T, a, { ...common(T, a, { uBeatS: 1 + beat2(a.phase) * (.04 + .06 * a.hy), uAcc: ACC[0] }), ...cam(add([Math.sin(o) * R, 1.35 + Math.sin(a.now * .21) * .18, Math.cos(o) * R], shake(a, 1)), [0, 1.15, 0], 1.5) }); },
    hmChrome(T, a) { const R = 3.2 - a.hy * .3;
      rm(pChrome, T, a, { ...common(T, a, { uBeatS: 1 + beat2(a.phase) * .05 * (.5 + a.hy), uRot: -.5 + Math.sin(a.now * .25) * .45 }), ...cam(add([.3, 1.45, R], shake(a, 1)), [0, 1.3, 0], 1.7) }); },
    hmSigilChip(T, a) { const t = a.now * .08;
      rm(pChip, T, a, { ...common(T, a), ...cam(add([Math.sin(t) * 1.2, 2.1 - a.hy * .3, 1.4 + Math.cos(t) * .3], shake(a, .6)), [0, 0, 0], 1.45, Math.sin(a.now * .1) * .08) }); },
    hmBone(T, a) { if (a.now - boneLast > .6) boneT0 = a.now; boneLast = a.now;   // each time it comes up: a slow push from the full form into the lattice, like the heart dive
      const u = Math.min(1, (a.now - boneT0) / 11), e = u * u * (3 - 2 * u), z = 4.2 - 3.35 * e - a.hy * .2 * (1 - e), x = Math.sin(a.now * .11) * .25 * e;
      rm(pBone, T, a, { ...common(T, a, { uRot: Math.sin(a.now * .15) * .5 * (1 - .6 * e) }), ...cam(add([x, 1.3 - .12 * e, z], shake(a, .8 * (1 - .7 * e))), [x * .3, 1.15, 0], 1.6 - .25 * e) }); },
    hmBillet(T, a) { const d = a.S.drop < 900 ? a.S.drop : 99, ex = Math.min(1.4, a.b * .45 + a.P * .12 * a.hy + (d < 4 ? Math.exp(-d * .8) * .9 : 0));
      rm(pBillet, T, a, { ...common(T, a, { uRot: -.4 + Math.sin(a.now * .12) * .25, uX: ex }), ...cam(add([.9, 1.05, 3.3], shake(a, .7)), [.2, .75, 0], 1.6) }); },
    hmArteries(T, a) { const x = a.now * (.25 + .5 * a.hy);
      rm(pArt, T, a, { ...common(T, a), ...cam(add([x, 1.4 + Math.sin(a.now * .3) * .2, 1.9], shake(a, 1)), [x + 1.2, 1.15, 0], 1.45, Math.sin(a.now * .2) * .1) }); },
    hmInk(T, a) { const F = getFluid(), c = { uRes: [128, 58], uTime: a.now, uFrame: 0 }, S = a.S, bt = Math.floor(S.beat);
      const col = k => INKC[k % INKC.length].map(x => x * (1.2 + a.hy));
      if (S.drop < lastDrop - .5) for (let k = 0; k < 9; k++) { const an = k / 9 * Math.PI * 2; F.splat(c, .5, .5, Math.cos(an) * 900, Math.sin(an) * 900, col(k), .006); }
      lastDrop = S.drop;
      if (bt !== lastBeat) { lastBeat = bt; const n = a.hy > .55 ? 2 : 1; for (let k = 0; k < n; k++) { const x = Math.random(), y = Math.random(), an = Math.random() * 6.28, sp = 250 + 500 * a.hy;
        F.splat(c, x, y, Math.cos(an) * sp, Math.sin(an) * sp, col(bt + k), .0016 + .002 * a.hy); } }
      F.splat(c, .02, .5 + Math.sin(a.now * .7) * .3, 60 + 300 * a.b, Math.sin(a.now) * 60, col(2).map(x => x * .05 * a.b), .0012);
      F.step(c, 1 / 60, { curl: 18 + 20 * a.hy, iters: 16, velDiss: .25, dyeDiss: .35 + (S.sect === "breakdown" ? .8 : 0) });
      gx.pass(pInk, T, { uRes: [T.w, T.h], uTime: a.now, uFrame: 0, tDye: F.dye.read, uP: a.P, uHy: a.hy }); },
  };
  // each clip joins the pool once its own programs have finished compiling (the board itself starts on the 2D clips)
  const need = { hmBox: [pBox], hmChrome: [pChrome], hmSigilChip: [pChip], hmBone: [pBone], hmBillet: [pBillet], hmArteries: [pArt], hmInk: [pInk, ...fluidProgs] };
  const ok = n => !skip.includes(n) && (need[n] || []).every(p => p.done && p.ok);
  return { progs: [pBox, pChrome, pChip, pBone, pBillet, pArt, pInk, ...fluidProgs].filter(Boolean), ok, clips };
}
