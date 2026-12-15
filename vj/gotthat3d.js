// Got That in 3D: Clint's mug head, koi rider and tube dancer, modelled in Blender (tools/blender/gotthat_chars.py → assets/3d/*.glb)
// and drawn live in REEL as ink-outlined cel shading on pastel skies, so they cut and blend with the original 2D clips in the mixer.
// Each clip renders straight into a mixer deck (GPU target); the music poses the characters every frame.
import { build } from "../glsl/chunks.js";
import { loadGLB, drawTree, M4 } from "../core/mesh.js";

export const VS = `#version 300 es
layout(location=0) in vec3 aP; layout(location=1) in vec3 aN;
uniform mat4 uM, uL, uVP; uniform vec4 uWave, uWave2; uniform vec3 uWaveAx, uWaveDir, uWave2Dir; uniform vec2 uWaveW; uniform float uCurl, uOut; uniform vec3 uCurlDir;
out vec3 vN; out vec3 vW;
void main(){ vec3 p=(uL*vec4(aP,1.)).xyz, n=normalize(mat3(uL)*aN);
  // wave: a travelling bend along a spine (koi swimming, a body swaying), ramped along the spine
  float s=dot(p,uWaveAx), w=smoothstep(uWaveW.x,uWaveW.y,s), a=uWave.x*w;
  p+=uWaveDir*a*sin(s*uWave.y+uWave.z); n=normalize(n-uWaveAx*dot(uWaveDir,n)*a*uWave.y*cos(s*uWave.y+uWave.z)*.5);
  float a2=uWave2.x*w; p+=uWave2Dir*a2*sin(s*uWave2.y+uWave2.z); n=normalize(n-uWaveAx*dot(uWave2Dir,n)*a2*uWave2.y*cos(s*uWave2.y+uWave2.z)*.5);   // a second wave on another axis (flailing)
  // curl: a rubber-hose limb hanging down -Y from its joint, bent into an arc toward uCurlDir
  if(abs(uCurl)>1e-3){ vec3 d=uCurlDir, y=vec3(0,1,0); float L=max(0.,-p.y), th=uCurl*L, R=1./uCurl, off=dot(p,d); vec3 rest=p-d*off-y*p.y;
    vec3 c=d*(R*(1.-cos(th)))-y*(R*sin(th)); vec3 nr=d*cos(th)+y*sin(th); p=c+nr*off+rest;
    float nd=dot(n,d), ny=n.y; n=n-d*nd-y*ny+nd*(d*cos(th)+y*sin(th))+ny*(-d*sin(th)+y*cos(th)); }
  p+=n*uOut;
  vec4 W=uM*vec4(p,1.); vW=W.xyz; vN=normalize(mat3(uM)*n); gl_Position=uVP*W; }`;

export const FS = build(`in vec3 vN; in vec3 vW; uniform vec3 uCol, uKey, uCamP, uRim, uInk; uniform float uEmis, uInkPass, uRes2, uHatch;
void main(){ if(uInkPass>.5){ o=vec4(uInk,1.); return; }
  vec3 N=normalize(vN), V=normalize(uCamP-vW); if(dot(N,V)<0.) N=-N;
  float l=dot(N,normalize(uKey)); float band=l>.45?1.:l>-.05?.78:.6;                 // three flat tones, like a marker over ink
  vec3 c=uCol*band;
  if(band<.7){ float hx=fract((gl_FragCoord.x+gl_FragCoord.y)/(5.*uRes2)); c*=mix(1.,.72,uHatch*step(.62,hx)); }   // ink hatching in the shadow tone
  float rim=pow(1.-max(dot(N,V),0.),3.); c+=uRim*rim*.45;
  if(uEmis>.5) c=uCol*1.25;
  o=vec4(c,1.); }`, []);

