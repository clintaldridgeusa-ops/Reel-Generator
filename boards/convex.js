// CONVEX (A3) — the Brack Box wall from the game, now a two-deck VJ set (same template as Got That / Heart Machine).
// Clips: the game's Convex set exactly as drawn (vj/convex-clips.js). Mixer: vj/mixer.js. The v0.2 raymarch board lives on as LAB convexrm.
import { ConvexClips } from "../vj/convex-clips.js";
import { createMixer } from "../vj/mixer.js";
import { VideoClips } from "../vj/videoclips.js";
import { ConvexLive } from "../vj/convex-live.js";

// film clips: Cycles renders of the Convex Assembly hero model (tools/blender/convex.py), beat-locked at 143 BPM
const FILM = { cxFilmLoop: { src: "assets/video/cx_loop.mp4", beats: 8, bpm: 143, glow: 0 }, cxFilmDrop: { src: "assets/video/cx_drop.mp4", beats: 4, bpm: 143, mode: "shot", glow: 0 },
  cxFilmDive: { src: "assets/video/cx_dive.mp4", beats: 16, bpm: 143, mode: "shot", glow: 0 }, cxFilmFerro: { src: "assets/video/cx_ferro.mp4", beats: 8, bpm: 143, glow: 0 },
  cxFilmTorus: { src: "assets/video/cx_torus.mp4", beats: 8, bpm: 143, glow: 0 }, cxFilmFunnel: { src: "assets/video/cx_funnel.mp4", beats: 8, bpm: 143, glow: 0 } };
const FN = Object.keys(FILM), LIVE = ["cxFerro", "cxWater", "cxPlate"], HD = [...FN, ...LIVE];

export default {
  id: "convex", n: "A3", title: "CONVEX", track: "Convex", energy: .55, phrase: 64, aspect: 480 / 216, scale: 1,
  concept: "An optics lab that should not exist: exploded lens-organism diagrams, ferrofluid spikes reading the spectrum, cymatics on water, an iridescent glass torus, a ray-traced lens whose focal length rides the bass, a porous chrome gyroid; black, chrome, orange and violet, mixed live on two decks.",
  tech: "Cycles films of the 8-layer Convex Assembly (loop, drop blow-apart, axis dive, ferro crown, glass torus flower, checker funnel); live GPU ferrofluid (fluid sim), ring-lit cymatics, a self-drawing assembly sheet; Canvas2D game clips at 2x on decks A/B/C; GPU mix + engine transitions (fluid wash, reaction-diffusion rot, echo, swarm); FX rack; song-aware director (scanTrack sections and drops). The quiet ~40 s intro stays dim by design.",
  post: { exposure: 1, tonemap: 0, gamma: [.4545, .4545, .4545], bloom: .12, halation: 0, vignette: .2, grain: 0, ca: 0, sat: 1 },
  create(E) { const clips = ConvexClips(), gv = VideoClips(E.gx, FILM), gl = ConvexLive(E.gx);
    const gpu = { progs: [], ok: n => gv.clips[n] ? gv.ok(n) : gl.ok(n), clips: { ...gv.clips, ...gl.clips } };
    const W = { cxFilmLoop: 6, cxFilmFerro: 5, cxFilmTorus: 5, cxFilmFunnel: 5, cxFilmDive: 1.2, cxFilmDrop: .5, cxPlate: 4, cxFerro: 4, cxWater: 4 };
    const set = { ...clips, gpu, first: "cxPlate", accents: ["#ff8a2a", "#9a4dff", "#f4f1e6", "#ff8a2a"], blends: ["screen", "difference", "exclusion"],
      transAdd: ["flow", "chrome", "wash", "rot", "echo", "swarm", "swarm"], recentN: 6, noWarm: FN,
      gaps: { intro: [32, 32], build: [32, 16, 32], peak: [16, 32, 16, 32], breakdown: [32, 64] },
      weight: k => W[k] ?? 1.4, hot: [...HD, "ferro", "torus"], clean: HD,
      noMirror: ["exploded", "raytrace", ...HD], noInv: HD, busy: ["exploded", "checker", ...HD],
      dropFavs: ["cxFilmDrop", "cxFilmDrop", "cxFilmDive", "cxFerro", "cxWater", "cxFilmFerro", "ferro", "torus"], dropStay: ["cxFilmDive", "cxFilmDrop"],
      follow: { cxFilmDive: { next: "cxFilmLoop", after: 15.5, trans: "punch", dur: .3 }, cxFilmDrop: { next: "cxFilmLoop", after: 3.8, trans: "fade", dur: .3 } } };
    return createMixer(E, set, { res: 2, hd: true, force: () => window.GT_SCENE }); },
};
