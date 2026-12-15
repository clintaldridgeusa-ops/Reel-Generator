// Heart Machine hero models (Dec 2026, Clint: "sharpness fix + Blender hero models"). Detailed machined models from
// tools/blender/hero.py (glass-box Heart Machine, billet horn cabinet, chrome circuit heart), rasterised live with real material
// shading in the same studio as vj/heartmachine-chrome.js: brushed and anodised aluminium, mirror chrome, acrylic, braided hose,
// glowing heart tissue. Floor reflection = the model drawn mirrored; anti-aliasing = two jittered renders averaged.
// These clips replace the raymarched hmBox / hmChrome / hmBillet (same names, so weights and drop rules carry over).
import { build } from "../glsl/chunks.js";
import { loadGLB, drawTree, M4 } from "../core/mesh.js";
import { STUDIO } from "./heartmachine-chrome.js";

const VS = `#version 300 es
layout(location=0) in vec3 aP; layout(location=1) in vec3 aN;
uniform mat4 uM, uL, uVP; out vec3 vN; out vec3 vW; out vec3 vO;
void main(){ vec4 W=uM*vec4(aP,1.); vW=W.xyz; vO=aP; vN=normalize(mat3(uM)*aN); gl_Position=uVP*W; }`;

const KINDS = { h_alu: 1, h_chrome: 2, h_anod: 3, h_red: 4, h_acryl: 5, h_heart: 6, h_hose: 7, h_grille: 8, h_cone: 9, h_circ: 10, h_pcb: 11, h_led: 12 };

const FS = build(STUDIO + `
in vec3 vN; in vec3 vW; in vec3 vO; uniform vec3 uCamP; uniform float uMat, uGlow, uRefl, uW;
float traces(vec2 u, out float pulse){ vec2 g=floor(u), f=fract(u); float h=h21(g), d;
  d=h<.45?abs(f.y-.5):h<.9?abs(f.x-.5):abs(length(f-.5)-.2); pulse=exp(-fract(g.x*.37+g.y*.61-uX*1.6)*7.); return d; }
vec3 shadeM(vec3 n, vec3 rd, float k){ float c=max(dot(-rd,n),0.); vec3 key=normalize(vec3(-.4,1.,.5)); float dif=max(dot(n,key),0.);
  if(k==1.){ float br=.92+.08*sin(dot(vO,vec3(0.,900.,0.))); return (metal(rd,n,c,vec3(.9,.91,.94),.35)*1.9+vec3(.05)*dif)*br; }   // brushed aluminium
  if(k==2.) return metal(rd,n,c,vec3(.98,.98,1.),.0)*2.1;                                                                     // mirror chrome
  if(k==3.) return metal(rd,n,c,vec3(.16,.16,.18),.25)*1.6+vec3(.006)*dif;                                                     // black anodised
  if(k==4.) return metal(rd,n,c,RED*.7,.25)*1.8+RED*.02*dif;                                                                   // red anodised
  if(k==6.){ float v=ridged3(vO*7.+vec3(0.,0.,uV*.3),4), vein=smoothstep(.45,.85,v);                                           // heart tissue lit from inside
    vec3 col=mix(vec3(.5,.02,.02),vec3(1.,.12,.05),vein)*uGlow*(.35+.65*pow(c,.6)); col+=env(reflect(rd,n))*fres(c,.04)*.9; return col+RED*pow(1.-c,2.)*uGlow*.5; }
  if(k==7.){ vec3 a=abs(vN); float u=a.y>.7?vW.x+vW.z:vW.y; float br=.5+.5*sin(u*140.+vW.x*60.)*sin(u*140.-vW.z*60.);            // braided black hose
    return vec3(.01)*(.5+br)+env(reflect(rd,n))*.07*br+vec3(.03)*dif; }
  if(k==8.){ return metal(rd,n,c,vec3(.25,.25,.28),.4)*1.4; }                                                                  // perforated plate
  if(k==9.){ float rings=.5+.5*sin(length(vO.xz)*220.); return vec3(.012)*(.6+rings)+env(reflect(rd,n))*.05+vec3(.025)*dif+uAcc*uB*.15*pow(1.-c,2.); }
  if(k==10.){ float side=smoothstep(-.02,.06,vO.x)*smoothstep(-.2,.15,vN.z); float pu; float d=traces(vO.xy*14.+vec2(0.,vO.z*4.),pu), line=smoothstep(.09,.04,d);
    vec3 chrome=metal(rd,n,c,vec3(.98,.98,1.),.03)*2.1; vec3 board=vec3(.006)+env(reflect(rd,n))*.06;
    vec3 tr=metal(rd,n,c,vec3(.8),.2)*1.4+RED*pu*line*(.4+2.5*uP*uHy+3.*exp(-uDr*2.)); return mix(chrome,mix(board,tr,line),side)+RED*pow(1.-c,4.)*.15; }
  if(k==11.){ return vec3(.004)+env(reflect(rd,n))*.05+RED*(uP*uHy*2.+3.*exp(-uDr*2.))*step(.6,fract(vO.x*40.))*.2; }
  if(k==12.) return RED*uGlow*(1.3+.6*sin(vW.y*24.-uX*10.));                                                                   // emissive red (LEDs, pumping tubes)
  return vec3(.5); }
void main(){ vec3 rd=normalize(vW-uCamP), n=normalize(vN); if(!gl_FrontFacing) n=-n; float k=uMat;
  if(k==8.){ vec2 g=mod(vO.xy+.0225,.045)-.0225; if(length(g)<.014) discard; }                                                 // grille perforations
  vec3 col; float a=1.;
  if(k==5.){ float c=abs(dot(rd,n)); col=env(reflect(rd,n))*fres(c,.05)*1.6+RED*pow(1.-c,3.)*uGlow*.35; a=sat(.08+fres(c,.05)*.9+pow(1.-c,3.)*.4); }   // acrylic
  else col=shadeM(n,rd,k);
  if(uRefl>0.){ col*=uRefl*exp(vW.y*3.2); }                                                                                       // mirrored copy under the floor
  col=aces(col*1.15); o=vec4(pow(col,vec3(1./2.2))*uW,a); }`, ["hash", "noise", "sdf", "light"]);

