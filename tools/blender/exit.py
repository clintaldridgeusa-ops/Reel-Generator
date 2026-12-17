# eXit (A1) film clips, round 2 (Clint 12/16 "Both, films first"): Cycles heroes from his own Vague Unit / Sortof Yes covers (his brand, cleared).
# Black studio, orange key + violet rim, cream ink; holo thin-film colour only on the liquid chrome.
# Run:  blender -b -P tools/blender/exit.py -- --gpu [shot ...]      (preview here: /opt/bvenv/bin/python tools/blender/exit.py --preview [shot])
# Shots (140 BPM, beat-locked). Round 3 (Clint's 12/17 review): splash, splash-drop and trefoil films cut.
#   ex_coral  16-beat loop: a bone lattice like his Sortof Yes cover: thick crusty struts around big see-through holes, branchy spurs,
#             glass orbs sitting in the holes, two chrome orbs riding tilted orbit rings, the orange/violet bar behind; one full turn.
#   ex_spin   32-beat loop (8 bars): his wordmark medallion in chrome on a lazy susan. One face is Sortof Yes, the other Vague Unit;
#             each half turn eases (it dwells facing camera, the edge passes fast on the kick), so the name swaps every 4 bars.
#             Light boards out of shot for the reflections; behind it a holo ripple pool with a drip falling in and a warped checker ribbon.
import bpy, bmesh, math, os, sys, random
from mathutils import Vector
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import render_loops as RL
from render_loops import setp, bsdf, nodes, camera, render, ob
RL.BPM = 140.0
ARGV = RL.ARGV; args = [a for a in ARGV if not a.startswith("--")]
OR, VI, CR = (1.0, .36, .05, 1), (.42, .12, 1.0, 1), (.95, .88, .74, 1)

def reset(): bpy.ops.wm.read_factory_settings(use_empty=True)
def active(): return bpy.context.active_object
def M(name):
    m = bpy.data.materials.get(name)
    if m: return m
    m = bpy.data.materials.new(name); m.use_nodes = True; b = bsdf(m); N, L = nodes(m)
    if name == "ex_chrome":   # liquid chrome with a holo thin film; faint scratches
        setp(b, Base=(.82, .8, .8, 1), Metal=1, Rough=.045)
        for k, v in (("Thin Film Thickness", 380.), ("Thin Film IOR", 1.45)):
            if k in b.inputs: b.inputs[k].default_value = v
        nz = N.new("ShaderNodeTexNoise"); nz.inputs["Scale"].default_value = 140; nz.inputs["Detail"].default_value = 2
        mp = N.new("ShaderNodeMapping"); mp.inputs["Scale"].default_value = (1, 1, 60); tc = N.new("ShaderNodeTexCoord")
        L.new(tc.outputs["Object"], mp.inputs["Vector"]); L.new(mp.outputs["Vector"], nz.inputs["Vector"])
        bp = N.new("ShaderNodeBump"); bp.inputs["Strength"].default_value = .04; L.new(nz.outputs["Fac"], bp.inputs["Height"]); L.new(bp.outputs["Normal"], b.inputs["Normal"])
    elif name == "ex_orb": setp(b, Base=(.9, .9, .92, 1), Metal=1, Rough=.02)
    elif name == "ex_plate":   # the medallion body: dark polished chrome so the raised letters (holo chrome) pop off it
        setp(b, Base=(.12, .11, .14, 1), Metal=1, Rough=.22)
    elif name == "ex_glass":
        setp(b, Base=(1, 1, 1, 1), Rough=.01, Trans=1, IOR=1.48)
        for k, v in (("Thin Film Thickness", 520.), ("Thin Film IOR", 1.35), ("Dispersion", .35)):
            if k in b.inputs: b.inputs[k].default_value = v
    elif name == "ex_bone":   # pale craggy bone, ember glow down in the cavities (AO-driven), violet where it's deepest
        setp(b, Base=CR, Rough=.62, **{"Subsurface Weight": .15})
        ao = N.new("ShaderNodeAmbientOcclusion"); ao.inputs["Distance"].default_value = .35; ao.samples = 8
        r = N.new("ShaderNodeValToRGB"); r.color_ramp.elements[0].position = .0; r.color_ramp.elements[0].color = (.5, .1, 1., 1)
        r.color_ramp.elements[1].position = .85; r.color_ramp.elements[1].color = (0, 0, 0, 1); e2 = r.color_ramp.elements.new(.45); e2.color = (1., .32, .03, 1)
        L.new(ao.outputs["AO"], r.inputs["Fac"]); L.new(r.outputs["Color"], b.inputs["Emission Color"]); b.inputs["Emission Strength"].default_value = 3.5
        nz = N.new("ShaderNodeTexNoise"); nz.inputs["Scale"].default_value = 38; nz.inputs["Detail"].default_value = 8
        vo = N.new("ShaderNodeTexVoronoi"); vo.inputs["Scale"].default_value = 34; vo.feature = "F1"; vo.inputs["Randomness"].default_value = 1.   # the pitted crust: a dark pit at every cell centre
        pr = N.new("ShaderNodeValToRGB"); pr.color_ramp.elements[0].color = (.06, .045, .04, 1); pr.color_ramp.elements[0].position = .08; pr.color_ramp.elements[1].position = .3; pr.color_ramp.elements[1].color = CR
        L.new(vo.outputs["Distance"], pr.inputs["Fac"]); L.new(pr.outputs["Color"], b.inputs["Base Color"])
        ad = N.new("ShaderNodeMath"); ad.operation = "ADD"; L.new(nz.outputs["Fac"], ad.inputs[0]); L.new(vo.outputs["Distance"], ad.inputs[1])
        bp = N.new("ShaderNodeBump"); bp.inputs["Strength"].default_value = .55; L.new(ad.outputs[0], bp.inputs["Height"]); L.new(bp.outputs["Normal"], b.inputs["Normal"])
    elif name == "ex_ring":   # thin orbit ring: glowing orange wire
        N.clear(); out = N.new("ShaderNodeOutputMaterial"); e = N.new("ShaderNodeEmission"); e.inputs["Color"].default_value = OR; e.inputs["Strength"].default_value = 4
        L.new(e.outputs[0], out.inputs["Surface"])
    return m
