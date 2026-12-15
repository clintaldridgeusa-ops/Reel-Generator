// HEART MACHINE (A side) — a red heart beating inside a chrome cage on a plinth, plumbed by glass tubes into a wall of
// horn-loaded speaker cabinets. The kick is the heartbeat; the horns breathe with the bass; a spec-sheet ECG runs below.
import { build } from "../glsl/chunks.js";
import { Camera } from "../core/camera.js";
const SCENE = build(`uniform float uBeatS, uBreath, uGlow, uCrack; uniform vec3 uKey;
const vec3 RED=vec3(1.,.06,.05), BIRCH=vec3(.62,.46,.3), COOL=vec3(.65,.8,1.);
float sdRCone(vec3 p,vec3 a,vec3 b,float r1,float r2){ vec3 ba=b-a; float l2=dot(ba,ba), rr=r1-r2, a2=l2-rr*rr, il2=1./l2; vec3 pa=p-a; float y=dot(pa,ba), z=y-l2;
  vec3 xv=pa*l2-ba*y; float x2=dot(xv,xv), y2=y*y*l2, z2=z*z*l2, k=sign(rr)*rr*rr*x2; if(sign(z)*a2*z2>k) return sqrt(x2+z2)*il2-r2; if(sign(y)*a2*y2<k) return sqrt(x2+y2)*il2-r1; return (sqrt(x2*a2*il2)+y*rr)*il2-r1; }
float heart(vec3 p){ p.y-=1.05; p/=uBeatS; vec3 q=p; q.x=abs(q.x); q.z*=1.35; q.xy=rot(-.05)*q.xy;
  float d=smin(length(q-vec3(.12,.06,0.))-.21,sdRCone(q,vec3(.11,.03,0.),vec3(0.,-.34,0.),.2,.03),.12); d=smin(d,length(q-vec3(0.,-.02,0.))-.2,.1);
  d=smin(d,sdCap(p,vec3(.06,.2,0.),vec3(.1,.42,-.02),.045),.05); d=smin(d,sdCap(p,vec3(-.05,.18,.03),vec3(-.12,.38,.08),.035),.05); // aorta + vein stubs
  return d*uBeatS; }
float cage(vec3 p){ vec3 q=p-vec3(0.,1.05,0.); float id; vec2 r=pmod(q.xz,10.,id); float bars=length(vec2(r.x-.48,r.y))-.012; bars=max(bars,abs(q.y)-.55);
  float hoops=min(sdTorus(q-vec3(0.,.55,0.),vec2(.48,.022)),sdTorus(q-vec3(0.,-.55,0.),vec2(.48,.03))); float dome=max(abs(length(q-vec3(0.,.38,0.))-.5)-.008,-(q.y-.55));
  dome=max(dome,-max(abs(r.y)-.015,0.)+0.*id); float clamp1=sdTorus(q,vec2(.49,.018));
  return min(min(bars,hoops),clamp1); }
float plinth(vec3 p){ return min(sdRBox(p-vec3(0.,.22,0.),vec3(.55,.22,.55),.03),sdCyl(p-vec3(0.,.47,0.),.5,.03)); }
float tubes(vec3 p){ float d=1e3; for(int i=0;i<3;i++){ float fi=float(i); float s=fi-1.; vec3 a=vec3(.05+s*.07,1.45,0.), b=vec3(s*.9,2.2+fi*.15,-1.6), c=vec3(s*1.3,1.7,-2.45);
    vec3 q=p; float t=sat(dot(q-a,b-a)/dot(b-a,b-a)); d=min(d,sdCap(q,a,b,.025)); d=min(d,sdCap(q,b,c,.025)); } return d; }
// horn-loaded cabinets: birch boxes with a square flare cut into each face
float cabs(vec3 p){ vec3 q=p-vec3(0.,0.,-2.7); vec2 cell=vec2(.95,.82); vec2 id=floor(q.xy/cell+vec2(.5,0.)); q.xy-=(id+vec2(0.,.5))*cell; if(abs(id.x)>3.||id.y<0.||id.y>2.) return 1e3;
  float box=sdRBox(q,vec3(cell*.5-.02,.45),.015); float depth=sat((q.z+.45)/.9); vec2 m=mix(vec2(.06,.05),cell*.5-.07,depth*depth)*(1.+.04*uBreath*depth);
  float horn=sdBox2(q.xy,m); horn=max(horn,-(q.z-.0)); return max(box,-horn); }
float flo(vec3 p){ return p.y; }
vec2 map(vec3 p){ vec2 r=vec2(heart(p),1.); r=opU(r,vec2(cage(p),2.)); r=opU(r,vec2(plinth(p),3.)); r=opU(r,vec2(tubes(p),4.)); r=opU(r,vec2(cabs(p),5.)); r=opU(r,vec2(flo(p),6.)); return r; }
vec3 env(vec3 d){ vec3 c=vec3(.004,.004,.006); c+=softbox(d,normalize(uKey),vec2(.35,.2),COOL*6.); c+=softbox(d,normalize(vec3(.2,.3,1.)),vec2(.6,.1),RED*1.2*(.3+uGlow)); return c; }
vec3 shade(vec3 p, vec3 rd, float m){ vec3 n=calcN(p,.0012); float c=max(dot(-rd,n),0.); vec3 L=normalize(uKey); float dif=max(dot(n,L),0.)*softShadow(p+n*.01,L,10.,6.); float ao=calcAO(p,n,.05);
  vec3 rf=reflect(rd,n); vec3 heartL=RED*(.8+uGlow*3.)/(1.+dot(p-vec3(0.,1.,0.),p-vec3(0.,1.,0.))*6.);
  if(m==1.){ // wet muscle: subsurface red, veins, specular
    float v=ridged3(p*14.,4); vec3 alb=mix(vec3(.5,.02,.02),vec3(.9,.12,.08),thick(p,-n,.08)); alb=mix(alb,vec3(.25,.0,.05),smoothstep(.75,.95,v)*.7);
    vec3 col=alb*(dif*COOL*1.4+.08)+RED*(.25+uGlow*2.)*pow(1.-c,2.); col+=env(rf)*fres(c,.04)*1.2; col+=vec3(1.)*pow(max(dot(rf,L),0.),90.)*2.; return col*ao; }
  if(m==2.||m==4.){ vec3 col=env(rf)*(m==2.?vec3(.8,.82,.86):vec3(.35))+(m==2.?vec3(.02)*(.3+dif):vec3(0.)); col+=heartL*(m==2.?.7:4.); if(m==4.) col+=RED*.15*(.5+.5*sin(p.y*30.-uTime*6.)); return col*fres(c,m==2.?.7:.05)*ao+(m==4.?env(rf)*.4*fres(c,.04):vec3(0.)); }
  if(m==3.){ vec3 col=vec3(.03)*(dif+.05)+env(rf)*fres(c,.04)*.4+heartL*.4; float slot=smoothstep(.003,0.,abs(p.y-.4))*step(abs(p.x),.4); col+=RED*slot*(1.+uGlow*3.); return col*ao; }
  if(m==5.){ float grain=fbm3(vec3(p.x*40.,p.y*3.,p.z*40.),3); vec3 alb=mix(BIRCH*.6,BIRCH,grain); float face=smoothstep(.3,.6,n.z); alb=mix(alb,vec3(.015),face*smoothstep(-.3,-2.4,p.z)); // dark flare inside
    vec3 col=alb*(dif*COOL*.9+.07+.1*max(n.z,0.))+heartL*alb*1.5; col+=COOL*.15*pow(1.-max(dot(-rd,n),0.),4.)*alb; return col*ao; }
  vec3 fc=vec3(.012)*(dif+.1); fc+=env(rf)*fres(c,.08)*.6; fc+=heartL*.5; return fc*ao; }
void main(){ vec2 uv=UV(); vec3 ro=uCamPos, rd=camRay(uv); vec3 col=env(rd)*.05; float depth=20.;
  vec2 h=march(ro,rd,20.,.9,150);
  if(h.x>0.){ vec3 p=ro+rd*h.x; depth=h.x; col=shade(p,rd,h.y); if(h.y==6.){ vec3 n=vec3(0.,1.,0.); vec3 r=reflect(rd,n); vec2 h2=march(p+n*.01,r,8.,.9,60); if(h2.x>0.) col+=shade(p+r*h2.x,r,h2.y)*.25*fres(max(dot(-rd,n),0.),.04)*4.; }
    col=mix(col,vec3(.01,.008,.012),1.-exp(-h.x*.05)); }
  o=vec4(col,depth); }`, ["hash", "noise", "sdf", "rm", "cam", "light"]);
