// Break of Dawn: the pointing-hand cursor scenes rebuilt "HD low-def" (Clint 12/18): his own chunky pixel icons (tools/bd_icons.py) as fields,
// drawn on the GPU at output resolution with razor edges (sharp-bilinear sampling: every pixel block anti-aliased, nothing blurred),
// no scanlines, grain or trail smear. Own code.
//   bdHands   rings of hands orbiting, alternate rings opposite ways and alternate icon (pointer / horns); every hand also spins on its own axis (alternating per ring);
//             all solid, no fade; the big centre hand snaps a quarter turn per beat on a spring; on a pull every hand turns to point
//             at the centre and gets sucked in. Also drawn onto the cabinet's monitor (vj/breakofdawn-cab.js).
//   bdCursor  hands snaking down the screen dragging an HD motion-blur streak (the hand itself stays hard-edged); an old-OS window
//             slides side to side every 16 beats, its giant hand taps the kick and throws click arcs.
import { build } from "../glsl/chunks.js";
import { BD_PULLS } from "./breakofdawn-live.js";
import { BD_ICONS } from "../assets/img/bd-icons.js";   // Clint's own pixel icons (12/18): 0 pointer, 1 horns, 2 horns on base, 3 window with star flower

const DW = 480, DH = 216;   // design space of the game clips; fitted to the output, centred

// instanced sprites: per sprite 2 texels of tD: (x, y, size, rot) (alpha, kind, icon, -); kind 0 = solid hand, 1 = tracer (outline only), 2 = motion-blur sample (fill only)
const SVS = `#version 300 es
uniform sampler2D tD; uniform vec2 uRes; out vec2 vUv; out float vA, vK, vI;
void main(){ int i=gl_VertexID/6, c=gl_VertexID%6; vec2 q=vec2(c==1||c==4||c==5?1.:0., c==2||c==3||c==5?1.:0.);
  vec4 a=texelFetch(tD,ivec2(i,0),0), b=texelFetch(tD,ivec2(i,1),0);
  vec2 l=(q-.5)*a.z; float cs=cos(a.w), sn=sin(a.w); vec2 p=a.xy+vec2(l.x*cs-l.y*sn, l.x*sn+l.y*cs);   // design px, y down; rot clockwise
  float s=min(uRes.x/${DW}.,uRes.y/${DH}.); vec2 o=(uRes-vec2(${DW}.,${DH}.)*s)*.5; vec2 px=o+p*s;
  gl_Position=vec4(px.x/uRes.x*2.-1., 1.-px.y/uRes.y*2., 0., 1.); vUv=q; vA=b.x; vK=b.y; vI=b.z; }`;
const SFS = `#version 300 es
#define sat(x) clamp(x,0.,1.)
precision highp float; uniform sampler2D tH; in vec2 vUv; in float vA, vK, vI; out vec4 o;
float cov(float f){ return sat((f-.5)/max(fwidth(f),1e-4)+.5); }       // field edge at .5, one AA pixel at output res: razor sharp at any size
void main(){ vec4 t=texture(tH,vec2((vI+vUv.x)/${BD_ICONS.cells.length}.,vUv.y));   /* vUv.y = 0 at the top (design y runs down) */
  float aS=cov(t.r), aF=min(cov(t.g),aS), line=max(aS-aF,0.);
  if(vK<.5){ o=vec4(vec3(aF),aS)*vA; }                                             // solid: white body, his black pixel outline
  else if(vK<1.5){ float a=line*vA; o=vec4(vec3(.92,.94,1.)*a,a); }               // tracer: the outline alone, in light
  else { float a=max(aF,line*.6)*vA; o=vec4(vec3(.95)*a,a); } }`;               // blur sample: the body in light, no black outline