def emis_grad(name, top, bot, strength, axis="Z"):   # emissive plane with a vertical gradient (the sun disc, the colour bar)
    m = bpy.data.materials.new(name); m.use_nodes = True; N = m.node_tree.nodes; L = m.node_tree.links; N.clear()
    out = N.new("ShaderNodeOutputMaterial"); e = N.new("ShaderNodeEmission"); e.inputs["Strength"].default_value = strength
    tc = N.new("ShaderNodeTexCoord"); sp = N.new("ShaderNodeSeparateXYZ"); L.new(tc.outputs["Generated"], sp.inputs[0])
    r = N.new("ShaderNodeValToRGB"); r.color_ramp.elements[0].color = bot; r.color_ramp.elements[1].color = top
    L.new(sp.outputs[{"X": 0, "Y": 1, "Z": 2}[axis]], r.inputs["Fac"]); L.new(r.outputs["Color"], e.inputs["Color"]); L.new(e.outputs[0], out.inputs["Surface"]); return m
def fin(o, m, smooth=True):
    o.data.materials.clear(); o.data.materials.append(M(m) if isinstance(m, str) else m)
    if smooth and hasattr(o.data, "polygons"):
        for p in o.data.polygons: p.use_smooth = True
    return o

def scene(sun=True):
    RL.studio(accent=OR[:3]); bpy.data.objects["floor"].hide_render = True
    for nm, v in (("pFront", 1.6), ("pTop", 7.), ("pLeft", 4.), ("pRight", 1.2), ("pBack", .05)):
        bpy.data.materials[nm].node_tree.nodes["Emission"].inputs["Strength"].default_value = v
    bpy.data.materials["pLeft"].node_tree.nodes["Emission"].inputs["Color"].default_value = (1., .45, .12, 1)
    bpy.data.materials["pRight"].node_tree.nodes["Emission"].inputs["Color"].default_value = VI
    bpy.data.materials["pRight"].node_tree.nodes["Emission"].inputs["Strength"].default_value = 5.
    if sun:   # the orange/violet sun disc behind, plus two hairline rings
        bpy.ops.mesh.primitive_circle_add(vertices=128, radius=1.95, fill_type="NGON", location=(0, 3.5, .05), rotation=(math.pi / 2, 0, 0)); d = active(); d.name = "sun"
        fin(d, emis_grad("ex_sun", (1., .42, .05, 1), (.4, .07, .85, 1), 2.6, "Y"), smooth=False); d.visible_glossy = True
        for k, (rr, s) in enumerate(((2.35, 1.2), (2.62, .6))):
            bpy.ops.mesh.primitive_torus_add(major_radius=rr, minor_radius=.006, major_segments=192, minor_segments=8, location=(0, 3.45, .05), rotation=(math.pi / 2, 0, 0))
            t = active(); m = bpy.data.materials.new(f"exr{k}"); m.use_nodes = True; N = m.node_tree.nodes; N.clear(); e = N.new("ShaderNodeEmission"); e.inputs["Color"].default_value = (1., .55, .25, 1)
            e.inputs["Strength"].default_value = s; o2 = N.new("ShaderNodeOutputMaterial"); m.node_tree.links.new(e.outputs[0], o2.inputs[0]); fin(t, m)
