// SLUDGE (A side) — a copperplate engraving that moves. A procession of hooded figures lines an endless nave of
// pointed arches toward an altar under a black sun. Everything is black ink on white; gold is the only colour, and
// it lives only in the sun's corona and the nailed heart on the altar.
import { build } from "../glsl/chunks.js";
import { Camera } from "../core/camera.js";
const SCENE = build(`uniform float uAltar, uDolly, uCorona, uSway, uInk; uniform vec3 uKey;
const vec3 GOLD=vec3(1.,.72,.25);
float sdRCone(vec3 p,vec3 a,vec3 b,float r1,float r2){ vec3 ba=b-a; float l2=dot(ba,ba), rr=r1-r2, a2=l2-rr*rr, il2=1./l2; vec3 pa=p-a; float y=dot(pa,ba), z=y-l2;
  vec3 xv=pa*l2-ba*y; float x2=dot(xv,xv), y2=y*y*l2, z2=z*z*l2, k=sign(rr)*rr*rr*x2; if(sign(z)*a2*z2>k) return sqrt(x2+z2)*il2-r2; if(sign(y)*a2*y2<k) return sqrt(x2+y2)*il2-r1; return (sqrt(x2*a2*il2)+y*rr)*il2-r1; }
float robe(vec3 p, float id){ vec3 q=p; float h=h11(id); q.x+=.05*sin(uTime*.5+id); float body=sdRCone(q,vec3(0.,0.,0.),vec3(0.,1.25+h*.2,0.),.32,.14);
  float hood=sdSphere(q-vec3(0.,1.4+h*.2,.02),.17); hood=smax(hood,-(sdSphere(q-vec3(0.,1.37+h*.2,.16),.11)),.02); return smin(body,hood,.08); }
vec2 map(vec3 p){ vec3 q=p; float cz=floor((q.z+1.)/2.); q.z=mod(q.z+1.,2.)-1.; vec3 a=q; a.x=abs(a.x);
  float pier=sdBox(a-vec3(1.55,1.6,0.),vec3(.16,1.6,.16)); float cap=sdBox(a-vec3(1.55,3.25,0.),vec3(.24,.06,.24));
  vec2 c=vec2(a.x+.75,a.y-3.25); float ogive=abs(length(c)-2.3)-.06; ogive=max(ogive,-(a.y-3.25)); ogive=max(ogive,abs(a.z)-.07); ogive=max(ogive,a.x-1.6);
  float wall=max(1.85-a.x,a.y-3.3); float st=min(min(pier,cap),ogive);
  vec2 r=vec2(min(st,wall),2.); float endN=p.z-(uAltar+1.); if(endN<0.) r.x=max(r.x,-endN+.01); // the nave ends behind the altar: open sky
  vec3 rp=vec3(a.x-1.05,a.y,q.z); float rb=robe(rp,cz*2.+step(0.,q.x)); if(endN<0.) rb=max(rb,-endN+.01); if(rb<r.x) r=vec2(rb,3.);
  float altarZ=uAltar; vec3 al=p-vec3(0.,0.,altarZ); float alt=sdBox(al-vec3(0.,.5,0.),vec3(.9,.5,.5)); if(alt<r.x) r=vec2(alt,4.);
  vec3 hp=al-vec3(0.,1.32,0.); hp.xz=rot(uTime*.2)*hp.xz; vec3 hq=hp; hq.x=abs(hq.x); float hrt=smin(length(hq-vec3(.1,.06,0.))-.14,sdRCone(hq,vec3(.09,.04,0.),vec3(0.,-.24,0.),.13,.02),.08)*.9;
  hrt=min(hrt,sdCap(hp,vec3(0.,.35,0.),vec3(0.,-.1,0.),.012)); if(hrt<r.x) r=vec2(hrt,5.);
  if(p.y<r.x) r=vec2(p.y,1.); return r; }
vec3 sunDir(){ return normalize(vec3(0.,.24,-1.)); }
void main(){ vec2 uv=UV(); vec3 ro=uCamPos, rd=camRay(uv); vec3 L=normalize(uKey);
  // sky: a white page with a black sun and a gold corona
  float sd=acos(clamp(dot(rd,sunDir()),-1.,1.)); float lum=.95; float gold=0.;
  float rays=.5+.5*sin(atan(rd.x-sunDir().x,rd.y-sunDir().y)*36.+uTime*.1); gold=smoothstep(.07,.074,sd)*exp(-(sd-.074)*(14.-6.*rays))*(.5+.8*rays)*uCorona*1.6;
  lum=sd<.072?0.:mix(.98,.82,exp(-(sd-.07)*10.));
  float depth=50.; vec2 n2=vec2(0.,1.);
  vec2 h=march(ro,rd,40.,.9,150);
  if(h.x>0.){ vec3 p=ro+rd*h.x; depth=h.x; vec3 n=calcN(p,.0015); float dif=max(dot(n,L),0.)*softShadow(p+n*.01,L,12.,10.); float ao=calcAO(p,n,.08);
    lum=(.06+.9*dif)*ao; if(h.y==1.) lum*=.85; if(h.y==3.) lum*=.75; gold=0.;
    if(h.y==5.){ gold=1.; lum=.2+.7*dif; }
    lum=mix(lum,.95,1.-exp(-h.x*.045)); n2=n.xy; }
  // engraving: hatch lines whose width follows tone, oriented by surface; cross-hatch in the darks
  vec2 px=gl_FragCoord.xy/uRes.y*uInk; float ang=.65+.3*floor(n2.x*3.+.5)/3.+.15*floor(n2.y*3.+.5)/3.; vec2 dir=vec2(cos(ang),sin(ang));
  float l1=abs(fract(dot(px,dir)*1.+.05*sin(px.x*.3))-.5)*2.; float l2=abs(fract(dot(px,vec2(-dir.y,dir.x))*1.)-.5)*2.;
  float ink1=smoothstep(lum*1.1+.02,lum*1.1-.06,l1); float ink2=smoothstep(lum*2.2+.02,lum*2.2-.08,l2)*step(lum,.45);
  float stip=step(h11(floor(gl_FragCoord.x)+floor(gl_FragCoord.y)*913.),.22*(1.-lum))*step(.35,lum);
  float ink=max(max(ink1,ink2),stip); if(lum<.03) ink=1.;
  vec3 paper=vec3(.93,.91,.86); vec3 col=mix(paper,vec3(.035),ink);
  col=mix(col,GOLD*(1.2+gold*1.5),sat(gold)*(1.-ink*.6));
  o=vec4(col,depth); }`, ["hash", "noise", "sdf", "rm", "cam"]);
