// Break of Dawn: bdSmile, the hook-spiral smiley rebuilt as a tunnel (Clint 12/18: "I like the spiraling, the smiley is ok, just rough";
// he wants to SEE the tunnel version before deciding; the game nmSpiral stays as is). Own code.
//   Rings of hooks fall away into the smiley (tunnel mapping z = k/r, so far rings shrink properly), alternate rings spin opposite ways,
//   a slow push-in never stops. Kick = a flex wave that travels out ring by ring; bass = the field breathes; hats flip a few rings.
//   The smiley: clean black disc, stacked eyes (the cursor stacked-tracer look, taller with the bass), smile hops on snares, small 3D
//   tilt that follows the spin; a warm dawn rim behind the disc. Pulls wind the spiral tight and rush the push-in; breakdowns dive faster.
import { build } from "../glsl/chunks.js";
import { BD_PULLS, BD_BREAKS } from "./breakofdawn-live.js";

const FS = `uniform float uT, uSpin, uKz, uKa, uBass, uPull, uHat, uDawn, uHop, uEye, uFace; uniform vec2 uTilt;
float aa(float d, float w){ return smoothstep(w, -w, d); }
float sdArc(vec2 p, vec2 c, float r, float a0, float a1){ vec2 q=p-c; float a=clamp(atan(q.y,q.x),a0,a1); return length(q-r*vec2(cos(a),sin(a))); }
float ell(vec2 p, vec2 c, vec2 r){ vec2 q=(p-c)/r; return (length(q)-1.)*min(r.x,r.y); }
void main(){ vec2 p=(gl_FragCoord.xy-.5*uRes)/uRes.y; float px=1./uRes.y;
  p*=1.-uBass*.035;                                                       // the whole field breathes with the bass
  vec2 q=p*vec2(.8,1.); float r=max(length(q),1e-3), a=atan(q.y,q.x);
  a+=uPull*1.8/(r+.12);                                                   // pull: the spiral winds tight around the face
  float N=26., K=N/TAU, zz=-log(r)*K+uT, i=floor(zz), fy=fract(zz);   // log-polar tunnel: cells stay square at every depth = an endless self-similar zoom
  float dir=mod(i,2.)<1.?1.:-1.;
  float ua=a/TAU*N+dir*uSpin*(.7+.25*h21(vec2(i,3.)))+i*.37+zz*.35, fx=fract(ua);   // + a little spiral skew per ring
  if(h21(vec2(i,uHat))<.12) fx=1.-fx;                                    // hats flip a couple of rings (they flip back on the next hat)
  float rz=-log(r)-(i+.5-uT)/K*0., flex=uKa*exp(-pow((r-uKz)*5.,2.));   // kick flex wave, travelling outward ring by ring (screen radius)
  float dr=r/K;                                                           // ring thickness on screen
  vec2 L=vec2(fx-.5,fy-.5);                                               // hook space: one cell
  float cu=1.2+flex*.9, d=sdArc(L,vec2(-.06+flex*.06,0.),.34*(1.+flex*.15),-cu,cu)-.1*(1.+flex*.3);
  float w=px/dr*1.2, hook=aa(d,w)*smoothstep(.2,.3,r);                    // one AA pixel at any depth; thinned out near the face
  float paperK=smoothstep(.0,1.,uDawn);
  vec3 paper=mix(vec3(.96,.95,.93),vec3(1.,.9,.78),paperK*.8), ink=vec3(.02);
  vec3 col=mix(paper,ink,hook*(.55+.45*smoothstep(.22,.6,r)));            // far rings a touch greyer (aerial depth)
  // the smiley, tilted a little with the spin (features shift more than the disc = depth)
  vec2 f=p-uTilt*.02; float R0=.235*uFace; float rf=length(f);
  vec3 sun=mix(vec3(1.,.45,.3),vec3(1.,.82,.5),paperK);
  col=mix(col,sun,exp(-max(rf-R0,0.)*30.)*(.35+.55*paperK)*step(R0,rf)); // dawn rim behind the disc
  col=mix(col,ink,aa(rf-R0,px));
  vec2 g=f-uTilt*.025;
  for(int s=0;s<2;s++){ float ex=s==0?-.075:.075;
    for(int k=4;k>=0;k--){ float fk=float(k), al=pow(1.-fk/6.,1.3); vec2 c=vec2(ex,.065+fk*uEye)+uTilt*.01*fk;
      float de=ell(g,c,vec2(.034,.058)); col=mix(col,ink,aa(de-.006,px)); col=mix(col,paper*al+ink*(1.-al),aa(de,px)); } }
  float ds=sdArc(g,vec2(0.,.0+uHop),.135,-2.72,-.42);
  col=mix(col,ink,aa(ds-.03,px)); col=mix(col,paper,aa(ds-.021,px));
  col*=1.-.22*smoothstep(.6,1.15,length(p));
  o=vec4(col,1.); }`;

