# Film-quality Heart Machine clips (Dec 2026): the hero models from hero.py rendered in Cycles with real materials (refractive
# acrylic, mirror chrome, brushed/anodised aluminium, emissive heart tissue with bump-sculpted veins, woven hose) in a black studio
# with softbox area lights and a glossy floor. Every loop is exactly `beats` beats at BPM, so it can be locked to the song.
# Run:  blender -b -P tools/blender/render_loops.py -- --gpu [shot ...]   (or: python with the bpy wheel)
#       python tools/blender/render_loops.py [--preview] [shot ...]   -> renders/<shot>/####.png, then tools/encode_loops.sh -> assets/video/<shot>.mp4
# On Clint's 3080: --gpu (OptiX/CUDA). Preview here: CPU, 480x216, 12 samples.
import bpy, math, os, sys
from mathutils import Vector
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import hero
from hero import tor
hero.export = lambda name: None   # build the models, don't export GLBs
ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), "..", ".."))
BPM, FPS = 140.0, 30
ARGV = sys.argv[sys.argv.index("--") + 1:] if "--" in sys.argv else sys.argv[1:]   # works under `blender -b -P render_loops.py -- ...` too
args = [a for a in ARGV if not a.startswith("--")]; PREVIEW = "--preview" in ARGV; GPU = "--gpu" in ARGV
RES = (480, 216) if PREVIEW else (1920, 864); SAMPLES = 12 if PREVIEW else 160
SAMPLES = next((int(x.split("=")[1]) for x in ARGV if x.startswith("--spp=")), SAMPLES)   # --spp=N overrides (sharper previews)
for a in ARGV:
    if a.startswith("--res="): RES = tuple(int(x) for x in a[6:].split("x"))
    if a.startswith("--spp="): SAMPLES = int(a[6:])
RED = (1.0, 0.035, 0.015, 1)
# Speed modes (12/18, applied in render() so every film script gets them):
#   --fast        ~4-6x faster Cycles: 32 spp (unless --spp) + OptiX/OIDN denoise, adaptive sampling, 6/6/4 bounces, persistent data
#   --eevee       EEVEE instead of Cycles (non-glass shots; EEVEE fakes refraction). Needs a GPU: runs on the 3080, not headless here
#   --hdri=FILE   a 360 studio HDRI lights + reflects the scene; the camera still sees the black studio (--hdri-show to see it)
#   --hdri-str=X  HDRI strength (default 1)
FAST = "--fast" in ARGV; EEVEE = "--eevee" in ARGV
HDRI = next((a.split("=", 1)[1] for a in ARGV if a.startswith("--hdri=")), None)
HDRI_STR = float(next((a.split("=", 1)[1] for a in ARGV if a.startswith("--hdri-str=")), .15))   # 1.0 floods dawn shots with flat fill (3080 test 12/19)
SPP_SET = any(a.startswith("--spp=") for a in ARGV)

# ---------- materials ----------
def nodes(m): m.use_nodes = True; return m.node_tree.nodes, m.node_tree.links
def bsdf(m): return m.node_tree.nodes.get("Principled BSDF")
def setp(b, **kw):
    alias = {"Base": "Base Color", "Metal": "Metallic", "Rough": "Roughness", "Trans": "Transmission Weight", "Emis": "Emission Color", "EmisS": "Emission Strength",
             "Aniso": "Anisotropic", "Coat": "Coat Weight", "SSS": "Subsurface Weight", "SSSr": "Subsurface Radius"}
    for k, v in kw.items():
        s = b.inputs.get(alias.get(k, k))
        if s is not None: s.default_value = v
def bump(m, kind, scale, strength, dist=.02):
    N, L = nodes(m); b = bsdf(m); tc = N.new("ShaderNodeTexCoord"); tx = N.new(kind); bu = N.new("ShaderNodeBump")
    L.new(tc.outputs["Object"], tx.inputs["Vector"]); tx.inputs["Scale"].default_value = scale
    L.new(tx.outputs[0] if kind != "ShaderNodeTexVoronoi" else tx.outputs["Distance"], bu.inputs["Height"]); bu.inputs["Strength"].default_value = strength; bu.inputs["Distance"].default_value = dist
    L.new(bu.outputs["Normal"], b.inputs["Normal"]); return tx