// the floor and the studio behind the model: dark gloss with a soft pool of the accent under the model
const BG = build(STUDIO + `
uniform vec3 uCamP; uniform mat4 uIVP; uniform float uGlow, uW; uniform vec3 uPool;
void main(){ vec4 a=uIVP*vec4(vUv*2.-1.,-1.,1.), b=uIVP*vec4(vUv*2.-1.,1.,1.); vec3 ro=a.xyz/a.w, rd=normalize(b.xyz/b.w-ro);
  vec3 col=env(rd)*.006;
  if(rd.y<0.){ float t=-ro.y/rd.y; vec3 p=ro+rd*t; float f=fres(max(-rd.y,0.),.04); col=vec3(.0025)+env(reflect(rd,vec3(0.,1.,0.)))*.006*f;
    col+=uPool*uGlow*.3*exp(-length(p.xz)*2.)+vec3(.004)*exp(-length(p.xz)*.4); col*=exp(-t*.03); }
  col=aces(col*1.15)*(1.-.3*dot(vUv-.5,vUv-.5)*2.); o=vec4(pow(col,vec3(1./2.2))*uW,1.); }`, ["hash", "noise", "sdf", "light"]);

const AVG = build(`uniform sampler2D tA, tB; void main(){ o=vec4((texture(tA,vUv).rgb+texture(tB,vUv).rgb),1.); }`, []);

const hex = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16) / 255);
const ACC = ["#e81c1c", "#ffd21e", "#ff5a1a"].map(hex), RED = [1, .07, .035];

