// eXit (A side) — a liquid-chrome neo-tribal sigil hangs over a red wire grid at night, in front of a round door cut
// into a black hill. Acid-yellow light leaks from the door and the chrome drinks it. On the drop the door blows open.
import { build } from "../glsl/chunks.js";
import { Camera } from "../core/camera.js";
const SCENE = build(`uniform float uDoor, uMelt, uSpin, uGlitch, uGrid; uniform vec3 uKey;
const vec3 ACID=vec3(.85,1.,.05), RED=vec3(1.,.05,.03);
float thorn(vec2 p, vec2 a, vec2 b, float r){ vec2 pa=p-a, ba=b-a; float h=sat(dot(pa,ba)/dot(ba,ba)); return length(pa-ba*h)-r*(1.-h)*(1.-h)-.004; }
float sigil2(vec2 p){ p.x=abs(p.x); float d=abs(length(p-vec2(0.,.05))-.3)-.035; d=max(d,-(p.y+.12)); // upper crescent
  d=min(d,max(abs(length(p-vec2(0.,-.1))-.22)-.03,p.y+.05)); // lower crescent
  d=min(d,sdBox2(rot(.785)*(p-vec2(0.,-.02)),vec2(.06)));    // core diamond
  d=min(d,thorn(p,vec2(.27,.18),vec2(.52,.55),.05)); d=min(d,thorn(p,vec2(.3,-.05),vec2(.62,.02),.045)); d=min(d,thorn(p,vec2(.17,-.26),vec2(.3,-.62),.045));
  d=min(d,thorn(p,vec2(.0,.34),vec2(.0,.72),.05)); d=min(d,thorn(p,vec2(.0,-.32),vec2(.0,-.7),.04)); d=min(d,thorn(p,vec2(.1,.28),vec2(.24,.5),.03)); return d; }
float sigil(vec3 p){ vec3 q=(p-vec3(0.,1.85,.4))/.66; q.xz=rot(uSpin)*q.xz; q+=uMelt*.06*vec3(sin(q.y*9.+uTime*3.),0.,cos(q.x*7.+uTime*2.)); q.y+=uMelt*.15*smoothstep(.2,-.6,q.y)*(.5+.5*sin(q.x*14.));
  float d2=sigil2(q.xy/1.15)*1.15; vec2 w=vec2(d2,abs(q.z)-.035); return (min(max(w.x,w.y),0.)+length(max(w,0.))-.025)*.66; }
float hill(vec3 p){ vec3 q=p-vec3(0.,0.,-5.); float h=2.2*exp(-q.x*q.x*.06)+.4*fbm2(q.xz*.3,3); float d=(q.y-h)*.6; d=max(d,q.z);
  float door=length(q.xy-vec2(0.,1.))-.75; d=max(d,-max(door,-(q.z+.35))); return d; }
float flo(vec3 p){ return p.y; }
vec2 map(vec3 p){ vec2 r=vec2(sigil(p),1.); r=opU(r,vec2(hill(p),2.)); r=opU(r,vec2(flo(p),3.)); return r; }
vec3 doorLight(vec3 p){ vec3 d=p-vec3(0.,1.,-5.); return ACID*(1.2+uDoor*6.)/(1.+dot(d,d)*.25); }
vec3 sky(vec3 d){ vec3 c=mix(vec3(.01,.005,.01),vec3(.03,.01,.02),sat(d.y*2.)); float s=pow(h21(floor(d.xy*300.)),900.)*step(.08,d.y)*.6; return c+vec3(s); }
vec3 env(vec3 d){ vec3 c=sky(d); c+=softbox(d,normalize(vec3(0.,.15,-1.)),vec2(.2,.2),ACID*(4.+uDoor*20.)); c+=softbox(d,normalize(uKey),vec2(.18,.5),vec3(.8,.85,1.)*5.)+softbox(d,normalize(vec3(-.9,.4,.3)),vec2(.1,.4),vec3(1.,.3,.2)*1.5);
  if(d.y<0.){ c=RED*.15*smoothstep(.0,-.3,d.y); } return c; }
vec3 gridCol(vec3 p, float t){ vec2 g=abs(fract(p.xz*vec2(1.,1.)+vec2(0.,uGrid))-.5); float w=fwidth(p.x)+.004*t; float l=smoothstep(w*1.5,0.,min(g.x,g.y)-.012);
  return RED*l*(1.2+uDoor*.5)*exp(-t*.05); }
void main(){ vec2 uv=UV();
  if(uGlitch>0.){ float band=floor(uv.y*24.+floor(uTime*20.)); float h=h11(band); if(h<uGlitch*.5) uv.x+=(h11(band*3.)-.5)*.2*uGlitch; }
  vec3 ro=uCamPos, rd=camRay(uv); vec3 col=sky(rd); float depth=40.;
  vec2 h=march(ro,rd,40.,.9,150);
  if(h.x>0.){ vec3 p=ro+rd*h.x; depth=h.x; vec3 n=calcN(p,.001); float c=max(dot(-rd,n),0.); vec3 rf=reflect(rd,n);
    if(h.y==1.){ col=env(rf)*mix(vec3(.6,.62,.6),vec3(1.),fres(c,.55)); col+=doorLight(p)*.07*max(dot(n,normalize(vec3(0.,1.,-5.)-p)),0.); col+=thinFilm(c,1.2+uMelt)*.06; }
    else if(h.y==2.){ vec3 q=p-vec3(0.,1.,-5.); float rim=smoothstep(.15,0.,abs(length(q.xy)-.75)); float inside=step(length(q.xy),.75)*step(q.z,-.1);
      col=vec3(.006)*(.3+.7*fbm3(p*3.,3)); col+=doorLight(p)*.025*max(n.z,0.)+vec3(.6,.7,1.)*.01*max(n.y,0.); col+=ACID*rim*(.8+uDoor*4.); if(inside>0.) col=ACID*(2.5+uDoor*10.)*(1.-.5*smoothstep(.0,.75,length(q.xy))); }
    else { col=vec3(.004)+gridCol(p,h.x); vec2 h2=march(p+vec3(0.,.01,0.),rf,30.,.9,60); vec3 rc=env(rf); if(h2.x>0.){ vec3 q=p+rf*h2.x; rc=h2.y==2.?(length(q.xy-vec2(0.,1.))<.75?ACID*3.:vec3(.01)):env(reflect(rf,calcN(q,.001)))*.8; }
      col+=rc*fres(c,.06)*.9; col+=doorLight(p)*.08; }
    col=mix(col,vec3(.02,.005,.01),1.-exp(-h.x*.03)); }
  float beam=exp(-abs(uv.x)*6.)*smoothstep(-.2,.5,uv.y)*.05*(1.+uDoor*2.); col+=ACID*beam;
  o=vec4(col,depth); }`, ["hash", "noise", "sdf", "rm", "cam", "light"]);