def materials():
    M = bpy.data.materials
    for m in M:
        b = bsdf(m) if m.use_nodes else None
        if not b: continue
        n = m.name
        if n == "h_alu": setp(b, Base=(.92, .93, .95, 1), Metal=1, Rough=.3, Aniso=.5); bump(m, "ShaderNodeTexWave", 400, .05, .002)
        elif n == "h_chrome": setp(b, Base=(.96, .96, .97, 1), Metal=1, Rough=.03)
        elif n == "h_anod": setp(b, Base=(.03, .03, .035, 1), Metal=1, Rough=.32)
        elif n == "h_red": setp(b, Base=(.55, .02, .02, 1), Metal=1, Rough=.28)
        elif n == "h_acryl": setp(b, Base=(1, 1, 1, 1), Metal=0, Rough=.0, Trans=1, IOR=1.49)
        elif n == "h_heart":   # dark tissue, red subsurface, sculpted by bump, veins glow (strength animated per beat)
            setp(b, Base=(.35, .02, .02, 1), Rough=.35, SSS=.4, SSSr=(1, .2, .1), Coat=.6, Emis=RED, EmisS=2.0)
            N, L = nodes(m); tc = N.new("ShaderNodeTexCoord"); vo = N.new("ShaderNodeTexVoronoi"); vo.feature = "DISTANCE_TO_EDGE"; vo.inputs["Scale"].default_value = 4.5
            wn = N.new("ShaderNodeTexNoise"); wn.inputs["Scale"].default_value = 2.5; wn.inputs["Detail"].default_value = 6
            wm = N.new("ShaderNodeVectorMath"); wm.operation = "MULTIPLY_ADD"; wm.inputs[1].default_value = (.35, .35, .35)
            L.new(wn.outputs["Color"], wm.inputs[0]); L.new(tc.outputs["Object"], wm.inputs[2]); L.new(tc.outputs["Object"], wn.inputs["Vector"])
            L.new(wm.outputs["Vector"], vo.inputs["Vector"])   # warped cells read as branching veins
            ramp = N.new("ShaderNodeValToRGB"); ramp.color_ramp.elements[0].position = .0; ramp.color_ramp.elements[1].position = .035
            ramp.color_ramp.elements[0].color = (1, 1, 1, 1); ramp.color_ramp.elements[1].color = (0, 0, 0, 1); L.new(vo.outputs["Distance"], ramp.inputs["Fac"])
            mix = N.new("ShaderNodeMix"); mix.data_type = "RGBA"; mix.inputs["A"].default_value = (.025, 0, 0, 1); mix.inputs["B"].default_value = RED
            L.new(ramp.outputs["Color"], mix.inputs["Factor"]); L.new(mix.outputs["Result"], b.inputs["Emission Color"])
            bu = N.new("ShaderNodeBump"); bu.inputs["Strength"].default_value = .5; bu.inputs["Distance"].default_value = .01; L.new(ramp.outputs["Color"], bu.inputs["Height"])
            ns = N.new("ShaderNodeTexNoise"); ns.inputs["Scale"].default_value = 30; L.new(tc.outputs["Object"], ns.inputs["Vector"])
            bu2 = N.new("ShaderNodeBump"); bu2.inputs["Strength"].default_value = .2; L.new(ns.outputs["Fac"], bu2.inputs["Height"]); L.new(bu2.outputs["Normal"], bu.inputs["Normal"])
            L.new(bu.outputs["Normal"], b.inputs["Normal"])
        elif n == "h_heart2":   # wet muscle: deep red, subsurface, clear coat; fibres and fine bumps; veins glowing under the surface
            setp(b, Base=(.2, .008, .01, 1), Rough=.3, SSS=.7, SSSr=(1, .15, .08), Coat=1, **{"Coat Roughness": .04}, Emis=RED, EmisS=1.0)
            N, L = nodes(m); tc = N.new("ShaderNodeTexCoord"); vo = N.new("ShaderNodeTexVoronoi"); vo.feature = "DISTANCE_TO_EDGE"; vo.inputs["Scale"].default_value = 5.5
            wn = N.new("ShaderNodeTexNoise"); wn.inputs["Scale"].default_value = 3; wn.inputs["Detail"].default_value = 8
            wm = N.new("ShaderNodeVectorMath"); wm.operation = "MULTIPLY_ADD"; wm.inputs[1].default_value = (.5, .5, .5)
            L.new(tc.outputs["Object"], wn.inputs["Vector"]); L.new(wn.outputs["Color"], wm.inputs[0]); L.new(tc.outputs["Object"], wm.inputs[2]); L.new(wm.outputs["Vector"], vo.inputs["Vector"])
            ramp = N.new("ShaderNodeValToRGB"); ramp.color_ramp.elements[0].position = 0; ramp.color_ramp.elements[1].position = .014
            ramp.color_ramp.elements[0].color = (1, 1, 1, 1); ramp.color_ramp.elements[1].color = (0, 0, 0, 1); L.new(vo.outputs["Distance"], ramp.inputs["Fac"])
            mk = N.new("ShaderNodeTexNoise"); mk.inputs["Scale"].default_value = 2.2; L.new(tc.outputs["Object"], mk.inputs["Vector"])
            mr = N.new("ShaderNodeMapRange"); mr.inputs["From Min"].default_value = .48; mr.inputs["From Max"].default_value = .6; L.new(mk.outputs["Fac"], mr.inputs["Value"])
            vm = N.new("ShaderNodeMath"); vm.operation = "MULTIPLY"; L.new(ramp.outputs["Color"], vm.inputs[0]); L.new(mr.outputs["Result"], vm.inputs[1])   # only some cell edges: branching runs, not a crackle
            mix = N.new("ShaderNodeMix"); mix.data_type = "RGBA"; mix.inputs["A"].default_value = (.01, 0, 0, 1); mix.inputs["B"].default_value = RED
            L.new(vm.outputs[0], mix.inputs["Factor"]); L.new(mix.outputs["Result"], b.inputs["Emission Color"])
            fib = N.new("ShaderNodeTexWave"); fib.wave_type = "BANDS"; fib.bands_direction = "Z"; fib.inputs["Scale"].default_value = 18; fib.inputs["Distortion"].default_value = 6
            L.new(tc.outputs["Object"], fib.inputs["Vector"]); ns = N.new("ShaderNodeTexNoise"); ns.inputs["Scale"].default_value = 60; L.new(tc.outputs["Object"], ns.inputs["Vector"])
            add = N.new("ShaderNodeMath"); add.operation = "MULTIPLY_ADD"; add.inputs[1].default_value = .35; L.new(fib.outputs["Fac"], add.inputs[0]); L.new(ns.outputs["Fac"], add.inputs[2])
            bu = N.new("ShaderNodeBump"); bu.inputs["Strength"].default_value = .35; bu.inputs["Distance"].default_value = .006; L.new(add.outputs[0], bu.inputs["Height"])
            bu2 = N.new("ShaderNodeBump"); bu2.inputs["Strength"].default_value = .6; bu2.inputs["Distance"].default_value = .01; L.new(ramp.outputs["Color"], bu2.inputs["Height"]); L.new(bu.outputs["Normal"], bu2.inputs["Normal"])
            L.new(bu2.outputs["Normal"], b.inputs["Normal"])
        elif n == "h_vessel": setp(b, Base=(.3, .015, .015, 1), Rough=.25, SSS=.5, SSSr=(1, .2, .1), Coat=1, **{"Coat Roughness": .03}, Emis=RED, EmisS=3)
        elif n == "h_redline": setp(b, Base=(1, .05, .03, 1), Rough=.05, Trans=1, IOR=1.45, Coat=1, Emis=RED, EmisS=1.5)
        elif n == "h_hose": setp(b, Base=(.02, .02, .022, 1), Rough=.45, Coat=.3); bump(m, "ShaderNodeTexWave", 260, .6, .004)
        elif n == "h_grille":   # perforated: round holes on a 45 mm grid cut with a transparent mix
            setp(b, Base=(.12, .12, .13, 1), Metal=1, Rough=.35); N, L = nodes(m); out = N.get("Material Output"); tc = N.new("ShaderNodeTexCoord")
            v1 = N.new("ShaderNodeVectorMath"); v1.operation = "MULTIPLY"; v1.inputs[1].default_value = (1 / .045, 1 / .045, 1 / .045); L.new(tc.outputs["Object"], v1.inputs[0])
            v2 = N.new("ShaderNodeVectorMath"); v2.operation = "FRACTION"; L.new(v1.outputs[0], v2.inputs[0])
            v3 = N.new("ShaderNodeVectorMath"); v3.operation = "SUBTRACT"; v3.inputs[1].default_value = (.5, .5, .5); L.new(v2.outputs[0], v3.inputs[0])
            v4 = N.new("ShaderNodeVectorMath"); v4.operation = "MULTIPLY"; v4.inputs[1].default_value = (1, 0, 1); L.new(v3.outputs[0], v4.inputs[0])
            ln = N.new("ShaderNodeVectorMath"); ln.operation = "LENGTH"; L.new(v4.outputs[0], ln.inputs[0])
            lt = N.new("ShaderNodeMath"); lt.operation = "LESS_THAN"; lt.inputs[1].default_value = .31; L.new(ln.outputs["Value"], lt.inputs[0])
            tr = N.new("ShaderNodeBsdfTransparent"); mx = N.new("ShaderNodeMixShader"); L.new(lt.outputs[0], mx.inputs[0]); L.new(b.outputs[0], mx.inputs[1]); L.new(tr.outputs[0], mx.inputs[2]); L.new(mx.outputs[0], out.inputs["Surface"])
        elif n == "h_cone": setp(b, Base=(.03, .03, .03, 1), Rough=.75); bump(m, "ShaderNodeTexWave", 120, .2)
        elif n == "h_circ":   # mirror chrome; circuit traces glow red on the +x half
            setp(b, Base=(.96, .96, .97, 1), Metal=1, Rough=.04, Emis=RED, EmisS=0)
            N, L = nodes(m); tc = N.new("ShaderNodeTexCoord"); br = N.new("ShaderNodeTexVoronoi"); br.feature = "DISTANCE_TO_EDGE"; br.distance = "MANHATTAN"; br.inputs["Scale"].default_value = 7
            L.new(tc.outputs["Object"], br.inputs["Vector"]); lr = N.new("ShaderNodeMapRange"); lr.inputs["From Min"].default_value = .012; lr.inputs["From Max"].default_value = .004
            L.new(br.outputs["Distance"], lr.inputs["Value"]); sep = N.new("ShaderNodeSeparateXYZ"); L.new(tc.outputs["Object"], sep.inputs["Vector"])
            gt = N.new("ShaderNodeMath"); gt.operation = "GREATER_THAN"; gt.inputs[1].default_value = 0.0; L.new(sep.outputs["X"], gt.inputs[0])
            mul = N.new("ShaderNodeMath"); mul.operation = "MULTIPLY"; L.new(lr.outputs["Result"], mul.inputs[0]); L.new(gt.outputs[0], mul.inputs[1])
            m2 = N.new("ShaderNodeMath"); m2.operation = "MULTIPLY"; m2.inputs[1].default_value = 6; m2.name = "TraceGlow"; L.new(mul.outputs[0], m2.inputs[0]); L.new(m2.outputs[0], b.inputs["Emission Strength"])
        elif n == "h_pcb": setp(b, Base=(.01, .012, .01, 1), Rough=.5)
        elif n == "h_tolex": setp(b, Base=(.012, .012, .013, 1), Rough=.62, Coat=.15); bump(m, "ShaderNodeTexVoronoi", 220, .35, .003)   # textured cabinet covering
        elif n == "h_surround": setp(b, Base=(.008, .008, .008, 1), Rough=.5, Coat=.4)
        elif n == "h_paper": setp(b, Base=(.11, .11, .115, 1), Rough=.55, Sheen=.4); bump(m, "ShaderNodeTexWave", 40, .25, .004)          # ribbed paper cone
        elif n == "h_led": setp(b, Base=(0, 0, 0, 1), Emis=RED, EmisS=12)

