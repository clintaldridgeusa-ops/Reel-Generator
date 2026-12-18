// Break of Dawn: bdCrystal, the four breakdowns (1:41-2:10) as heavy-detail dives into Clint's crystal icons (12/18). Own code.
// One sub burst per 16 beats starts a new piece: chip flower -> drive plant -> shrine -> CRT machine. Each burst slams the icon in
// inverted (flash), then the camera dives toward a detail, slow then rushing (x10), trailing stacked echoes (his tracer look);
// the first three white out at the end into the next burst; the fourth dives into the CRT spiral and hands off to the smiley tunnel
// on the 2:12 drop (mixer dropTransFrom). Fields from tools/bd_icons.py set 2 stay razor sharp at depth.
import { build } from "../glsl/chunks.js";
import { BD_BREAKS } from "./breakofdawn-live.js";
import { BD_ICONS2 } from "../assets/img/bd-icons2.js";

const FS = `uniform sampler2D tI; uniform float uZ, uSeg, uU, uFlash, uWhite, uPunch, uDawn, uT; uniform vec2 uC, uCell;
vec2 icon(vec2 uv){ if(any(lessThan(uv,vec2(0.)))||any(greaterThan(uv,vec2(1.)))) return vec2(0.);
  vec4 t=texture(tI,(uCell+uv)/vec2(4.,2.)); float aS=sat((t.r-.5)/max(fwidth(t.r),1e-5)+.5), aF=min(sat((t.g-.5)/max(fwidth(t.g),1e-5)+.5),aS); return vec2(aS,aF); }
void main(){ vec2 p=(gl_FragCoord.xy-.5*uRes)/uRes.y; p.y=-p.y;
  vec3 cream=mix(vec3(.97,.96,.94),vec3(1.,.84,.66),uDawn*.8), sun=mix(vec3(.9,.35,.3),vec3(1.,.7,.4),uDawn);
  float r=length(p); vec3 col=sun*.16*exp(-r*r*3.)*(1.+uPunch);          // low dawn glow behind the piece
  // stacked echoes, back to front: the same piece a little shallower each, fading (his tracer look, outlines intact)
  for(int j=4;j>=0;j--){ float fj=float(j), z=uZ*pow(.955,fj)*(1.+uPunch*.06), al=j==0?1.:.55*pow(1.-fj/5.,1.4);
    vec2 uv=uC+p/(.9*z); vec2 a=icon(uv); col=mix(col,vec3(0.),a.x*al); col=mix(col,cream*(j==0?1.:.8),a.y*al); }
  col=mix(col,vec3(1.)-col,uFlash);                                       // the burst: one inverted hit
  col=mix(col,cream,uWhite);
  col*=1.-.2*smoothstep(.6,1.1,length(p));
  o=vec4(col,1.); }`;

// order of dives and the detail each one heads for (cell uv, y down)
const DIVE = [{ c: 3, t: [.46, .79] }, { c: 1, t: [.5, .29] }, { c: 2, t: [.51, .48] }, { c: 7, t: [.465, .555] }];

export function BreakOfDawnCrystal(gx) {
  const gl = gx.gl, pC = gx.program(build(FS, []), "bdCrystal"), progs = [pC];
  const tI = gl.createTexture(); let iconsIn = false;
  { const im = new Image(); im.onload = () => { gl.bindTexture(gl.TEXTURE_2D, tI); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, gl.RGBA, gl.UNSIGNED_BYTE, im); gl.generateMipmap(gl.TEXTURE_2D);
    for (const [k, v] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, k, v); iconsIn = true; }; im.src = BD_ICONS2.atlas; }
  const st = { kick: 0, kPrev: 0, last: -1, t0: null };
  function bdCrystal(T, d) { const S = d.S, now = d.now, spb = 60 / (S.bpm || 130), L = 16 * spb;
    const dt = st.last < 0 || now < st.last ? 0 : Math.min(.05, now - st.last); if (st.last < 0 || now - st.last > 1) st.t0 = now; st.last = now;
    // where are we: track-synced to the breakdowns; without a track playhead, run locally from when the clip started
    let tl = typeof S.tt === "number" && S.tt > BD_BREAKS[0] - 8 && S.tt < BD_BREAKS[3] + L + 1 ? S.tt - BD_BREAKS[0] : now - st.t0;
    if (typeof window.BD_CRY === "number") tl = window.BD_CRY * L;   // debug: pin progress in segments (e.g. 2.5)
    const seg = Math.max(0, Math.min(3, Math.floor(tl / L))), u = Math.max(0, Math.min(1, tl / L - seg)), ts = u * L, D = DIVE[seg];
    const kick = S.kick || (d.P || 0) > .8 ? 1 : 0; if (kick && !st.kPrev) st.kick = 1; st.kPrev = kick; st.kick *= Math.exp(-dt * 7);
    const e = Math.pow(u, 2.4), Z = Math.exp(Math.log(seg === 3 ? 14 : 10) * e) * (1 + .3 * Math.exp(-ts * 5));   // slow, then rushing; slams in a touch big
    const w = Math.min(1, u * 1.25), sm = w * w * (3 - 2 * w), C = [.5 + (D.t[0] - .5) * sm, .5 + (D.t[1] - .5) * sm];
    const flash = ts < .14 ? 1 : 0, white = seg < 3 ? Math.max(0, (u - .93) / .07) : 0;
    const dawn = typeof S.tt === "number" ? Math.min(1, S.tt / (S.dur || 251)) : .45;
    gx.pass(pC, T, { uRes: [T.w, T.h], tI, uZ: Z, uSeg: seg, uU: u, uFlash: flash, uWhite: Math.min(1, white), uPunch: st.kick, uDawn: dawn, uT: now, uC: C, uCell: [D.c % 4, Math.floor(D.c / 4)] }); }
  return { progs, ok: () => iconsIn && progs.every(p => p.done && p.ok), clips: { bdCrystal } };
}
