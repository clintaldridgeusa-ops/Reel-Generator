// HEART MACHINE (A5) — the Brack Box wall from the game, now a two-deck VJ set.
// Clips: Clint's Heart Machine world exactly as drawn in the game (vj/heartmachine-clips.js). Mixer: vj/mixer.js.
import { HeartMachineClips } from "../vj/heartmachine-clips.js";
import { createMixer } from "../vj/mixer.js";
import { HeartMachine3D } from "../vj/heartmachine3d.js";

export default {
  id: "heartmachine", n: "A5", title: "HEART MACHINE", track: "Heart Machine", energy: .75, phrase: 64, aspect: 480 / 216, scale: 1,
  concept: "Worn black paper, cream line art and one loud accent colour per pass: the caged heart, the horn-loaded rig, the sigil chip and the cyborg octopus, mixed live like a VJ, with the song's shape driving the cuts.",
  tech: "Canvas2D clips at 2x on decks A/B/C; GPU mix pass (16 transitions, blend modes, feedback, mirror fold) into a ping-pong; FX pass; song-aware director (vj/mixer.js).",
  post: { exposure: 1, tonemap: 0, gamma: [.4545, .4545, .4545], bloom: .2, halation: 0, vignette: .25, grain: 0, ca: 0, sat: 1 },
  create(E) { const clips = HeartMachineClips(), g3 = HeartMachine3D(E.gx);
    const set = { ...clips, gpu: g3, hot: [...clips.hot, "hmHeart3d", "hmRig3d", "hmOcto3d"], accents: ["#e8ff1a", "#ff2a2a", "#ff8a2a", "#2a9aff", "#9aff2a"], blends: ["screen", "difference", "lighten"],
      noMirror: ["hmCollage", "hmStack", "hmHeart3d", "hmRig3d", "hmOcto3d"], minBeat: {}, busy: ["hmCollage", "hmMyco"], dropFavs: ["hmHeart3d"] };
    return createMixer(E, set, { res: 2, force: () => window.GT_SCENE }); },
};
