// Heart Machine pipe family (Dec 2026, Clint: "a maze of plumbing … a modern take on the 90s pipe screensaver … a blueprint").
// Our own take on the growing-pipes idea: machined plumbing that builds itself through a 3D lattice, one cell per beat.
// Bent elbows (no ball joints), flanged collars, chrome, black braided hose, brushed alloy and red lines whose light flows along
// the pipe with the bass. A held bass note ("blah") slows growth and swells the glow; a drop bursts four new lines at once;
// when the lattice fills up, the maze drains away and starts over. Camera: spin + precession + nutation (see the toolkit doc).
//   hmPipes      studio chrome plumbing on black
//   hmPipesPrint the same maze as a live blueprint: white line work on cyan-black paper, the newest run inked in red
// Geometry is generated here (no model file): one swept-tube mesh, instanced as straight runs, elbows and collars.
import { build } from "../glsl/chunks.js";
import { M4 } from "../core/mesh.js";
import { STUDIO } from "./heartmachine-chrome.js";
import { Fluid } from "../sim/fluid.js";

const SEG_U = 24, SEG_V = 20;   // tube mesh: u along the spine, v around it
const VS = `#version 300 es
layout(location=0) in vec2 aUV;
layout(location=1) in vec4 aA;   // straight: start xyz, length   | elbow: corner xyz, bend radius
layout(location=2) in vec4 aB;   // straight: dir xyz, radius     | elbow: in-dir xyz, radius
layout(location=3) in vec4 aC;   // elbow: out-dir xyz, 1 = elbow
layout(location=4) in vec4 aD;   // kind, birth time, grow time, run index
uniform mat4 uVP; uniform float uT, uDrain;
out vec3 vW; out vec3 vN; out float vU; out float vLen; flat out float vKind; out float vAge; out float vRun; out vec3 vAx;
void main(){ float g=clamp((uT-aD.y)/max(aD.z,1e-3),0.,1.); bool cap=aUV.x<0.||aUV.x>1.; float u=min(clamp(aUV.x,0.,1.),g), a=aUV.y*6.2831853; float r=aB.w*(1.-uDrain)*(cap?0.:1.);
  vec3 P, N1, N2, T;
  if(aC.w<.5){ vec3 d=aB.xyz; vec3 up=abs(d.y)<.9?vec3(0.,1.,0.):vec3(1.,0.,0.); N1=normalize(cross(d,up)); N2=cross(d,N1); P=aA.xyz+d*aA.w*u; T=d; vLen=aA.w; }
  else { vec3 d1=aB.xyz, d2=aC.xyz; float R=aA.w, t=u*1.5707963; vec3 C=aA.xyz-d1*R+d2*R; vec3 rad=-d2*cos(t)+d1*sin(t);
    P=C+R*rad; N1=normalize(rad); N2=normalize(cross(d1,d2)); T=d2*sin(t)+d1*cos(t); vLen=R*1.5707963; }
  vec3 n=cos(a)*N1+sin(a)*N2; vec3 W=P+n*r; vW=W; vN=cap?(aUV.x<0.?-T:T):n; vU=u; vKind=aD.x; vAge=uT-aD.y; vRun=aD.w; vAx=T;
  gl_Position=uVP*vec4(W,1.); }`;

