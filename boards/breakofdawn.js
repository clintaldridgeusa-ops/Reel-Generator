// BREAK OF DAWN (A3 on the tape) — the whole set is one sunrise, mixed live on two decks (same mixer as Got That).
// Round 0: the game's Brack Box clips ported verbatim (vj/breakofdawn-clips.js): the sunrise scenes keyed to the track
// playhead, and the black-and-white op-art night mode that fades out as dawn comes (BD_WEIGHT shifts the pick pool).
// Track scan: 130 BPM, 4:11, near-silent ambient intro to ~0:45, drops 51.7 / 96.0 / 132.9 / 162.5 / 192.0 s.
import { BreakOfDawnClips } from "../vj/breakofdawn-clips.js";
import { createMixer } from "../vj/mixer.js";
import { BreakOfDawnLive } from "../vj/breakofdawn-live.js";
import { BreakOfDawnCab } from "../vj/breakofdawn-cab.js";
import { VideoClips } from "../vj/videoclips.js";
import { BreakOfDawnCrystal } from "../vj/breakofdawn-crystal.js";
import { BreakOfDawnMelt } from "../vj/breakofdawn-melt.js";
import { BreakOfDawnSmile } from "../vj/breakofdawn-smile.js";
import { BreakOfDawnIcons } from "../vj/breakofdawn-icons.js";
// Cycles film (tools/blender/bod_film.py): the folder dive, 70 beats at 130, its last frame lands on the 2:42 long pull. CPU preview until the 3080 master.
const FILM = { bdFilmDive: { src: "assets/video/bd_dive.mp4", beats: 70, bpm: 130, glow: 0, mode: "shot", keep: 1, endOnDrop: 1 } };

export default {
  id: "breakofdawn", n: "A3", title: "BREAK OF DAWN", track: "Break of Dawn", energy: .55, phrase: 64, aspect: 480 / 216, scale: 1,
  concept: "One sunrise across the whole track: it starts asleep in black-and-white op-art and wakes, scene by scene, into dawn.",
  tech: "Canvas2D game clips at 2x on decks A/B/C, palette and pick weights keyed to the track playhead (S.tt / S.dur); GPU mixer transitions, blends, FX rack; song-aware director.",
  cueHits: true,   // stem-exact kick/snare/hat from cues/break-of-dawn.json (tools/cue) replace live detection
  post: { exposure: 1, tonemap: 0, gamma: [.4545, .4545, .4545], bloom: .14, halation: 0, vignette: .22, grain: 0, ca: 0, sat: 1 },
  create(E) { const clips = BreakOfDawnClips(), l1 = BreakOfDawnLive(E.gx), ic = BreakOfDawnIcons(E.gx), cab = BreakOfDawnCab(E.gx, clips, ic), gv = VideoClips(E.gx, FILM), sm = BreakOfDawnSmile(E.gx), mt = BreakOfDawnMelt(E.gx), cr = BreakOfDawnCrystal(E.gx), src = [gv, ic, cab, sm, mt, cr, l1], own = n => src.find(s => s.clips[n]) || l1;
    const lv = { progs: src.flatMap(s => s.progs), loading: cab.loading, ok: n => own(n).ok(n), clips: Object.assign({}, ...src.map(s => s.clips)) }, LV = Object.keys(lv.clips);
    const dive = () => gv.ok("bdFilmDive") ? "bdFilmDive" : "bdCabDive";   // the film when it has loaded, else the live stand-in
    /* round 1 (Clint 12/18): the square grid rebuilt sharp as bdGrid; the game nmGrid (eyes + zebra) leaves the pool */
    /* 12/18 Clint: old dawn scenes out of rotation (retro wire landscape, blinds, orbit limb); the 2D cabinet deleted outright; bdHorizon sunrise kept */
    const CUT = ["bdRush", "bdBlinds", "bdLimb"];
    const W = { bdGrid: 3.5, bdSmile: 3, nmSmile: 0, nmHands: 0, nmCursor: 0, bdRush: 0, bdBlinds: 0, bdLimb: 0 }, BW = clips.weight;
    /* scenes 3+4 (Clint 12/18 "HD low-def"): bdHands / bdCursor replace the game nmHands / nmCursor and inherit their night weights */
    const REB = { bdHands: "nmHands", bdCursor: "nmCursor", bdSpiral: "nmHands", bdSmile: "nmSpiral", bdMelt: "nmSmile" };   /* bdMelt: the zebra smiley HD rebuild, replaces nmSmile (12/18) */   /* bdSmile: the hook-spiral smiley as a tunnel (12/18 trial; nmSpiral kept to compare) */   /* bdSpiral: his icon spiralling out, stacked (12/18) */
    /* round 2 (Clint 12/18): the cabinet is a 3D scene that plays ONLY twice, both scripted: the takeover into pull #1 (0:52), the folder dive into the 2:42 long pull */
    const near = (a, b) => Math.abs(a - b) <= 1;
    const set = { ...clips, gpu: lv, hot: [...clips.hot.filter(k => !/^nm(Hands|Cursor|Smile)$/.test(k) && !CUT.includes(k)), ...LV], first: "bdHands", weight: k => k === "nmGrid" ? 0 : REB[k] ? BW(REB[k]) : W[k] ?? BW(k), accents: ["#ff8a50", "#ffd870", "#a8447a", "#f3e6cf"], blends: ["screen", "lighten"],
      noMirror: ["bdClock", "bdRush", ...LV], busy: ["nmCursor", "nmGrid"], clean: LV, crisp: LV, noOverlay: LV, noFb: LV,
      transAdd: ["grid", "grid", "grid"], transMin: { grid: 2.4 },
      noRandom: ["bdCab", "bdCabDive", "bdFilmDive", "bdCrystal"], maxPlays: { bdCab: 1, bdCabDive: 1, bdFilmDive: 1, bdCrystal: 1 }, noWarm: ["bdFilmDive"],
      dropPlan: dT => near(dT, 52) ? [["bdCab", 43, 1.5]] : near(dT, 132.9) ? [["bdCrystal", 64, .4]] :   /* the four breakdowns = crystal dives (12/18) */ near(dT, 162.5) ? [[dive(), 70, 1.5]] : null,
      dropTransFrom: { bdCab: ["fade", .3, "bdHands"], bdCabDive: ["doors", 1.4, "bdGrid"], bdFilmDive: ["doors", 1.4, "bdGrid"], bdCrystal: ["fade", .25, "bdSmile"] } };
    return createMixer(E, set, { res: 2, hd: true, force: () => window.BD_SCENE }); },
};