export function HeartMachineHero(gx) {
  const pM = gx.program(FS, "hmHeroMesh", VS), pBg = gx.program(BG, "hmHeroBg"), pAvg = gx.program(AVG, "hmHeroAvg"), models = {};
  const files = { hbox: "assets/3d/hbox.glb.js", hbil: "assets/3d/hbil.glb.js", hchr: "assets/3d/hchr.glb.js" }, base = new URL("../", import.meta.url).href;
  Object.entries(files).forEach(([k, f]) => loadGLB(gx, base + f).then(m => models[k] = m).catch(e => console.warn("[REEL] hero model", k, e)));
  const gl = gx.gl, tmp = {}; const T2 = (T, i) => { const key = T.w + "x" + T.h + ":" + i; return tmp[key] || (tmp[key] = gx.target(T.w, T.h, { float: false, depth: true })); };
  const beat2 = ph => Math.exp(-ph * 9) + .6 * (ph > .2 ? Math.exp(-(ph - .2) * 9) : 0);
  const matU = m => ({ uMat: KINDS[m.name] || 1 });
  const glowK = a => .9 + a.P * 1.6 * (.4 + a.hy) + 3.5 * Math.exp(-(a.S.drop < 900 ? a.S.drop : 99) * 2);
  const shake = (a, k) => { const d = a.S.drop < 900 ? Math.exp(-a.S.drop * 4) : 0, s = (a.P * a.hy * .015 + d * .06) * k; return [(Math.random() - .5) * s, (Math.random() - .5) * s, 0]; };
  const add = (u, v) => u.map((x, i) => x + v[i]);
  const common = a => ({ uP: a.P, uHy: a.hy, uB: a.b, uDr: a.S.drop < 900 ? a.S.drop : 99, uPh: a.phase, uV: a.now, uX: a.beat + a.phase, uRot: 0, uBeatS: 1 });

  // one full render (floor, mirrored model, model, acrylic) into target T; jit = sub-pixel offset, w = weight of this sample
  function scene(T, m, a, eye, at, fov, pose, w, jit, acc) {
    const asp = T.w / T.h, P = M4.persp(fov, asp, .1, 60), V = M4.look(eye, at), J = M4.trs([jit[0] * 2 / T.w, jit[1] * 2 / T.h, 0]);
    const VP = M4.mul(J, M4.mul(P, V)), g = glowK(a), U = { ...common(a), uVP: VP, uCamP: eye, uGlow: g, uAcc: acc, uW: w };
    gx.clear(T, [0, 0, 0, 1]); gl.clearDepth(1); gl.clear(gl.DEPTH_BUFFER_BIT);
    gx.pass(pBg, T, { ...U, uIVP: M4.inv(VP), uPool: RED });
    // reflection: the model mirrored in y, dimmed and faded with depth below the floor
    gl.frontFace(gl.CW); drawTree(gx, m, T, pM, { ...U, uRefl: .2 }, pose, {}, { noOutline: true, matU, root: M4.trs(undefined, undefined, [1, -1, 1]), only: mt => mt.name !== "h_acryl" }); gl.frontFace(gl.CCW);
    gl.clear(gl.DEPTH_BUFFER_BIT);
    drawTree(gx, m, T, pM, { ...U, uRefl: 0 }, pose, {}, { noOutline: true, matU, only: mt => mt.name !== "h_acryl" });
    if (m.meshes.some(ms => ms.some(p => p.mat.name === "h_acryl"))) {   // acrylic last: blended, no depth writes
      gl.enable(gl.BLEND); gl.blendFuncSeparate(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA, gl.ZERO, gl.ONE); gl.depthMask(false);
      const draw = () => drawTree(gx, m, T, pM, { ...U, uRefl: 0 }, pose, {}, { noOutline: true, matU, only: mt => mt.name === "h_acryl" });
      draw();
      gl.depthMask(true); gl.disable(gl.BLEND); }
  }
  function render(T, m, a, eye, at, fov, pose, acc) {
    if ((a.aa || 1) < 2) return scene(T, m, a, eye, at, fov, pose, 1, [0, 0], acc);
    const A = T2(T, 0), B = T2(T, 1); scene(A, m, a, eye, at, fov, pose, .5, [.25, -.25], acc); scene(B, m, a, eye, at, fov, pose, .5, [-.25, .25], acc);
    gx.pass(pAvg, T, { tA: A.tex, tB: B.tex }); }
  const blank = T => { gx.clear(T, [0, 0, 0, 1]); };

  const clips = {
    // the Heart Machine: the heart beats lub-dub and glows harder with the music, the band clamps on the kick, the camera orbits slowly
    hmBox(T, a) { const m = models.hbox; if (!m) return blank(T); const o = Math.sin(a.now * .13) * .55, R = 6.3 - a.hy * .5 - a.P * .08;
      const bt = 1 + beat2(a.phase) * (.05 + .07 * a.hy), sq = 1 - a.P * .03 * (.4 + a.hy);
      render(T, m, a, add([Math.sin(o) * R, 1.45 + Math.sin(a.now * .21) * .2, Math.cos(o) * R], shake(a, 1)), [0, 1.1, 0], .6,
        { hx_beat: { s: [bt, bt * .97, bt] }, hx_band: { s: [sq, 1, sq] } }, ACC[0]); },
    // the chrome heart turns slowly, beats, signals race the circuit half
    hmChrome(T, a) { const m = models.hchr; if (!m) return blank(T); const bt = 1 + beat2(a.phase) * .05 * (.5 + a.hy), R = 4.1 - a.hy * .3;
      render(T, m, a, add([.35, 1.45, R], shake(a, 1)), [0, 1.4, 0], .6, { hc_beat: { s: [bt, bt, bt], r: [0, -.5 + Math.sin(a.now * .25) * .5, 0] } }, ACC[a.v % 3]); },
    // the billet cabinet: grille, drivers, horn and magnet slide out along its axis with the bass and blow apart on the drop
    hmBillet(T, a) { const m = models.hbil; if (!m) return blank(T); const d = a.S.drop < 900 ? a.S.drop : 99, ex = Math.min(1.4, a.b * .45 + a.P * .12 * a.hy + (d < 4 ? Math.exp(-d * .8) * .9 : 0));
      const ry = -.45 + Math.sin(a.now * .12) * .3, z = k => ({ t: [0, 0, ex * k] });
      render(T, m, a, add([Math.sin(ry) * -3.4 + .9, 1.15, Math.cos(ry) * 3.4], shake(a, .7)), [.15, .78, .3], .62,
        { hb_gr: z(1.35), hb_lf: z(.5), hb_mag: z(.95), hb_hf: z(.45), hb_drv: z(.95) }, ACC[a.v % 3]); },
  };
  const ok = n => !!models[{ hmBox: "hbox", hmChrome: "hchr", hmBillet: "hbil" }[n]] && pM.done && pM.ok && pBg.done && pBg.ok && pAvg.done && pAvg.ok;
  return { progs: [pM, pBg, pAvg], ok, clips };
}
