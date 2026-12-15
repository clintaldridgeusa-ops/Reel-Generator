// 01 SPORE CATHEDRAL — a nave grown, not built. Raymarched fungal vault, translucent gills, volumetric light, GPU spores.
import { build } from "../glsl/chunks.js";
import { Particles } from "../sim/particles.js";
import { Camera } from "../core/camera.js";
const SCENE = build(`
uniform float uGlow, uBay, uHaze;
float CZ=2.4;
// pointed vault: two arcs whose centers sit off-axis meet at the apex
float archR(vec3 p, out float th){ float ax=abs(p.x); vec2 q=vec2(ax+1.25,p.y+.6); th=atan(q.y,q.x); return length(q); }
vec2 map(vec3 p){
  float th; float r=archR(p,th); float zi=floor(p.z/CZ+.5); float lz=p.z-zi*CZ;
  float n=fbm3(p*vec3(1.3,1.3,.6),3);
  // shell: everything outside radius 3.7 is solid tissue
  float shell=3.75-r+n*.08;
  // gills: transverse plates hung from the vault like the underside of a cap, edges rippled; light leaks between them
  float gs=.15; float gz=abs(fract(p.z/gs+.5)-.5)*gs; float hang=r-(2.95+.28*sin(th*6.+p.z*.55)+.18*n+.1*sin(p.z*3.1+th*13.));
  float gill=max(gz-.005-.012*smoothstep(3.,3.7,r), -hang);
  // ribs: thick organic arches every bay
  float rib=max(abs(r-3.55)-.24-.06*n, abs(lz)-.2-.05*sin(r*9.+p.y*3.)); rib=smin(rib, sdCap(vec3(abs(p.x),p.y,lz),vec3(2.35,-2.,0.),vec3(2.45,-.4,0.),.2+.04*n),.3);
  float floorD=p.y+2.+.03*fbm3(p*vec3(1.,0.,1.)*6.,2);
  vec2 d=vec2(shell,1.); d=opU(d,vec2(gill*.7,2.)); d=opU(d,vec2(rib*.8,3.)); d=opU(d,vec2(floorD,4.));
  return d; }
float gillHang(vec3 p){ float th; float r=archR(p,th); float n=fbm3(p*vec3(1.3,1.3,.6),3); return r-(2.95+.28*sin(th*6.+p.z*.55)+.18*n+.1*sin(p.z*3.1+th*13.)); }
// light shafts fall through the apex slit of each bay
float shaft(vec3 x){ float zi=floor(x.z/CZ+.5); float lz=x.z-zi*CZ; vec3 L=normalize(vec3(.18,1.,.32)); float k=(3.05-x.y)/L.y; vec3 s=x+L*k;
  float lzs=s.z-floor(s.z/CZ+.5)*CZ; float base=smoothstep(.34,.12,abs(s.x))*smoothstep(.85,.55,abs(lzs))*(.6+.4*gnoise(vec3(s.xz*3.,uTime*.2)));
  vec3 g=x+L*((2.9-x.y)/L.y); float slit=smoothstep(.02,.05,abs(fract(g.z/.15+.5)-.5)*.15); return base*(x.y<2.9?mix(.35,1.,slit):1.); }
float myc(vec2 p){ vec2 w=worley3(vec3(p*1.6,0.)).xy; float e=w.y-w.x; return smoothstep(.06,.0,e); }
void main(){ vec2 uv=UV(); vec3 ro=uCamPos, rd=camRay(uv);
  vec3 sun=normalize(vec3(.18,1.,.32)); vec3 warm=vec3(1.,.78,.5), cool=vec3(.25,.5,.55), cy=vec3(.15,.9,.8);
  vec2 h=march(ro,rd,40.,.85,140); float t=h.x<0.?40.:h.x; vec3 col=vec3(0.);
  // the far end of the nave glows: a doorway of light
  vec3 endC=warm*2.2*exp(-length(uv-vec2(0.,.05))*3.)+cool*.01;
  if(h.x>0.){ vec3 p=ro+rd*t, n=calcN(p,.002); float ao=calcAO(p,n,.06); vec3 v=-rd;
    float lit=shaft(p)*softShadow(p+n*.01,sun,8.,6.); float fresn=fres(max(dot(n,v),0.),.04);
    float endL=exp(-max(0.,p.z-(ro.z-22.))*0.)*.0; vec3 toEnd=normalize(vec3(0.,0.,-1.));
    vec3 alb; vec3 c;
    float edge=pow(1.-abs(dot(n,v)),3.); float door=exp(-.06*abs(p.z-(ro.z-26.)))*.0+1.;
    float depthFade=exp(-.05*t);
    if(h.y==2.){ // gill tissue: dark faces, glowing translucent edges, veins lit by the shafts
      alb=vec3(.8,.7,.55)*(.7+.4*fbm3(p*vec3(18.,2.,18.),3));
      float hg=gillHang(p); float frill=exp(-max(hg,0.)*14.); float pulse=exp(-pow(fract(p.z*.08+uBay)-.5,2.)*60.);
      vec3 fc=mix(warm,cy,.35+.35*sin(p.z*.3+uTime*.2));
      c=alb*(ao*(cool*.012+lit*warm*1.1))+warm*edge*(.12+lit*1.2)*.9+alb*warm*.35*thick(p,n,.03)*lit+fc*frill*(.12+.9*pulse*uGlow)*depthFade; }
    else if(h.y==4.){ alb=mix(vec3(.02,.025,.02),vec3(.07,.065,.04),fbm3(p*4.,3)); vec2 w=worley3(vec3(p.xz*1.4,0.)).xy; float m=smoothstep(.035,.0,w.y-w.x);
      float wave=exp(-pow(fract(p.z*.08+uBay)-.5,2.)*80.); c=alb*(cool*.04+lit*warm*1.2)*ao+cy*m*(.03+1.2*wave*uGlow);
      c+=softbox(reflect(rd,n),toEnd,vec2(.25,.15),warm*.5)*fresn*1.2; }
    else { alb=vec3(.3,.26,.2)*(.65+.5*fbm3(p*vec3(6.,6.,2.),4)); c=alb*ao*(cool*.02+lit*warm*1.2*max(dot(n,sun),0.))+warm*edge*.15*(.3+lit); }
    col=c; } else col=endC;
  // haze: the air is thick with spores; integrate light along the ray (shafts + doorway) with forward scattering
  float acc=0., accE=0.; int N=40; float dt=min(t,26.)/float(N); float jt=h21(gl_FragCoord.xy+fract(uTime)*71.)*dt;
  for(int i=0;i<40;i++){ vec3 x=ro+rd*(jt+dt*float(i)); float den=.5+.5*fbm3(x*.7+vec3(0.,uTime*.05,0.),2); acc+=shaft(x)*den*dt; accE+=den*dt*.02; }
  float ph=hgPhase(dot(rd,sun),.55)*6.+.3; col=col*exp(-.03*t)+(warm*acc*.38*ph+cool*accE*.05+endC*accE*.4)*uHaze;
  o=vec4(col,t); }`, ["hash", "noise", "sdf", "rm", "cam", "light"]);
