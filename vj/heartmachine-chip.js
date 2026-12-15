// Heart Machine exploded sigil chip (Dec 2026, Clint: "more alive, more detailed … the circuits turn into an exploded schematic view,
// the logo shoots up from the middle, different parts move with different parts of the beat").
// A live, layered chip package on a circuit board. Every layer is its own part and lifts on its own:
//   board (traces radiate out; hi-hats race light along them) · solder balls · substrate · die · bond wires · lid · gull-wing pins · sigil
//   kick        layers pop up into a stacked exploded view and spring back (harder kicks pop higher)
//   bass "blah" the stack holds open for the whole note and turns slowly, like an inspection view
//   snare       the sigil shoots up out of the lid, spins and drops back in
//   drop        the full blueprint: everything flies apart, the shading turns to a white-line schematic on grid paper, then slams shut
// Geometry is generated here: instanced bevel-faked boxes and spheres. Camera: spin + precession + nutation.
import { build } from "../glsl/chunks.js";
import { M4 } from "../core/mesh.js";
import { STUDIO } from "./heartmachine-chrome.js";

const VS = `#version 300 es
layout(location=0) in vec3 aP; layout(location=1) in vec3 aN;
layout(location=2) in vec4 aA;   // centre xyz, layer
layout(location=3) in vec4 aB;   // size xyz, kind
layout(location=4) in vec4 aC;   // rotY, spread (outward push when exploded), arc (bond wire bow), seed
uniform mat4 uVP; uniform float uLift[8]; uniform float uSpin, uSig, uSigSpin, uEx;
out vec3 vW; out vec3 vN; out vec3 vL; flat out float vKind; flat out float vLayer; out float vSeed;
vec3 ry(vec3 p, float a){ float c=cos(a), s=sin(a); return vec3(c*p.x+s*p.z, p.y, -s*p.x+c*p.z); }
void main(){ int L=int(aA.w+.5); vec3 lp=aP*aB.xyz; vec3 n=aN/aB.xyz;
  if(aC.z>0.){ float t=aP.x+.5; lp.y+=sin(t*3.14159)*aC.z; }   // bond wire: bow the thin box into an arch
  vec3 p=ry(lp,aC.x); n=ry(n,aC.x);
  vec3 c=aA.xyz; vec2 out2=length(c.xz)>1e-3?normalize(c.xz):vec2(0.); c.xz+=out2*aC.y*uEx; c.y+=uLift[L];
  if(L==7){ p=ry(p,uSigSpin); c.y+=uSig; }   // the sigil rides its own lift and spin
  vec3 W=ry(c+p,uSpin); vW=W; vN=normalize(ry(n,uSpin)); vL=aP; vKind=aB.w; vLayer=aA.w; vSeed=aC.w;
  gl_Position=uVP*vec4(W,1.); }`;