const FS = build(STUDIO + `
in vec3 vW; in vec3 vN; in float vU; in float vLen; flat in float vKind; in float vAge; in float vRun; in vec3 vAx;
uniform vec3 uCamP; uniform float uW, uGlow, uFlow, uPrint, uNewest;
vec3 shadeP(vec3 n, vec3 rd){ float c=max(dot(-rd,n),0.); vec3 key=normalize(vec3(-.4,1.,.5)); float dif=max(dot(n,key),0.); float k=vKind;
  if(k==0.) return metal(rd,n,c,vec3(.98,.98,1.),.0)*2.1;                                                            // mirror chrome
  if(k==1.){ float s=vU*vLen; vec3 b=normalize(cross(vAx,n)); float ang=atan(dot(n,b),dot(n,normalize(cross(b,vAx))));   // black braided hose
    float br=sat(.5+.5*sin(s*160.+ang*8.)*sin(s*160.-ang*8.)); br=br*br; return vec3(.008)*(.3+br)+metal(rd,n,c,vec3(.55),.3)*.55*br+vec3(.02)*dif*br; }
  if(k==2.){ float s=vU*vLen, f=fract(s*.9-uFlow+vRun*.37); float pulse=exp(-f*7.)*.9+.04;                     // red line: dark anodised tube, light flowing along it
    return metal(rd,n,c,RED*.45,.15)*1.3+RED*uGlow*pulse*1.2*pow(c,.5)+RED*pow(1.-c,3.)*.12; }
  float br=.92+.08*sin(vU*vLen*600.); return (metal(rd,n,c,vec3(.9,.91,.94),.35)*1.9+vec3(.05)*dif)*br; }            // brushed alloy (collars)
void main(){ vec3 rd=normalize(vW-uCamP), n=normalize(vN); float c=abs(dot(rd,n)); vec3 col;
  if(uPrint>.5){   // blueprint as a technical drawing: opaque pipe bodies (hidden lines removed), a constant-width silhouette, dash-dot centre lines, joint rings
    float w=max(fwidth(c),1e-4), sil=1.-smoothstep(.2,.2+w*1.6,c);
    float s=vU*vLen, cl=(1.-smoothstep(.985-w*1.2,.985,c))*0.; cl=smoothstep(1.-w*2.2,1.-w*.6,c)*step(.3,fract(s*1.1))*(1.-step(.8,fract(s*1.1))*step(fract(s*1.1),.88));
    float jt=min(vU,1.-vU)*vLen, ring=1.-smoothstep(.004,.004+fwidth(jt)*1.5,jt);
    vec3 ink=vRun>=uNewest-.5?vec3(1.,.24,.16):vec3(.9,.97,1.), paper=vec3(.03,.12,.17)+vec3(.02,.05,.06)*pow(c,2.);
    col=mix(paper,ink,sat(sil+cl*.55+ring*.5*step(2.5,vKind))); col*=min(1.,vAge*3.)*(1.+uGlow*.12); o=vec4(col*uW,1.); return; }
  col=shadeP(n,rd)*min(1.,vAge*4.+.2); col=aces(col*1.15); o=vec4(pow(col,vec3(1./2.2))*uW,1.); }`, ["hash", "noise", "sdf", "light"]);

const BG = build(STUDIO + `
uniform float uW, uPrint, uGlow; uniform vec2 uGrid;
void main(){ vec2 p=vUv-.5; vec3 col;
  if(uPrint>.5){ vec2 g=vUv*uGrid; vec2 f=abs(fract(g)-.5); float line=smoothstep(.47,.5,max(f.x,f.y)), maj=smoothstep(.485,.5,max(abs(fract(g/5.)-.5).x,abs(fract(g/5.)-.5).y));
    col=vec3(.02,.075,.11)+vec3(.06,.16,.21)*line*.6+vec3(.1,.25,.32)*maj*.7; col*=1.-.45*dot(p,p)*2.; o=vec4(col*uW,1.); return; }
  col=vec3(.002)+RED*.012*uGlow*exp(-dot(p*vec2(1.,2.2),p*vec2(1.,2.2))*4.); col=aces(col*1.15)*(1.-.35*dot(p,p)*2.); o=vec4(pow(col,vec3(1./2.2))*uW,1.); }`, ["hash", "noise", "sdf", "light"]);