def kick(ph): return math.exp(-ph * 7)

# ---------------- bone coral with orbs ----------------
NODES = [(-1.55, 0, -.55), (-.75, .12, .15), (-.05, -.1, -.55), (.18, .06, .62), (.9, -.06, -.02), (1.55, .1, .72), (1.35, -.05, -.55), (-1.05, .02, .85), (-.45, -.05, -1.05)]
EDGES = [(0, 1), (1, 2), (2, 0), (1, 3), (3, 4), (4, 2), (3, 7), (7, 1), (4, 5), (5, 6), (6, 4), (2, 8), (8, 0), (3, 5)]
HOLES = [(0, 1, 2), (1, 3, 4, 2), (4, 5, 6), (1, 7, 3)]   # loops that stay open: the glass orbs sit in them
def coral():   # Clint 12/17: deep see-through holes, branchier edges. A strut lattice of metaballs (joins like bone), crusted, then spurs.
    random.seed(11); mb = bpy.data.metaballs.new("coralmb"); mb.resolution = .05 if RL.PREVIEW else .025; mb.render_resolution = mb.resolution; mb.threshold = .6
    o = bpy.data.objects.new("coralmb", mb); bpy.context.collection.objects.link(o)
    def cap(a, b, r):
        a, b = Vector(a), Vector(b); e = mb.elements.new(type="CAPSULE"); d = b - a; e.co = (a + b) / 2; e.radius = r; e.size_x = d.length / 2 * .92
        e.rotation = d.to_track_quat("X", "Z"); e.stiffness = 2.2
    def ball(c, r): e = mb.elements.new(type="BALL"); e.co = c; e.radius = r; e.stiffness = 2.
    for i, j in EDGES: cap(NODES[i], NODES[j], random.uniform(.15, .23))
    for c in NODES: ball(c, random.uniform(.3, .4))
    for k in (0, 5, 6, 7, 8, 5, 0):   # branchy spurs off the outer nodes: a fork of thinning twigs
        p = Vector(NODES[k]); out = (p - Vector((0, 0, 0))).normalized(); q = p
        for st in range(3):
            dirn = (out + Vector((random.uniform(-.6, .6), random.uniform(-.3, .3), random.uniform(-.6, .6)))).normalized(); nq = q + dirn * random.uniform(.3, .45) * (1 - .2 * st)
            cap(q, nq, .12 * (1 - .3 * st)); q = nq
            if st == 1: cap(q, q + (out + Vector((random.uniform(-1, 1), 0, random.uniform(-1, 1)))).normalized() * .3, .06)
    bpy.context.view_layer.objects.active = o; o.select_set(True); bpy.ops.object.convert(target="MESH"); b = active()
    rm = b.modifiers.new("rm", "REMESH"); rm.mode = "VOXEL"; rm.voxel_size = .03 if RL.PREVIEW else .012
    tx = bpy.data.textures.new("crag", "VORONOI"); tx.noise_scale = .12; tx.distance_metric = "DISTANCE_SQUARED"
    dp = b.modifiers.new("dp", "DISPLACE"); dp.texture = tx; dp.strength = -.05; dp.mid_level = 0
    tx2 = bpy.data.textures.new("crag2", "CLOUDS"); tx2.noise_scale = .35; dp2 = b.modifiers.new("dp2", "DISPLACE"); dp2.texture = tx2; dp2.strength = .07
    for nm in ("rm", "dp", "dp2"): bpy.ops.object.modifier_apply(modifier=nm)
    b.name = "coral"; return fin(b, "ex_bone")
