// HEART MACHINE (A5) — two-deck VJ set. Clips: the game's Heart Machine wall (vj/heartmachine-clips.js), the hard set from Clint's
// second ref pass (vj/heartmachine-hard.js) and the live 3D heart, rig and octopus (vj/heartmachine3d.js). Mixer: vj/mixer.js with set.hit.
import { HeartMachineClips } from "../vj/heartmachine-clips.js";
import { HeartMachineHard } from "../vj/heartmachine-hard.js";
import { createMixer } from "../vj/mixer.js";
import { HeartMachine3D } from "../vj/heartmachine3d.js";
import { HeartMachineChrome } from "../vj/heartmachine-chrome.js";
import { HeartMachineHero } from "../vj/heartmachine-hero.js";
import { VideoClips } from "../vj/videoclips.js";
import { HeartMachinePipes } from "../vj/heartmachine-pipes.js";
import { HeartMachineChip } from "../vj/heartmachine-chip.js";
import { HeartMachineWet } from "../vj/heartmachine-wet.js";

// film clips: Cycles renders of the hero models (tools/blender/render_loops.py), beat-locked on the decks
const FILM = { hmFilmDive: { src: "assets/video/hm_dive.mp4", beats: 16, bpm: 140, mode: "shot" }, hmFilmHeart2: { src: "assets/video/hm_heart2.mp4", beats: 8, bpm: 140 }, hmFilmChrome: { src: "assets/video/hm_chrome2.mp4", beats: 8, bpm: 140 },
  hmFilmSpk: { src: "assets/video/hm_spk.mp4", beats: 8, bpm: 140 }, hmFilmSpkDrop: { src: "assets/video/hm_spk_drop.mp4", beats: 4, bpm: 140, mode: "shot", glow: .3 } };   // speaker redo 12/15 replaces billet + billet blast ("looked like a computer case")
