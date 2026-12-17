// GOT THAT (A4) — the Brack Box wall from the game, now a real two-deck VJ set.
// Clips: Clint's six-dot world exactly as drawn in the game (vj/gotthat-clips.js). Mixer: vj/mixer.js.
import { GotThatClips } from "../vj/gotthat-clips.js";
import { createMixer } from "../vj/mixer.js";
import { GotThat3D } from "../vj/gotthat3d.js";
import { GotThatR2 } from "../vj/gotthat-r2.js";

export default {
  id: "gotthat", n: "A4", title: "GOT THAT", track: "Got That", energy: .6, phrase: 64, aspect: 480 / 216, scale: 1,
  concept: "Clint's six-dot smiley world (smiley, tube dancer, mug head, pillar ghosts, melting cube, resonator, peekers, koi rider) mixed live like a VJ: two decks, an overlay layer, transitions picked by the section of the song, and an FX rack that rides the kick.",
  tech: "Canvas2D clips at 2x on decks A/B/C; GPU mix pass (13 transitions, 7 blend modes, zoom/rotate feedback, mirror fold) into a ping-pong; FX pass (zoom pulse, RGB split, ghost difference, glitch rows, hue drift, strobe, drop flash, grain, scanlines, quiet dim). Director: intro/build/peak/breakdown from hype + drops.",
  post: { exposure: 1, tonemap: 0, gamma: [.4545, .4545, .4545], bloom: .12, halation: 0, vignette: .2, grain: 0, ca: 0, sat: 1 },
  create(E) { const g3a = GotThat3D(E.gx), r2 = GotThatR2(E.gx), clips = GotThatClips();
    const g3 = { progs: [...g3a.progs, ...r2.progs], loading: Promise.all([g3a.loading, r2.loading]), ok: n => n in r2.clips ? r2.ok(n) : g3a.ok(n), clips: { ...g3a.clips, ...r2.clips } };
    /* Clint 12/16: kill the 2D koi + 2D tubeman (3D versions stay) */
    clips.scenes = { ...clips.scenes }; delete clips.scenes.koi; delete clips.scenes.tubeman; clips.hot = clips.hot.filter(n => n !== "koi" && n !== "tubeman");
    /* Clint 12/16 round 2: the 2D resonator sheet is replaced by the 3D HWR-1 (hwr3d) */
    delete clips.scenes.resonator; delete clips.scenes.mughead; clips.hot = clips.hot.filter(n => n !== "mughead");   /* 2D mug -> mughead3d only (Clint 12/16) */ delete clips.scenes.peek; clips.hot = clips.hot.filter(n => n !== "peek");   /* peek -> peek2 */
    const set = { ...clips, gpu: g3, hot: [...clips.hot, "mughead3d", "koi3d", "tube3d", "inflate3d", "hwr3d", "peek2"], accents: ["#ff8a2a", "#ff8ac8", "#8a6ad8", "#f3e6cf"], blends: ["multiply", "screen", "overlay", "lighten", "difference"],
      noMirror: ["peek2", "campfire", "smileChip", "mughead3d", "koi3d", "tube3d", "inflate3d", "hwr3d"], minBeat: { hwr3d: 48 }, clean: ["hwr3d", "peek2", "campfire", "smileChip"], busy: ["cube", "peek2", "hwr3d", "campfire", "smileChip"], maxPlays: { peek2: 2, campfire: 1, koi3d: 2, mughead3d: 3, smileChip: 2, hwr3d: 2 }   /* Clint 12/16: campfire once, peekers at most twice, koi rider twice */, dropFavs: ["tube3d"], dropAlways: true, dropClean: true, noOverlay: ["mughead3d", "koi3d", "tube3d", "inflate3d", "campfire", "smileChip", "hwr3d"],   /* Clint 12/16: 3D heroes never get layered on top of something else */ noRandom: ["campfire"], afterFirst: ["smileChip"],
      /* Clint 12/16: scripted run-up into every drop, tube dancer always on the drop. d1 13.7s: inflatables; d2 60s: campfire ~12.5s (in at the 0:40 breakdown) then inflatables; d3 136.7s: koi rider ~10s */
      dropOver: dt => dt < 30 ? ["smiley", "overlay", 16, 8] : null,   /* Clint 12/16: smiley sun over the tube dancer (overlay blend), once per play; drops land on the dancer alone, the sun fades over him 8 beats after the 0:14 drop */
      dropAfter: dt => dt > 40 && dt < 100 ? ["smileChip", 16, 24, ["smiley"]] : null,   /* Clint 12/16: the exploded smiley, once, ~10 s right after the 1:00 drop's overlay moment */
      endWith: ["inflate3d", 150.4],   /* Clint 12/16: the inflatables close the track; 150.4 s = 32 beats after the last drop, where the outro starts winding down */
      dropPlan: dt => dt < 30 ? [["inflate3d", 16]] : dt < 100 ? [["campfire", 45, 2.5], ["inflate3d", 16]] : [["koi3d", 24]] };
    return createMixer(E, set, { res: 2, force: () => window.GT_SCENE }); },
};