// window chrome + click arcs (design-space SDF, AA at output res)
const WIN = build(`uniform vec4 uWin; uniform vec3 uArc; uniform float uS;
float box(vec2 p, vec2 a, vec2 b){ vec2 c=(a+b)*.5, h=(b-a)*.5; vec2 d=abs(p-c)-h; return length(max(d,0.))+min(max(d.x,d.y),0.); }
void main(){ float s=min(uRes.x/${DW}.,uRes.y/${DH}.); vec2 o2=(uRes-vec2(${DW}.,${DH}.)*s)*.5; vec2 p=(vec2(gl_FragCoord.x,uRes.y-gl_FragCoord.y)-o2)/s; float aa=.7/s;
  vec2 a=uWin.xy, b=uWin.xy+uWin.zw; float d=box(p,a,b), cov=smoothstep(aa,-aa,d);
  float frame=smoothstep(aa,-aa,abs(d+.75)-.75);
  float bar=smoothstep(aa,-aa,box(p,a,vec2(b.x,a.y+18.)));
  float stripes=step(1.,mod(p.y-a.y,3.))*smoothstep(aa,-aa,box(p,a+vec2(24.,3.),vec2(b.x-24.,a.y+15.)));
  float b1=box(p,a+vec2(6.,3.),a+vec2(18.,15.)), b2=box(p,vec2(b.x-18.,a.y+3.),vec2(b.x-6.,a.y+15.)), b3=box(p,vec2(b.x-18.,a.y+3.),vec2(b.x-11.,a.y+10.));
  float boxes=smoothstep(aa,-aa,abs(b1)-.6)+smoothstep(aa,-aa,abs(b2)-.6)+smoothstep(aa,-aa,abs(b3)-.6);
  float w=max(frame,bar); w*=1.-stripes; w*=1.-sat(boxes);
  float arcs=0.; if(uArc.z>.01){ vec2 q=p-uArc.xy; float an=atan(q.y,q.x); float ok=step(-2.6,an)*step(an,-.5); for(int k=0;k<3;k++){ float r=10.+float(k)*8.*uArc.z; arcs+=ok*smoothstep(aa,-aa,abs(length(q)-r)-1.); } }
  vec3 c=vec3(w)+vec3(sat(arcs)); float al=max(cov,sat(arcs)); o=vec4(c*al,al); }`, []);   // premultiplied, interior opaque black

const sp = x => x <= 0 ? 0 : 1 - Math.exp(-5 * x) * (Math.cos(7 * x) + 5 / 7 * Math.sin(7 * x));
const env = (tt, a, hold) => { const u = tt - a; return u < 0 ? 0 : u < .12 ? u / .12 : u < hold ? 1 - .15 * (u - .12) / hold : Math.max(0, .85 * (1 - (u - hold) / .9)); };