// backdrops: pastel gradient sky, a sun, soft cloud bands, mountain ridges, paper tooth (kind selects the dressing)
export const BG = build(`uniform vec3 uTop, uBot, uSun; uniform float uKind, uScroll; uniform vec2 uSunP;
void main(){ vec2 uv=vUv; float asp=uRes.x/uRes.y; vec3 c=mix(uBot,uTop,smoothstep(0.,1.,uv.y));
  vec2 q=(uv-uSunP)*vec2(asp,1.); float sd=length(q); c=mix(c,uSun,smoothstep(.16,.15,sd)); c+=uSun*.25*exp(-sd*4.);
  for(int i=0;i<3;i++){ float fi=float(i); float y=.62+fi*.1+.03*sin(uv.x*6.+fi*2.+uScroll*(.2+fi*.1));
    float cl=smoothstep(.035,0.,abs(uv.y-y))*smoothstep(.3,.7,vnoise(vec2(uv.x*3.+uScroll*(.15+fi*.05)+fi*7.,fi)));
    c=mix(c,vec3(1.,.97,.95),cl*.55); }
  if(uKind>.5){ for(int i=0;i<3;i++){ float fi=float(i); float h=.18+fi*-.05+.09*fbm2(vec2(uv.x*(2.+fi)+uScroll*(.05+fi*.08)+fi*3.,fi),4);
      vec3 mc=mix(vec3(.55,.45,.75),vec3(.25,.22,.38),fi/2.); float m=smoothstep(h+.003,h,uv.y); c=mix(c,mc,m);
      c=mix(c,vec3(.1,.08,.14),smoothstep(.004,0.,abs(uv.y-h))*m*.8); } }
  if(uKind>1.5){ float g=.06+.012*sin(uv.x*90.); c=mix(c,vec3(.3,.26,.4),smoothstep(g+.002,g,uv.y)); }
  if(uKind>2.5){ vec2 g=uv*vec2(asp,1.)*14.; float gl=max(smoothstep(.04,0.,abs(fract(g.x)-.5)),smoothstep(.04,0.,abs(fract(g.y)-.5)));   // worn black paper, faint cream grid
    c=vec3(.05,.045,.05)*(.8+.4*fbm2(uv*vec2(asp,1.)*6.,4))+vec3(.91,.88,.8)*gl*.06; c+=uSun*.08*exp(-length((uv-uSunP)*vec2(asp,1.))*2.5);
    c*=1.-.25*smoothstep(.5,1.,fbm2(uv*vec2(asp,1.)*3.+7.,4)); }
  c*=.94+.06*fbm2(uv*vec2(asp,1.)*40.,3);
  o=vec4(c,1.); }`, ["hash", "noise"]);

const hex = h => [1, 3, 5].map(i => Math.pow(parseInt(h.slice(i, i + 2), 16) / 255, 1));
const SKY = [["#8f8ae0", "#ffb8d8", "#fff1c8"], ["#6a5ab8", "#ff9ab8", "#ffd27a"], ["#b6a8f0", "#ffd0c0", "#fff6e0"], ["#4a3e8c", "#e88ab8", "#ffb070"]];