export function BreakOfDawnSmile(gx) {
  const pS = gx.program(build(FS, ["hash"]), "bdSmile"), progs = [pS];
  const env = (tt, a, hold) => { const u = tt - a; return u < 0 ? 0 : u < .12 ? u / .12 : u < hold ? 1 - .15 * (u - .12) / hold : Math.max(0, .85 * (1 - (u - hold) / .9)); };
  const st = { T: 0, spin: 0, kz: 9, ka: 0, hop: 0, hopV: 0, eye: .012, last: -1, kPrev: 0, sPrev: 0, hats: 0, hPrev: 0, tx: 0, ty: 0 };
  function bdSmile(T, d) { const S = d.S, now = d.now, hy = d.hy || 0, tt = S.tt ?? now, spb = 60 / (S.bpm || 130);
    const dt = st.last < 0 || now < st.last ? 0 : Math.min(.05, now - st.last); st.last = now;
    let pull = 0; for (const [a, h] of BD_PULLS) pull = Math.max(pull, env(tt, a, h)); if (typeof window.BD_PULL === "number") pull = window.BD_PULL;
    let brk = 0; for (const a of BD_BREAKS) { const u = (tt - a) / (16 * spb); if (u > 0 && u < 1) brk = Math.sin(u * Math.PI); }
    st.T += dt * (.5 + 1.2 * hy + 4 * brk + 7 * pull);                 // the push-in: always moving, faster with the song
    st.spin += dt * (.35 + .6 * hy + (S.bass || 0) * .6);
    const kick = S.kick || (d.P || 0) > .8 ? 1 : 0; if (kick && !st.kPrev) { st.kz = .2; st.ka = 1; } st.kPrev = kick;
    st.kz += dt * 1.8; st.ka *= Math.exp(-dt * 2.2);                        // the wave rolls out toward the camera, losing strength
    const sn = S.snare ? 1 : 0; if (sn && !st.sPrev) st.hopV += .55; st.sPrev = sn;
    st.hopV += (-st.hop * 220 - st.hopV * 14) * dt; st.hop += st.hopV * dt; // smile hop on a spring
    const ht = S.hat ? 1 : 0; if (ht && !st.hPrev) st.hats++; st.hPrev = ht;
    st.eye += ((.012 + (S.bass || 0) * .03 + (d.P || 0) * .008) - st.eye) * Math.min(1, dt * 10);
    st.tx += (Math.sin(st.spin * .7) - st.tx) * Math.min(1, dt * 3); st.ty += (Math.cos(st.spin * .5) * .6 - st.ty) * Math.min(1, dt * 3);
    const dawn = typeof S.tt === "number" ? Math.min(1, S.tt / (S.dur || 251)) : .3;
    gx.pass(pS, T, { uRes: [T.w, T.h], uT: st.T, uSpin: st.spin, uKz: st.kz, uKa: st.ka, uBass: S.bass || 0, uPull: pull, uHat: st.hats, uDawn: dawn,
      uHop: st.hop * .05, uEye: st.eye, uFace: 1 + (d.P || 0) * .03 + pull * .15, uTilt: [st.tx, st.ty] }); }
  return { progs, ok: () => progs.every(p => p.done && p.ok), clips: { bdSmile } };
}