export function BreakOfDawnIcons(gx) {
  const gl = gx.gl, pS = gx.program(SFS, "bdSprite", SVS), pW = gx.program(WIN, "bdWin"), progs = [pS, pW], MAX = 1024;
  const mk = (w, h, ifmt, fmt, type, data, filt) => { const t = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, t); gl.texImage2D(gl.TEXTURE_2D, 0, ifmt, w, h, 0, fmt, type, data);
    for (const [k, v] of [[gl.TEXTURE_MIN_FILTER, filt], [gl.TEXTURE_MAG_FILTER, filt], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, k, v); return t; };
  const tH = mk(1, 1, gl.RGBA8, gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array(4), gl.LINEAR); let iconsIn = false;
  { const im = new Image(); im.onload = () => { gl.bindTexture(gl.TEXTURE_2D, tH); gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, false);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, gl.RGBA, gl.UNSIGNED_BYTE, im); gl.generateMipmap(gl.TEXTURE_2D);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR); iconsIn = true; }; im.src = BD_ICONS.atlas; }
  const buf = new Float32Array(MAX * 2 * 4), tD = mk(MAX, 2, gl.RGBA32F, gl.RGBA, gl.FLOAT, buf, gl.NEAREST);
  let n = 0; const add = (x, y, s, r, a = 1, k = 0, ic = 0) => { if (n >= MAX) return; buf.set([x, y, s, r], n * 4); buf.set([a, k, ic, 0], (MAX + n) * 4); n++; };
  // gx.draw's "alpha" blend is straight alpha; our sprites are premultiplied, so set the blend ourselves around the draw
  const drawP = T => { if (!n) return; gl.bindTexture(gl.TEXTURE_2D, tD); gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, 0, MAX, 2, gl.RGBA, gl.FLOAT, buf);
    const u = { tD, tH }; gx.bind(T); gl.bindVertexArray(gx.emptyVao); gl.enable(gl.BLEND); gl.blendFuncSeparate(gl.ONE, gl.ONE_MINUS_SRC_ALPHA, gl.ZERO, gl.ONE);
    pS.use({ uRes: [T.w, T.h], ...u }); gl.drawArrays(gl.TRIANGLES, 0, n * 6); gl.disable(gl.BLEND); gl.bindVertexArray(gx.vao); n = 0; };

  function bdHands(T, d) { const S = d.S, now = d.now, hy = d.hy || 0, P = d.P || 0, b = d.b ?? P, beats = S.beat + (S.phase || 0), tt = S.tt ?? now;
    gx.clear(T, [0, 0, 0, 1]);
    let pull = 0; for (const [a, h] of BD_PULLS) pull = Math.max(pull, env(tt, a, h)); if (typeof window.BD_PULL === "number") pull = window.BD_PULL;
    const cx = DW / 2, cy = DH / 2, spin = 1 + hy * 2.5, bps = (S.bpm || 130) / 60;
    // stacked tracer (Clint 12/18): each hand leaves 5 older copies stamped on a fixed clock, fading progressively; newest on top
    const NS = 6, dt = .085 - .03 * hy, t0 = Math.floor(now / dt) * dt;
    for (let st = NS - 1; st >= 0; st--) { const tn = st ? t0 - (st - 1) * dt : now, bn = beats - (now - tn) * bps, al = st ? Math.pow(1 - st / (NS + 1), 1.3) : 1;
      for (let k = 5; k >= 0; k--) { const dir = k % 2 ? 1 : -1, R = (34 + k * 30) * (1 + b * .15) * (1 - .8 * pull * (1 - k * .06)), cnt = 6 + k * 5, sz = (22 + k * 4) * (1 - .5 * pull);
        const orb = tn * (.7 - k * .08) * dir * spin + (k % 2 ? bn * .05 : 0), self = -dir * tn * (1.4 + k * .12) * spin;   // the next ring the other way, on its own axis too
        for (let j = 0; j < cnt; j++) { const a = orb + j / cnt * 6.2832 - pull * 2.2 * dir * (1 - k * .1), x = cx + Math.cos(a) * R * 1.35, y = cy + Math.sin(a) * R;
          const inward = Math.atan2(cx - x, -(cy - y)), r = self + j * .7;
          add(x, y, sz, r + (inward - r) * Math.min(1, pull * 1.6), al, 0, k % 2); } } }   // rings alternate pointer / horns (Clint 12/18)
    const q = Math.floor(beats) % 4, ph = beats - Math.floor(beats), turn = (q - 1 + sp(ph / .45)) * Math.PI / 2;   // the centre hand: a quarter turn per beat, spring snap
    add(cx, cy, (64 + P * 16) * (1 - .6 * pull), turn);
    drawP(T); }

  const wst = { x: 24 };
  function bdCursor(T, d) { const S = d.S, now = d.now, hy = d.hy || 0, P = d.P || 0, beats = S.beat + (S.phase || 0);
    gx.clear(T, [0, 0, 0, 1]); const SZ = 48, spd = 46 + hy * 40;
    // tracers first (oldest underneath), then the heads
    const path = (c2, j, t) => { const base = c2 * 1.3 + j * 3.1, y = ((t * spd + j * 140 + c2 * 37) % 280 + 280) % 280 - 50, x = 70 + c2 * 92 + Math.sin(y * .022 + t * .8 + base) * 34;
      const y2 = ((t + .02) * spd + j * 140 + c2 * 37) % 280 - 50, x2 = 70 + c2 * 92 + Math.sin(y2 * .022 + (t + .02) * .8 + base) * 34; return [x, y, Math.atan2(x2 - x, -(y2 - y)) * .35]; };
    if (window.BD_BLUR) {   // the earlier motion-blur streak (kept as an option): 30 faint fill-only samples along the recent path
      const NB = 30, span = .55 + .35 * hy;
      for (let k = NB; k >= 1; k--) { const u = k / NB, a = .16 * Math.pow(1 - u, 1.6) + .02;
        for (let c2 = 0; c2 < 5; c2++) for (let j = 0; j < 2; j++) { const [x, y, r] = path(c2, j, now - u * span); add(x, y, SZ, r, a, 2); } }
    } else {   // stacked tracer (Clint 12/18 refs): full copies with their black outline, stamped on a fixed clock so they stay put,
      // oldest underneath, fading progressively over 6 stacks; each newer copy's outline cuts a clean line across the older ones
      const NS = 6, dt = .085 - .03 * hy, t0 = Math.floor(now / dt) * dt;
      for (let k = NS; k >= 1; k--) { const a = Math.pow(1 - k / (NS + 1), 1.3);
        for (let c2 = 0; c2 < 5; c2++) for (let j = 0; j < 2; j++) { const [x, y, r] = path(c2, j, t0 - (k - 1) * dt); add(x, y, SZ, r, a, 0); } } }
    for (let c2 = 0; c2 < 5; c2++) for (let j = 0; j < 2; j++) { const [x, y, r] = path(c2, j, now); add(x, y, SZ, r); }
    drawP(T);
    // the window slides to the other side every 16 beats (spring), the giant hand taps the kick
    const side = Math.floor(beats / 16) % 2, tx = side ? 286 : 24, fx = side ? 24 : 286, u = sp(((beats % 16) * 60 / (S.bpm || 130)) / 1.1);
    const wx = beats < 16 ? tx : fx + (tx - fx) * u, wy = 22, W = 170, H = 150, tap = 6 * Math.min(1, P * 1.4);
    gx.pass(pW, T, { uWin: [wx, wy, W, H], uArc: [wx + 72, wy + 34 + tap, P > .6 ? P : 0], uS: 1 }, "over");
    add(wx + 36 + 48, wy + 30 + 48 + tap, 96, 0); drawP(T); }

  // bdSpiral (Clint 12/18 refs): one of his icons starts in the centre and spirals outward, stamping a copy every few px; the stack
  // never fades, it keeps building into a dense op-art coil. Stamps accumulate in a persistent target (only new ones drawn per frame).
  // Kick = a push along the spiral; when the coil has filled the frame it wipes and starts again from the centre.
  const pC = gx.program(build(`uniform sampler2D tA; void main(){ o=vec4(texture(tA,vUv).rgb,1.); }`, []), "bdCopy"); progs.push(pC);
  const spr = { T: null, s: 0, last: -1, gen: 0 };
  function bdSpiral(T, d) { const S = d.S, now = d.now, hy = d.hy || 0, P = d.P || 0, ic = typeof window.BD_SPIRAL_ICON === "number" ? window.BD_SPIRAL_ICON : 2;
    if (!spr.T || spr.T.w !== T.w || spr.T.h !== T.h) { spr.T && spr.T.dispose(); spr.T = gx.target(T.w, T.h, { float: false }); spr.last = -1; }
    const SZ = 40, GAP = SZ * .85, A = GAP / 6.2832, STEP = 3.2, RMAX = 300;   // arm spacing GAP: rings just overlap; a stamp every STEP px of arc
    if (spr.last < 0 || now - spr.last > 1 || now < spr.last) { gx.clear(spr.T, [0, 0, 0, 1]); spr.s = 0; spr.last = now; spr.gen++; }
    const dt = Math.min(.1, now - spr.last); spr.last = now;
    const v = (150 + 260 * hy) * (1 + 2.2 * P);   // arc px per second: kicks shove it along
    const th = s0 => Math.sqrt(2 * s0 / A + 16);   // arc length of r = A*theta from theta 4 (skip the knot at the very centre)
    let s1 = spr.s + v * dt, n0 = Math.floor(spr.s / STEP) + 1, n1 = Math.floor(s1 / STEP);
    const dir = spr.gen % 2 ? 1 : -1;
    for (let i = n0; i <= n1 && n < MAX; i++) { const t = th(i * STEP), r = A * t, a = dir * t, x = DW / 2 + Math.cos(a) * r * 1.08, y = DH / 2 + Math.sin(a) * r;
      add(x, y, SZ, a + (dir > 0 ? Math.PI : 0), 1, 0, ic); }   // the icon lies along the spiral, top pointing the way it travels
    spr.s = s1; drawP(spr.T);
    if (A * th(spr.s) > RMAX) spr.last = -1;   // full: wipe next frame, start again from the centre (other direction)
    gx.pass(pC, T, { tA: spr.T.tex }); }

  return { progs, ok: () => iconsIn && progs.every(p => p.done && p.ok), clips: { bdHands, bdCursor, bdSpiral } };
}
