# REEL — generative VJ engine · working rules

Read this before touching anything. It is the source of truth for architecture, shader conventions, the quality bar and performance. Update it when a decision changes.

## What this is
- A dependency-free **WebGL2** engine for audio-reactive visual boards, plus the boards themselves.
- It runs in any modern desktop browser from a static server, with no build step (ES modules).
- It is also embeddable in a single offline HTML file (the "Nothing Really Mattress" game uses board 10).
- Private project. Owner: Clint. He is the decision gate on art direction.

## Hard rules
1. **No third-party code is copied in.** Learn from references and write our own.
   - License audit (Dec 2026):

     | Repo | License | Use |
     |---|---|---|
     | hydra-synth | AGPL-3 | Ideas only. Never copy code. |
     | lygia | Prosperity, non-commercial | Allowed for private use. Prefer our own chunks anyway. |
     | three.js | MIT | Permissive |
     | pmndrs/postprocessing | zlib | Permissive |
     | WebGL-Fluid-Simulation | MIT | Permissive. Studied for `sim/fluid.js`; ours is a rewrite. |
     | fosfora | MIT or Apache-2.0 | Permissive |
     | drift-visuals | MIT | Permissive |
     | noisefactorllc/visualize | MIT | Permissive |

   - If code from a permissive repo is ever ported, credit it in the file header and keep its license notice.
2. **Original art only.** No copied characters, logos or likenesses. Android Jones and DRO1D are a *quality bar*, not a style to imitate.
3. **No dependencies at runtime.** No npm and no CDN.
4. Every board has **one artistic concept**, written as one sentence of intent before any code.

