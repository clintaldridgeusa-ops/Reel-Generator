// Break of Dawn: the beige computer + filing cabinet as a live 3D scene (Clint 12/18). Own code.
// Model: tools/blender/breakofdawn.py -> assets/3d/bdcab.glb(.js). Shows ONLY twice per track, both scripted (boards/breakofdawn.js):
//   bdCab      0:32 -> 0:52  the takeover: drawer slides open, the files bob to the music, a hand pulls the BREAK OF DAWN folder,
//                            the camera swings to the monitor (it shows the live nmHands clip) and pushes until the screen IS the frame;
//                            the pull #1 drop cuts to nmHands (set.dropTransFrom), so the screen "becomes" the next scene.
//   bdCabDive  2:10 -> 2:42  the folder dive (live stand-in for the Cycles film): the hand lifts the folder to camera, the camera cruises
//                            into its cover; the 2:42 long-pull drop opens the cover as doors onto bdGrid (set.dropTransFrom).
// Look: ink outlines + 1-bit ordered dither (the old Mac screen) that gains real colour as the track moves to dawn;
//       key light = the low sun through window blinds (slatted light bands across everything); fill = the monitor's cool glow.
import { build } from "../glsl/chunks.js";
import { loadGLB, drawTree, M4 } from "../core/mesh.js";
import { VS } from "./gotthat3d.js";

const DITH = `float bay(vec2 p){ p=mod(floor(p),4.); float i=p.x+p.y*4.;   // 4x4 Bayer threshold
  return (i==0.?0.:i==1.?8.:i==2.?2.:i==3.?10.:i==4.?12.:i==5.?4.:i==6.?14.:i==7.?6.:i==8.?3.:i==9.?11.:i==10.?1.:i==11.?9.:i==12.?15.:i==13.?7.:i==14.?13.:5.)/16.+1./32.; }
vec3 oneBit(float L, vec3 col, float px){ float th=bay(gl_FragCoord.xy/px); vec3 mono=L>th?vec3(.93,.90,.82):vec3(.035,.035,.05); return mono; }`;

const FSB = build(`in vec3 vN; in vec3 vW; uniform vec3 uCol, uCamP, uInk, uKey, uScrC; uniform vec2 uScrS; uniform float uEmis, uInkPass, uPx, uDawn, uScr, uFull, uGlow, uSlat;
uniform sampler2D tScr;
${DITH}
void main(){ if(uInkPass>.5){ o=vec4(uInk,1.); return; }
  if(uScr>.5){ vec2 uv=(vW.xy-uScrC.xy)/uScrS+.5; uv=(uv-.5)*vec2(1.,uScrS.y/uScrS.x*2.222)+.5;   // keep the clip's own 20:9 shape
    vec3 c=texture(tScr,uv).rgb; float sl=mix(.82+.18*step(.5,fract(gl_FragCoord.y/uPx)),1.,uFull);   // scanlines fade out as the screen fills the frame
    c=c*sl*mix(vec3(.85,1.,.92),vec3(1.),uFull)+vec3(.02,.05,.04)*(1.-uFull); o=vec4(c*1.05,1.); return; }
  vec3 N=normalize(vN), V=normalize(uCamP-vW); if(dot(N,V)<0.) N=-N;
  if(uEmis>.5){ o=vec4(uCol*1.2,1.); return; }
  float alb=dot(uCol,vec3(.3,.55,.15));
  float slat=.28+.72*smoothstep(.30,.42,fract(dot(vW,vec3(-.28,1.,.1))*2.3+uSlat));        // blinds: broad bands of low sun
  float key=max(dot(N,normalize(uKey)),0.)*slat*(.35+.9*uDawn);
  vec3 Ls=uScrC+vec3(0.,0.,.25)-vW; float ds=length(Ls); float scr=max(dot(N,Ls/ds),0.)*uGlow/(1.+ds*ds*.8);
  float amb=.15+.07*N.y;
  float L=(amb+key*1.25+scr*.55)*(.35+.9*alb);
  vec3 sun=mix(vec3(1.,.55,.35),vec3(1.,.82,.6),uDawn), cool=vec3(.45,.6,.75);
  vec3 lit=uCol*(vec3(.16,.17,.24)+sun*key*1.3+cool*scr*.6);
  float rim=pow(1.-max(dot(N,V),0.),3.)*slat; lit+=sun*rim*.25*uDawn;
  vec3 mono=oneBit(L,uCol,uPx);
  float cA=smoothstep(.05,.75,uDawn);
  o=vec4(mix(mono*(.75+.25*vec3(1.,.97,.9)),lit,cA),1.); }`, []);