export default {
  id: "heartmachine", n: "A5", title: "HEART MACHINE", track: "Heart Machine", energy: .7, phrase: 64,
  concept: "A red heart beats inside a chrome cage on a black plinth, plumbed by glass tubes into a wall of horn-loaded birch speaker cabinets. The kick is the heartbeat, the horns breathe with the bass, and the heart's own light is the only warm thing in the room. A spec-sheet ECG runs underneath.",
  tech: "SDF anatomy (round-cone heart, vessels), polar-repeated cage, horn flare cut into repeated birch cabinets, thickness subsurface, soft shadows, AO, mirrored floor bounce, beat-spring scale, canvas ECG type layer",
  post: { exposure: 1.15, bloom: .7, halation: .45, halTint: [1, .2, .15], vignette: .55, grain: .035, aperture: .7, focus: 3, sat: 1.05, gain: [1.03, .98, 1] },
  create(E) { const gx = E.gx, pS = gx.program(SCENE, "heartmachine"), cam = new Camera({ pos: [1.6, 1.4, 2.6], ta: [0, 1, 0], k: 1, hand: .012 });
    let beatS = 1, bv = 0, breath = 0; const ecg = new Float32Array(256); let ei = 0, eacc = 0;
    return { progs: [pS],
      frame(ctx, out) { const { c, S, dt, t } = ctx; // spring the heart: a kick pushes it, it rings back like muscle
        bv += (-(beatS - 1) * 220 - bv * 14) * dt + S.kick * 1.4; beatS += bv * dt; breath += (S.bass - breath) * Math.min(1, dt * 6);
        eacc += dt; while (eacc > 1 / 60) { eacc -= 1 / 60; ecg[ei++ % 256] = (beatS - 1) * 12 + (Math.random() - .5) * .04; }
        const a = t * .07, R = 2.7 - S.hype * .5;
        const U = { ...c, ...cam.update({ pos: [Math.sin(a) * R, 1.25 + .3 * Math.sin(t * .05), Math.cos(a) * R + .3], ta: [0, 1.05, -.2], focal: 1.9 }, t, dt, S) };
        gx.pass(pS, out, { ...U, uBeatS: beatS, uBreath: breath, uGlow: S.pulse * (.4 + S.hype), uKey: [-.6, 1, .8] }); return out; },
      post(ctx) { return { focus: 2.7 - ctx.S.hype * .5 }; },
      overlay(g, ctx) { const W = g.canvas.width, H = g.canvas.height, s = H / 1080, y0 = H - 90 * s; g.save(); g.globalAlpha = .85;
        g.strokeStyle = "rgba(255,60,50,.9)"; g.lineWidth = 2 * s; g.beginPath();
        for (let i = 0; i < 256; i++) { const x = 60 * s + i / 255 * (W * .32), v = ecg[(ei + i) % 256]; i ? g.lineTo(x, y0 - v * 40 * s) : g.moveTo(x, y0 - v * 40 * s); } g.stroke();
        g.fillStyle = "rgba(235,235,240,.75)"; g.font = `${13 * s}px ui-monospace, Menlo, monospace`; g.fillText("HEART MACHINE  ·  HR " + Math.round(ctx.S.bpm || 140) + "  ·  HORN 1310×580", 60 * s, y0 + 34 * s); g.restore(); } }; }
};
