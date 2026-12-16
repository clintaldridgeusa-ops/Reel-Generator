// GOT THAT (A4) — the Brack Box wall from the game, now a real two-deck VJ set.
// Clips: Clint's six-dot world exactly as drawn in the game (vj/gotthat-clips.js). Mixer: vj/mixer.js.
import { GotThatClips } from "../vj/gotthat-clips.js";
import { createMixer } from "../vj/mixer.js";
import { GotThat3D } from "../vj/gotthat3d.js";

export default {
  id: "gotthat", n: "A4", title: "GOT THAT", track: "Got That", energy: .6, phrase: 64, aspect: 480 / 216, scale: 1,
  concept: "Clint's six-dot smiley world (smiley, tube dancer, mug head, pillar ghosts, melting cube, resonator, peekers, koi rider) mixed live like a VJ: two decks, an overlay layer, transitions picked by the section of the song, and an FX rack that rides the kick.",
  tech: "Canvas2D clips at 2x on decks A/B/C; GPU mix pass (13 transitions, 7 blend modes, zoom/rotate feedback, mirror fold) into a ping-pong; FX pass (zoom pulse, RGB split, ghost difference, glitch rows, hue drift, strobe, drop flash, grain, scanlines, quiet dim). Director: intro/build/peak/breakdown from hype + drops.",
  post: { exposure: 1, tonemap: 0, gamma: [.4545, .4545, .4545], bloom: .12, halation: 0, vignette: .2, grain: 0, ca: 0, sat: 1 },
  create(E) { const g3 = GotThat3D(E.gx), clips = GotThatClips();
    /* Clint 12/16: kill the 2D koi + 2D tubeman (3D versions stay) */
    clips.scenes = { ...clips.scenes }; delete clips.scenes.koi; delete clips.scenes.tubeman; clips.hot = clips.hot.filter(n => n !== "koi" && n !== "tubeman");
    const set = { ...clips, gpu: g3, hot: [...clips.hot, "mughead3d", "koi3d", "tube3d", "inflate3d"], accents: ["#ff8a2a", "#ff8ac8", "#8a6ad8", "#f3e6cf"], blends: ["multiply", "screen", "overlay", "lighten", "difference"],
      noMirror: ["resonator", "peek", "mughead3d", "koi3d", "tube3d", "inflate3d"], minBeat: { resonator: 72 }, busy: ["cube", "peek", "resonator"], dropFavs: ["inflate3d"] };
    return createMixer(E, set, { res: 2, force: () => window.GT_SCENE }); },
};