// steam: a stable-fluids layer over the chrome maze; joints vent on snares and hats, the drop blows every joint at once
const STEAM = build(`uniform sampler2D tDye; uniform float uGlow; void main(){ vec2 px=1./vec2(textureSize(tDye,0));
  float d=0.; for(int i=0;i<9;i++){ float an=float(i)*2.4, r=sqrt(float(i))*4.6; d+=texture(tDye,vUv+vec2(cos(an),sin(an))*r*px).r; } d/=9.;   /* the sim only gives the envelope: blur away its swirl filaments */
  d*=smoothstep(1.,.45,vUv.y);                                                                        /* it thins out as it climbs */
  vec2 q=vUv*vec2(uRes.x/uRes.y,1.); float t=uTime;
  float w=fbm3(vec3(q*5.+vec2(0.,-t*.5),t*.2),4), f=fbm3(vec3(q*16.+vec2(w*1.6,-t*1.2),t*.5),4);   /* billows + fine wisps, both drifting up */
  float n=sat(.25+.9*w+.6*f);
  float a=1.-exp(-d*3.2*n*n);                                                                         /* optical depth: edges fray into noise, cores go milky */
  vec3 lit=mix(vec3(.55,.58,.64),vec3(.96,.97,1.),sat(f*1.4+.3));                                   /* soft grey-white, a touch cool, lit on its tops */
  lit+=vec3(1.,.22,.12)*.4*uGlow*smoothstep(.5,0.,vUv.y);                                           /* the red floor light catches its underside */
  o=vec4(lit*a,a*.8); }`, ["hash", "noise"]);
const AVG = build(`uniform sampler2D tA, tB; void main(){ o=vec4((texture(tA,vUv).rgb+texture(tB,vUv).rgb),1.); }`, []);

// ---- maze growth (pure JS, deterministic per seed) ----
const DIRS = [[1, 0, 0], [-1, 0, 0], [0, 1, 0], [0, -1, 0], [0, 0, 1], [0, 0, -1]];
const NX = 9, NY = 6, NZ = 7, R = .32, RAD = .085, KINDS = [0, 1, 2, 0, 1, 3];
function Maze(seed) {
  let s = seed * 9301 + 49297; const rnd = () => (s = (s * 16807) % 2147483647) / 2147483647;
  const occ = new Set(), key = (x, y, z) => x + "," + y + "," + z, inB = (x, y, z) => x >= 0 && y >= 0 && z >= 0 && x < NX && y < NY && z < NZ;
  const runs = [], inst = []; let nRun = 0;
  const W = c => [c[0] - (NX - 1) / 2, c[1] - (NY - 1) / 2, c[2] - (NZ - 1) / 2];
  function start(t) { for (let tries = 0; tries < 40; tries++) { const c = [rnd() * NX | 0, rnd() * NY | 0, rnd() * NZ | 0]; if (occ.has(key(...c))) continue;
      occ.add(key(...c)); const r = { c, d: DIRS[rnd() * 6 | 0], straight: 0, kind: KINDS[(nRun + (rnd() * 2 | 0)) % KINDS.length], id: nRun++, alive: true, last: null };
      const p = W(c); inst.push({ a: [p[0], p[1] - .14, p[2], .28], b: [0, 1, 0, RAD * 1.55], c: [0, 0, 0, 0], d: [3, t, .2, r.id], cap: true });   // start valve (short fat alloy stub)
      runs.push(r); return r; } return null; }
  // one step: try to carry on straight (runs of 1–4), else turn; stuck = the run ends with a cap
  function step(r, t, dur, turnBias) {
    const opts = DIRS.filter(d => !(d[0] === -r.d[0] && d[1] === -r.d[1] && d[2] === -r.d[2]) && inB(r.c[0] + d[0], r.c[1] + d[1], r.c[2] + d[2]) && !occ.has(key(r.c[0] + d[0], r.c[1] + d[1], r.c[2] + d[2])));
    if (!opts.length) { r.alive = false; return; }
    const canStraight = opts.includes(r.d); let nd = r.d;
    if (!canStraight || (r.straight >= 1 && rnd() < .28 + turnBias + r.straight * .12)) { const turns = opts.filter(d => d !== r.d); nd = turns.length ? turns[rnd() * turns.length | 0] : r.d; }
    const turned = nd !== r.d, p0 = W(r.c), nc = [r.c[0] + nd[0], r.c[1] + nd[1], r.c[2] + nd[2]], p1 = W(nc);
    if (turned) { if (r.last) r.last.a[3] = Math.max(.02, r.last.a[3] - R);   /* the run into a corner stops where the elbow starts (it used to poke out past the bend as a stub) */
      inst.push({ a: [...p0, R], b: [...r.d, RAD], c: [...nd, 1], d: [r.kind, t, dur * .35, r.id] }); r.straight = 0; }   // elbow at the corner
    else r.straight++;
    const sa = turned ? R : 0, a = p0.map((v, i) => v + nd[i] * sa);   // straight run from the elbow's end to the next cell centre
    const seg = { a: [...a, 1 - sa], b: [...nd, RAD], c: [0, 0, 0, 0], d: [r.kind, t + (turned ? dur * .35 : 0), dur * (turned ? .65 : 1), r.id] }; inst.push(seg); r.last = seg;
    if (!turned && r.straight % 2 === 0) { const m = p0.map((v, i) => v + nd[i] * .45); inst.push({ a: [...m, .07], b: [...nd, RAD * 1.5], c: [0, 0, 0, 0], d: [3, t + dur * .5, .08, r.id] }); }   // flanged collar
    r.d = nd; r.c = nc; occ.add(key(...nc)); }
  return { runs, inst, start, step, get full() { return occ.size > NX * NY * NZ * .42 || inst.length > 900; }, get newest() { return nRun - 1; } };
}