# ---------- studio ----------
def studio(accent=RED):
    sc = bpy.context.scene; w = bpy.data.worlds.new("w"); sc.world = w; w.use_nodes = True; w.node_tree.nodes["Background"].inputs["Color"].default_value = (0, 0, 0, 1)
    bpy.ops.mesh.primitive_plane_add(size=60); fl = bpy.context.active_object; fl.name = "floor"; m = bpy.data.materials.new("floor"); m.use_nodes = True
    setp(bsdf(m), Base=(.004, .004, .004, 1), Rough=.25, Coat=.5, **{"Coat Roughness": .08}); fl.data.materials.append(m)
    def area(name, loc, rot, size, energy, col=(1, 1, 1)):
        L = bpy.data.lights.new(name, "AREA"); L.shape = "RECTANGLE"; L.size, L.size_y = size; L.energy = energy; L.color = col
        o = bpy.data.objects.new(name, L); bpy.context.collection.objects.link(o); o.location = loc; o.rotation_euler = rot; o.visible_camera = False; o.visible_glossy = False; return o
    area("top", (0, 0, 5.5), (0, 0, 0), (5, .8), 900)                                       # long top strip (key)
    area("side", (-4, -1.5, 2), (0, -1.2, .35), (.4, 4), 420)                                # side strip
    area("rim", (3.6, 2.6, 2), (0, 1.15, 2.3), (.35, 4), 520, accent[:3])                    # accent rim from behind right
    area("front", (1.2, -5, 3), (1.1, 0, .2), (3, .25), 160)                                 # thin front strip for the chrome to catch
    for x in (-1.6, -.9): area("back%d" % int(x * 10), (x, 5, 2.2), (-1.5708, 0, 0), (.18, 3.2), 140)   # twin back strips
    def panel(name, loc, rot, size, strength, col=(1, 1, 1)):   # emissive softbox panels: invisible to the camera, but metal and glass reflect them
        bpy.ops.mesh.primitive_plane_add(size=1, location=loc, rotation=rot); o = bpy.context.active_object; o.name = name; o.scale = (*size, 1)
        mm = bpy.data.materials.new(name); mm.use_nodes = True; N = mm.node_tree.nodes; N.clear(); e = N.new("ShaderNodeEmission"); e.inputs["Strength"].default_value = strength
        e.inputs["Color"].default_value = (*col, 1); out = N.new("ShaderNodeOutputMaterial"); mm.node_tree.links.new(e.outputs[0], out.inputs[0]); o.data.materials.append(mm)
        o.visible_camera = False; o.visible_shadow = False; return o
    panel("pTop", (0, 0, 6), (0, 0, 0), (7, 2.2), 6)
    panel("pLeft", (-5.5, -1, 2.2), (0, 1.5708, .3), (3.5, 1.2), 3)
    panel("pRight", (5.5, -.5, 2.2), (0, -1.5708, -.3), (3.5, .6), 2.5)
    panel("pBack", (0, 7, 2.5), (1.5708, 0, 0), (9, 3), .12)
    panel("pFront", (0, -8, 2.2), (-1.45, 0, 0), (9, 2.6), 2.2)
    panel("pRim", (4.5, 3.5, 3.2), (1.5708, 0, 2.3), (.5, 2.5), 8, accent[:3])
    w.node_tree.nodes["Background"].inputs["Color"].default_value = (.004, .004, .005, 1)
    sc.render.engine = "CYCLES"; sc.cycles.samples = SAMPLES; sc.cycles.use_denoising = True
    sc.cycles.max_bounces = 12; sc.cycles.transmission_bounces = 12; sc.cycles.glossy_bounces = 8
    if GPU:
        pr = bpy.context.preferences.addons["cycles"].preferences
        for t in ("OPTIX", "CUDA"):
            try: pr.compute_device_type = t; pr.get_devices(); break
            except Exception: pass
        for d in pr.devices: d.use = True
        sc.cycles.device = "GPU"
    sc.render.resolution_x, sc.render.resolution_y = RES; sc.render.fps = FPS; sc.view_settings.view_transform = "AgX"; sc.view_settings.look = "AgX - Punchy"
    sc.render.image_settings.file_format = "PNG"
def camera(loc, target, lens=50):
    c = bpy.data.objects.new("cam", bpy.data.cameras.new("cam")); bpy.context.collection.objects.link(c); c.data.lens = lens
    t = bpy.data.objects.new("tgt", None); bpy.context.collection.objects.link(t); t.location = target
    k = c.constraints.new("TRACK_TO"); k.target = t; k.track_axis = "TRACK_NEGATIVE_Z"; k.up_axis = "UP_Y"; c.location = loc
    bpy.context.scene.camera = c; c.data.dof.use_dof = True; c.data.dof.focus_object = t; c.data.dof.aperture_fstop = 5.6; return c, t
def frames(beats): return int(round(beats * 60 / BPM * FPS))
def beat2(ph): return math.exp(-ph * 9) + .6 * (math.exp(-(ph - .2) * 9) if ph > .2 else 0)   # lub-dub
def speed_modes(sc):
    if HDRI:
        w = sc.world; w.use_nodes = True; N, L = w.node_tree.nodes, w.node_tree.links
        bg = N.get("Background"); env = N.new("ShaderNodeTexEnvironment"); env.image = bpy.data.images.load(HDRI)
        hb = N.new("ShaderNodeBackground"); hb.inputs["Strength"].default_value = HDRI_STR; L.new(env.outputs["Color"], hb.inputs["Color"])
        out = N.get("World Output")
        if "--hdri-show" in ARGV: L.new(hb.outputs[0], out.inputs["Surface"])
        else:   # rays from the camera see the old black background, every other ray sees the HDRI
            lp = N.new("ShaderNodeLightPath"); mx = N.new("ShaderNodeMixShader")
            L.new(lp.outputs["Is Camera Ray"], mx.inputs[0]); L.new(hb.outputs[0], mx.inputs[1]); L.new(bg.outputs[0], mx.inputs[2]); L.new(mx.outputs[0], out.inputs["Surface"])
    if EEVEE:
        sc.render.engine = "BLENDER_EEVEE"; e = sc.eevee
        for k, v in (("taa_render_samples", 64), ("use_raytracing", True), ("use_shadows", True), ("use_gtao", True)):
            if hasattr(e, k): setattr(e, k, v)
        for ob in sc.objects:   # studio() hides softbox lights from glossy rays (Cycles look); EEVEE then leaves metal black (3080 test 12/19)
            if ob.type == "LIGHT" and hasattr(ob, "visible_glossy"): ob.visible_glossy = True
        return
    if FAST:
        c = sc.cycles
        if not SPP_SET: c.samples = 32
        c.use_adaptive_sampling = True; c.adaptive_threshold = .02; c.use_denoising = True
        try: c.denoiser = "OPTIX" if GPU else "OPENIMAGEDENOISE"
        except Exception: pass
        if hasattr(c, "denoising_use_gpu"): c.denoising_use_gpu = GPU
        if c.glossy_bounces <= 12: c.max_bounces = min(c.max_bounces, 6); c.transmission_bounces = min(c.transmission_bounces, 6); c.glossy_bounces = min(c.glossy_bounces, 4); c.diffuse_bounces = min(c.diffuse_bounces, 2)   # shots that asked for more (eXit mirror stairwell, 24) keep them
        sc.render.use_persistent_data = True
