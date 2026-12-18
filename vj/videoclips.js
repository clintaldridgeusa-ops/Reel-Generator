// Video clips for the VJ mixer (Dec 2026, Clint: the game ships on a flash drive, pre-rendered is fine). Film-quality loops and
// one-shots rendered offline (Blender Cycles, tools/blender/render_loops.py) play as GPU clips on the mixer decks, locked to the beat:
//   loop: rendered at `bpm` over `beats` beats; the playhead follows the song's beat clock (rate nudged, seek only on big drift)
//   shot: restarts from 0 whenever the clip comes on screen or the track drops (explosions, blow-aparts)
// The copy pass adds a little life on top: kick punch-in, red glow lift on the kick, highs sparkle on the brightest pixels.
import { build } from "../glsl/chunks.js";

const FS = build(`uniform sampler2D tV; uniform vec2 uVRes; uniform float uP, uHy, uHi, uZoom, uGlow;
void main(){ vec2 uv=vUv; float asp=uRes.x/uRes.y, va=uVRes.x/uVRes.y; vec2 s=asp>va?vec2(1.,va/asp):vec2(asp/va,1.);   // cover-fit
  uv=(uv-.5)*s/(1.+uZoom)+.5; vec3 c=texture(tV,uv).rgb;
  float red=sat(c.r-max(c.g,c.b)*1.2); c+=vec3(1.,.15,.08)*red*uGlow;                       // the heart's red light swells on the kick
  float l=dot(c,vec3(.299,.587,.114)); c+=vec3(1.)*smoothstep(.82,1.,l)*uHi*.25;            // speculars flare with the highs
  o=vec4(c,1.); }`, ["hash"]);

export function VideoClips(gx, defs, base = new URL("../", import.meta.url).href) {
  const p = gx.program(FS, "vjVideo"), gl = gx.gl, V = {};
  for (const [name, d] of Object.entries(defs)) {
    const el = document.createElement("video"); el.src = base + d.src; el.muted = true; el.playsInline = true; el.loop = d.mode !== "shot"; el.preload = "auto"; el.crossOrigin = "anonymous";
    V[name] = { d, el, tex: gx.texture(null), last: -9, lastDrop: 999, err: false }; el.addEventListener("error", () => { V[name].err = true; console.warn("[REEL] video", d.src, "failed"); });
  }
  (window.__REEL_VIDEO = window.__REEL_VIDEO || {}); Object.assign(window.__REEL_VIDEO, V);   /* debug handle */
  const tick = setInterval(() => { const now = performance.now() / 1000; for (const v of Object.values(V)) if (!v.el.paused && now - v.last > 1.5) v.el.pause(); }, 500);   // decks not on screen stop decoding
  const clip = name => (T, a) => { const v = V[name], el = v.el, d = v.d, S = a.S, wall = performance.now() / 1000, fresh = wall - v.last > .5; v.last = wall;
    if (el.paused) el.play().catch(() => {});
    if (d.mode === "shot") { const dropped = S.drop < v.lastDrop - .5; v.lastDrop = S.drop; if (fresh || (dropped && !d.keep)) el.currentTime = 0;   /* d.keep: a shot timed to land ON the drop plays through it */ el.playbackRate = (S.bpm || d.bpm) / d.bpm;
      if (d.endOnDrop && S.nextDrop != null && S.nextDrop * (S.bpm || d.bpm) / 60 <= d.beats + .5) { const want = Math.max(0, d.beats * 60 / d.bpm - S.nextDrop * (S.bpm || d.bpm) / d.bpm);   /* d.endOnDrop: a one-shot whose last frame IS the drop (BoD folder dive): seek-safe, locked to the time left */
        if (Math.abs(want - el.currentTime) > .25 && !el.seeking) el.currentTime = want; } }
    else if (el.duration > 0) { const spb = 60 / d.bpm, len = d.beats * spb, want = ((S.beat + (S.phase || 0)) % d.beats) * spb;   // where the loop should be on this beat
      let drift = want - el.currentTime; if (drift > len / 2) drift -= len; if (drift < -len / 2) drift += len;
      if (Math.abs(drift) > .25) { if (!el.seeking) el.currentTime = (want + len) % len; } else el.playbackRate = Math.max(.5, Math.min(2, (S.bpm || d.bpm) / d.bpm * (1 + drift * .8))); }
    if (el.readyState >= 2) gx.upload(v.tex, el);
    gx.pass(p, T, { tV: v.tex, uVRes: [el.videoWidth || 16, el.videoHeight || 9], uP: a.P, uHy: a.hy, uHi: (S.high || 0) * a.hy, uZoom: .025 * a.P * a.hy + (d.zoom || 0), uGlow: (d.glow ?? .6) * a.P * (.3 + a.hy) }); };
  const clips = Object.fromEntries(Object.keys(V).map(n => [n, clip(n)]));
  const ok = n => V[n] && !V[n].err && V[n].el.readyState >= 2 && p.done && p.ok;
  return { progs: [p], ok, clips, el: n => V[n] && V[n].el, dispose() { clearInterval(tick); } };
}