export function GotThat3D(gx) {
  const pMesh = gx.program(FS, "gt3dMesh", VS), pBg = gx.program(BG, "gt3dBg"), models = {};
  const files = { mug: "assets/3d/mug.glb.js", koi: "assets/3d/koi.glb.js", tube: "assets/3d/tube.glb.js", inflat: "assets/3d/inflat.glb.js" };
  const base = new URL("../", import.meta.url).href;
  const loading = Promise.all(Object.entries(files).map(([k, f]) => loadGLB(gx, base + f).then(m => models[k] = m).catch(e => console.warn("[REEL] 3D model", k, e))));
  const cam = (eye, at, asp, fov = .55) => { const V = M4.look(eye, at), P = M4.persp(fov, asp, .1, 60); return { uVP: M4.mul(P, V), uCamP: eye }; };
  const sky = (T, v, kind, scroll, sunP = [.78, .7]) => { const s = SKY[v % SKY.length]; gx.gl.clearDepth(1); gx.clear(T, [0, 0, 0, 1]); gx.gl.clear(gx.gl.DEPTH_BUFFER_BIT);
    gx.pass(pBg, T, { uTop: hex(s[0]), uBot: hex(s[1]), uSun: hex(s[2]), uKind: kind, uScroll: scroll, uSunP: sunP }); };
  const look = (T, extra) => ({ uKey: [.6, .8, .5], uRim: [1, .75, .9], uInk: [.08, .06, .1], uRes2: T.h / 432, uHatch: 1, uWave: [0, 0, 0, 0], uWave2: [0, 0, 0, 0], uWave2Dir: [0, 0, 1], uWaveAx: [1, 0, 0], uWaveDir: [0, 0, 1], uWaveW: [-9, -8], uCurl: 0, uCurlDir: [1, 0, 0], ...extra });

  // MUG HEAD: turntable sway, bob on the kick, cups squeeze on the pulse, eyes blink, push-in with the hype
  function mughead(T, a) { const m = models.mug; sky(T, a.v, 0, a.now * .3, [.2, .72]); if (!m) return;
    const { P, hy, now, beat } = a, sway = Math.sin(now * .6) * .3 + Math.sin(now * .23) * .12, bob = P * .08 * (.4 + hy), blink = (beat % 8 === 7 && a.phase < .25) ? .15 : 1;
    const asp = T.w / T.h, d = 4.2 - hy * .8 - P * .1;
    const C = cam([Math.sin(sway) * d, .75 + .2 * Math.sin(now * .4), Math.cos(sway) * d], [0, .45, 0], asp, .62);
    const pose = { mug: { t: [0, bob, 0], r: [0, Math.sin(now * .9) * .12, Math.sin(now * 1.3) * .05 * hy] }, mug_cupL: { t: [-.05 * P, 0, 0] }, mug_cupR: { t: [.05 * P, 0, 0] },
      mug_phones: { t: [0, P * .04, 0] } };
    for (let i = 0; i < 6; i++) pose["mug_dot" + i] = { s: [1, blink, 1] };
    const steam = {}; for (let k = 0; k < 3; k++) steam["mug_steam" + k] = { uWave: [.07 + .05 * hy, 5 + k, -now * (2 + k * .7) - k, 0], uWaveAx: [0, 1, 0], uWaveDir: [1, 0, .4], uWaveW: [0, .9] };
    drawTree(gx, m, T, pMesh, { ...look(T), ...C }, pose, steam, { outline: .018 });
    // a chorus line of smaller mugs on the drop sections
    if (hy > .6) for (let k = -2; k <= 2; k++) if (k) drawTree(gx, m, T, pMesh, { ...look(T, { uHatch: 0 }), ...C }, { mug: { t: [k * 1.9, -1.1 + Math.abs(Math.sin(now * 4 + k)) * .25 * hy, -2.2], s: .55, r: [0, -k * .25, 0] } }, {}, { outline: .03 });
  }
  // KOI RIDER: the fish swims a travelling wave, rider bobs with it, scarf and dreads stream, mountains scroll by
  function koi(T, a) { const m = models.koi; sky(T, a.v + 1, 1, a.now * (.4 + a.hy * .8), [.72, .74]); if (!m) return;
    const { P, hy, now } = a, sp = 3.2 + hy * 4, ph = -now * sp, amp = .1 + .05 * hy + .05 * P;
    const asp = T.w / T.h, orbit = .5 + Math.sin(now * .15) * .5;
    const C = cam([1.2 + Math.sin(orbit) * 1.6, .9 + Math.sin(now * .3) * .25, 4.6 - orbit], [-.1, .45, 0], asp, .6);
    const wave = s => amp * Math.max(0, Math.min(1, (1.2 - s) / 2.6)) * Math.sin(s * 2.2 + ph);
    const lift = Math.sin(now * 1.1) * .12 + P * .05 * hy, rideZ = wave(.15);
    const pose = { koi: { t: [0, lift, 0], r: [Math.sin(now * .7) * .06, 0, Math.sin(now * .9) * .05] }, koi_rider: { t: [0, P * .04, rideZ], r: [0, 0, -rideZ * .8] },
      koi_head: { r: [Math.sin(now * 2) * .08, Math.sin(now * .5) * .25, 0] }, koi_arm: { r: [0, 0, Math.sin(now * 1.5) * .1] }, koi_lantern: { r: [Math.sin(now * 2.1) * .2, 0, 0] } };
    for (let k = 0; k < 7; k++) pose["koi_hair" + k] = { r: [Math.sin(now * 6 + k) * .1, Math.sin(now * 5 + k * 2) * .15, 0] };
    const deform = { koi_fish: { uWave: [amp, 2.2, ph, 0], uWaveAx: [1, 0, 0], uWaveDir: [0, 0, 1], uWaveW: [1.2, -1.4] },
      koi_scarf: { uWave: [.06 + .05 * hy, 9, -now * 14, 0], uWaveAx: [-1, 0, 0], uWaveDir: [0, 1, .3], uWaveW: [-.15, 1.2] } };
    drawTree(gx, m, T, pMesh, { ...look(T, { uKey: [.3, .8, .6] }), ...C }, pose, deform, { outline: .016 });
  }
  // TUBE DANCER: rubber-hose dance on the beat (arm swings, curls, hip sway, squash on the kick), pillar ghosts bob behind
  function tubeman(T, a) { const m = models.tube; sky(T, a.v + 2, 2, a.now * .2, [.25, .6]); if (!m) return;
    const { P, hy, now, beat, phase } = a, bt = beat + phase, move = Math.floor(beat / 8) % 4, sw = Math.sin(bt * Math.PI), e = .4 + .6 * hy;
    const asp = T.w / T.h, C = cam([Math.sin(now * .2) * 1.2, 1.5, 6.4 - hy], [0, 1.25, 0], asp, .55);
    const squash = 1 - P * .08 * e, sway = sw * .14 * e;
    const arms = [[sw * 1.2, -sw * 1.2, 2.2, -2.2], [1.8 + sw * .6, 1.8 - sw * .6, -1.5, -1.5], [Math.sin(bt * Math.PI * .5) * 2.4, -Math.sin(bt * Math.PI * .5) * 2.4, 1.2, 1.2], [2.6, -2.6 + sw, 3 * sw, -3 * sw]][move];
    const bodyWave = { uWave: [sway, 1.1, bt * Math.PI, 0], uWaveAx: [0, 1, 0], uWaveDir: [1, 0, 0], uWaveW: [.8, 2.6] };
    const shoulder = sway * Math.sin(1.75 * 1.1 + bt * Math.PI);
    const pose = { tube: { s: [1 + (1 - squash) * .6, squash, 1 + (1 - squash) * .6], r: [0, Math.sin(now * .5) * .4, 0], t: [0, Math.abs(sw) * .12 * e, 0] },
      tube_armL: { t: [shoulder, 0, 0], r: [0, 0, -arms[0] * .5] }, tube_armR: { t: [shoulder, 0, 0], r: [0, 0, -arms[1] * .5] },
      tube_legL: { r: [0, 0, -.15 - sw * .2 * e] }, tube_legR: { r: [0, 0, .15 - sw * .2 * e] } };
    for (let k = 0; k < 5; k++) pose["tube_hair" + k] = { r: [Math.sin(now * 7 + k) * .2, 0, Math.sin(now * 5 + k) * .25] };
    const deform = { tube_body: bodyWave, tube_armL: { uCurl: arms[2] * .9, uCurlDir: [-1, 0, 0] }, tube_armR: { uCurl: arms[3] * .9, uCurlDir: [1, 0, 0] },
      tube_legL: { uCurl: .6 + sw * .6 * e, uCurlDir: [0, 0, 1] }, tube_legR: { uCurl: .6 - sw * .6 * e, uCurlDir: [0, 0, 1] } };
    // the dancer first, then pillar ghosts at the back, bobbing off the beat
    drawTree(gx, m, T, pMesh, { ...look(T), ...C }, { ...pose, ghost: { hide: true } }, deform, { outline: .02 });
    for (let k = 0; k < 6; k++) { const x = -5 + k * 2 + ((k % 2) ? .5 : 0), z = -3 - (k % 3) * .8, y = Math.max(0, Math.sin(bt * Math.PI + k)) * .2 * e;
      drawTree(gx, m, T, pMesh, { ...look(T, { uHatch: 0 }), ...C }, { tube: { hide: true }, ghost: { t: [x - 4, y, z], r: [0, Math.sin(now + k) * .3, Math.sin(bt * Math.PI + k) * .08] } }, {}, { outline: .025 }); }
  }
  // WACKY INFLATABLE TUBE MEN: three on the lot, flailing on two crossed waves; arms whip on the kick;
  // every drop they fold flat and blast back up with an overshoot; quiet parts they sag
  const INF = [["#ff8a2a", "#ffe08a"], ["#ff8ac8", "#ffffff"], ["#8a6ad8", "#ffb84a"]].map(([b2, f]) => [hex(b2).map(v => Math.pow(v, 1)), hex(f)]);
  function inflate(T, a) { const m = models.inflat; sky(T, a.v + 3, 2, a.now * .25, [.5, .78]); if (!m) return;
    const { P, hy, now, S } = a, asp = T.w / T.h, dr = S.drop < 900 ? S.drop : 99;
    // drop: fold flat over .2 s, lie flat until .65 s (after the flash has cleared), then blast back up past full height
    const up = dr - .65, fold = dr < .2 ? 1 - .88 * (dr / .2) : dr < .65 ? .12 : up < 2 ? 1 - .88 * Math.exp(-up * 3) * Math.cos(up * 9) : 1;
    const sag = hy < .25 ? .78 + hy : 1, sy = Math.max(.12, fold * sag);
    const C = cam([Math.sin(now * .15) * 1.5, 1.5, 10 - hy * .8], [0, 2.55, 0], asp, .62);
    [[-3.3, -1.2, 0], [0, 0, 1], [3.3, -.6, 2]].forEach(([x, z, k]) => { const ph = now * (3.5 + 5 * hy) + k * 2.1, A = (.2 + .65 * hy) * (dr < 2.2 ? 1.6 : 1);
      const w1 = [A, 1.5, -ph, 0], w2 = [A * .55, 2.3, -ph * 1.37 + k, 0], ramp = y => Math.max(0, Math.min(1, (y - .5) / 3)), at = (y, w) => w[0] * ramp(y) * Math.sin(y * w[1] + w[2]);
      const sh = 3.0, dx = at(sh, w1), dz = at(sh, w2), whip = Math.sin(now * 8 + k * 3) * (1 + 2.5 * hy) + P * 2 * (k % 2 ? 1 : -1);
      const [body, frill] = INF[k], root = M4.mul(M4.trs([x, 0, z]), M4.trs(undefined, M4.euler(0, -x * .06, 0)));
      // the whole tube squashes in Y (deflate); the blower box counter-scales so it stays put
      const pose = { inflat: { s: [1, sy, 1] }, inflat_blower: { s: [1, 1 / sy, 1], t: [0, .25 / sy - .25, 0] }, inflat_fan: { s: [1, 1 / sy, 1], t: [0, .25 / sy - .25, 0] },
        inflat_body: { col: body }, inflat_armL: { col: body, t: [dx, 0, dz], r: [0, 0, -.6 - whip * .25] }, inflat_armR: { col: body, t: [dx, 0, dz], r: [0, 0, .6 - whip * .25] } };
      for (let q = 0; q < 7; q++) pose["inflat_frill" + q] = { col: frill, r: [Math.sin(now * 9 + q + k) * .3, 0, Math.sin(now * 7 + q * 2) * .35] };
      // the face, stripes and frills ride the body: same waves, scaled heights
      const deform = { inflat: { uWave: w1, uWave2: w2, uWaveAx: [0, 1, 0], uWaveDir: [1, 0, 0], uWave2Dir: [0, 0, 1], uWaveW: [.5, 3.5] },
        inflat_armL: { uCurl: 1.2 + whip * .6, uCurlDir: [-1, 0, 0] }, inflat_armR: { uCurl: 1.2 - whip * .6, uCurlDir: [1, 0, 0] } };
      drawTree(gx, m, T, pMesh, { ...look(T), ...C }, pose, deform, { outline: .025, root }); });
  }
  return { progs: [pMesh, pBg], loading, ok: n => !!models[{ mughead3d: "mug", koi3d: "koi", tube3d: "tube", inflate3d: "inflat" }[n]], clips: { mughead3d: mughead, koi3d: koi, tube3d: tubeman, inflate3d: inflate } };
}