def ex_coral():
    reset(); scene(sun=False); c = coral()
    bpy.ops.mesh.primitive_plane_add(size=1, location=(.55, 2.2, .0)); bar = active(); bar.scale = (.75, 3.4, 1); bar.rotation_euler = (math.pi / 2, 0, 0)
    fin(bar, emis_grad("ex_bar", (1., .45, .05, 1), (.35, .08, .9, 1), 1.4, "Y"), smooth=False)
    rings = []; orbs = []
    for k, (rx, rz, R) in enumerate(((1.15, .3, 2.05), (-.95, -.5, 1.75))):
        bpy.ops.mesh.primitive_torus_add(major_radius=R, minor_radius=.008, major_segments=256, minor_segments=8, rotation=(rx, 0, rz)); r = active(); fin(r, "ex_ring"); rings.append(r)
        bpy.ops.mesh.primitive_uv_sphere_add(segments=64, ring_count=32, radius=.2 - .05 * k); s = active(); fin(s, "ex_orb"); orbs.append((s, r, R))
    glass = []
    for loop in HOLES:   # a glass orb sitting in each open loop of the lattice, parented so it turns with the bone
        cen = sum((Vector(NODES[i]) for i in loop), Vector()) / len(loop)
        bpy.ops.mesh.primitive_uv_sphere_add(segments=64, ring_count=32, radius=.2 + .04 * len(loop) / 4, location=cen + Vector((0, -.05, 0))); g = active(); fin(g, "ex_glass"); g.parent = c; glass.append(g)
    cam, tgt = camera((.4, -8.6, .9), (0, 0, 0), 50); cam.data.dof.aperture_fstop = 6.3; n = RL.frames(16)
    def f(fr, b):
        a = math.tau * (fr - 1) / n; k = kick(b % 1)
        c.rotation_euler = (.15 * math.sin(a), .1 * math.sin(2 * a), a); c.keyframe_insert("rotation_euler", frame=fr)
        for j, (s, r, R) in enumerate(orbs):
            th = a * (1 if j == 0 else -2) + j * 2.1; p = Vector((math.cos(th) * R, math.sin(th) * R, 0)); p.rotate(r.rotation_euler)
            s.location = p; s.keyframe_insert("location", frame=fr)
        for j, g in enumerate(glass): sg = 1 + .06 * kick((b + j * .25) % 1); g.scale = (sg, sg, sg); g.keyframe_insert("scale", frame=fr)
        c.data.materials[0].node_tree.nodes["Principled BSDF"].inputs["Emission Strength"].default_value = 2.5 + 3.5 * k
        c.data.materials[0].node_tree.nodes["Principled BSDF"].inputs["Emission Strength"].keyframe_insert("default_value", frame=fr)
    RL.key_beats(n, f); render("ex_coral", n)


# ---------------- the lazy-susan wordmark medallion ----------------
import json
LOGOS = json.load(open(os.path.join(os.path.dirname(os.path.abspath(__file__)), "exit_logos.json")))
def word(key, name, depth):   # his wordmark as a filled, extruded, bevelled curve (poly splines; even-odd fill opens the counters)
    cu = bpy.data.curves.new(name, "CURVE"); cu.dimensions = "2D"; cu.fill_mode = "BOTH"; cu.extrude = depth; cu.bevel_depth = .035; cu.bevel_resolution = 4
    for poly in LOGOS[key]:
        sp = cu.splines.new("POLY"); sp.points.add(len(poly) - 1)
        for i, (x, y) in enumerate(poly): sp.points[i].co = (x * 1.02, y * 1.02, 0, 1)
        sp.use_cyclic_u = True
    o = bpy.data.objects.new(name, cu); bpy.context.collection.objects.link(o); return o