def render(shot, n):
    sc = bpy.context.scene; speed_modes(sc); sc.frame_start, sc.frame_end = 1, n; out = os.path.join(ROOT, "renders", shot); os.makedirs(out, exist_ok=True)
    sc.render.filepath = os.path.join(out, "")
    only = [int(a.split("=")[1]) for a in ARGV if a.startswith("--frame=")]
    if only:
        for f in only: sc.frame_set(f); sc.render.filepath = os.path.join(out, "%04d" % f); bpy.ops.render.render(write_still=True)
    else: bpy.ops.render.render(animation=True)
def ob(name): return bpy.data.objects[name]
def key_beats(n, fn):
    """call fn(frame, beat_float) on every frame and keyframe what it sets"""
    sc = bpy.context.scene
    for f in range(1, n + 1): fn(f, (f - 1) / FPS * BPM / 60)

# ---------- shots ----------
def hm_heart():   # 8-beat loop: the heart beats lub-dub inside the glass box, the band clamps, veins flare, camera drifts on a closed path
    hero.hbox(); materials(); studio(); n = frames(8)
    bpy.data.materials["pFront"].node_tree.nodes["Emission"].inputs["Strength"].default_value = .5   # the acrylic front would mirror it white
    cam, tgt = camera((0, -6.2, 1.55), (0, 0, 1.12), 33)
    hb, band = ob("hx_beat"), ob("hx_band"); hm = bpy.data.materials["h_heart"]; es = bsdf(hm).inputs["Emission Strength"]
    def f(fr, b):
        ph = b % 1; k = beat2(ph); s = 1 + k * .06; hb.scale = (s, s * .97, s); hb.keyframe_insert("scale", frame=fr)
        q = 1 - k * .025; band.scale = (q, q, 1); band.keyframe_insert("scale", frame=fr)
        es.default_value = 1.6 + k * 5; es.keyframe_insert("default_value", frame=fr)
        a = math.tau * (fr - 1) / n; cam.location = (math.sin(a) * 1.8, -6.6 + math.cos(a) * .3, 1.6 + math.sin(2 * a) * .15); cam.keyframe_insert("location", frame=fr)
    key_beats(n, f); render("hm_heart", n)
def hm_chrome():   # 8-beat loop: the chrome heart sways and beats, circuit traces pulse
    hero.hchr(); materials(); studio(); n = frames(8); cam, tgt = camera((.4, -4.6, 1.5), (0, 0, 1.38), 38)
    hb = ob("hc_beat"); tg = bpy.data.materials["h_circ"].node_tree.nodes["TraceGlow"].inputs[1]
    def f(fr, b):
        ph = b % 1; k = beat2(ph); s = 1 + k * .04; hb.scale = (s, s, s); a = math.tau * (fr - 1) / n
        hb.rotation_euler = (0, 0, -.5 + math.sin(a) * .5); hb.keyframe_insert("scale", frame=fr); hb.keyframe_insert("rotation_euler", frame=fr)
        tg.default_value = 2 + k * 18; tg.keyframe_insert("default_value", frame=fr)
    key_beats(n, f); render("hm_chrome", n)
def hm_billet_loop():   # 4-beat loop: grille and cone pump on every beat
    hero.hbil(); materials(); studio(); n = frames(4); cam, tgt = camera((1.8, -3.8, 1.25), (.1, 0, .78), 34)
    parts = {k: ob(k) for k in ("hb_gr", "hb_lf", "hb_mag", "hb_hf", "hb_drv")}; rest = {k: o.location.copy() for k, o in parts.items()}
    amt = dict(hb_gr=.12, hb_lf=.06, hb_mag=.1, hb_hf=.04, hb_drv=.08)
    def f(fr, b):
        k = math.exp(-(b % 1) * 6)
        for nm, o in parts.items(): o.location = rest[nm] + __import__("mathutils").Vector((0, -amt[nm] * k, 0)); o.keyframe_insert("location", frame=fr)
    key_beats(n, f); render("hm_billet", n)
def hm_billet_drop():   # 4-beat one-shot: the cabinet blows apart on the hit, parts hang, then reassemble on beat 4
    hero.hbil(); materials(); studio(); n = frames(4); cam, tgt = camera((2.6, -4.4, 1.4), (.1, -.6, .78), 28)
    parts = {k: ob(k) for k in ("hb_gr", "hb_lf", "hb_mag", "hb_hf", "hb_drv")}; rest = {k: o.location.copy() for k, o in parts.items()}
    amt = dict(hb_gr=1.5, hb_lf=.6, hb_mag=1.1, hb_hf=.5, hb_drv=1.05); from mathutils import Vector
    def f(fr, b):
        out = 1 - math.exp(-b * 7) if b < 3 else (1 - math.exp(-21)) * (1 - ((b - 3) ** 2 * (3 - 2 * (b - 3))))
        for nm, o in parts.items(): o.location = rest[nm] + Vector((0, -amt[nm] * out, .04 * math.sin(b * 2 + len(nm)) * out)); o.keyframe_insert("location", frame=fr)
    key_beats(n, f); render("hm_billet_drop", n)

def bloom(): pass   # bloom is added at encode time (tools/encode_loops.sh, ffmpeg), so it works on every Blender version
def hm_heart2():   # 8-beat loop, front-on like Clint's render: the anatomical heart beats in its clamp, veins and lines pulse, slow push-in and back
    import hero2; hero2.hbox2(); materials(); studio(); n = frames(8); bloom()
    bpy.data.materials["pFront"].node_tree.nodes["Emission"].inputs["Strength"].default_value = .28
    bpy.data.materials["pRim"].node_tree.nodes["Emission"].inputs["Strength"].default_value = 0
    for nm, loc, e in (("redcore", (0, .45, 1.25), 70), ("redbase", (0, 0, .35), 45), ("redtop", (0, 0, 2.1), 30)):
        L = bpy.data.lights.new(nm, "POINT"); L.energy = e; L.color = (1, .06, .03); L.shadow_soft_size = .3; o = bpy.data.objects.new(nm, L); bpy.context.collection.objects.link(o); o.location = loc
    cam, tgt = camera((0, -7.4, 1.2), (0, 0, 1.17), 38); cam.data.dof.aperture_fstop = 8
    hb, cl = ob("hv_beat"), ob("hv_clamp"); hm = bsdf(bpy.data.materials["h_heart2"]).inputs["Emission Strength"]; ve = bsdf(bpy.data.materials["h_vessel"]).inputs["Emission Strength"]
    def f(fr, b):
        k = beat2(b % 1); s = 1 + k * .045; hb.scale = (s, s * .97, s); hb.keyframe_insert("scale", frame=fr)
        q = 1 - k * .02; cl.scale = (q, q, 1); cl.keyframe_insert("scale", frame=fr)
        hm.default_value = .25 + k * 2.5; hm.keyframe_insert("default_value", frame=fr); ve.default_value = .6 + k * 4; ve.keyframe_insert("default_value", frame=fr)
        a = math.tau * (fr - 1) / n; cam.location = (math.sin(a) * .35, -7.4 + .45 * (1 - math.cos(a)) * -.5 + .2, 1.2 + math.sin(a) * .06); cam.keyframe_insert("location", frame=fr)
    key_beats(n, f); render("hm_heart2", n)