export default {
  id: "cathedral", n: "01", title: "SPORE CATHEDRAL", energy: .45, phrase: 64,
  concept: "A nave grown instead of built. Pointed vaults of translucent gill tissue are lit through the apex like stained glass. Spores ride the air currents, and the mycelium under the floor carries each kick down the aisle as light.",
  tech: "SDF raymarching, organic displacement, translucency (thickness probe), soft shadows, volumetric shafts with Henyey-Greenstein phase, Worley mycelium, 65k GPU spores in curl noise, cinematic dolly + DOF",
  post: { exposure: 1.25, bloom: .9, halation: .5, halTint: [1, .55, .25], vignette: .45, grain: .035, aperture: .3, focus: 4, lift: [.01, .02, .025], gain: [1.04, 1, .94], sat: .92, splitShadow: [0, .1, .14], splitHigh: [.3, .15, 0] },
  create(E) {
    const gx = E.gx, pS = gx.program(SCENE, "cathedral"), cam = new Camera({ pos: [0, -.6, 6], ta: [0, -.4, 0], k: 1.2, hand: .02 });
    const P = new Particles(gx, { side: 256, chunks: ["cam"],
      spawn: `vec4 spawn(float s){ vec3 r=h33(vec3(s*91.,s*37.,s*13.)); return vec4(uCamPos+vec3((r.x-.5)*5.,(r.y-.5)*3.4,-r.z*16.-.5),1.); }`,
      force: `vec3 force(vec3 p,vec3 v,float s,float l){ return curl3(p*.35+vec3(0.,0.,uTime*.03))*.35-v*.6+vec3(0.,.03,0.); }`,
      shade: `vec4 shadeP(vec3 p,vec3 v,float s,float l){ float zi=floor(p.z/2.4+.5); vec3 L=normalize(vec3(.18,1.,.32)); vec3 q=p+L*((3.05-p.y)/L.y); float lzs=q.z-floor(q.z/2.4+.5)*2.4;
        float lit=smoothstep(.4,.12,abs(q.x))*smoothstep(.9,.55,abs(lzs)); return vec4(mix(vec3(.04,.06,.06),vec3(1.,.8,.5)*2.5,lit)*(.6+.8*h11(s*7.)), .006+.01*h11(s*3.)); }` });
    let z = 6, bay = 0;
    return { progs: [pS, ...P.progs],
      frame(ctx, out) { const { c, S, dt, t } = ctx; z -= dt * (.35 + S.hype * .5); bay += dt * .25 + S.kick * .02;
        const sway = Math.sin(t * .13) * .5, crane = -.35 + Math.sin(t * .07) * .3;
        const U = { ...c, ...cam.update({ pos: [sway, crane, z], ta: [sway * .4, crane + 1.1 + Math.sin(t * .1) * .5, z - 5], focal: 1.45, roll: Math.sin(t * .09) * .04 }, t, dt, S) };
        gx.pass(pS, out, { ...U, uGlow: .3 + S.bass * S.hype * 1.2, uBay: bay, uHaze: window.HAZE ?? 1 });
        P.step(U, dt, .08); P.draw(out, U, .9);
        return out; },
      post(ctx) { return { focus: 3.2 + Math.sin(ctx.t * .2) * .8 }; } }; }
};