def ex_spin():   # round 4 (Clint 12/17: "looks like a PS1 game"; no plate, letters only; ribbon moves + morphs; infinite pool)
    # The free-standing chrome wordmark turns on its axis, dwelling face-on; at the edge-on instant (on the kick) the word swaps
    # (Sortof Yes <-> Vague Unit). The pool LIES: it reflects the other word (a twin visible to glossy rays only).
    # A drop falls off the letters into the pool on every bar's downbeat and rings run out from where it lands.
    # Behind: a 70s orange/violet sun on the horizon, a moving, twisting checker ribbon, an infinite black pool.
    reset(); scene(sun=False)
    sc = bpy.context.scene; w = sc.world.node_tree; bg = w.nodes["Background"]   # dusk sky: black overhead, deep violet at the horizon
    tc = w.nodes.new("ShaderNodeTexCoord"); sp = w.nodes.new("ShaderNodeSeparateXYZ"); w.links.new(tc.outputs["Generated"], sp.inputs[0])
    rg = w.nodes.new("ShaderNodeValToRGB"); E = rg.color_ramp.elements; E[0].position = 0.; E[0].color = (.1, .015, .09, 1); E[1].position = .26; E[1].color = (0, 0, 0, 1)
    w.links.new(sp.outputs[2], rg.inputs["Fac"]); w.links.new(rg.outputs["Color"], bg.inputs["Color"]); bg.inputs["Strength"].default_value = 1.
    bpy.data.objects["floor"].hide_render = True
    for k, (loc, wd, h, col, st) in enumerate((((-3.4, -2.6, 2.8), .7, 3.6, (1, .5, .15), 22.), ((3.6, -2.2, 2.0), .6, 3.8, (.7, .25, 1), 22.), ((0, -3.2, 4.4), 6., .5, (1, 1, 1), 20.),
                                               ((.6, -4.4, 1.0), 5., .3, (.25, .8, 1), 14.), ((-2.6, -3.6, .9), .45, 1.8, (1, .25, .7), 16.), ((-5.2, .3, 1.2), .5, 3., (1, .55, .2), 16.), ((5.2, .6, 1.2), .5, 3., (.6, .3, 1), 16.), ((2.4, -4., 3.2), 1.6, .3, (1, .92, .85), 18.),
                                               ((-1.2, -5., 1.4), .25, 2.6, (1, 1, 1), 16.), ((1.8, -5., .6), .2, 2.2, (1, 1, 1), 14.), ((-7.5, 1.6, 1.6), .6, 3.6, (1, .85, .7), 26.), ((7.5, 1.4, 1.6), .6, 3.6, (.75, .85, 1), 26.), ((3.8, -.6, 2.6), 2.5, .25, (.4, .9, 1), 14.), ((0, 3.6, 3.2), 4., .3, (1, .7, .4), 12.), ((0, -16, .9), 10., 4., (1, .6, .45), 2.2))):
        bpy.ops.mesh.primitive_plane_add(size=1, location=loc); bd = active(); bd.scale = (wd, h, 1)
        bd.rotation_euler = (-Vector(loc)).to_track_quat("Z", "Y").to_euler()   # each board faces the word; the camera never sees them
        fin(bd, emis_grad(f"board{k}", (*col, 1), (*col, 1), st), smooth=False); bd.visible_camera = False
    def lw(key, name, flip):   # thick letters, crisp small bevel
        o = word(key, name, .16); o.data.bevel_depth = .018; o.data.bevel_resolution = 6
        o.rotation_euler = (math.pi / 2, 0, math.pi if flip else 0); fin(o, "ex_chrome"); return o
    soy, vu = lw("soy", "soy", False), lw("vu", "vu", True)            # vu is built facing the back, so it reads right after a half turn
    piv = bpy.data.objects.new("piv", None); bpy.context.collection.objects.link(piv); piv.location = (0, 0, .25)
    for o in (soy, vu): o.parent = piv; o.visible_glossy = False         # the pool never sees the real word...
    piv2 = bpy.data.objects.new("piv2", None); bpy.context.collection.objects.link(piv2); piv2.location = (0, .45, .25)
    tsoy, tvu = lw("soy", "tsoy", False), lw("vu", "tvu", True)        # ...it sees a twin of the OTHER word, a hair behind
    for o in (tsoy, tvu): o.parent = piv2; o.visible_camera = False; o.visible_diffuse = False; o.visible_shadow = False; o.visible_transmission = False
    PZ = -.85
    bpy.ops.mesh.primitive_plane_add(size=600, location=(0, 0, PZ)); pool = active(); pool.name = "pool"
    imp = bpy.data.objects.new("impact", None); bpy.context.collection.objects.link(imp); imp.location = (.35, 0, PZ)
    fin(pool, pool_mat(imp), smooth=False)
    # the sun: a 70s banded disc half under the horizon, far back
    bpy.ops.mesh.primitive_circle_add(vertices=160, radius=6.5, fill_type="NGON", location=(0, 80, PZ - .6), rotation=(math.pi / 2, 0, 0)); sun = active(); sun.name = "sun"
    fin(sun, sun_mat(), smooth=False)
    bpy.ops.mesh.primitive_circle_add(vertices=160, radius=9., fill_type="NGON", location=(0, 81, PZ - .3), rotation=(math.pi / 2, 0, 0)); halo = active()
    fin(halo, halo_mat(), smooth=False); halo.visible_glossy = True
    # the ribbon: a long strip arcing behind the word that twists, waves and scrolls its checker
    bpy.ops.mesh.primitive_plane_add(size=1, location=(0, 5.5, 1.6)); rb = active(); rb.scale = (22, 1.2, 1); rb.rotation_euler = (math.pi / 2 - .35, -.1, 0)
    bpy.ops.object.transform_apply(scale=True); sd = rb.modifiers.new("sd", "SUBSURF"); sd.subdivision_type = "SIMPLE"; sd.levels = 6; sd.render_levels = 6
    tw = rb.modifiers.new("tw", "SIMPLE_DEFORM"); tw.deform_method = "TWIST"; tw.deform_axis = "X"
    ac = rb.modifiers.new("ac", "SIMPLE_DEFORM"); ac.deform_method = "BEND"; ac.deform_axis = "Y"; ac.angle = 1.1   # arches over the word
    wt = bpy.data.textures.new("rw", "CLOUDS"); wt.noise_scale = 1.6; ds = rb.modifiers.new("ds", "DISPLACE"); ds.texture = wt; ds.strength = .35; ds.texture_coords = "OBJECT"
    dso = bpy.data.objects.new("rwo", None); bpy.context.collection.objects.link(dso); ds.texture_coords_object = dso
    fin(rb, checker_mat(), smooth=True); CK = rb.data.materials[0].node_tree.nodes["scroll"].outputs[0]
    # the drop
    bpy.ops.mesh.primitive_uv_sphere_add(segments=48, ring_count=24, radius=.075, location=(.35, 0, -.6)); bead = active(); fin(bead, "ex_chrome")
    # light linking: the light boards and studio panels light only the letters (and their twins + the drop), so the mirror pool
    # never shows them as posts; the pool only reflects the sky, the sun, the ribbon and the lying twin.
    lit = bpy.data.collections.new("lit"); bpy.context.scene.collection.children.link(lit)
    for o in (soy, vu, tsoy, tvu, bead): lit.objects.link(o)
    for o in bpy.data.objects:
        if o.type == "MESH" and (o.name.startswith("Plane") or o.name.startswith("p")) and o.name != "pool":
            o.light_linking.receiver_collection = lit
        if o.type == "LIGHT": o.light_linking.receiver_collection = lit
    bpy.data.objects["pBack"].hide_render = True
    cam, tgt = camera((0, -12.5, .05), (0, 0, -.72), 42); cam.data.dof.aperture_fstop = 5.6; n = RL.frames(32)
    PN = pool.data.materials[0].node_tree.nodes; PH, FD = PN["phase"].outputs[0], PN["fade"].outputs[0]
    def f(fr, b):
        u = (fr - 1) / n; a = math.tau * u; half = b / 16; k = int(half); x = half - k
        e = x * x * x * (x * (x * 6 - 15) + 10)   # smootherstep: dwells facing camera, the edge passes fast (beat 8 of each half, a kick)
        ang = math.pi * (k + e); piv.rotation_euler = (0, 0, ang + .03 * math.sin(a)); piv.keyframe_insert("rotation_euler", frame=fr)
        piv2.rotation_euler = piv.rotation_euler; piv2.keyframe_insert("rotation_euler", frame=fr)
        z = .25 + .06 * math.sin(a * 2); piv.location = (0, 0, z); piv2.location = (0, .45, z)
        piv.keyframe_insert("location", frame=fr); piv2.keyframe_insert("location", frame=fr)
        front = (math.cos(ang) > 0)   # word swap at edge-on
        for o, vis in ((soy, front), (vu, not front), (tsoy, not front), (tvu, front)): o.hide_render = not vis; o.keyframe_insert("hide_render", frame=fr)
        bb = b % 4   # a drop per bar: forms under the letters (beats 0-2), lets go on beat 3, hits the pool on the next downbeat
        if bb < 3: db = bb / 3; bead.location = (.35, 0, -.52 - .06 * db); s_ = .2 + .8 * db
        else: q = bb - 3; bead.location = (.35, 0, -.58 - (-.54 - PZ) * q * q); s_ = 1.
        bead.scale = (s_ * .9, s_ * .9, s_ * (1.1 + .4 * (bb >= 3))); bead.keyframe_insert("location", frame=fr); bead.keyframe_insert("scale", frame=fr)
        age = b % 4; PH.default_value = age; PH.keyframe_insert("default_value", frame=fr); FD.default_value = math.exp(-age * .3); FD.keyframe_insert("default_value", frame=fr)
        tw.angle = 1.4 + 1.0 * math.sin(a); tw.keyframe_insert("angle", frame=fr)
        ac.angle = 1.1 + .25 * math.sin(a * 2 + 1.); ac.keyframe_insert("angle", frame=fr)
        dso.location = (1.2 * math.cos(a), 1.2 * math.sin(a), 0); dso.keyframe_insert("location", frame=fr)
        CK.default_value = u * 2; CK.keyframe_insert("default_value", frame=fr)   # the checker scrolls two whole tiles per loop (seamless)
    RL.key_beats(n, f)
    for o in bpy.data.objects:
        ad = o.animation_data
        if ad and ad.action and hasattr(ad.action, "fcurves"):
            for fc in ad.action.fcurves:
                for kp in fc.keyframe_points: kp.interpolation = "CONSTANT" if fc.data_path == "hide_render" else "LINEAR"
    render("ex_spin", n)