const FS = build(STUDIO + `
in vec3 vW; in vec3 vN; in vec3 vL; flat in float vKind; flat in float vLayer; in float vSeed;
uniform vec3 uCamP; uniform float uW, uGlow, uPrint, uHat, uFlowT, uSpin, uSig;
const vec3 GOLD=vec3(1.,.72,.22);
float edgeK(){ vec3 a=abs(vL)*2.; float m1=max(a.x,max(a.y,a.z)), m2=a.x+a.y+a.z-m1-min(a.x,min(a.y,a.z)); return smoothstep(.9,.985,m2); }   // fake bevel: bright where two faces meet
vec3 boardTr(vec3 p, out float glow){ vec2 q=vec2(cos(uSpin)*p.x-sin(uSpin)*p.z, sin(uSpin)*p.x+cos(uSpin)*p.z);   // undo the spin: traces live in board space
  bool hx=abs(q.x)>abs(q.y); float along=hx?abs(q.x):abs(q.y), perp=hx?q.y:q.x; float lane=floor(perp*9.), f=abs(fract(perp*9.)-.5);
  float h=h11(lane+(hx?3.1:7.7)+sign(hx?q.x:q.y)*1.3); float has=step(.25,h)*step(1.15,along)*step(along,1.6+h*4.);
  float line=smoothstep(.16,.08,f)*has; float pu=exp(-fract(along*.45-uFlowT*(.6+h)+h*3.)*9.);
  glow=line*(.25+pu*(.6+2.5*uHat)); return vec3(line); }
vec3 shadeC(vec3 n, vec3 rd){ float c=max(dot(-rd,n),0.), k=vKind; float e=edgeK(); vec3 rim=env(reflect(rd,n))*e*.6;
  if(k==0.){ float g; vec3 l=boardTr(vW,g); vec3 base=vec3(.006,.009,.007)+env(reflect(rd,n))*.04*fres(c,.04);   // board + gold traces
    return base+metal(rd,n,c,GOLD*.8,.2)*l*.9+GOLD*g*uGlow*.9; }
  if(k==1.) return metal(rd,n,c,vec3(.85,.86,.9),.1)*1.8;                                                             // solder balls
  if(k==2.) return vec3(.02,.03,.025)+env(reflect(rd,n))*.05*fres(c,.04)+GOLD*.5*step(.47,max(abs(vL.x),abs(vL.z)))*step(.4,vL.y)+rim; // substrate with gold pad ring
  if(k==3.){ vec2 u=vL.xz*22.; float cell=step(.82,max(fract(u.x),fract(u.y))); float ir=.5+.5*sin(dot(reflect(rd,n),vec3(4.,7.,3.))); // silicon die: iridescent grid
    return mix(vec3(.02,.03,.06),vec3(.08,.05,.12)+vec3(.1,.2,.3)*ir*.4,step(.45,vL.y))+metal(rd,n,c,vec3(.6,.65,.8),.05)*.8+RED*cell*uGlow*.15+rim; }
  if(k==4.) return metal(rd,n,c,GOLD,.1)*1.8;                                                                          // gold bond wires
  if(k==5.){ float br=.92+.08*sin(vL.x*300.); vec3 col=(metal(rd,n,c,vec3(.12,.12,.14),.3)*1.6+vec3(.004))*br+rim*1.5;   // black anodised lid
    if(vL.y>.45){ vec2 u=vL.xz*2.; float d=1e3; float r=length(u); d=min(d,abs(r-.62)); d=min(d,abs(r-.16));
      for(int i=0;i<3;i++){ float a=float(i)*2.0944+1.5708, b=a+2.0944; vec2 p0=vec2(cos(a),sin(a))*.62, p1=vec2(cos(b),sin(b))*.62; vec2 pa=u-p0, ba=p1-p0; d=min(d,length(pa-ba*clamp(dot(pa,ba)/dot(ba,ba),0.,1.))); }
      float g=smoothstep(.03,.012,d); col=mix(col,metal(rd,n,c,GOLD,.15)*1.6+GOLD*(.25+.35*uGlow),g*(1.-step(.5,uSig))); }   // engraved sigil (empty while the sigil is up)
    return col; }
  if(k==6.) return metal(rd,n,c,vec3(.8,.81,.85),.2)*1.7;                                                              // pins
  return metal(rd,n,c,GOLD,.05)*2.+GOLD*uGlow*.35; }                                                                    // the sigil itself
void main(){ vec3 rd=normalize(vW-uCamP), n=normalize(vN); float c=abs(dot(rd,n)); vec3 col=shadeC(n,rd);
  if(uPrint>0.){ float edge=sat(edgeK()*1.4+pow(1.-c,3.)); float g=0.; if(vKind==0.) boardTr(vW,g);
    vec3 ink=vKind==7.?vec3(1.,.25,.15):vec3(.88,.98,1.); vec3 pr=mix(vec3(.03,.12,.17),ink,sat(edge+g*.8)); col=mix(col,pr,uPrint); o=vec4(col*uW,1.); return; }
  col=aces(col*1.15); o=vec4(pow(col,vec3(1./2.2))*uW,1.); }`, ["hash", "noise", "sdf", "light"]);