def hm_dive():   # 16-beat one-shot: from the glass-box framing, push in through the acrylic into the heart, ride an artery that turns to chrome, fly out into the pipe maze
    import hero2, random; from mathutils import Vector
    hero2.hbox2(); materials(); studio(); n = frames(16)
    bpy.data.materials["pFront"].node_tree.nodes["Emission"].inputs["Strength"].default_value = .28
    bpy.data.materials["pRim"].node_tree.nodes["Emission"].inputs["Strength"].default_value = 0
    for nm, loc, e in (("redcore", (0, .45, 1.25), 70), ("redbase", (0, 0, .35), 45), ("redtop", (0, 0, 2.1), 30)):
        L = bpy.data.lights.new(nm, "POINT"); L.energy = e; L.color = (1, .06, .03); L.shadow_soft_size = .3; o = bpy.data.objects.new(nm, L); bpy.context.collection.objects.link(o); o.location = loc
    box_objs = [o for o in bpy.data.objects if o.name.startswith("hv") or o.name in ("redcore", "redbase", "redtop")]
    # --- the artery: wet tissue with glowing branching veins, seen from inside ---
    mt = bpy.data.materials.new("h_tunnel"); mt.use_nodes = True; b = bsdf(mt)
    setp(b, Base=(.16, .006, .008, 1), Rough=.25, Coat=1, **{"Coat Roughness": .05}, Emis=RED, EmisS=1)
    N, Lk = nodes(mt); tc = N.new("ShaderNodeTexCoord"); vo = N.new("ShaderNodeTexVoronoi"); vo.feature = "DISTANCE_TO_EDGE"; vo.inputs["Scale"].default_value = 7
    wn = N.new("ShaderNodeTexNoise"); wn.inputs["Scale"].default_value = 4; wn.inputs["Detail"].default_value = 6; Lk.new(tc.outputs["Object"], wn.inputs["Vector"])
    wm = N.new("ShaderNodeVectorMath"); wm.operation = "MULTIPLY_ADD"; wm.inputs[1].default_value = (.5, .5, .5); Lk.new(wn.outputs["Color"], wm.inputs[0]); Lk.new(tc.outputs["Object"], wm.inputs[2]); Lk.new(wm.outputs["Vector"], vo.inputs["Vector"])
    rp = N.new("ShaderNodeValToRGB"); rp.color_ramp.elements[0].position = 0; rp.color_ramp.elements[1].position = .02; rp.color_ramp.elements[0].color = (1, 1, 1, 1); rp.color_ramp.elements[1].color = (0, 0, 0, 1); Lk.new(vo.outputs["Distance"], rp.inputs["Fac"])
    mx = N.new("ShaderNodeMix"); mx.data_type = "RGBA"; mx.inputs["A"].default_value = (.02, 0, 0, 1); mx.inputs["B"].default_value = RED; Lk.new(rp.outputs["Color"], mx.inputs["Factor"]); Lk.new(mx.outputs["Result"], b.inputs["Emission Color"])
    rg = N.new("ShaderNodeTexWave"); rg.wave_type = "RINGS"; rg.inputs["Scale"].default_value = 9; rg.inputs["Distortion"].default_value = 3; Lk.new(tc.outputs["Object"], rg.inputs["Vector"])
    bu = N.new("ShaderNodeBump"); bu.inputs["Strength"].default_value = .45; bu.inputs["Distance"].default_value = .02; Lk.new(rg.outputs["Fac"], bu.inputs["Height"])
    bu2 = N.new("ShaderNodeBump"); bu2.inputs["Strength"].default_value = .5; bu2.inputs["Distance"].default_value = .01; Lk.new(rp.outputs["Color"], bu2.inputs["Height"]); Lk.new(bu.outputs["Normal"], bu2.inputs["Normal"]); Lk.new(bu2.outputs["Normal"], b.inputs["Normal"])
    def cr(pts, u):
        P = [Vector(p) for p in pts]; P = [P[0] * 2 - P[1]] + P + [P[-1] * 2 - P[-2]]; seg = len(P) - 3; x = min(seg - 1e-6, max(0, u * seg)); i = int(x); t = x - i
        p0, p1, p2, p3 = P[i:i + 4]; return .5 * ((2 * p1) + (-p0 + p2) * t + (2 * p0 - 5 * p1 + 4 * p2 - p3) * t * t + (-p0 + 3 * p1 - 3 * p2 + p3) * t ** 3)
    # one spline for the artery and the chrome pipe it turns into; the tube is built from dense samples of it, so the camera rides its centre line
    ctrl = [(0, -.75, 1.42), (0, -.3, 1.42), (.06, .1, 1.6), (0, .05, 2.0), (-.42, .2, 2.38), (-.95, .8, 2.3), (-1.2, 1.6, 1.92), (-.8, 2.4, 1.62), (0, 3.0, 1.72), (.7, 3.55, 1.92), (1.15, 4.3, 2.0), (1.2, 5.0, 2.0)]
    US = 8 / 11   # the artery turns to chrome at control point 8
    art = [tuple(cr(ctrl, i / 120 * US)) for i in range(121)]; chro = [tuple(cr(ctrl, US + i / 40 * (1 - US))) for i in range(41)]
    tun = [hero.tube("dv_tunA", art, .17, "h_chrome", None, res=24), hero.tube("dv_tunB", chro, .17, "h_chrome", None, res=24)]
    tm = bpy.data.materials["h_chrome"].copy(); tm.name = "h_tunchrome"; setp(bsdf(tm), Base=(.55, .52, .52, 1), Rough=.05); tun[1].data.materials.clear(); tun[1].data.materials.append(tm)   # darker, slightly brushed: a mirror pipe with a lamp inside blows out to white
    tun[0].data.materials.clear(); tun[0].data.materials.append(mt)
    em = bpy.data.materials.new("h_tunring"); em.use_nodes = True; setp(bsdf(em), Base=(0, 0, 0, 1), Emis=RED, EmisS=9)
    for i in range(4, 38, 4):   # red light rings inside the chrome pipe: the mirror walls multiply them into streaks as the camera passes
        tg = (Vector(chro[i + 1]) - Vector(chro[i - 1])).normalized(); rg = tor(f"dv_ring{i}", .163, .005, chro[i], "h_chrome", None, Vector((0, 0, 1)).rotation_difference(tg).to_euler(), (48, 8)); rg.data.materials.clear(); rg.data.materials.append(em)
    for nm, c, rr in (("dv_flA", chro[0], .2), ("dv_flB", chro[-1], .2)):
        tor(nm, rr, .035, c, "h_alu", None, rot=(math.pi / 2, 0, 0) if nm == "dv_flB" else (math.pi / 2, 0, .9), seg=(64, 12))
    # --- the pipe maze beyond the exit (same rules as the live hmPipes clip) ---
    rnd = random.Random(7); occ = set(); O = Vector((1.2, 12.5, 2.2)); NX, NY, NZ = 11, 7, 6; mz = []
    DIRS = [Vector(d) for d in ((1, 0, 0), (-1, 0, 0), (0, 1, 0), (0, -1, 0), (0, 0, 1), (0, 0, -1))]
    cell = lambda c: O + Vector((c[0] - (NX - 1) / 2, c[1] - (NY - 1) / 2, c[2] - (NZ - 1) / 2))
    mats = ["h_chrome", "h_hose", "h_redline", "h_chrome", "h_hose", "h_alu"]
    for k in range(26):
        c = (rnd.randrange(NX), rnd.randrange(NY), rnd.randrange(NZ))
        if c in occ: continue
        occ.add(c); d = rnd.choice(DIRS); cells = [c]; st = 0
        for _ in range(rnd.randint(8, 16)):
            opts = [q for q in DIRS if q != -d and 0 <= c[0] + q.x < NX and 0 <= c[1] + q.y < NY and 0 <= c[2] + q.z < NZ and (c[0] + int(q.x), c[1] + int(q.y), c[2] + int(q.z)) not in occ]
            if not opts: break
            if d not in opts or (st >= 1 and rnd.random() < .35 + st * .1): d = rnd.choice([q for q in opts if q != d] or opts); st = 0
            else: st += 1
            c = (c[0] + int(d.x), c[1] + int(d.y), c[2] + int(d.z)); occ.add(c); cells.append(c)
        if len(cells) < 3: continue
        pts = []; P = [cell(q) for q in cells]
        for i, p in enumerate(P):
            if 0 < i < len(P) - 1 and (P[i] - P[i - 1]).normalized().dot((P[i + 1] - p).normalized()) < .5:
                pts += [p - (p - P[i - 1]).normalized() * .3, p + (P[i + 1] - p).normalized() * .3]   # rounded elbow
            else: pts.append(p)
        m = mats[k % len(mats)]; mz.append(hero.tube(f"dv_mz{k}", [tuple(q) for q in pts], .085, m, None, res=12))
        for i in range(1, len(P) - 1, 2): mz.append(tor(f"dv_mzc{k}_{i}", .1, .022, tuple((P[i] + P[i + 1]) / 2 if i + 1 < len(P) else P[i]), "h_alu", None, seg=(32, 8)))
    for o in [x for x in bpy.data.objects if x.name.startswith("dv_mzc")]:   # collars face along their pipe
        pass
    for nm, loc, rot, sz, e, col in (("mzTop", O + Vector((0, 0, 4.5)), (0, 0, 0), (10, 1.5), 2200, (1, 1, 1)), ("mzRim", O + Vector((4, 4, 2)), (0, 1.1, 2.4), (.4, 5), 500, RED[:3]), ("mzSide", O + Vector((-5, -2, 2)), (0, -1.2, .4), (.5, 5), 300, (1, 1, 1))):
        L = bpy.data.lights.new(nm, "AREA"); L.shape = "RECTANGLE"; L.size, L.size_y = sz; L.energy = e; L.color = col; lo = bpy.data.objects.new(nm, L); bpy.context.collection.objects.link(lo); lo.location = loc; lo.rotation_euler = rot; lo.visible_camera = False; lo.visible_glossy = False
    for nm, loc, rot, sz, st in (("mzpTop", O + Vector((0, 0, 6)), (0, 0, 0), (12, 3), 5), ("mzpL", O + Vector((-7, 0, 2.5)), (0, 1.5708, 0), (8, 2), 2.5), ("mzpF", O + Vector((0, -9, 4)), (-1.2, 0, 0), (10, 2.5), 1.6)):
        bpy.ops.mesh.primitive_plane_add(size=1, location=loc, rotation=rot); pl = bpy.context.active_object; pl.name = nm; pl.scale = (*sz, 1); pm = bpy.data.materials.new(nm); pm.use_nodes = True
        NN = pm.node_tree.nodes; NN.clear(); em = NN.new("ShaderNodeEmission"); em.inputs["Strength"].default_value = st; ou = NN.new("ShaderNodeOutputMaterial"); pm.node_tree.links.new(em.outputs[0], ou.inputs[0]); pl.data.materials.append(pm); pl.visible_camera = False; pl.visible_shadow = False
    head = bpy.data.lights.new("headlamp", "POINT"); head.energy = 4; head.color = (1, .55, .45); head.shadow_soft_size = .12; hl = bpy.data.objects.new("headlamp", head); bpy.context.collection.objects.link(hl)
    # --- camera path: three legs, eased; beats 0–5.5 push in, 5.5–12 artery, 12–16 out into the maze ---
    leg1 = [(0, -7.4, 1.2), (0, -4.2, 1.3), (0, -1.6, 1.4), (0, -.62, 1.42)]
    leg2 = art[::6] + chro[3::6] + [chro[-1]]
    leg3 = [(1.2, 5.0, 2.0), (1.2, 5.8, 2.6), (1.2, 6.2, 3.8), (1.2, 6.3, 4.7)]
    cam, tgt = camera(leg1[0], (0, 0, 1.17), 34); cam.data.dof.aperture_fstop = 8
    hb, cl = ob("hv_beat"), ob("hv_clamp"); tv = bsdf(mt).inputs["Emission Strength"]; hm = bsdf(bpy.data.materials["h_heart2"]).inputs["Emission Strength"]
    B1, B2 = 5.5, 12.0
    bpy.context.preferences.edit.keyframe_new_interpolation_type = "CONSTANT"   # every frame is keyed; visibility must snap
    def vis(objs, hidden, fr):
        for o in objs: o.hide_render = hidden; o.keyframe_insert("hide_render", frame=fr)
    def f(fr, b):
        k = beat2(b % 1); s = 1 + k * .045; hb.scale = (s, s * .97, s); hb.keyframe_insert("scale", frame=fr)
        hm.default_value = .25 + k * 2.5; hm.keyframe_insert("default_value", frame=fr); tv.default_value = .4 + k * 3.5; tv.keyframe_insert("default_value", frame=fr)
        if b < B1: u = (b / B1) ** 2.2; p = cr(leg1, u); q = cr(leg1, min(1, u + .08)) if u > .6 else Vector((0, 0, 1.17)); lens = 34 - 12 * u ** 2; fs = 8
        elif b < B2: u = (b - B1) / (B2 - B1); p = cr(leg2, u); q = cr(leg2, min(1, u + .02)); lens = 20; fs = 16
        else: u = 1 - (1 - (b - B2) / (16 - B2)) ** 2.2; p = cr(leg3, u); q = (p + Vector((0, 1, 0))).lerp(O + Vector((0, 0, -.6)), min(1, u * 1.6)); lens = 20 + 8 * u; fs = 11
        cam.location = p; cam.keyframe_insert("location", frame=fr); tgt.location = q; tgt.keyframe_insert("location", frame=fr)
        cam.data.lens = lens; cam.data.keyframe_insert("lens", frame=fr); cam.data.dof.aperture_fstop = fs; cam.data.dof.keyframe_insert("aperture_fstop", frame=fr)
        hl.location = p + (q - p).normalized() * .05; hl.keyframe_insert("location", frame=fr); head.energy = 0 if b < B1 else 4 * (1 - .75 * min(1, max(0, (b - (B1 + (B2 - B1) * US)) / 1.5))) * (1 - min(1, max(0, (b - B2) / 2))); head.keyframe_insert("energy", frame=fr)
        inside = b >= B1; vis(box_objs, inside, fr); vis(tun, not inside, fr); vis([o for o in bpy.data.objects if o.name.startswith("dv_fl") or o.name.startswith("dv_mz")], not inside, fr)
    key_beats(n, f)
    render("hm_dive", n)