def pool_mat(imp):   # infinite black water: mirror-glossy, rings run out from where the drop lands (texture space = the impact empty)
    m = bpy.data.materials.new("ex_pool"); m.use_nodes = True; N, L = nodes(m); b = bsdf(m); setp(b, Base=(.004, .004, .006, 1), Rough=.02, Coat=1)
    tc = N.new("ShaderNodeTexCoord"); tc.object = imp; sp = N.new("ShaderNodeSeparateXYZ"); L.new(tc.outputs["Object"], sp.inputs[0])
    cx = N.new("ShaderNodeCombineXYZ"); L.new(sp.outputs[0], cx.inputs[0]); L.new(sp.outputs[1], cx.inputs[1]); ln = N.new("ShaderNodeVectorMath"); ln.operation = "LENGTH"; L.new(cx.outputs[0], ln.inputs[0])
    ph = N.new("ShaderNodeValue"); ph.name = "phase"; fd = N.new("ShaderNodeValue"); fd.name = "fade"
    def op(o, a, b_):
        n_ = N.new("ShaderNodeMath"); n_.operation = o
        for i, v in enumerate((a, b_)):
            if isinstance(v, (int, float)): n_.inputs[i].default_value = v
            else: L.new(v, n_.inputs[i])
        return n_.outputs[0]
    front = op("MULTIPLY", ph.outputs[0], 2.4)                        # ring front radius grows .9 units per beat
    x = op("SUBTRACT", front, ln.outputs["Value"])                    # distance behind the front
    inside = op("GREATER_THAN", x, 0.)
    wave = op("SINE", op("MULTIPLY", x, 9.), 0.)
    env_ = op("MULTIPLY", op("MULTIPLY", inside, fd.outputs[0]), op("POWER", op("MAXIMUM", op("SUBTRACT", 1., op("MULTIPLY", x, .28)), 0.), 2.))
    h = op("MULTIPLY", wave, env_)
    nz = N.new("ShaderNodeTexNoise"); nz.inputs["Scale"].default_value = .8; nz.inputs["Detail"].default_value = 3; L.new(tc.outputs["Object"], nz.inputs["Vector"])
    hh = op("ADD", h, op("MULTIPLY", nz.outputs["Fac"], .6))
    bp = N.new("ShaderNodeBump"); bp.inputs["Strength"].default_value = .6; bp.inputs["Distance"].default_value = .05; L.new(hh, bp.inputs["Height"]); L.new(bp.outputs["Normal"], b.inputs["Normal"])
    if "Coat Normal" in b.inputs: L.new(bp.outputs["Normal"], b.inputs["Coat Normal"])
    hue = N.new("ShaderNodeValToRGB"); H = hue.color_ramp.elements; H[0].color = (1., .3, .85, 1); H[1].color = (.25, .5, 1., 1); h2 = H.new(.5); h2.color = (1., .5, .12, 1)
    L.new(op("MULTIPLY", ln.outputs["Value"], .4), hue.inputs["Fac"])
    crest = op("MULTIPLY", op("POWER", op("MAXIMUM", h, 0.), 3.), 2.5)   # thin holo crests on the ring peaks
    em = N.new("ShaderNodeMix"); em.data_type = "RGBA"; em.blend_type = "MULTIPLY"; em.inputs["Factor"].default_value = 1
    L.new(hue.outputs["Color"], em.inputs[6]); cc = N.new("ShaderNodeCombineColor"); L.new(crest, cc.inputs[0]); L.new(crest, cc.inputs[1]); L.new(crest, cc.inputs[2]); L.new(cc.outputs[0], em.inputs[7])
    L.new(em.outputs[2], b.inputs["Emission Color"]); b.inputs["Emission Strength"].default_value = 7.
    return m
