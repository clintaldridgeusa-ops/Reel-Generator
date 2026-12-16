// CONVEX (A3) — an optics lab that should not exist, mixed live on two decks (same mixer as Got That / Heart Machine, paced its own way).
// Fewer, longer, more intricate scenes (Clint 12/16): ~8-10 scenes, ~10-12 cuts over the track, long liquid transitions, hard cuts only on the drops.
// The spine is the Cycles films of the 8-layer Convex Assembly; live GPU clips sit between them. Mixer: vj/mixer.js.
import { ConvexClips } from "../vj/convex-clips.js";
import { createMixer } from "../vj/mixer.js";
import { VideoClips } from "../vj/videoclips.js";
import { ConvexLive } from "../vj/convex-live.js";
import { ConvexPlane } from "../vj/convex-plane.js";
import { ConvexSubs } from "../vj/convex-subs.js";
import { ConvexFunnel } from "../vj/convex-funnel.js";
import { ConvexTorus } from "../vj/convex-torus.js";
/* HELPER CLIPS (separate builds; wire them in here when they land, each returns { progs, ok, clips } like ConvexLive):
   import { ConvexPlane } from "../vj/convex-plane.js";     // cxPlane       infinite cymatic wave plane, free 360° camera above/below
   import { ConvexSubs } from "../vj/convex-subs.js";       // cxSubs        two subwoofers back to back, iridescent rays in and out
   import { ConvexFunnel } from "../vj/convex-funnel.js";   // cxFunnelMove  checker floor moving with the beat · cxFunnelDive  slow dive (also a transition)
   import { ConvexTorus } from "../vj/convex-torus.js";     // cxTorusZoom   chromatic torus, stretched, slow zoom, ribbons turning on their own axes
   then add them to HELP below. Until then the board runs without them (weights for absent clips are never read). */
const HELP = [ConvexPlane, ConvexSubs, ConvexFunnel, ConvexTorus];

// film clips: Cycles renders of the Convex Assembly hero model (tools/blender/convex.py), beat-locked at 143 BPM.
// cx_glide / cx_orbit arrive from the 3080; VideoClips keeps a missing file out of the pool (ok() stays false).
const FILM = {
  cxFilmLoop: { src: "assets/video/cx_loop.mp4", beats: 8, bpm: 143, glow: 0 },
  cxFilmGlide: { src: "assets/video/cx_glide.mp4", beats: 16, bpm: 143, glow: 0 },
  cxFilmOrbit: { src: "assets/video/cx_orbit.mp4", beats: 16, bpm: 143, glow: 0 },
  cxFilmDrop: { src: "assets/video/cx_drop.mp4", beats: 4, bpm: 143, mode: "shot", glow: 0 },
  cxFilmDive: { src: "assets/video/cx_dive.mp4", beats: 16, bpm: 143, mode: "shot", glow: 0 },
  cxFilmTorus: { src: "assets/video/cx_torus.mp4", beats: 8, bpm: 143, glow: 0 },
  cxFilmFunnel: { src: "assets/video/cx_funnel.mp4", beats: 8, bpm: 143, glow: 0 },
  cxFilmTorZoom: { src: "assets/video/cx_torzoom.mp4", beats: 32, bpm: 143, glow: 0 } };   /* endless nested-flower zoom (Clint picked the film over live, 12/16); joins once the 3080 render lands */
const FN = Object.keys(FILM), LIVE = ["cxFerro", "cxPlate", "cxJelly", "cxGyroid"];
const HELPN = ["cxPlane", "cxSubs", "cxFunnelMove", "cxFunnelDive", "cxTorusZoom"];   // placeholder names (helper builds)
const HD = [...FN, ...LIVE, ...HELPN];