## Layout
```
core/gl.js         GX runtime: Program (parallel compile, reflected uniforms), Target (RGBA16F/32F), PingPong, pass(), draw()
core/engine.js     Engine: board registry, per-board frame counter + preroll, dynamic resolution, transitions, post, type layer, auto-VJ director, loop mode
core/audio.js      Analyzer (AnalyserNode → bands, flux-kick, PLL beat clock, hype, drop), scanTrack (whole-file tempo/arc/drops), MockAudio (deterministic tempo + energy arc), FeedAudio
core/mod.js        damp/Smooth/Spring/Spring3, ease family, noise1/fbm1, loop-safe lfo, beatEnv, route()
core/camera.js     Camera (springs + handheld fbm + beat push + kick shake) and Shots (orbit, dolly, crane, fly)
glsl/chunks.js     chunk library + build(body, chunks, {vert})
sim/particles.js   GPU particles (pos/vel float textures; board injects force/spawn/shade GLSL)
sim/rd.js          Gray-Scott reaction-diffusion (board injects fk(uv) and seedB(uv))
sim/fluid.js       stable fluids (advect, vorticity, Jacobi pressure, splat; board injects fieldForce(uv))
sim/feedback.js    recursive framebuffer feedback (board writes one shader body that samples tPrev)
post/post.js       DOF (golden-angle gather, CoC from alpha depth) → bloom (dual-filter pyramid) → grade → sRGB, + type layer
post/transitions.js burn, zoom, glitch, whip, luma, flash, melt, iris
vj/mixer.js        two-deck VJ mixer for Canvas2D + GPU clip sets: GPU transitions (19; set.transAdd / set.transOnly / set.recentN); opt.hd = GPU decks + mix buffer at output size (cap opt.hdMax 1920 wide) with 2-sample AA that drops to 1 when frames run long; set.clean clips skip scanlines/split/glitch/hue/duotone/overlays, overlay blends (7), feedback, FX rack, intro/build/peak/breakdown director; per-board pacing opt-ins: set.durs (per-section transition seconds), set.firstAt, set.dropTrans, set.dropHold, set.noSqueeze, follow.hold, set.cue (once-per-track feature clip cut in on a beat) + set.hold, set.maxPlays, set.noRandom, set.dropAlways (every drop lands on a dropFav), set.dropPlan(dropTime) -> [[clip, beatsBefore, fade]] scripted run-up into each drop (uses S.tt = track playhead), set.dropOver(dropTime) -> [clip, blend, beats] signature overlay locked on a drop (steady .72), set.endWith [clip, trackSec] closes the track, set.dropAfter(dropTime) -> [clip, beatsAfter, hold, avoidNext] feature clip after a drop, set.dropClean (no random overlay on the hit), set.afterFirst (clips random-picked only after their scripted play), set.noOverlay (never used as the overlay layer), set.transInto {clip: kind} (a clip always opens with that transition), set.until {clip: {done(), max}} (clip holds until it reports done, e.g. the flourish canvas is full), dropOver d[3] = delay beats, debug window.VJ_OVER=[clip, blend]; an empty pick pool falls back to any ready clip; first frame primes decks B/C, deck targets and every transition kind
vj/exit-live.js    eXit exSplash: his chrome splat star (3D tumble, kick punch, flung teardrops, drop explode)
vj/exit-live2.js   eXit exDrops (droplets assemble into his logos; LOCKED), exSpiral (rings off his chrome figure: pillow-height normals, kick shockwaves, bass wobble, snare band flip), exFlourish (hero: paints stroke after stroke onto a persistent canvas, never stops, no outlines, layers until full then hands off via set.until; set.crisp), exStickers (collage; LOVED, keep)
vj/exit-live3.js   eXit exBlob (riso pink metaballs), exTunnel (3D acid-yellow ring tunnel), exBismuth (hopper crystals, a rim per kick, drop melts)
vj/exit-dancer.js  eXit exDancer: raymarched chrome dancer, FK poses on springs per beat, LED floor, laser trails, snare tear
vj/exit-wet.js     eXit exSpinWet: the spin film through a wet lens (live drops); window.EX_WET=0 off, EX_WET_SRC debug source
tools/blender/exit.py eXit Cycles film ex_spin: free-standing chrome wordmark spins, word swaps edge-on, liar reflection (twin visible to glossy rays only), kick drip + ripples, 70s sun, morphing checker ribbon, light-linked boards
vj/*-clips.js      clip sets ported verbatim from the game's Brack Box wall
vj/heartmachine-hard.js Heart Machine hard set: laser robot, halftone skull, woodcut mandala, toothed maw, ink splatter, embossed doors, white-label vinyl
vj/heartmachine-chrome.js Heart Machine chrome set: raymarched studio clips (glass-box heart, chrome/circuit heart, sigil chip, bone mycelium, billet horn cabinet, chromoly arteries) + fluid ink; clips tonemap themselves (display-referred out)
vj/heartmachine-hero.js Heart Machine hero models (tools/blender/hero.py → hbox/hbil/hchr): raster PBR-ish shading by material name (h_alu, h_chrome, h_acryl, h_heart…), mirrored floor reflection, 2-render AA; replaces raymarched hmBox/hmChrome/hmBillet
vj/heartmachine3d.js live 3D caged heart, horn rig, octopus (cream ink on black paper, one accent)
vj/convex-clips.js the game's Convex clips (source of record; A3 now plays only torus, and cxGyroid draws the game gyroid() at output size)
vj/convex-live.js  Convex live GPU clips: cxFerro (fluid sim as ferrofluid, ray-marched hex spike height field), cxJelly (checker sphere in checker tunnel, spring-driven 3-lobe jelly outline, box-filtered checkers), cxGyroid (game gyroid() via Canvas2D at output res), cxPlate (self-drawing assembly sheet, Canvas2D at output res, grid-snapped panels incl. FIG. C ray trace, focal length = bass; cyanotype/parchment; debug window.CX_LOOK)
vj/convex-plane.js cxPlane: infinite liquid-chrome wave plane, interfering cymatic sources, spring camera orbits 360° and dips under (Snell's window); debug CX_PV / CX_PDIP
vj/convex-subs.js  cxSubs: two subwoofers back to back (raymarched), analytic dipole field-line ribbons in thin-film colour flowing cone to cone; CX_SUBS_BONE
vj/convex-funnel.js cxFunnelMove (checker funnel rises to a hall / sinks to a well per 16 beats) + cxFunnelDive (16-beat dive into the hole, ends near black: a transition)
vj/convex-torus.js cxTorusZoom: endless self-similar zoom through nested thin-film glass torus flowers, spin/precession/nutation, counter-rotating feedback trails; CX_TV / CX_TRK / CX_Z
tools/blender/convex.py the 8-layer Convex Assembly hero + 6 Cycles shots (cx_loop, cx_drop, cx_dive, cx_ferro, cx_torus, cx_funnel) → assets/video/cx_*.mp4
vj/gotthat3d.js    live 3D clips (mug head, koi rider v2 (koi2.glb: rider turned to camera, valley backdrop BGK, drop barrel roll + cloud bank), tube dancer + ghosts): ink-outlined cel shading, posed by the music
vj/gotthat-r2.js   Got That round 2: hwr3d (HWR-1 3D cutaway on a drafting sheet, standing-wave strands, explode + projected callouts on the drop), peek2 (clean-ink peekers, Canvas2D at output res, mouth-dive drop), campfire (3D fire-lit crew from camp.glb: DJ smiley + sampler, 3-eyed toad, curled cat, ghost, eye mushroom, jelly; fire point light, embers, glow), smileChip (the six-dot smiley laid flat in his sky, Canvas2D perspective: eyes jump on their own springs with chromatic tracers, smile hops on snares, eyes orbit like dial hands every 4th bar / on bass notes, Y ring + sun rays)
tools/blender/gotthat2.py koi2 + hwr models (imports characters.py helpers)
core/mesh.js       own GLB reader, mat4 helpers, drawTree (pose nodes by name; wave/curl deform roots; opt.outlineOf per-material ink width)
tools/blender/     headless Blender (pip bpy) scripts that build the characters → assets/3d/*.glb
boards/*.js        one file per board; boards/index.js lists them
tools/shoot.py     headless SwiftShader render rig → contact sheet
tools/cue/         make_cues.py + run_all.py: Demucs stems → cues/<slug>.json (beats, kicks/snares/hats, stem envelopes, advisory drops); runs on Clint's PC (Desktop\G\reel-tools\cue). Player loads cues by track length; boards opt in with def.cueHits (hits gated by drum-stem strength)
tools/ss_export.cjs supersampled offline export of a board or one clip (--clip, --raw, --ss=2, --gpu on the 3080) → mp4 for a video deck
tools/blender/render_loops.py speed flags: --fast (32 spp + OptiX/OIDN, 6/6/4 bounces, persistent data), --eevee (non-glass shots), --hdri=FILE (lights + reflections, camera still sees the studio)
index.html         player: board picker, auto-VJ, track/mic input, fullscreen, seamless-loop recorder
```