def sun_mat():   # 70s sun: orange top to violet bottom, black bands cut through the lower half (thinner as they rise)
    m = bpy.data.materials.new("ex_sun"); m.use_nodes = True; N = m.node_tree.nodes; L = m.node_tree.links; N.clear()
    out = N.new("ShaderNodeOutputMaterial"); e = N.new("ShaderNodeEmission"); e.inputs["Strength"].default_value = .95
    tc = N.new("ShaderNodeTexCoord"); sp = N.new("ShaderNodeSeparateXYZ"); L.new(tc.outputs["Generated"], sp.inputs[0])
    r = N.new("ShaderNodeValToRGB"); R_ = r.color_ramp.elements; R_[0].color = (.45, .06, .9, 1); R_[1].color = (1., .62, .12, 1); r2 = R_.new(.55); r2.color = (1., .25, .3, 1)
    L.new(sp.outputs[1], r.inputs["Fac"])
    def op(o, a, b_):
        n_ = N.new("ShaderNodeMath"); n_.operation = o
        for i, v in enumerate((a, b_)):
            if isinstance(v, (int, float)): n_.inputs[i].default_value = v
            else: L.new(v, n_.inputs[i])
        return n_.outputs[0]
    y = sp.outputs[1]; band = op("FRACT", op("MULTIPLY", y, 9.), 0.)
    cut = op("LESS_THAN", band, op("MULTIPLY", op("MAXIMUM", op("SUBTRACT", .55, y), 0.), 1.1))   # bands only below the middle, widening downward
    keep = op("SUBTRACT", 1., cut)
    mx = N.new("ShaderNodeMix"); mx.data_type = "RGBA"; mx.blend_type = "MULTIPLY"; mx.inputs["Factor"].default_value = 1
    L.new(r.outputs["Color"], mx.inputs[6]); cc = N.new("ShaderNodeCombineColor"); L.new(keep, cc.inputs[0]); L.new(keep, cc.inputs[1]); L.new(keep, cc.inputs[2]); L.new(cc.outputs[0], mx.inputs[7])
    L.new(mx.outputs[2], e.inputs["Color"]); L.new(e.outputs[0], out.inputs["Surface"]); return m