// the room behind: dark wall, a tall window on the right with blinds, night blue to dawn orange; same 1-bit to colour rule
const BG = build(`uniform float uPx, uDawn, uSlat, uOff;
${DITH}
void main(){ vec2 uv=vUv; float asp=uRes.x/uRes.y; vec2 a=vec2((uv.x-.5)*asp+uOff,uv.y);
  float win=smoothstep(.004,0.,max(abs(a.x-.62)-.26,abs(a.y-.62)-.34));
  float slat=smoothstep(.38,.5,fract(a.y*26.+uSlat*3.))*win;
  vec3 night=vec3(.10,.13,.26), dawn=mix(vec3(1.,.5,.32),vec3(1.,.82,.55),smoothstep(.3,.95,a.y));
  vec3 sky=mix(night,dawn,uDawn);
  float wall=.07+.05*exp(-length(a-vec2(.62,.62))*2.2)*(.4+uDawn);
  float L=mix(wall,.25+.65*uDawn,slat)+.03*(1.-uv.y);
  vec3 lit=mix(vec3(.08,.075,.09)*(1.+uDawn),sky,slat)+sky*.12*exp(-length(a-vec2(.62,.62))*2.5)*uDawn;
  vec3 mono=oneBit(L*1.4,vec3(1.),uPx);
  o=vec4(mix(mono*.85,lit,smoothstep(.05,.75,uDawn)),1.); }`, []);

const ease = x => x <= 0 ? 0 : x >= 1 ? 1 : x * x * x * (x * (x * 6 - 15) + 10);
const mix3 = (a, b, k) => [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k, a[2] + (b[2] - a[2]) * k];
// keyed camera: [[beat, eye, at], ...] eased between keys
const track = (K, b) => { let i = 0; while (i < K.length - 2 && b > K[i + 1][0]) i++; const A = K[i], B = K[i + 1], k = ease((b - A[0]) / (B[0] - A[0]));
  return [mix3(A[1], B[1], k), mix3(A[2], B[2], k)]; };
const win = (b, a, z) => ease((b - a) / (z - a));

// glTF coords (x right, y up, z toward camera). Screen centre/size from the Blender script (x, z, -y).
const SCR_C = [-.975, .6, 1.032], SCR_S = [1.2, .5], FY = .6, FULL_D = SCR_S[1] / 2 / Math.tan(FY / 2);
const SHOULDER = [-2.6, 2.3, .4], FOLD = [.97, .79, -.42];

// takeover (43 beats into the 0:52 pull) and dive (70 beats into the 2:42 long pull)
const CAM_TAKE = [[0, [.9, 2.5, 5.6], [-.1, .75, 0]], [8, [.6, 2.2, 4.7], [-.05, .8, 0]], [14, [1.9, 2.0, 2.9], [.9, 1.0, 0]], [22, [2.0, 2.1, 3.1], [.95, 1.4, .1]],
  [28, [1.6, 2.0, 2.7], [.97, 1.8, .2]], [33, [-.2, 1.3, 3.0], [-.9, .65, 1.0]], [41.7, [SCR_C[0], SCR_C[1], SCR_C[2] + FULL_D], SCR_C], [43, [SCR_C[0], SCR_C[1], SCR_C[2] + FULL_D], SCR_C]];
const CAM_DIVE = [[0, [-.6, 2.6, 5.4], [.2, .8, -.2]], [12, [1.2, 2.3, 4.2], [.6, .9, -.2]], [22, [2.2, 2.0, 2.6], [.95, 1.2, .1]], [34, [1.9, 2.2, 3.0], [.97, 1.95, .3]],
  [52, [1.3, 2.2, 2.4], [.97, 2.05, .33]], [64, [1.02, 2.08, 1.6], [.97, 2.05, .33]], [69.5, [.97, 2.05, 1.32], [.97, 2.05, .33]], [70, [.97, 2.05, 1.3], [.97, 2.05, .33]]];