## Board contract
```js
export default {
  id, n, title, concept, tech,          // concept = the artistic intent, one or two sentences
  energy: 0..1,                          // director picks boards whose energy matches the music's hype
  phrase: beats,                         // how long the director lets it run before moving on
  manual: false,                         // true = never auto-picked
  post: { ...grade },                    // the board's palette lives here as much as in the shader
  create(E) { return {
    progs: [...],                        // every Program it owns (engine waits until all compile)
    resize(w, h),                        // optional
    preroll(ctx),                        // optional, once, before the first frame (sims start developed)
    frame(ctx, out) → Target,            // render linear HDR into out (alpha = view depth for DOF, 0 = none)
    post(ctx) → partial grade,           // optional per-frame grade overrides (focus pulls etc.)
    overlay(ctx2d, ctx)                  // optional typography on the type layer (sRGB, composited last)
  }; }
}
```
`ctx = { t, dt, S (AudioState), c (common uniforms), w, h, beatsIn, loop }`. Always spread `ctx.c` into every pass.

## Shader conventions
- GLSL ES 3.00. The header supplies `vUv`, `out vec4 o`, `UV()`, `PI/TAU`, `sat`, `rot`.
- Common uniforms are always set:
  - `uRes`, `uTime`, `uFrame` (per board)
  - `uAud` = (sub, bass, mid, high)
  - `uBeat` = (count, phase, pulse, hype)
  - `uDrop` (seconds since the drop)
  - `uLoop` = (phase, length)