export function HeartMachinePipes(gx) {
  const gl = gx.gl, pM = gx.program(FS, "hmPipesMesh", VS), pBg = gx.program(BG, "hmPipesBg"), pAvg = gx.program(AVG, "hmPipesAvg"), pSteam = gx.program(STEAM, "hmPipesSteam");
  const F = new Fluid(gx, 128, 58, 640, 288, { field: `uniform sampler2D tStDye; vec2 fieldForce(vec2 uv){ float d=texture(tStDye,uv).r;
    return curl2(uv*vec2(4.,2.),uTime*.5)*110.*min(d,1.5)+vec2(0.,420.*min(d,2.));   /* hot vapour rises and churns; empty air stays still */ }` });
  let stLS = 0, stLH = 0, stLD = 99; const jets = [];
  // swept-tube mesh (u, v) shared by every instance
  const uv = [], idx = []; for (let i = -1; i <= SEG_U + 1; i++) for (let j = 0; j <= SEG_V; j++) uv.push(i < 0 ? -.01 : i > SEG_U ? 1.01 : i / SEG_U, j / SEG_V);   /* outer rows close the ends */
  for (let i = 0; i < SEG_U + 2; i++) for (let j = 0; j < SEG_V; j++) { const a = i * (SEG_V + 1) + j, b = a + SEG_V + 1; idx.push(a, b, a + 1, a + 1, b, b + 1); }
  const vao = gl.createVertexArray(); gl.bindVertexArray(vao);
  const vb = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, vb); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(uv), gl.STATIC_DRAW); gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 8, 0);
  const ib = gl.createBuffer(); gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, ib); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, new Uint16Array(idx), gl.STATIC_DRAW);
  const MAXI = 1200, ibuf = gl.createBuffer(), idata = new Float32Array(MAXI * 16); gl.bindBuffer(gl.ARRAY_BUFFER, ibuf); gl.bufferData(gl.ARRAY_BUFFER, idata.byteLength, gl.DYNAMIC_DRAW);
  for (let k = 0; k < 4; k++) { gl.enableVertexAttribArray(1 + k); gl.vertexAttribPointer(1 + k, 4, gl.FLOAT, false, 64, k * 16); gl.vertexAttribDivisor(1 + k, 1); }
  gl.bindVertexArray(gx.vao);
  const tmp = {}, T2 = (T, i) => { const k = T.w + "x" + T.h + ":" + i; return tmp[k] || (tmp[k] = gx.target(T.w, T.h, { float: false, depth: true })); };

  // one maze per clip, grown in beat time; restarts when full (drains first) and bursts on drops
  const st = {};
  function grow(name, a) { let m = st[name]; const t = a.now, bt = a.beat + a.phase, S = a.S, dur = 60 / Math.max(60, S.bpm || 140);
    if (!m || m.v !== a.v) m = st[name] = { M: Maze(a.v * 7 + name.length), v: a.v, lastB: Math.floor(bt), drainAt: -1, lastDrop: S.drop };
    const M = m.M; if (!M.runs.length) for (let k = 0; k < 2; k++) M.start(t);
    if (S.drop < m.lastDrop && S.drop < 1) { for (let k = 0; k < 4; k++) M.start(t); }   // drop: four new lines burst out at once
    m.lastDrop = S.drop;
    if (m.drainAt < 0 && M.full) m.drainAt = t;
    if (m.drainAt >= 0 && t - m.drainAt > 1.6) { m = st[name] = { M: Maze(a.v * 7 + Math.floor(t)), v: a.v, lastB: Math.floor(bt), drainAt: -1, lastDrop: S.drop }; m.M.start(t); m.M.start(t); }
    const hold = S.noteK === "blah", per = hold ? 2 : a.hy > .7 ? .5 : 1;   
    m.acc = (m.acc || 0) + Math.max(0, Math.min(1, bt - (m.pb ?? bt))) / per; m.pb = bt; if (m.acc >= 1 && m.drainAt < 0) { m.acc = Math.min(1, m.acc - 1);
      const live = m.M.runs.filter(r => r.alive); if (live.length < 2 + (a.hy > .6 ? 2 : 0)) m.M.start(t);
      for (const r of live) m.M.step(r, t, dur * per * .9, S.snareP > .6 ? .25 : 0); }   // snares make the lines turn
    return m; }

  function scene(T, m, a, eye, at, w, jit, print) {
    const asp = T.w / T.h, P = M4.persp(.62, asp, .1, 80), V = M4.look(eye, at), J = M4.trs([jit[0] * 2 / T.w, jit[1] * 2 / T.h, 0]), VP = M4.mul(J, M4.mul(P, V));
    const S = a.S, glow = .7 + a.P * 1.2 * (.4 + a.hy) + (S.note || 0) * 1.5 + 3 * Math.exp(-(S.drop < 900 ? S.drop : 99) * 2);
    const drain = m.drainAt >= 0 ? Math.min(1, (a.now - m.drainAt) / 1.4) : 0;
    gx.clear(T, [0, 0, 0, 1]); gl.clearDepth(1); gl.clear(gl.DEPTH_BUFFER_BIT);
    gx.pass(pBg, T, { uW: w, uPrint: print, uGlow: glow, uGrid: [T.w / T.h * 18, 18] });
    const I = m.M.inst, n = Math.min(MAXI, I.length); for (let i = 0; i < n; i++) { const q = I[i]; idata.set(q.a, i * 16); idata.set(q.b, i * 16 + 4); idata.set(q.c, i * 16 + 8); idata.set(q.d, i * 16 + 12); }
    gl.bindBuffer(gl.ARRAY_BUFFER, ibuf); gl.bufferSubData(gl.ARRAY_BUFFER, 0, idata.subarray(0, n * 16));
    gx.bind(T); gl.enable(gl.DEPTH_TEST); gl.depthFunc(gl.LEQUAL);
    pM.use({ uVP: VP, uCamP: eye, uT: a.now, uDrain: drain, uW: w, uGlow: glow, uFlow: (a.beat + a.phase) * (.5 + (S.bass || 0)), uPrint: print, uNewest: m.M.newest, uAcc: [1, .07, .035],
      uP: a.P, uHy: a.hy, uB: a.b, uDr: S.drop < 900 ? S.drop : 99, uPh: a.phase, uV: a.now, uX: a.beat + a.phase, uRot: 0, uBeatS: 1 });
    gl.bindVertexArray(vao); gl.drawElementsInstanced(gl.TRIANGLES, idx.length, gl.UNSIGNED_SHORT, 0, n); gl.bindVertexArray(gx.vao); gl.disable(gl.DEPTH_TEST); }

  // camera: spin (orbit) + precession (the orbit's axis sweeps a cone once per 4 bars) + nutation (bass nods it deeper)
  function cam(a, R) { const bt = a.beat + a.phase, S = a.S, spin = a.now * .16, pre = bt / 16 * Math.PI * 2, tilt = .38 + .12 * Math.sin(pre) + (S.note || 0) * .14 + (S.bass || 0) * .03 * Math.sin(a.now * 7);
    const x = Math.cos(spin) * R, z = Math.sin(spin) * R, y = Math.sin(tilt) * R * .8 + Math.cos(pre) * .6, d = (S.drop < 900 ? Math.exp(-S.drop * 4) : 0) * .06;
    return [[x + (Math.random() - .5) * d, y + (Math.random() - .5) * d, z], [Math.sin(pre) * .3, 0, Math.cos(pre) * .3]]; }
  function render(T, a, name, print) { if (!ok()) return gx.clear(T, [0, 0, 0, 1]); const m = grow(name, a), R = 11.5 - a.hy * 1.5 - (a.S.note || 0) * .8, [eye, at] = cam(a, R);
    if ((a.aa || 1) < 2) scene(T, m, a, eye, at, 1, [0, 0], print);
    else { const A = T2(T, 0), B = T2(T, 1); scene(A, m, a, eye, at, .5, [.25, -.25], print); scene(B, m, a, eye, at, .5, [-.25, .25], print); gx.pass(pAvg, T, { tA: A.tex, tB: B.tex }); }
    if (!print) steam(T, m, a, eye, at); }
  function steam(T, m, a, eye, at) {   // joints (elbows + collars) project to the screen; the newest ones vent
    const S = a.S, c = { uRes: [128, 58], uTime: a.now, uFrame: 0 }, VP = M4.mul(M4.persp(.62, T.w / T.h, .1, 80), M4.look(eye, at));
    const J = []; for (let i = m.M.inst.length - 1; i >= 0 && J.length < 10; i--) { const q = m.M.inst[i]; if (q.c[3] === 1 || q.d[0] === 3) J.push(q.a); }
    const scr = p => { const x = VP[0] * p[0] + VP[4] * p[1] + VP[8] * p[2] + VP[12], y = VP[1] * p[0] + VP[5] * p[1] + VP[9] * p[2] + VP[13], w = VP[3] * p[0] + VP[7] * p[1] + VP[11] * p[2] + VP[15]; return w > .1 ? [x / w * .5 + .5, y / w * .5 + .5] : null; };
    const vent = (p, k) => { const u = scr(p); if (!u || u[0] < -.1 || u[0] > 1.1 || u[1] < -.1 || u[1] > 1.1) return; jets.push({ u, k, t0: a.now, life: .18 + .32 * Math.min(1, k), an: Math.PI / 2 + (Math.random() - .5) * .9 }); };
    const hit = S.drop < stLD - .5; stLD = S.drop;
    if (hit) J.forEach(p => vent(p, 2.2));
    if (S.snare && !stLS && J.length) vent(J[Math.random() * J.length | 0], 1.4); stLS = S.snare ? 1 : 0;
    if (S.hat && !stLH && J.length) vent(J[Math.random() * Math.min(4, J.length) | 0], .5); stLH = S.hat ? 1 : 0;
    if (J.length && Math.random() < .12 + .3 * (S.note || 0)) vent(J[0], .3 + .6 * (S.note || 0));   // the newest joint always hisses a little; the blah makes it roar
    for (let i = jets.length - 1; i >= 0; i--) { const q = jets[i], e = (a.now - q.t0) / q.life; if (e > 1 || e < 0 || jets.length > 40) { jets.splice(i, 1); continue; }
      const g = q.k * (1 - e) * (1 - e), an = q.an + (Math.random() - .5) * .35;   // a jet: hard narrow burst that sputters out, not one puff
      F.splat(c, q.u[0], q.u[1], Math.cos(an) * 900 * g, Math.sin(an) * 1300 * g, [1.4 * g, 1.4 * g, 1.4 * g], .0002 + .00025 * Math.min(1.5, q.k)); }
    c.tStDye = F.dye.read; F.step(c, 1 / 60, { curl: 1.5, iters: 14, velDiss: 1.1, dyeDiss: 1.5 });
    gx.pass(pSteam, T, { uTime: a.now, tDye: F.dye.read, uGlow: Math.min(2, .7 + a.P * a.hy) }, "over"); }   // premultiplied over: steam veils what is behind it

  const clips = { hmPipes: (T, a) => render(T, a, "hmPipes", 0), hmPipesPrint: (T, a) => render(T, a, "hmPipesPrint", 1) };
  function ok() { return [pM, pBg, pAvg, pSteam, ...F.progs].every(p => p.done && p.ok); }
  return { progs: [pM, pBg, pAvg, pSteam, ...F.progs], ok, clips };
}
