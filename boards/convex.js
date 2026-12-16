// CONVEX (A3) — the Brack Box wall from the game, now a two-deck VJ set (same template as Got That / Heart Machine).
// Clips: the game's Convex set exactly as drawn (vj/convex-clips.js). Mixer: vj/mixer.js. The v0.2 raymarch board lives on as LAB convexrm.
import { ConvexClips } from "../vj/convex-clips.js";
import { createMixer } from "../vj/mixer.js";

export default {
  id: "convex", n: "A3", title: "CONVEX", track: "Convex", energy: .55, phrase: 64, aspect: 480 / 216, scale: 1,
  concept: "An optics lab that should not exist: exploded lens-organism diagrams, ferrofluid spikes reading the spectrum, cymatics on water, an iridescent glass torus, a ray-traced lens whose focal length rides the bass, a porous chrome gyroid; black, chrome, orange and violet, mixed live on two decks.",
  tech: "Canvas2D game clips at 2x on decks A/B/C; GPU mix + engine transitions (fluid wash, reaction-diffusion rot, echo, swarm); FX rack; song-aware director (scanTrack sections and drops). The quiet ~40 s intro stays dim by design.",
  post: { exposure: 1, tonemap: 0, gamma: [.4545, .4545, .4545], bloom: .12, halation: 0, vignette: .2, grain: 0, ca: 0, sat: 1 },
  create(E) { const clips = ConvexClips();
    const set = { ...clips, accents: ["#ff8a2a", "#9a4dff", "#f4f1e6", "#ff8a2a"], blends: ["screen", "difference", "exclusion"],
      transAdd: ["flow", "chrome", "wash", "rot", "echo", "swarm"], recentN: 4,
      gaps: { intro: [32, 32], build: [32, 16, 32], peak: [16, 32, 16, 32], breakdown: [32, 64] },
      noMirror: ["exploded", "raytrace"], busy: ["exploded", "checker"], dropFavs: ["ferro", "torus"] };
    return createMixer(E, set, { res: 2, force: () => window.GT_SCENE }); },
};