- **Linear HDR in, sRGB out.** Boards output linear light (values above 1 are fine and feed the bloom). Post does tonemap → grade → gamma.
  - Exception: board 10 outputs display-referred colour and sets `gamma: [.4545 ×3], tonemap: 0` to cancel the conversion.
- The alpha channel is view depth in scene units, used for DOF. Write 0 when the board has no depth.
- Raymarch boards define `vec2 map(vec3 p)` (x = distance, y = material id) and use the `rm` chunk (`march`, `calcN`, `softShadow`, `calcAO`, `thick`).
- Camera uniforms come from `core/camera.js`: `uCamPos`, `uCamTa`, `uCamLens` (focal, roll). Use `camRay(uv)` from the `cam` chunk.
- Material ids are floats compared with `==` only for small integers. Encode variants in the fraction (e.g. `4.+v`).
- Name uniforms `uX`, textures `tX`. Keep magic numbers in uniforms when a board's look depends on them.
- Loops: anything that must loop seamlessly samples time through `uLoop` (`loopCircle`, `loopNoise`). Stateful sims cannot loop exactly. For them, record past the loop point and crossfade in the edit.

## Visual quality standards (the bar)
- **Composition first.** A frame paused at any moment should read as a deliberate image: a focal point, depth layers (fore/mid/back), negative space.
- **Controlled palette.** Three or four hues per board, defined in `post` and in the shader. No rainbow unless it is the concept (dispersion in 09).
- **Organic motion.** Use springs, damping and noise-driven drift, never linear tweens. The audio *modulates* motion; it never teleports it. Hard cuts only on drops.
- **Depth.** Fog / aerial perspective, DOF, atmospheric scattering, and parallax between layers.
- **Light.** Every board has a named key light. Rim and translucency are cheap and sell form.
- **Audio mapping is musical.**
  - kick → pulse/contract
  - bass → scale/heat
  - highs → sparkle/rim
  - hype → camera speed, density, chaos
  - drop → the one big event
  - Quiet sections must look quiet.
- **Avoid:** generic tunnels, kaleidoscope mirrors, rainbow palettes, particle fountains, spectrum bars, and anything that looks like a default visualizer.
- **Review:** before a board ships, look at a contact sheet at three times (intro, build, drop) and ask whether each frame would hold up as a still.

## Performance requirements
- Target 60 fps at 1080p on a mid-range discrete GPU, and 30+ fps on integrated graphics via dynamic resolution.
- The engine scales scene buffers between `minScale` (.4) and 1.0 to hold ~16.7 ms. Post always runs at canvas resolution.
- Budgets:
  - Raymarch boards: ≤ 160 primary steps, ≤ 40 shadow steps, ≤ 60 volume steps.
  - Particles: 65k default; 262k (side 512) only on boards that need it.
  - Sims: fixed internal resolution (fluid 96–160 px tall for velocity, dye up to 1024; RD 512²).
- All programs are compiled up front with KHR_parallel_shader_compile. A board starts only when `E.ready(id)` is true.
- Headless renders use SwiftShader (CPU), so they verify correctness and composition only, **not** speed. Speed is checked on real hardware.

