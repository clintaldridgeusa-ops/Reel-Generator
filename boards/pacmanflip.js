// PAC MAN FLIP (B side) — an arcade chase built from our own cast. A cassette-tape chomper runs a neon maze eating
// pellets on the beat, four Sherm chasers on its tail. On the drop the whole maze FLIPS upside down and the chase
// reverses: the Sherms go gold and run. (Genre mechanics only: no borrowed characters, mazes or logos.)
import { build } from "../glsl/chunks.js";
import { Camera } from "../core/camera.js";
const SCENE = build(`uniform float uRun, uChomp, uFlip, uScared; uniform vec4 uSh;
const vec3 PINK=vec3(1.,.12,.55), CYAN=vec3(.1,.85,1.), GOLD=vec3(1.,.75,.2);
float wallAt(vec2 c, int e){ // does cell c own a wall on edge e (0 = west, 1 = south)? symmetric about x=0, centre lane open
  vec2 m=vec2(abs(c.x+.5)-.5,c.y); if(abs(c.x)<.5&&e==0) return 0.; if(c.x==0.&&e==1) return 0.; if(c.x==-1.&&e==1) return 0.;
  float h=h21(m*vec2(7.1,3.3)+float(e)*17.); return step(.55,h); }
float maze(vec3 p){ vec2 q=p.xz+vec2(.5,0.); vec2 c=floor(q); float d=1e3;
  for(int j=-1;j<=1;j++) for(int i=-1;i<=1;i++){ vec2 cc=c+vec2(i,j); vec2 l=q-cc;
    if(wallAt(cc,0)>.5) d=min(d,sdBox2(l-vec2(0.,.5),vec2(.04,.5)));
    if(wallAt(cc,1)>.5) d=min(d,sdBox2(l-vec2(.5,0.),vec2(.5,.04))); }
  if(abs(p.x)>5.5) d=min(d,6.-abs(p.x)); return max(d,abs(p.y-.18)-.18)-.02; }
float cassette(vec3 p){ vec3 q=p-vec3(0.,.22,-uRun); q.xz=q.xz; float body=sdRBox(q,vec3(.22,.14,.04),.02); body=max(body,-(length(vec2(abs(q.x)-.09,q.y-.01))-.035));
  float mouth=dot(vec2(abs(q.y),-q.z),normalize(vec2(1.,-.25*uChomp)))-.0; vec3 r=q; float m2=max(-q.z-.0,abs(q.y)-.02-.09*uChomp); body=max(body,-max(m2,abs(q.x)-.16)); return body; }
float sherm(vec3 p, float k){ vec3 q=(p-vec3(sin(uTime*2.+k)*.15,.2,-uRun+1.+k*.75))/1.7; float d=1e3; // segmented body, fan tail, stalk eyes, club arms
  for(int i=0;i<6;i++){ float fi=float(i); d=smin(d,sdEll(q-vec3(0.,.02*sin(uTime*8.+fi*.8+k)-fi*.006,fi*.06),vec3(.075-fi*.007,.055-fi*.004,.04)),.02); }
  vec3 tq=q-vec3(0.,-.03,.39); tq.xz=rot(.15*sin(uTime*6.+k))*tq.xz; d=min(d,sdEll(tq,vec3(.09,.012,.05)));
  d=min(d,sdCap(q,vec3(.025,.04,-.03),vec3(.04,.075,-.05),.008)); d=min(d,sdCap(q,vec3(-.025,.04,-.03),vec3(-.04,.075,-.05),.008));
  d=min(d,length(q-vec3(.042,.08,-.052))-.016); d=min(d,length(q-vec3(-.042,.08,-.052))-.016);
  float pk=.04*sin(uTime*10.+k); d=min(d,sdCap(q,vec3(.05,-.01,-.03),vec3(.08,-.01,-.1-pk),.014)); d=min(d,sdCap(q,vec3(-.05,-.01,-.03),vec3(-.08,-.01,-.1+pk),.014));
  return d*1.7; }
vec2 map(vec3 p){ vec2 r=vec2(maze(p),1.); r=opU(r,vec2(cassette(p),2.)); for(int k=0;k<4;k++){ float s=sherm(p,float(k)); if(s<r.x) r=vec2(s,3.+float(k)*.1); }
  vec2 cc=floor(p.xz+.5); vec2 lc=p.xz-cc; float eaten=step(-uRun,cc.y)*step(abs(cc.x),.1); float pel=length(vec3(lc.x,p.y-.15,lc.y))-.035-.07*step(.97,h21(cc+.3));
  if(eaten<.5&&pel<r.x&&wallAt(cc,0)+wallAt(cc,1)<2.) r=vec2(pel,4.);
  if(p.y<r.x) r=vec2(p.y,0.); return r; }
vec3 emit(vec3 p, float m, vec3 n){ if(m==1.){ float top=smoothstep(.33,.37,p.y); float side=smoothstep(.03,.0,abs(p.y-.2))*.0; float edge=smoothstep(.015,0.,abs(abs(n.x)+abs(n.z)-1.)*.0+abs(p.y-.31)); return PINK*3.*top+CYAN*1.6*edge+CYAN*.04+PINK*.5*smoothstep(.06,0.,p.y); }
  if(m==2.){ vec3 q=p-vec3(0.,.22,-uRun); float lab=step(abs(q.y-.08),.035)*step(abs(q.x),.17); float reel=smoothstep(.05,.03,length(vec2(abs(q.x)-.09,q.y-.01)))*.0; return mix(vec3(.08),vec3(1.,.9,.6)*2.,lab)+GOLD*.3; }
  if(m>=3.&&m<4.){ float k=(m-3.)*10.; vec3 c=k<.5?PINK:k<1.5?vec3(1.,.4,.15):k<2.5?CYAN:vec3(.6,1.,.3); vec3 cc=mix(c,GOLD*1.6*(.6+.4*sin(uTime*20.)),uScared); return cc*(.25+1.1*max(n.y,0.))+cc*.8*pow(1.-abs(n.z),3.); }
  if(m==4.) return vec3(1.,.9,.75)*3.; return vec3(0.); }
void main(){ vec2 uv=UV(); vec3 ro=uCamPos, rd=camRay(uv); vec3 col=vec3(.004,.002,.008); float depth=30.;
  vec2 h=march(ro,rd,30.,.9,140);
  if(h.x>0.){ vec3 p=ro+rd*h.x; depth=h.x; vec3 n=calcN(p,.001);
    if(h.y==0.){ // wet black floor: march the reflection, add the grid
      vec3 rf=reflect(rd,n+vec3(fbm2(p.xz*8.,2)-.5,0.,fbm2(p.xz*8.+3.,2)-.5)*.03); vec2 h2=march(p+vec3(0.,.002,0.),rf,12.,.9,60); vec3 rc=vec3(0.);
      if(h2.x>0.){ vec3 q=p+rf*h2.x; rc=emit(q,h2.y,vec3(0.))*exp(-h2.x*.3); } col=vec3(.006)+rc*fres(max(dot(-rd,n),0.),.08)*1.4; }
    else { col=emit(p,h.y,n); if(h.y==2.) col+=vec3(.6)*pow(max(dot(reflect(rd,n),normalize(vec3(.3,1.,.5))),0.),30.); }
    col*=exp(-h.x*.06); }
  o=vec4(col,depth); }`, ["hash", "noise", "sdf", "rm", "cam", "light"]);
