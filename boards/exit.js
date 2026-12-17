// eXit (A1) — the Brack Box wall from the game, now a two-deck VJ set (same template as Got That / Heart Machine).
// Clips: the game's eXit set exactly as drawn (vj/exit-clips.js). Mixer: vj/mixer.js. The v0.2 raymarch board lives on as LAB exitrm.
import { ExitClips } from "../vj/exit-clips.js";
import { createMixer } from "../vj/mixer.js";

export default {
  id: "exit", n: "A1", title: "eXit", track: "eXit", energy: .65, phrase: 64, aspect: 480 / 216, scale: 1,
  concept: "Acid-yellow night: mirrored chrome glyphs, a glowing round door in a black hill, a hoodie alien on red LEDs, pool caustics, field notes in white ink, one huge eye, a star-ring worm and ink blobs, mixed live like a VJ on two decks.",
  tech: "Canvas2D game clips at 2x on decks A/B/C; GPU mix + engine transitions (fluid wash, echo, swarm); FX rack; song-aware director (scanTrack sections and drops).",
  post: { exposure: 1, tonemap: 0, gamma: [.4545, .4545, .4545], bloom: .12, halation: 0, vignette: .2, grain: 0, ca: 0, sat: 1 },
  create(E) { const clips = ExitClips();
    const set = { ...clips, accents: ["#e8ff1a", "#ff2a1a", "#f4f1e6", "#7a5cff"], blends: ["screen", "difference", "exclusion", "lighten"],
      transAdd: ["flow", "chrome", "wash", "echo", "swarm"], recentN: 5,
      gaps: { intro: [32, 32], build: [32, 16, 32], peak: [16, 32, 16, 32], breakdown: [32, 64] },
      noMirror: ["collage", "alien"], busy: ["collage", "caustic"], dropFavs: ["door", "sigil"] };
    return createMixer(E, set, { res: 2, force: () => window.GT_SCENE }); },
};