// weights: the assembly films are the spine; the sheet, the ferrofluid and the checker funnel are the mid layer
const W = { cxFilmLoop: 7, cxFilmGlide: 7, cxFilmOrbit: 7,
  cxPlate: 4, cxFerro: 4, cxFilmFunnel: 4, cxFilmTorus: 4, cxFilmTorZoom: 4,
  cxJelly: 3, cxGyroid: 3, torus: 2.5,
  cxFilmDive: 0, cxFilmDrop: 0,   /* drop shots: only on the drops (dropFavs), never picked mid-phrase */
  /* helpers (placeholders until they land) */ cxPlane: 4, cxSubs: 4, cxFunnelMove: 3.5, cxTorusZoom: 0 /* replaced by the cxFilmTorZoom film */, cxFunnelDive: 2 };

export default {
  id: "convex", n: "A3", title: "CONVEX", track: "Convex", energy: .55, phrase: 64, aspect: 480 / 216, scale: 1,
  concept: "An optics lab that should not exist: the Convex Assembly breathing, gliding and blowing apart on film, its blueprint drawing itself to the beat, ferrofluid, a jelly checker sphere, a porous chrome gyroid and an iridescent glass torus; black, chrome, orange and violet, flowing from scene to scene.",
  tech: "Cycles films of the 8-layer Convex Assembly (loop, glide, orbit, drop blow-apart, axis dive, glass torus flower, checker funnel); live GPU ferrofluid (fluid sim), jelly checker (spring-driven SDF outline, box-filtered checkers), self-drawing assembly sheet with a ray-trace panel, the game gyroid at output size; the game torus; GPU mix with long liquid transitions (flow, fluid wash, luma, ripple, melt, echo, iris); hard cuts only on the three drops. The quiet ~40 s intro stays dim by design.",
  post: { exposure: 1, tonemap: 0, gamma: [.4545, .4545, .4545], bloom: .12, halation: 0, vignette: .2, grain: 0, ca: 0, sat: 1 },
  create(E) { const game = ConvexClips(), gv = VideoClips(E.gx, FILM), gl = ConvexLive(E.gx), hp = HELP.map(f => f(E.gx));
    // roster cut (Clint 12/16): exploded, ferro, cymatic, raytrace out; checker → cxJelly; gyroid → cxGyroid; the game torus stays as drawn
    const scenes = { torus: game.scenes.torus };
    const src = [gv, gl, ...hp], own = n => src.find(s => s.clips[n]);
    const gpu = { progs: hp.flatMap(h => h.progs || []), ok: n => { const s = own(n); return !!s && s.ok(n); }, clips: Object.assign({}, ...src.map(s => s.clips)) };
    const set = { ...game, scenes, gpu, first: "cxPlate", firstAt: 32,
      accents: ["#ff8a2a", "#9a4dff", "#f4f1e6", "#ff8a2a"], blends: ["screen", "difference", "exclusion"],
      // pacing: long holds on phrase lines, long liquid mixes, iris the favourite (circle opening, orange rim)
      gaps: { intro: [32, 48], build: [64, 48], peak: [64, 48, 64], breakdown: [64, 48] }, maxPlays: { cxFerro: 2, torus: 1, cxFilmTorus: 2, cxJelly: 2, cxGyroid: 2 },
      transOnly: ["iris", "iris", "iris", "flow", "flow", "wash", "wash", "luma", "luma", "ripple", "melt", "echo", "fade", "dissolve"],
      durs: { intro: [4, 7], build: [3, 5.5], peak: [2.2, 4], breakdown: [4, 7.5] },
      dropTrans: ["punch", "zoom", "iris"], dropHold: 32, noSqueeze: true, recentN: 6, noWarm: FN,
      weight: k => W[k] ?? 1.4, hot: [...HD, "torus"], clean: HD,
      noMirror: HD, noInv: HD, busy: HD,
      dropFavs: ["cxFilmDrop", "cxFilmDrop", "cxFilmDive", "cxFilmDive"], dropStay: ["cxFilmDive", "cxFilmDrop"],
      follow: { cxFilmDive: { next: "cxFilmLoop", after: 15, trans: "luma", dur: .8, hold: 32 }, cxFilmDrop: { next: "cxFilmLoop", after: 3.8, trans: "fade", dur: .3, hold: 32 } } };
    return createMixer(E, set, { res: 2, hd: true, force: () => window.GT_SCENE }); },
};