## Toolkit doc (hard rule, Clint 12/16)
- The living doc "REEL Toolkit: tools and tricks of the trade" (https://claude.ai/artifact/FdEzUMk47dF2xw8WEnKG4Q) gets every new tool, lesson and glossary term the same day, every review round. Not optional.

## Testing
- `python3 -m http.server 8777` in the repo root, then `python3 tools/shoot.py out.png board1,board2 t1,t2 [w h warm]`.
- `?board=id`, `?auto`, `?bpm=`, `?scale=`, `?w=&h=`, `?test` (no rAF rendering; drive it with `seek(id, t, warm)`).

## Boards
Ten track boards, one per song on the tapes (A sides then B sides), built from Clint's own references. Then the lab demos (manual only).

| # | Board | Track | Concept | Status |
|---|---|---|---|---|
| A1 | exit | eXit | Clint's own Vague Unit / Sortof Yes world (his brand, cleared): droplet logos, splat star, collage, hero flourish, rings, riso blob, yellow tunnel, bismuth, LED dancer, chrome spin film (+ wet lens); game wall clips cut; quartz + stencil wipes; 140 BPM, drops 27.9/85.7/137.1/195.4 | Round 4 built 12/17; in review |
| A2 | sludge | Sludge | Moving copperplate engraving: hooded procession, gothic nave, black sun, gold only | Ready for review |
| A3 | convex | Convex | An optics lab that should not exist, paced for fluid movement (~8-10 scenes, ~10-12 cuts, long liquid transitions, iris favourite, hard cuts only on the 3 drops): Cycles films of the 8-layer Convex Assembly (loop, glide, orbit as the spine; drop blow-apart, axis dive on the drops; glass torus flower, checker funnel) + live ferrofluid, jelly checker, gyroid, self-drawing assembly sheet with ray-trace panel + the game torus; helper slots for wave plane, subwoofers, funnel move/dive, torus zoom; black/chrome/orange/violet | 95%, parked for final polish (12/16) |
| A4 | gotthat | Got That | The game's six-dot clips (spruced) + live 3D mug head, koi rider, tube dancer, inflatable tube men; two decks + overlay, 16 transitions, FX rack, song-aware pacing ; scripted drop run-ups (inflatables / campfire / koi), dancer alone on every drop, exploded smileChip after 1:00, inflatables close | 100% (Clint 12/16); 3080: 59.9 fps, p99 16.9 ms, first-use hitches fixed |
| A5 | heartmachine | Heart Machine | Black and bone, one violent accent (red/yellow/rust): hard set (laser robot, halftone skull, mandala, maw, splatter, doors that part on the drop, vinyl) + game clips + live 3D; mixer hit mode (bass shake, kick punch, bar invert, black breaks, pre-drop blackout); chrome set (7 raymarch/fluid clips, weight 3.5) + engraved speaker print; flow/chrome/burn transitions; star/hex/knot/collage/chip/myco/stack cut | Ready for review |
| B1 | breakofdawn | Break of Dawn | Zebra op-art mountains, night to sunrise over the track, cursor-hand ring | Ready for review |
| B2 | pacmanflip | Pac Man Flip | Neon maze, cassette chomper, four Sherm chasers, flip on the drop (own cast only) | Ready for review |
| B3 | catfilm | How To Teach Your Cat… | Seven-chapter safety film (also used in the NRM game) | Ready for review |
| B4 | exenterate | Exenterate | CT scan of a boombox; parts slide out on the drop | Ready for review |
| B5 | viscous | Viscous | Honey, oil and cream under glass; drips; crown + comb on the drop | Ready for review |

Lab demos (n = LAB, manual): heartmachinerm (v0.2 raymarch), convexrm (v0.2 raymarch optical bench), gotthatsketch (ink sketchbook, Clint preferred the original), marbled, murmuration, tectonic, orchard, chromatophore, cathedral, reliquary. Abyssal and Lichen were cut (Dec 2026).

IP line for Pac Man Flip: genre mechanics only. No Pac-Man character, ghosts, maze layout or logo.