def halo_mat():   # soft warm glow around the sun, fading out (transparent edge)
    m = bpy.data.materials.new("ex_halo"); m.use_nodes = True; N = m.node_tree.nodes; L = m.node_tree.links; N.clear()
    out = N.new("ShaderNodeOutputMaterial"); e = N.new("ShaderNodeEmission"); e.inputs["Color"].default_value = (1., .3, .25, 1)
    tc = N.new("ShaderNodeTexCoord"); g = N.new("ShaderNodeTexGradient"); g.gradient_type = "SPHERICAL"; L.new(tc.outputs["Object"], g.inputs["Vector"])
    mp = N.new("ShaderNodeMapRange"); mp.inputs["From Min"].default_value = 0.; mp.inputs["From Max"].default_value = 1.; mp.inputs["To Max"].default_value = .55
    L.new(g.outputs["Fac"], mp.inputs["Value"]); pw = N.new("ShaderNodeMath"); pw.operation = "POWER"; pw.inputs[1].default_value = 3.; L.new(mp.outputs[0], pw.inputs[0])
    tr = N.new("ShaderNodeBsdfTransparent"); mx = N.new("ShaderNodeMixShader"); L.new(pw.outputs[0], mx.inputs[0]); L.new(tr.outputs[0], mx.inputs[1]); L.new(e.outputs[0], mx.inputs[2])
    L.new(mx.outputs[0], out.inputs["Surface"]); return m
def checker_mat():   # warped pink/orange checker on black, emissive like his ref
    m = bpy.data.materials.new("ex_chk"); m.use_nodes = True; N, L = nodes(m); b = bsdf(m); setp(b, Base=(0, 0, 0, 1), Rough=.3)
    tc = N.new("ShaderNodeTexCoord"); ck = N.new("ShaderNodeTexChecker"); ck.inputs["Scale"].default_value = 4.; ck.inputs["Color2"].default_value = (0, 0, 0, 1)
    gr = N.new("ShaderNodeValToRGB"); G = gr.color_ramp.elements; G[0].color = (1., .15, .7, 1); G[1].color = (1., .4, .05, 1)
    sp = N.new("ShaderNodeSeparateXYZ"); L.new(tc.outputs["UV"], sp.inputs[0]); L.new(sp.outputs[0], gr.inputs["Fac"]); L.new(gr.outputs["Color"], ck.inputs["Color1"])
    sv = N.new("ShaderNodeValue"); sv.name = "scroll"; mp = N.new("ShaderNodeMapping"); L.new(tc.outputs["UV"], mp.inputs["Vector"])
    cxyz = N.new("ShaderNodeCombineXYZ"); dv = N.new("ShaderNodeMath"); dv.operation = "DIVIDE"; dv.inputs[1].default_value = 4.; L.new(sv.outputs[0], dv.inputs[0]); L.new(dv.outputs[0], cxyz.inputs[0]); L.new(cxyz.outputs[0], mp.inputs["Location"]); mp.inputs["Scale"].default_value = (18., 1., 1.)
    L.new(mp.outputs["Vector"], ck.inputs["Vector"]); L.new(ck.outputs["Color"], b.inputs["Emission Color"]); b.inputs["Emission Strength"].default_value = 3.; return m

SHOTS = dict(ex_coral=ex_coral, ex_spin=ex_spin)
if __name__ == "__main__":
    for s in (args or list(SHOTS)): SHOTS[s]()