const BG = build(`uniform float uW, uPrint; uniform vec2 uGrid;
void main(){ vec2 p=vUv-.5; vec2 g=vUv*uGrid; vec2 f=abs(fract(g)-.5); float line=smoothstep(.47,.5,max(f.x,f.y)); vec2 f5=abs(fract(g/5.)-.5); float maj=smoothstep(.485,.5,max(f5.x,f5.y));
  vec3 pr=vec3(.02,.075,.11)+vec3(.06,.16,.21)*line*.6+vec3(.1,.25,.32)*maj*.7; vec3 bl=vec3(.0)+vec3(.012,.004,.003)*exp(-dot(p,p)*5.);
  o=vec4(mix(bl,pr,uPrint)*(1.-.4*dot(p,p)*2.)*uW,1.); }`, []);
const AVG = build(`uniform sampler2D tA, tB; void main(){ o=vec4((texture(tA,vUv).rgb+texture(tB,vUv).rgb),1.); }`, []);

function boxMesh() { const P = [], N = [], I = []; const F = [[0, 1, 2], [0, -1, 2], [1, 1, 0], [1, -1, 0], [2, 1, 1], [2, -1, 1]];   // axis, sign, other axis
  for (const [ax, sg] of F) { const u = (ax + 1) % 3, v = (ax + 2) % 3, b = P.length / 3;
    for (const [a, c] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) { const p = [0, 0, 0]; p[ax] = .5 * sg; p[u] = .5 * a; p[v] = .5 * c; P.push(...p); const n = [0, 0, 0]; n[ax] = sg; N.push(...n); }
    if (sg > 0) I.push(b, b + 1, b + 2, b, b + 2, b + 3); else I.push(b, b + 2, b + 1, b, b + 3, b + 2); }
  return { P, N, I }; }
function sphMesh(nu = 14, nv = 9) { const P = [], N = [], I = [];
  for (let j = 0; j <= nv; j++) for (let i = 0; i <= nu; i++) { const th = j / nv * Math.PI, ph = i / nu * Math.PI * 2, n = [Math.sin(th) * Math.cos(ph), Math.cos(th), Math.sin(th) * Math.sin(ph)]; P.push(...n.map(x => x * .5)); N.push(...n); }
  for (let j = 0; j < nv; j++) for (let i = 0; i < nu; i++) { const a = j * (nu + 1) + i, b = a + nu + 1; I.push(a, a + 1, b, a + 1, b + 1, b); }
  return { P, N, I }; }

// the parts list: [cx, cy, cz, layer,  sx, sy, sz, kind,  rotY, spread, arc, seed]
function parts() { const B = [], S = [], add = (arr, ...v) => arr.push(v);
  add(B, 0, -.05, 0, 0, 9, .1, 9, 0, 0, 0, 0, 0);                                                           // board
  for (let i = 0; i < 12; i++) for (let j = 0; j < 12; j++) add(S, -.66 + i * .12, .05, -.66 + j * .12, 1, .075, .075, .075, 1, 0, 0, 0, i * 12 + j);   // solder ball grid
  add(B, 0, .14, 0, 2, 1.7, .08, 1.7, 2, 0, 0, 0, 0);                                                       // substrate
  add(B, 0, .23, 0, 3, .78, .06, .78, 3, 0, 0, 0, 0);                                                       // die
  for (let s = 0; s < 4; s++) for (let k = 0; k < 9; k++) { const a = s * Math.PI / 2, t = -.32 + k * .08, cx = Math.cos(a) * .55, cz = Math.sin(a) * .55;   // bond wires: die edge -> pad ring
    add(B, cx - Math.sin(a) * t, .27, cz + Math.cos(a) * t, 4, .32, .012, .012, 4, -a, 0, .07, k); }
  add(B, 0, .42, 0, 5, 1.95, .16, 1.95, 5, 0, 0, 0, 0);                                                     // lid / package body
  for (let s = 0; s < 4; s++) for (let k = 0; k < 16; k++) { const a = s * Math.PI / 2, t = -.84 + k * .112, cx = Math.cos(a) * 1.1, cz = Math.sin(a) * 1.1;   // gull-wing pins
    add(B, cx - Math.sin(a) * t, .36, cz + Math.cos(a) * t, 6, .34, .03, .05, 6, -a, .7, 0, k); }
  for (let i = 0; i < 48; i++) { const a = i / 48 * Math.PI * 2; add(B, Math.cos(a) * .62, .62, Math.sin(a) * .62, 7, .09, .05, .035, 7, -a + Math.PI / 2, 0, 0, i); }   // sigil: ring
  for (let i = 0; i < 3; i++) { const a = i * 2.0944 + 1.5708, b = a + 2.0944, x = (Math.cos(a) + Math.cos(b)) * .31, z = (Math.sin(a) + Math.sin(b)) * .31;
    add(B, x, .62, z, 7, 1.07, .05, .04, 7, -Math.atan2(Math.sin(b) - Math.sin(a), Math.cos(b) - Math.cos(a)), 0, 0, i); }   // triangle edges
  for (let i = 0; i < 20; i++) { const a = i / 20 * Math.PI * 2; add(B, Math.cos(a) * .16, .62, Math.sin(a) * .16, 7, .06, .05, .03, 7, -a + Math.PI / 2, 0, 0, i); }   // eye ring
  return { B, S }; }