export function BreakOfDawnCab(gx, cs) {
  const pM = gx.program(FSB, "bdCabMesh", VS), pBG = gx.program(BG, "bdCabBG"), progs = [pM, pBG];
  let model = null; const base = new URL("../", import.meta.url).href;
  const loading = loadGLB(gx, base + "assets/3d/bdcab.glb.js").then(m => model = m).catch(e => console.warn("[REEL] 3D model bdcab", e));
  const scr = { cv: document.createElement("canvas"), tex: gx.texture(null, { w: 2, h: 2 }) }; scr.cv.width = cs.W * 2; scr.cv.height = cs.H * 2; scr.g = scr.cv.getContext("2d");
  const st = { take: { t0: -9, b0: 0, last: -9 }, dive: { t0: -9, b0: 0, last: -9 } }; let kick = 0, lastNow = 0;

  // beats into the scene: locked to the scripted drop when one is near, else counted from when the clip came up
  function beatsIn(s, d, L) { const S = d.S, bpm = S.bpm || 130, toDrop = (S.nextDrop ?? 999) * bpm / 60;
    if (d.now - s.last > 2.5) { s.t0 = d.now; s.b0 = S.beat + S.phase; } s.last = d.now;
    if (window.BD_CABB != null) return window.BD_CABB;   /* debug: pin the beat */
    if (S.drop < 6 && (S.beat + S.phase) - s.b0 > 8) return L;   // just past its drop: the outgoing deck holds the last pose while the exit transition runs
    if (toDrop <= L + 2 && toDrop > 0) return L - toDrop;
    return Math.min(L, (S.beat + S.phase) - s.b0); }

  function draw(T, d, dive) {
    const S = d.S, { P, hy, now } = d, s = dive ? st.dive : st.take, L = dive ? 70 : 43, b = beatsIn(s, d, L), bt = S.beat + S.phase, asp = T.w / T.h;
    const dt = Math.min(.05, Math.max(0, now - lastNow)); lastNow = now; kick = Math.max(kick * Math.exp(-dt * 8), P > .85 ? P : 0, S.kick ? 1 : 0);
    const dawn = S.tt != null ? Math.min(1, S.tt / (S.dur || 251)) : (dive ? .52 : .13), px = Math.max(1, T.h / 432 * 1.5);
    // the monitor: the live nmHands clip drawn into its own canvas
    const g = scr.g; g.setTransform(2, 0, 0, 2, 0, 0); cs.bind(g, 1, S); g.save(); cs.scenes.nmHands(P, hy, now, d.b ?? P); g.restore(); gx.upload(scr.tex, scr.cv);
    gx.gl.clearDepth(1); gx.clear(T, [0, 0, 0, 1]); gx.gl.clear(gx.gl.DEPTH_BUFFER_BIT);
    const [e0, at] = track(dive ? CAM_DIVE : CAM_TAKE, b), end = dive ? 0 : win(b, 33, 41.7);
    const hh = (1 - end) * (1 - win(b, 60, 70) * (dive ? 1 : 0));   // handheld drift dies as we lock onto the screen / folder
    const eye = [e0[0] + Math.sin(now * .37) * .05 * hh, e0[1] + Math.sin(now * .29 + 1) * .035 * hh + kick * .012 * hh, e0[2] + Math.sin(now * .23 + 2) * .04 * hh - kick * .03 * hh];
    if (window.BD_CABEYE) { eye.splice(0, 3, ...window.BD_CABEYE); at.splice(0, 3, ...window.BD_CABAT); }   /* debug camera */
    gx.pass(pBG, T, { uPx: px, uDawn: dawn, uSlat: now * .02, uOff: (eye[0] - at[0]) * .08 });
    if (!model) return;
    const V = M4.look(eye, at), VP = M4.mul(M4.persp(FY, asp, .05, 60), V);
    const bs = { uInk: [.05, .045, .06], uWave: [0, 0, 0, 0], uWave2: [0, 0, 0, 0], uWave2Dir: [0, 0, 1], uWaveAx: [1, 0, 0], uWaveDir: [0, 1, 0], uWaveW: [-9, -8], uCurl: 0, uCurlDir: [1, 0, 0],
      uVP: VP, uCamP: eye, uKey: [1, .38, .55], uScrC: SCR_C, uScrS: SCR_S, uPx: px, uDawn: dawn, tScr: scr.tex, uFull: end * end, uGlow: 1.1 + .5 * P * (1 - dawn), uSlat: now * .02 };
    // drawer: slides open on a spring (overshoot), kicked a hair on each beat
    const ob = dive ? 3 : 6, u = Math.max(0, b - ob) * 60 / (S.bpm || 130), D = b < ob ? 0 : .78 * (1 - Math.exp(-u * 4) * Math.cos(u * 7)) + kick * .015;
    // the hand: enters, hovers, grabs, lifts the folder (lift), holds it up and bobs on the beat
    const hIn = dive ? win(b, 14, 20) : win(b, 10, 15), grab = dive ? win(b, 20, 22) : win(b, 15.5, 17), lift = (dive ? win(b, 22, 30) : win(b, 17, 22)) * (dive ? 1 : 1 - win(b, 36, 41) * .0);
    const bob = Math.sin(bt * Math.PI) * .025 * lift, liftY = lift * (dive ? .95 : .78) + bob;
    const fz = FOLD[2] + D, ftop = [FOLD[0], FOLD[1] + .72 + liftY, fz];
    const hover = [ftop[0] - .1, ftop[1] + .32 - grab * .26, fz + .02], from = [-1.4, 3.4, 1.4];
    const hp = mix3(from, hover, hIn), turn = lift * (dive ? 0 : -.22) + (dive ? Math.sin(now * .4) * .03 * lift : 0);
    // the arm: aim the sleeve from the shoulder at the back of the hand
    const cuff = [hp[0], hp[1] + .05, hp[2] - .14], dv = [cuff[0] - SHOULDER[0], cuff[1] - SHOULDER[1], cuff[2] - SHOULDER[2]], len = Math.hypot(...dv);
    const yaw = Math.atan2(-dv[2], dv[0]), pitch = Math.atan2(dv[1], Math.hypot(dv[0], dv[2]));
    const pose = { bdc_drawer: { t: [0, 0, D] }, bdc_file4: { hide: true }, bdc_folder: { t: [0, liftY, 0], r: [0, turn, 0] },
      bdc_armyaw: { r: [0, yaw, 0] }, bdc_arm: { r: [0, 0, pitch], s: [len, 1, 1] }, bdc_hand: { t: hp, r: [.2 - grab * .35, 0, 0] } };
    if (hIn <= 0) { pose.bdc_shoulder = { hide: true }; pose.bdc_hand.hide = true; }
    for (let k = 0; k < 4; k++) pose["bdc_finger" + k] = { r: [-grab * .5, 0, 0] };
    // the files ride the music: a wave runs front to back on every beat, kicks punch them up, hype widens the sway
    for (let k = 0; k < 12; k++) { if (k === 4) continue; const ph = bt * Math.PI - k * .55, w = Math.max(0, Math.sin(ph));
      pose["bdc_file" + k] = { t: [0, w * w * (.02 + .05 * kick) * (D > .3 ? 1 : .2), 0], r: [Math.sin(ph) * (.05 + .07 * hy) * (D > .3 ? 1 : .2), 0, Math.sin(now * .9 + k) * .015] }; }
    const thin = m => m.name === "ink" || m.name === "slot" ? .004 : m.name === "skin" || m.name === "sleeve" ? .01 : .007;
    drawTree(gx, model, T, pM, bs, pose, {}, { outlineOf: thin, matU: m => ({ uScr: m.name === "screen" ? 1 : 0 }) });
  }
  return { progs, loading, ok: n => !!model && progs.every(p => p.done && p.ok), clips: { bdCab: (T, d) => draw(T, d, false), bdCabDive: (T, d) => draw(T, d, true) } };
}
