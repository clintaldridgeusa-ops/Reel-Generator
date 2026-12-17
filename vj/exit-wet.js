/* eXit round 4: exSpinWet = the chrome spin film seen through a wet lens (Clint 12/17 "maybe 7").
   Live chrome droplets sit on the camera glass: each one is a tiny upside-down lens of the film behind it,
   with a hot highlight and a dark meniscus rim. They stick, then slip down in jerks; big ones leave a clear
   trail and split; each kick throws a fresh spatter of small drops. Toggle off with window.EX_WET = 0
   (the board also keeps the dry exFilmSpin). Own code. */
import { build } from "../glsl/chunks.js";

const ND = 24;
const WET = `uniform sampler2D tSrc; uniform vec4 uD[${ND}]; uniform vec4 uTrl[${ND}]; uniform float uOn, uT;
void main(){ vec2 fc=gl_FragCoord.xy, uv=fc/uRes; float asp=uRes.x/uRes.y; vec2 p=vec2(uv.x*asp,uv.y);
  vec2 off=vec2(0.); float rim=0., spec=0., cov=0., trail=0.;
  for(int i=0;i<${ND};i++){ vec4 d=uD[i]; if(d.z<=0.) continue;
    vec2 q=p-d.xy; q.y*=1.+.25*sat(d.w);                         /* sliding drops stretch a little downward */
    float r=d.z, l=length(q)/r;
    vec4 tr=uTrl[i];                                              /* the trail: a thin wet streak back up to where it started */
    if(tr.z>0.){ vec2 a=d.xy, b=tr.xy; vec2 ba=b-a; float h=sat(dot(p-a,ba)/max(dot(ba,ba),1e-6)); float dd=length(p-a-ba*h);
      trail=max(trail, smoothstep(r*.35,r*.1,dd)*(1.-h)*tr.z); }
    if(l<1.){ float z=sqrt(1.-l*l);                                 /* hemisphere height */
      vec2 n=q/r; off+= -n*(.9+.6*r*8.)*r*(1.-z*.35) - q*1.6;      /* inverted lens: looks through to the other side */
      cov=max(cov,smoothstep(1.,.86,l));
      rim=max(rim,smoothstep(.72,1.,l)*smoothstep(1.02,.95,l));
      vec2 hl=n-vec2(-.35,.4); spec=max(spec,exp(-dot(hl,hl)*24.)*z); } }
  vec2 su=uv; if(cov>0.) su=uv+vec2(off.x/asp,off.y)*cov;
  vec3 c=texture(tSrc,su).rgb;
  vec3 base=texture(tSrc,uv).rgb;
  c=mix(base,c,cov*uOn);
  c*=1.-.55*rim*uOn;                                              /* dark meniscus */
  c+=vec3(1.,.97,.92)*spec*1.3*uOn;
  vec3 bl=(texture(tSrc,uv+vec2(1.5,0.)/uRes).rgb+texture(tSrc,uv-vec2(1.5,0.)/uRes).rgb+texture(tSrc,uv+vec2(0.,1.5)/uRes).rgb+texture(tSrc,uv-vec2(0.,1.5)/uRes).rgb)*.25;
  c=mix(c,bl*1.08,.35*trail*uOn*(1.-cov));                          /* trails: a soft wet smear */
  o=vec4(c,1.); }`;