DC = Vector((0, -.47, .58))   # woofer cone centre (dust spray origin)
def spk_scene(lens, cam_at):
    import hero3, random; from mathutils import Vector
    hero3.hspk(); materials(); studio(); n_drop = None
    # smoke: a low-density volume box; beams: spots behind the stack shooting toward the camera through it
    bpy.ops.mesh.primitive_cube_add(size=1, location=(0, 3.6, 2.5)); vb = bpy.context.active_object; vb.name = "smoke"; vb.scale = (16, 5.2, 6)
    vm = bpy.data.materials.new("smoke"); vm.use_nodes = True; N = vm.node_tree.nodes; N.clear(); pv = N.new("ShaderNodeVolumePrincipled"); pv.inputs["Density"].default_value = .035; pv.inputs["Anisotropy"].default_value = .5
    nz = N.new("ShaderNodeTexNoise"); nz.inputs["Scale"].default_value = .6; nz.inputs["Detail"].default_value = 3; mr = N.new("ShaderNodeMapRange"); mr.inputs["From Min"].default_value = .4; mr.inputs["From Max"].default_value = .75; mr.inputs["To Min"].default_value = .012; mr.inputs["To Max"].default_value = .07
    vm.node_tree.links.new(nz.outputs["Fac"], mr.inputs["Value"]); vm.node_tree.links.new(mr.outputs["Result"], pv.inputs["Density"])
    out = N.new("ShaderNodeOutputMaterial"); vm.node_tree.links.new(pv.outputs[0], out.inputs["Volume"]); vb.data.materials.append(vm)
    bpy.context.scene.cycles.volume_step_rate = 4 if PREVIEW else 1.5
    beams = []
    for k, (x, col) in enumerate(((-2.8, (1, .05, .02)), (-1.3, (1, 1, 1)), (1.3, (1, .05, .02)), (2.8, (1, 1, 1)))):
        L = bpy.data.lights.new(f"beam{k}", "SPOT"); L.energy = 9000; L.spot_size = .3; L.spot_blend = .25; L.color = col; L.shadow_soft_size = .02
        o = bpy.data.objects.new(f"beam{k}", L); bpy.context.collection.objects.link(o); o.location = (x, 5.8, 1.9); beams.append(o)
        t = bpy.data.objects.new(f"beamT{k}", None); bpy.context.collection.objects.link(t); t.location = (x * 1.3, -3, 1.0); c = o.constraints.new("TRACK_TO"); c.target = t; c.track_axis = "TRACK_NEGATIVE_Z"; c.up_axis = "UP_Y"; o["tgt"] = t.name
    # dust: motes resting on the woofer face; three groups jump off it on every beat by different amounts
    rnd = random.Random(3); groups = [bpy.data.objects.new(f"dustg{g}", None) for g in range(6)]   # groups sit at the cone centre: scaling one sprays its motes outward
    for g in groups: bpy.context.collection.objects.link(g); g.location = DC
    dm = bpy.data.materials.new("dust"); dm.use_nodes = True; setp(bsdf(dm), Base=(.2, .19, .18, 1), Rough=.7, Emis=(1, .9, .8, 1), EmisS=.25)   # fine grey grit, not white beads
    bpy.ops.mesh.primitive_ico_sphere_add(subdivisions=1, radius=.0022); proto = bpy.context.active_object; bpy.ops.object.shade_smooth(); proto.data.materials.append(dm); proto.hide_render = True
    for i in range(1800):   # many tiny motes (the group scale on a hit also scales each mote: big motes read as foam balls)
        r = .4 * math.sqrt(rnd.random()) * .95; a = rnd.random() * math.tau; c = Vector((math.cos(a) * r, -.47 - .26 * (1 - r / .4) * .9 + .26 * (r / .4) * 0, .58 + math.sin(a) * r))
        c.y = -.47 + .24 * (1 - r / .4) - .02   # sits on the cone (deeper toward the centre)
        m = bpy.data.objects.new(f"dust{i}", proto.data); bpy.context.collection.objects.link(m); m.location = c - DC; m.parent = groups[i % 6]; sc = .4 + rnd.random() ** 3 * 1.4; m.scale = (sc, sc, sc)
    F = bpy.data.lights.new("coneFill", "AREA"); F.energy = 60; F.size = .6; F.color = (1, .92, .85); fo = bpy.data.objects.new("coneFill", F); bpy.context.collection.objects.link(fo); fo.location = (1.4, -2.2, 1.6)
    ft = bpy.data.objects.new("coneFillT", None); bpy.context.collection.objects.link(ft); ft.location = (0, -.5, .58); c = fo.constraints.new("TRACK_TO"); c.target = ft; c.track_axis = "TRACK_NEGATIVE_Z"; c.up_axis = "UP_Y"
    R = bpy.data.lights.new("coneRim", "SPOT"); R.energy = 400; R.spot_size = .5; R.spot_blend = .6; R.color = (1, .08, .03); ro = bpy.data.objects.new("coneRim", R); bpy.context.collection.objects.link(ro); ro.location = (-1.2, -1.4, .2)
    c = ro.constraints.new("TRACK_TO"); c.target = ft; c.track_axis = "TRACK_NEGATIVE_Z"; c.up_axis = "UP_Y"
    bpy.context.view_layer.update(); hp = ob("hs_horn").matrix_world.translation
    H = bpy.data.lights.new("hornGlow", "POINT"); H.energy = 25; H.shadow_soft_size = .05; H.color = (1, .15, .06); ho = bpy.data.objects.new("hornGlow", H); bpy.context.collection.objects.link(ho); ho.location = (hp.x, hp.y + .38, hp.z); ho.parent = ob("hs_horn"); ho.matrix_parent_inverse = ob("hs_horn").matrix_world.inverted()
    cam, tgt = camera(*cam_at, lens); cam.data.dof.aperture_fstop = 4
    sc = bpy.context.scene; sc.render.use_motion_blur = True; sc.render.motion_blur_shutter = .5   # flying grit streaks
    return cam, tgt, beams, groups