export default {
  id: "sludge", n: "A2", title: "SLUDGE", track: "Sludge", energy: .5, phrase: 64,
  concept: "A copperplate engraving that moves. A procession of hooded figures lines an endless nave of pointed arches toward an altar under a black sun. Black ink on white paper; gold is the only colour, and it lives only in the corona and the nailed heart on the altar.",
  tech: "raymarched gothic nave (two-centred arches, piers, robed figures), soft shadows + AO to tone, tone-mapped hatching oriented by surface normal, cross-hatch in the darks, stipple in the mids, gold mask",
  post: { exposure: 1, tonemap: 0, gamma: [.4545, .4545, .4545], bloom: .25, halation: .15, halTint: [1, .75, .3], vignette: .45, grain: .05, aperture: 0, focus: 8, sat: 1 },
  create(E) { const gx = E.gx, pS = gx.program(SCENE, "sludge"), cam = new Camera({ pos: [0, 1.6, 4], ta: [0, 1.8, -10], k: .8, hand: .01 });
    let dolly = 0, cor = .6;
    return { progs: [pS],
      frame(ctx, out) { const { c, S, dt, t } = ctx; dolly += dt * (.25 + S.hype * .35); cor += ((.5 + S.bass * .8 + (S.drop < 4 ? (4 - S.drop) * .5 : 0)) - cor) * Math.min(1, dt * 4);
        const z = 4 - (dolly % 12);
        const U = { ...c, ...cam.update({ pos: [Math.sin(t * .1) * .35, 1.5 + .1 * Math.sin(t * .13), z], ta: [0, 2.6, z - 10], focal: 1.35 }, t, dt, S) };
        gx.pass(pS, out, { ...U, uDolly: dolly, uAltar: z - 13, uCorona: cor, uInk: 105, uKey: [.5, .7, -.6] }); return out; } }; }
};