export function ExitWet(gx, src, all = () => ({})) {   /* debug: window.EX_WET_SRC = "<clip>" wets another clip (headless can't decode video) */
  const pW = gx.program(build(WET, ["hash"]), "exSpinWet");
  const progs = [pW];
  const tmp = {}; const T2 = T => { const k = T.w + "x" + T.h; return tmp[k] || (tmp[k] = gx.target(T.w, T.h, { float: false, depth: true })); };
  const R = Math.random;
  let st = null;
  const spawn = (x, y, r) => ({ x, y, r, vy: 0, stick: .3 + R() * 1.5, sx: x, sy: y, wet: 0, age: 0 });
  const clips = {
    exSpinWet(Tg, a) { const S = a.S, t = a.now, hy = a.hy, bt = Math.floor(S.beat); const asp = Tg.w / Tg.h;
      const T = T2(Tg), dbg = window.EX_WET_SRC && all()[window.EX_WET_SRC]; (dbg || src.clips.exFilmSpin)(T, a);
      if (!st || st.v !== a.v) { st = { v: a.v, lt: t, lb: bt, ld: S.drop, D: [] }; for (let i = 0; i < 10; i++) st.D.push(spawn(R() * asp, .1 + R() * .9, .018 + R() * .05)); }
      const dt = Math.min(1 / 20, Math.max(1 / 240, t - st.lt)); st.lt = t;
      if (bt !== st.lb) { st.lb = bt; const n = 1 + (R() < .3 + .5 * hy ? 2 : 0);   /* a kick flicks a little spatter onto the glass */
        for (let i = 0; i < n; i++) st.D.push(spawn(R() * asp, .2 + R() * .8, .015 + R() * .03)); }
      if (S.drop < st.ld - .5) for (let i = 0; i < 9; i++) { const d = spawn(R() * asp, .15 + R() * .85, .04 + R() * .045); d.stick = .1 + R() * .4; st.D.push(d); }   /* the drop slaps a splash onto the glass */
      st.ld = S.drop;
      for (const d of st.D) { d.age += dt;
        if (d.r > .022) { d.stick -= dt; if (d.stick < 0) { d.vy = Math.min(d.vy + dt * (.25 + d.r * 6), .35); if (R() < dt * 1.5) d.stick = .15 + R() * .5; }   /* stick-slip */
          else d.vy *= Math.exp(-dt * 10); }
        d.y -= d.vy * dt; d.x += Math.sin(t * 2 + d.sy * 40) * d.vy * dt * .15; d.wet = Math.min(1, d.wet + d.vy * dt * 8);
        if (d.vy > .05 && d.r > .03 && R() < dt * .3) { const c = spawn(d.x, d.y + d.r * .8, d.r * .45); c.stick = 2; st.D.push(c); d.r *= .85; }   /* leaves a bead behind */
      }
      st.D = st.D.filter(d => d.y > -.08 && d.age < 40);
      for (let i = 0; i < st.D.length; i++) for (let j = i + 1; j < st.D.length; j++) {   /* touching drops merge into one */
        const A = st.D[i], B = st.D[j]; if (A.r <= 0 || B.r <= 0) continue;
        if (Math.hypot(A.x - B.x, A.y - B.y) < (A.r + B.r) * .8) { const big = A.r >= B.r ? A : B, sm = big === A ? B : A; big.r = Math.min(.075, Math.cbrt(big.r ** 3 + sm.r ** 3)); sm.r = 0; } }
      st.D = st.D.filter(d => d.r > 0);
      while (st.D.length > ND) st.D.shift();
      while (st.D.length < 7) st.D.push(spawn(R() * asp, .9 + R() * .1, .03 + R() * .035));
      const D = [], Tr = [];
      for (let i = 0; i < ND; i++) { const d = st.D[i];
        if (d) { D.push(d.x, d.y, d.r, Math.min(1, d.vy * 6)); Tr.push(d.sx, d.sy, d.wet * Math.exp(-Math.max(0, d.age - 6) * .3), 0); } else { D.push(0, 0, 0, 0); Tr.push(0, 0, 0, 0); } }
      const on = (window.EX_WET ?? 1) ? 1 : 0;
      gx.pass(pW, Tg, { uRes: [Tg.w, Tg.h], tSrc: T.tex, uD: D, uTrl: Tr, uOn: on, uT: t }); },
  };
  const ok = () => progs.every(p => p.done && p.ok) && (!!window.EX_WET_SRC || src.ok("exFilmSpin"));
  return { progs, ok, clips };
}