export function HeartMachineChip(gx) {
  const gl = gx.gl, pM = gx.program(FS, "hmChipMesh", VS), pBg = gx.program(BG, "hmChipBg"), pAvg = gx.program(AVG, "hmChipAvg");
  const { B, S } = parts(), groups = [];
  for (const [mesh, list] of [[boxMesh(), B], [sphMesh(), S]]) {
    const vao = gl.createVertexArray(); gl.bindVertexArray(vao);
    const pb = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, pb); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(mesh.P), gl.STATIC_DRAW); gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 3, gl.FLOAT, false, 0, 0);
    const nb = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, nb); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(mesh.N), gl.STATIC_DRAW); gl.enableVertexAttribArray(1); gl.vertexAttribPointer(1, 3, gl.FLOAT, false, 0, 0);
    const ib = gl.createBuffer(); gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, ib); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, new Uint16Array(mesh.I), gl.STATIC_DRAW);
    const inst = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, inst); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(list.flat()), gl.STATIC_DRAW);
    for (let k = 0; k < 3; k++) { gl.enableVertexAttribArray(2 + k); gl.vertexAttribPointer(2 + k, 4, gl.FLOAT, false, 48, k * 16); gl.vertexAttribDivisor(2 + k, 1); }
    groups.push({ vao, n: mesh.I.length, count: list.length }); }
  gl.bindVertexArray(gx.vao);
  const tmp = {}, T2 = (T, i) => { const k = T.w + "x" + T.h + ":" + i; return tmp[k] || (tmp[k] = gx.target(T.w, T.h, { float: false, depth: true })); };

  // springs per layer + sigil; the state lives across frames
  const st = { lift: new Float32Array(8), vel: new Float32Array(8), spin: 0, sig: 0, sigV: 0, sigSpin: 0, ex: 0, lastT: 0, lastDrop: 99 };
  const GAP = [0, .35, .7, 1.05, 1.15, 1.55, 1.55, 2.15];   // fully exploded height of each layer
  function step(a) { const S = a.S, t = a.now, dt = Math.min(.05, Math.max(0, t - st.lastT)); st.lastT = t;
    const dropE = S.drop < 900 ? (S.drop < 2.4 ? 1 : Math.exp(-(S.drop - 2.4) * 5)) : 0;          // drop: hold fully open ~2.4 s, then slam shut
    const blah = S.noteK === "blah" || S.noteK === "hold" ? S.note * (S.noteK === "blah" ? .65 : .22) : 0, kick = a.P * (.12 + .25 * (S.bass || 0)) * (.4 + a.hy);
    const open = Math.max(dropE, blah) + kick + (S.noteIn < .45 ? -.04 : 0);
    for (let i = 1; i < 8; i++) { const tgt = GAP[i] * open, k = 140, d = 16; st.vel[i] += ((tgt - st.lift[i]) * k - st.vel[i] * d) * dt; st.lift[i] += st.vel[i] * dt; }
    st.ex += ((dropE * 1 + blah * .5) - st.ex) * Math.min(1, dt * 8);
    if (S.snareP > .95) st.sigV = Math.max(st.sigV, 4.5 + a.hy * 2);                                 // snare: the sigil shoots up
    st.sigV -= 14 * dt; st.sig = Math.max(0, st.sig + st.sigV * dt); if (st.sig === 0 && st.sigV < 0) st.sigV = 0;
    st.sigSpin += dt * (st.sig * 5 + .2); st.spin += dt * (.12 + blah * .9 + dropE * .4);
    return { dropE }; }
  function scene(T, a, eye, at, w, jit, U) {
    const asp = T.w / T.h, P = M4.persp(.6, asp, .1, 80), V = M4.look(eye, at), J = M4.trs([jit[0] * 2 / T.w, jit[1] * 2 / T.h, 0]), VP = M4.mul(J, M4.mul(P, V));
    gx.clear(T, [0, 0, 0, 1]); gl.clearDepth(1); gl.clear(gl.DEPTH_BUFFER_BIT);
    gx.pass(pBg, T, { uW: w, uPrint: U.uPrint, uGrid: [T.w / T.h * 18, 18] });
    gx.bind(T); gl.enable(gl.DEPTH_TEST); gl.depthFunc(gl.LEQUAL); pM.use({ ...U, uVP: VP, uCamP: eye, uW: w });
    for (const g of groups) { gl.bindVertexArray(g.vao); gl.drawElementsInstanced(gl.TRIANGLES, g.n, gl.UNSIGNED_SHORT, 0, g.count); }
    gl.bindVertexArray(gx.vao); gl.disable(gl.DEPTH_TEST); }
  function render(T, a) { if (!ok()) return gx.clear(T, [0, 0, 0, 1]);
    const { dropE } = step(a), S = a.S, bt = a.beat + a.phase, pre = bt / 16 * Math.PI * 2, nut = (S.note || 0) * .12 + (S.bass || 0) * .02 * Math.sin(a.now * 6);
    const el = .62 + .1 * Math.sin(pre) + nut - dropE * .12, az = .5 + .25 * Math.cos(pre), R = 5.6 + dropE * 1.4 - a.hy * .4;
    const eye = [Math.sin(az) * Math.cos(el) * R, Math.sin(el) * R + .4, Math.cos(az) * Math.cos(el) * R], at = [0, .5 + dropE * .5 + (S.note || 0) * .2, 0];
    const glow = .8 + a.P * 1.2 * (.4 + a.hy) + 2.5 * dropE;
    const U = { uLift: st.lift, uSpin: st.spin, uSig: st.sig, uSigSpin: st.sigSpin, uEx: st.ex, uGlow: glow, uPrint: Math.min(1, dropE * 1.2), uHat: S.hatP || 0, uFlowT: bt * .5,
      uAcc: [1, .07, .035], uP: a.P, uHy: a.hy, uB: a.b, uDr: S.drop < 900 ? S.drop : 99, uPh: a.phase, uV: a.now, uX: bt, uRot: 0, uBeatS: 1 };
    if ((a.aa || 1) < 2) return scene(T, a, eye, at, 1, [0, 0], U);
    const A = T2(T, 0), Bt = T2(T, 1); scene(A, a, eye, at, .5, [.25, -.25], U); scene(Bt, a, eye, at, .5, [-.25, .25], U); gx.pass(pAvg, T, { tA: A.tex, tB: Bt.tex }); }
  function ok() { return pM.done && pM.ok && pBg.done && pBg.ok && pAvg.done && pAvg.ok; }
  return { progs: [pM, pBg, pAvg], ok, clips: { hmChipX: render } };
}