const FN = Object.keys(FILM);
const CHROME = [...FN, "hmChrome", "hmInk", "hmChipX", "hmBone", "hmPipes", "hmPipesPrint"];
// retired 12/15 (Clint: low-def next to the film versions): live hero glass box + billet speaker. Film clips hmFilmHeart2 / hmFilmSpk replace them.
const RETIRED = ["hmRig3d", "hmChrome", "hmHeart3d", "hmBox", "hmBillet", "hmArteries", "hmSigilChip"];   /* arteries: replaced by the growing pipe maze */
// cut Dec 2026 (flat, repetitive) or replaced by a chrome version: star, hex plates, triangles, collage, flat chip, flat mycelium, flat rig
const CUT = ["hmHeart", "hmStar", "hmHex", "hmKnot", "hmCollage", "hmChip", "hmMyco", "hmStack"];
const HARD = ["hmLaser", "hmSkull", "hmMandala", "hmMaw", "hmSplat", "hmDoors", "hmVinyl", "hmEngrave"], D3 = ["hmOcto3d"];
export default {
  id: "heartmachine", n: "A5", title: "HEART MACHINE", track: "Heart Machine", energy: .8, phrase: 64, aspect: 480 / 216, scale: 1,
  concept: "Black and bone with one violent accent (blood red, acid yellow, rust), everything printed and beaten up: halftone skulls, woodcut thorns, ink splatter, embossed doors that part on the drop, a laser robot, the caged heart. The bass shakes it, the breaks go black.",
  tech: "Canvas2D clips at 2x on decks A/B/C + live GLB 3D clips; GPU mix pass (16 transitions, blends, feedback, mirror fold); FX pass with hit mode (bass shake, kick punch, bar invert, pre-drop blackout); song-aware director.",
  post: { exposure: 1, tonemap: 0, gamma: [.4545, .4545, .4545], bloom: .25, halation: 0, vignette: .3, grain: 0, ca: 0, sat: 1 },
  create(E) { const old = HeartMachineClips(), hard = HeartMachineHard(), g3 = HeartMachine3D(E.gx), HERO = ["hmBox", "hmChrome", "hmBillet"], gc = HeartMachineChrome(E.gx, HERO), gh = HeartMachineHero(E.gx), gv = VideoClips(E.gx, FILM), gp = HeartMachinePipes(E.gx), gk = HeartMachineChip(E.gx), gw = HeartMachineWet(E.gx);
    CUT.forEach(k => delete old.scenes[k]);
    const gpu = { progs: [...g3.progs],   /* chrome programs are not waited on: their clips join as each one compiles */ ok: n => gw.clips[n] ? gw.ok(n) : gk.clips[n] ? gk.ok(n) : gp.clips[n] ? gp.ok(n) : gv.clips[n] ? gv.ok(n) : gh.clips[n] ? gh.ok(n) : gc.clips[n] ? gc.ok(n) : g3.ok(n), clips: { ...g3.clips, ...gc.clips, ...gh.clips, ...gv.clips, ...gp.clips, ...gk.clips, ...gw.clips } };
    RETIRED.forEach(k => delete gpu.clips[k]);   /* hero models replace the raymarched box, heart and billet */
    const wt = { hmStar: .3, hmCollage: .4, hmSigil: .5, hmHex: .5, hmKnot: .6, hmMyco: .6 };
    const set = { W: old.W, H: old.H, scenes: { ...old.scenes, ...hard.scenes }, first: "hmDoors",
      bind(ctx, v, S) { old.bind(ctx, v, S); hard.bind(ctx, v, S); },
      gpu, hot: ["hmWet", ...hard.hot, ...CHROME, "hmOcto", ...D3], transAdd: ["flow", "flow", "chrome", "burn", "wash", "wash", "rot", "shatter", "echo", "swarm", "swarm"], recentN: 7, noWarm: FN /* films start on their first draw */, ecg: ["hmFilmChrome", "hmFilmHeart2", "hmFilmDive", "hmDoors"]   /* Clint 12/15: the monitor sits behind every heart */, maxPlays: { hmPipesPrint: 1 }, gaps: { intro: [32, 32], build: [32, 16, 32], peak: [16, 32, 16, 32], breakdown: [32, 64] },   /* Clint 12/15: fewer switches, let each clip run */ accents: ["#ffd21e", "#e81c1c", "#ff5a1a", "#ece4d2"], blends: ["screen", "difference", "lighten"],
      weight: k => k === "hmFilmSpkDrop" ? .6 : k === "hmFilmSpk" ? 4 : k === "hmFilmDive" ? 1.2 : k === "hmFilmHeart2" ? 7 : k === "hmPipes" ? 5 : k === "hmChipX" ? 5 : k === "hmPipesPrint" ? 3.5 : k === "hmWet" ? 4 : k === "hmOcto3d" ? 5 : k === "hmLaser" ? 5 : k === "hmSplat" ? 1 : FN.includes(k) ? 5 : CHROME.includes(k) ? 3.5 : HARD.includes(k) ? 2.6 : D3.includes(k) ? 1.6 : wt[k] ?? .8, hit: true,
      noMirror: ["hmWet", "hmEngrave", "hmCollage", "hmStack", "hmVinyl", "hmDoors", "hmSkull", "hmLaser", "hmMaw", "hmSplat", ...D3, ...CHROME], noInv: ["hmWet", ...HARD, ...CHROME], minBeat: {}, busy: [...CHROME, "hmCollage", "hmMyco", "hmMandala", "hmSplat"],
      dropFavs: ["hmFilmDive", "hmFilmDive", "hmFilmSpkDrop", "hmFilmSpkDrop", "hmFilmHeart2", "hmDoors", "hmChipX", "hmInk", "hmWet", "hmSkull", "hmLaser", "hmMaw", "hmBone"], dropStay: ["hmDoors", "hmFilmDive"], follow: { hmFilmDive: { next: "hmPipes", after: 15.5, trans: "fade", dur: .3 }, hmBone: { next: "hmFilmHeart2", after: 26, trans: "zoom", dur: .5 } }, preDrop: ["hmDoors"], clean: CHROME };   // only the doors hold through a drop (they open on it)
    return createMixer(E, set, { res: 2, hd: true, force: () => window.GT_SCENE }); },
};