export default {
  id: "exit", n: "A1", title: "eXit", track: "eXit", energy: .65, phrase: 64,
  concept: "A liquid-chrome neo-tribal sigil hangs over a red wire grid at night, in front of a round door cut into a black hill. Acid-yellow light leaks from the door and the chrome drinks it. On the drop the door blows its light out across the grid and the sigil melts for a few bars.",
  tech: "2D tribal SDF (thorns, crescents, diamond) extruded with rounded bevel, chrome with analytic softbox environment, hill heightfield with a carved round portal, emissive grid with ray-marched reflections, melt displacement, scanline glitch on drop",
  post: { exposure: 1.1, bloom: 1, halation: .5, halTint: [.8, 1, .1], vignette: .5, grain: .04, ca: .3, aperture: .6, focus: 3.4, sat: 1.05 },
  create(E) { const gx = E.gx, pS = gx.program(SCENE, "exit"), cam = new Camera({ pos: [0, 1.15, 3.5], ta: [0, 1.45, -.5], k: 1, hand: .012 });
    let door = 0, melt = 0, spin = 0, grid = 0;
    return { progs: [pS],
      frame(ctx, out) { const { c, S, dt, t } = ctx; const dr = S.drop < 8 ? Math.exp(-S.drop * .5) : 0;
        door += (dr + S.pulse * .15 * S.hype - door) * Math.min(1, dt * 8); melt += ((S.drop < 6 ? 1 - S.drop / 6 : 0) - melt) * Math.min(1, dt * 3);
        spin += dt * (.15 + S.hype * .35 + door); grid += dt * (.3 + S.hype * 1.4);
        const a = Math.sin(t * .05) * .55, R = 3.5 - S.hype * .5;
        const U = { ...c, ...cam.update({ pos: [Math.sin(a) * R, 1.15 + .25 * Math.sin(t * .07), Math.cos(a) * R], ta: [0, 1.5, -.5], focal: 1.45 }, t, dt, S) };
        gx.pass(pS, out, { ...U, uDoor: door, uMelt: melt, uSpin: spin, uGrid: grid, uGlitch: S.drop < .6 ? 1 - S.drop / .6 : 0, uKey: [.8, .6, .5] }); return out; },
      post(ctx) { return { focus: 3.5 - ctx.S.hype * .5 }; } }; }
};