def hm_spk():   # 8-beat loop: the woofer pumps on every kick, dust jumps off the cone, beams sweep through smoke, slow dolly
    n = frames(8); cam, tgt, beams, groups = spk_scene(34, ((1.6, -5.3, 1.3), (0, 0, .92)))
    w, mL, mR, hn = ob("hs_w1"), ob("hs_mL"), ob("hs_mR"), ob("hs_horn"); r0 = {o.name: o.location.copy() for o in (w, mL, mR, hn)}
    def f(fr, b):
        ph = b % 1; k = math.exp(-ph * 7); w.location = r0["hs_w1"] + Vector((0, -.06 * k, 0)); w.keyframe_insert("location", frame=fr)
        for o in (mL, mR): o.location = r0[o.name] + Vector((0, -.02 * math.exp(-((b * 2) % 1) * 8), 0)); o.keyframe_insert("location", frame=fr)
        for gi, g in enumerate(groups): j = max(0, math.sin(min(1, ph * (1.3 + gi * .15)) * math.pi)) * (.1 + gi * .07); g.location = DC + Vector((0, -j * 1.6, j * .25 * ((gi % 3) - 1))); g.scale = (1 + j * 1.8,) * 3; g.keyframe_insert("location", frame=fr); g.keyframe_insert("scale", frame=fr)
        for i, o in enumerate(beams): t = ob(o["tgt"]); x0 = (-2.8, -1.3, 1.3, 2.8)[i]; t.location = (x0 * 1.3 + math.sin(b / 8 * math.tau + i * 1.6) * 1.6, -3, 1.0 + .9 * math.sin(b / 4 * math.tau + i)); t.keyframe_insert("location", frame=fr)
        a = math.tau * (fr - 1) / n; cam.location = (1.6 - .5 * math.sin(a), -5.3 + .3 * math.sin(a), 1.3 + .08 * math.sin(a)); cam.keyframe_insert("location", frame=fr)
    from mathutils import Vector
    key_beats(n, f); render("hm_spk", n)

def hm_spk_drop():   # 4-beat one-shot: the stack blows apart on the hit (drivers, horn and magnet fly at the camera, cabinets split), hangs, then slams back
    n = frames(4); cam, tgt, beams, groups = spk_scene(28, ((2.6, -6.4, 1.7), (0, -.7, 1.25)))
    from mathutils import Vector
    parts = dict(hs_w1=(0, -1.6, 0), hs_mL=(-.55, -1.1, .05), hs_mR=(.55, -1.1, .05), hs_horn=(0, -1.5, .08), hs_drv=(0, -.6, .2), hs_top=(0, .15, .32))
    obs = {k: ob(k) for k in parts}; rest = {k: o.location.copy() for k, o in obs.items()}
    def f(fr, b):
        out = 1 - math.exp(-b * 7) if b < 3 else (1 - math.exp(-21)) * (1 - ((b - 3) ** 2 * (3 - 2 * (b - 3))))
        for k, o in obs.items(): o.location = rest[k] + Vector(parts[k]) * out + Vector((0, 0, .04 * math.sin(b * 2 + len(k)) * out)); o.keyframe_insert("location", frame=fr)
        for gi, g in enumerate(groups): j = out * (.4 + gi * .3); g.location = DC + Vector((0, -j * 2.2, j * .2 * ((gi % 3) - 1))); g.scale = (min(2.2, 1 + j * 1.2),) * 3; g.keyframe_insert("location", frame=fr); g.keyframe_insert("scale", frame=fr)
        for i, o in enumerate(beams): t = ob(o["tgt"]); t.location = ((i - 1.5) * (1 + 2.5 * out), -3, 1.2 + out * (i % 2 - .5) * 2); t.keyframe_insert("location", frame=fr); o.data.energy = 9000 * (1 + 3 * math.exp(-b * 3)); o.data.keyframe_insert("energy", frame=fr)
    key_beats(n, f); render("hm_spk_drop", n)

