// BREAK OF DAWN (A3 on the tape) — the whole set is one sunrise, mixed live on two decks (same mixer as Got That).
// Round 0: the game's Brack Box clips ported verbatim (vj/breakofdawn-clips.js): the sunrise scenes keyed to the track
// playhead, and the black-and-white op-art night mode that fades out as dawn comes (BD_WEIGHT shifts the pick pool).
// Track scan: 130 BPM, 4:11, near-silent ambient intro to ~0:45, drops 51.7 / 96.0 / 132.9 / 162.5 / 192.0 s.
import { BreakOfDawnClips } from "../vj/breakofdawn-clips.js";
import { createMixer } from "../vj/mixer.js";
import { BreakOfDawnLive } from "../vj/breakofdawn-live.js";

export default {
  id: "breakofdawn", n: "A3", title: "BREAK OF DAWN", track: "Break of Dawn", energy: .55, phrase: 64, aspect: 480 / 216, scale: 1,
  concept: "One sunrise across the whole track: it starts asleep in black-and-white op-art and wakes, scene by scene, into dawn.",
  tech: "Canvas2D game clips at 2x on decks A/B/C, palette and pick weights keyed to the track playhead (S.tt / S.dur); GPU mixer transitions, blends, FX rack; song-aware director.",
  post: { exposure: 1, tonemap: 0, gamma: [.4545, .4545, .4545], bloom: .14, halation: 0, vignette: .22, grain: 0, ca: 0, sat: 1 },
  create(E) { const clips = BreakOfDawnClips(), lv = BreakOfDawnLive(E.gx), LV = Object.keys(lv.clips);
    /* round 1 (Clint 12/18): the square grid rebuilt sharp as bdGrid; the game nmGrid (eyes + zebra) leaves the pool */
    const W = { bdGrid: 3.5 }, BW = clips.weight;
    const set = { ...clips, gpu: lv, hot: [...clips.hot, ...LV], weight: k => k === "nmGrid" ? 0 : W[k] ?? BW(k), accents: ["#ff8a50", "#ffd870", "#a8447a", "#f3e6cf"], blends: ["screen", "lighten"],
      noMirror: ["bdClock", "nmCabinet", "nmBust", "bdRush", ...LV], busy: ["bdRush", "nmCursor", "nmGrid"], clean: LV, crisp: LV, noOverlay: LV, noFb: LV,
      transAdd: ["grid", "grid", "grid"], transMin: { grid: 2.4 } };
    return createMixer(E, set, { res: 2, hd: true, force: () => window.BD_SCENE }); },
};