export default {
  id: "pacmanflip", n: "B2", title: "PAC MAN FLIP", track: "Pac Man Flip", energy: .75, phrase: 64,
  concept: "An arcade chase built from our own cast. A cassette-tape chomper runs a neon pink-and-cyan maze, eating pellets on the beat, four Sherm chasers on its tail. On the drop the whole maze flips upside down and the chase reverses: the Sherms go gold and run.",
  tech: "procedural mirror-symmetric maze SDF (3×3 cell walls), emissive neon tubes, wet floor with marched reflections, SDF cassette with a beat-driven mouth, segmented shrimp chasers, camera roll flip on the drop",
  post: { exposure: 1.1, bloom: 1.1, halation: .4, halTint: [1, .3, .7], vignette: .5, grain: .035, ca: .35, aperture: .4, focus: 2.2, sat: 1.1 },
  create(E) { const gx = E.gx, pS = gx.program(SCENE, "pacmanflip"), cam = new Camera({ pos: [0, 1.9, 4.2], ta: [0, .1, .6], k: 1.2, hand: .01 });
    let run = 0, flip = 0, scared = 0;
    return { progs: [pS],
      frame(ctx, out) { const { c, S, dt, t } = ctx; run += dt * (1.6 + S.hype * 1.6); const ch = Math.pow(Math.abs(Math.sin(S.beat * Math.PI + S.phase * Math.PI)), .6);
        if (S.drop < .05) flip = 1 - flip; scared += ((S.drop < 12 ? 1 : 0) - scared) * Math.min(1, dt * 3);
        const back = scared > .5 ? -1 : 1, z = -run;
        const U = { ...c, ...cam.update({ pos: [Math.sin(t * .2) * .6, 1.9 + .2 * Math.sin(t * .13), z + 4.2 * back], ta: [0, .1, z + .6 * back], focal: 1.6, roll: flip * Math.PI }, t, dt, S) };
        gx.pass(pS, out, { ...U, uRun: run, uChomp: ch, uScared: scared, uFlip: flip }); return out; },
      post(ctx) { return { focus: 3.6 }; } }; }
};