def hm_heartsprite():   # two RGBA stills of the anatomical heart alone (rest, beat) for the 2D clips (the octopus doors part onto it)
    import hero2; hero2.hbox2(); materials(); studio(); bloom() if False else None
    keep = set(); hb = ob("hv_beat")
    for o in bpy.data.objects:
        p = o
        while p is not None and p != hb: p = p.parent
        if p == hb: keep.add(o.name)
    for o in bpy.data.objects:
        if o.type == "MESH" and o.name not in keep: o.hide_render = True
    sc = bpy.context.scene; sc.render.film_transparent = True; sc.render.resolution_x = sc.render.resolution_y = 640; sc.render.resolution_percentage = 100
    for nm, loc, e in (("redcore", (0, -1.6, 1.4), 90), ("redrim", (0, 1.2, 1.6), 160), ("redtop", (0, -.5, 2.4), 40)):
        L = bpy.data.lights.new(nm, "POINT"); L.energy = e; L.color = (1, .08, .04); L.shadow_soft_size = .3; o = bpy.data.objects.new(nm, L); bpy.context.collection.objects.link(o); o.location = loc
    bpy.context.view_layer.update(); c = hb.matrix_world.translation
    cam, tgt = camera((c.x, c.y - 3.9, c.z + .25), (c.x, c.y, c.z + .2), 50)
    hm = bsdf(bpy.data.materials["h_heart2"]).inputs["Emission Strength"]; ve = bsdf(bpy.data.materials["h_vessel"]).inputs["Emission Strength"]
    out = os.path.join(ROOT, "renders", "hm_heartsprite"); os.makedirs(out, exist_ok=True)
    for nm, a, b in (("rest", .25, .6), ("beat", 2.6, 4.5)):
        hm.default_value = a; ve.default_value = b; sc.render.filepath = os.path.join(out, nm); bpy.ops.render.render(write_still=True)

def web_mat():   # smoked black chrome, red webbing sunk into it everywhere (no half split: Clint 12/15); a fine second web for detail, red halo bleeding out of the cracks
    m = bpy.data.materials.new("h_web"); m.use_nodes = True; b = bsdf(m); setp(b, Base=(.42, .4, .4, 1), Metal=1, Rough=.07, Emis=RED, EmisS=0)
    N, L = nodes(m); tc = N.new("ShaderNodeTexCoord")
    def web(scale, lo, hi):
        v = N.new("ShaderNodeTexVoronoi"); v.feature = "DISTANCE_TO_EDGE"; v.inputs["Scale"].default_value = scale; L.new(tc.outputs["Object"], v.inputs["Vector"])
        r = N.new("ShaderNodeMapRange"); r.inputs["From Min"].default_value = lo; r.inputs["From Max"].default_value = hi; L.new(v.outputs["Distance"], r.inputs["Value"]); return r
    big, halo, fine = web(8, .018, .005), web(8, .06, .005), web(26, .012, .003)
    def mth(op, a, bv):
        n = N.new("ShaderNodeMath"); n.operation = op; L.new(a, n.inputs[0])
        if isinstance(bv, float): n.inputs[1].default_value = bv
        else: L.new(bv, n.inputs[1])
        return n
    f2 = mth("MULTIPLY", fine.outputs["Result"], .45); cr = mth("MAXIMUM", big.outputs["Result"], f2.outputs[0])   # crack mask: main web + faint fine web
    hl = mth("MULTIPLY", halo.outputs["Result"], .18); em = mth("ADD", cr.outputs[0], hl.outputs[0])
    g = mth("MULTIPLY", em.outputs[0], 6.); g.name = "TraceGlow"; L.new(g.outputs[0], b.inputs["Emission Strength"])
    rg = mth("MULTIPLY", cr.outputs[0], .55); rr = mth("ADD", rg.outputs[0], .07); L.new(rr.outputs[0], b.inputs["Roughness"])   # crack floors are matte enamel
    inv = N.new("ShaderNodeMath"); inv.operation = "SUBTRACT"; inv.inputs[0].default_value = 1.; L.new(cr.outputs[0], inv.inputs[1])
    bu = N.new("ShaderNodeBump"); bu.inputs["Strength"].default_value = .8; bu.inputs["Distance"].default_value = .012; L.new(inv.outputs[0], bu.inputs["Height"]); L.new(bu.outputs["Normal"], b.inputs["Normal"])   # traces sink in, rims catch light
    return m
def hm_chrome2():   # 8-beat loop: the anatomical heart in mirror chrome with red webbing all over, lub-dub, slow sway on black
    import hero2; hero2.hbox2(); materials(); hb = ob("hv_beat"); keep = set()
    for o in bpy.data.objects:
        p = o
        while p is not None and p != hb: p = p.parent
        if p == hb: keep.add(o.name)
    for o in bpy.data.objects:
        if o.type == "MESH" and o.name not in keep: o.hide_render = True
    wm = web_mat(); h = ob("hv_heart"); h.data.materials.clear(); h.data.materials.append(wm)
    for o in bpy.data.objects:
        if o.name.startswith("hv_cor"): o.data.materials.clear(); o.data.materials.append(bpy.data.materials["h_redline"])   # coronaries: glowing red glass lines over the chrome
    studio(); n = frames(8); bloom()
    E = lambda nm, v: bpy.data.materials[nm].node_tree.nodes["Emission"].inputs.__getitem__("Strength").__setattr__("default_value", v)
    E("pRim", 5); E("pTop", 3.2); E("pFront", .5); E("pLeft", 1.4); E("pRight", 1.6); E("pBack", .3)   # thin bright edges, dark between: chrome reads as chrome, not white patches
    bpy.context.view_layer.update(); c = hb.matrix_world.translation
    for nm, loc, e in (("redcore", (c.x, c.y + .9, c.z), 60), ("redbase", (c.x + .9, c.y + .6, c.z - 1.3), 12)):
        L = bpy.data.lights.new(nm, "POINT"); L.energy = e; L.color = (1, .06, .03); L.shadow_soft_size = .3; o = bpy.data.objects.new(nm, L); bpy.context.collection.objects.link(o); o.location = loc
    cam, tgt = camera((c.x + .4, c.y - 5.6, c.z + .3), (c.x, c.y, c.z + .3), 40); cam.data.dof.aperture_fstop = 3.2; tg = wm.node_tree.nodes["TraceGlow"].inputs[1]
    def f(fr, b):
        k = beat2(b % 1); s = 1 + k * .045; hb.scale = (s, s * .97, s); a = math.tau * (fr - 1) / n
        hb.rotation_euler = (0, 0, math.sin(a) * .45); hb.keyframe_insert("scale", frame=fr); hb.keyframe_insert("rotation_euler", frame=fr)
        tg.default_value = 1.4 + k * 6; tg.keyframe_insert("default_value", frame=fr)
    key_beats(n, f); render("hm_chrome2", n)

SHOTS = dict(hm_chrome2=hm_chrome2, hm_heartsprite=hm_heartsprite, hm_spk=hm_spk, hm_spk_drop=hm_spk_drop, hm_dive=hm_dive, hm_heart2=hm_heart2, hm_heart=hm_heart, hm_chrome=hm_chrome, hm_billet=hm_billet_loop, hm_billet_drop=hm_billet_drop)
if __name__ == "__main__":
    for s in (args or list(SHOTS)): SHOTS[s]()
