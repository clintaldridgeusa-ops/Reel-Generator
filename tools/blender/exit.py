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
def ex_spin():
    reset(); scene(sun=False)
    bpy.data.materials["pLeft"].node_tree.nodes["Emission"].inputs["Strength"].default_value = 6.   # light boards out of shot: the chrome lives on them
    for k, (loc, w, h, col, st) in enumerate((((-3.2, -2.2, 2.6), .5, 3.2, (1, .45, .1), 14.), ((3.4, -1.8, 1.8), .45, 3.4, (.75, .2, 1), 14.), ((0, -2.6, 4.), 5., .35, (1, 1, 1), 12.),
                                               ((.6, -3.4, -1.6), 4., .3, (.2, .7, 1), 10.), ((-2.4, -3.2, -.4), .35, 1.4, (1, .2, .65), 12.), ((2.2, -3.4, 3.), 1.2, .25, (1, .9, .8), 12.), ((0, -14, .7), 9., 5., (1, .5, .35), 1.6))):
        bpy.ops.mesh.primitive_plane_add(size=1, location=loc); bd = active(); bd.scale = (w, h, 1)
        bd.rotation_euler = (-Vector(loc)).to_track_quat("Z", "Y").to_euler()   # each board faces the medallion; the camera never sees them
        fin(bd, emis_grad(f"board{k}", (*col, 1), (*col, 1), st), smooth=False); bd.visible_camera = False
    # the medallion: a rounded chrome plate, Sortof Yes raised on the front, Vague Unit on the back (built to read from its own side)
    cu = bpy.data.curves.new("plate", "CURVE"); cu.dimensions = "2D"; cu.fill_mode = "BOTH"; cu.extrude = .085; cu.bevel_depth = .04; cu.bevel_resolution = 6
    sp = cu.splines.new("POLY"); pts = []
    for q in range(4):   # a pill: rounded rectangle 4.5 x 2.2, corner radius .55
        cx, cy = (1.75 if q in (0, 3) else -1.75), (.62 if q < 2 else -.62)
        for i in range(17): a = (q * 90 + i * 90 / 16) * math.pi / 180; pts.append((cx + .62 * math.cos(a), cy + .62 * math.sin(a)))
    sp.points.add(len(pts) - 1)
    for i, (x, y) in enumerate(pts): sp.points[i].co = (x, y, 0, 1)
    sp.use_cyclic_u = True; pl = bpy.data.objects.new("plate", cu); bpy.context.collection.objects.link(pl); pl.rotation_euler = (math.pi / 2, 0, 0); fin(pl, "ex_plate")
    front = word("soy", "soy", .1); front.rotation_euler = (math.pi / 2, 0, 0); front.location = (0, -.15, 0); fin(front, "ex_chrome")
    back = word("vu", "vu", .1); back.rotation_euler = (math.pi / 2, 0, math.pi); back.location = (0, .15, 0); fin(back, "ex_chrome")
    piv = bpy.data.objects.new("piv", None); bpy.context.collection.objects.link(piv)
    for o in (pl, front, back): o.parent = piv
    piv.location = (0, 0, .15)
    # behind: the holo ripple pool (a drip falls into it) and a warped checker ribbon
    bpy.ops.mesh.primitive_plane_add(size=1, location=(0, 2, -2.2)); pool = active(); pool.scale = (9, 9, 1); fin(pool, pool_mat(), smooth=False)
    bpy.ops.mesh.primitive_cone_add(vertices=32, radius1=.012, radius2=.05, depth=.32, location=(0, 0, -1.43)); drip = active(); fin(drip, "ex_chrome")   # the medallion drips off its axis
    bpy.ops.mesh.primitive_uv_sphere_add(segments=48, ring_count=24, radius=.06, location=(0, 0, -1.6)); bead = active(); fin(bead, "ex_chrome")
    bpy.ops.mesh.primitive_plane_add(size=1, location=(-3.3, 2.6, -.35)); rb = active(); rb.scale = (3.6, 1.3, 1); rb.rotation_euler = (math.pi / 2 - .15, .25, .2)
    bpy.ops.object.transform_apply(scale=True); sd = rb.modifiers.new("sd", "SUBSURF"); sd.subdivision_type = "SIMPLE"; sd.levels = 5; sd.render_levels = 5
    wv = rb.modifiers.new("wv", "SIMPLE_DEFORM"); wv.deform_method = "TWIST"; wv.angle = 1.2; wv.deform_axis = "X"; fin(rb, checker_mat(), smooth=True)
    cam, tgt = camera((0, -14, .9) if not os.environ.get("EXDBG") else (0, -22, 6), (0, 0, -.05), 55); cam.data.dof.aperture_fstop = 4; n = RL.frames(32)
    P = pool.data.materials[0].node_tree.nodes["phase"].outputs[0]
    def f(fr, b):
        u = (fr - 1) / n; a = math.tau * u; half = b / 16; k = int(half); x = half - k
        e = x * x * x * (x * (x * 6 - 15) + 10)   # smootherstep: dwells facing camera, the edge passes fast mid-turn (on beat 8, a kick)
        piv.rotation_euler = (0, 0, math.pi * (k + e) + .04 * math.sin(a)); piv.keyframe_insert("rotation_euler", frame=fr)
        piv.location = (0, 0, .15 + .05 * math.sin(a * 2)); piv.keyframe_insert("location", frame=fr)
        P.default_value = 8 * u; P.keyframe_insert("default_value", frame=fr)            # ripples run outward, 8 whole cycles per loop
        db = (b % 4) / 4; bead.location = (0, 0, -1.55 - .55 * db * db); sb_ = .3 + .7 * min(1, db * 3); bead.scale = (sb_, sb_, sb_); bead.keyframe_insert("scale", frame=fr); bead.keyframe_insert("location", frame=fr)   # a bead falls down the drip every bar
        rb.rotation_euler = (math.pi / 2 - .2 + .05 * math.sin(a), .3 + .06 * math.sin(a * 2), .25); rb.keyframe_insert("rotation_euler", frame=fr)
    RL.key_beats(n, f)
    for o in (piv, bead): 
        for fc in (o.animation_data.action.fcurves if hasattr(o.animation_data.action, "fcurves") else []):
            for kp in fc.keyframe_points: kp.interpolation = "LINEAR"
    render("ex_spin", n)
def pool_mat():   # glossy black water with holo rings running out from the drip; the phase value is keyed
    m = bpy.data.materials.new("ex_pool"); m.use_nodes = True; N, L = nodes(m); b = bsdf(m); setp(b, Base=(.01, .01, .012, 1), Rough=.08, Coat=1)
    tc = N.new("ShaderNodeTexCoord"); sp = N.new("ShaderNodeSeparateXYZ"); L.new(tc.outputs["Object"], sp.inputs[0])
    mx = N.new("ShaderNodeMath"); mx.operation = "SUBTRACT"; mx.inputs[1].default_value = 0.; L.new(sp.outputs[0], mx.inputs[0])
    my = N.new("ShaderNodeMath"); my.operation = "SUBTRACT"; my.inputs[1].default_value = -.222; L.new(sp.outputs[1], my.inputs[0])
    cx = N.new("ShaderNodeCombineXYZ"); L.new(mx.outputs[0], cx.inputs[0]); L.new(my.outputs[0], cx.inputs[1]); ln = N.new("ShaderNodeVectorMath"); ln.operation = "LENGTH"; L.new(cx.outputs[0], ln.inputs[0])
    ph = N.new("ShaderNodeValue"); ph.name = "phase"
    sc = N.new("ShaderNodeMath"); sc.operation = "MULTIPLY"; sc.inputs[1].default_value = 34; L.new(ln.outputs["Value"], sc.inputs[0])
    sub = N.new("ShaderNodeMath"); sub.operation = "SUBTRACT"; L.new(sc.outputs[0], sub.inputs[0]); L.new(ph.outputs[0], sub.inputs[1])
    fr_ = N.new("ShaderNodeMath"); fr_.operation = "FRACT"; L.new(sub.outputs[0], fr_.inputs[0])
    rg = N.new("ShaderNodeValToRGB"); E = rg.color_ramp.elements; E[0].position = .0; E[0].color = (0, 0, 0, 1); E[1].position = .12; E[1].color = (0, 0, 0, 1)
    e2 = E.new(.05); e2.color = (1., .2, .75, 1); L.new(fr_.outputs[0], rg.inputs["Fac"])
    hue = N.new("ShaderNodeValToRGB"); H = hue.color_ramp.elements; H[0].color = (1., .25, .8, 1); H[1].color = (.2, .45, 1., 1); h2 = H.new(.6); h2.color = (1., .5, .1, 1)
    L.new(ln.outputs["Value"], hue.inputs["Fac"]); mul = N.new("ShaderNodeMix"); mul.data_type = "RGBA"; mul.blend_type = "MULTIPLY"; mul.inputs["Factor"].default_value = 1
    L.new(rg.outputs["Color"], mul.inputs[6]); L.new(hue.outputs["Color"], mul.inputs[7]); L.new(mul.outputs[2], b.inputs["Emission Color"]); b.inputs["Emission Strength"].default_value = 3.
    return m
def checker_mat():   # warped pink/orange checker on black, emissive like his ref
    m = bpy.data.materials.new("ex_chk"); m.use_nodes = True; N, L = nodes(m); b = bsdf(m); setp(b, Base=(0, 0, 0, 1), Rough=.3)
    tc = N.new("ShaderNodeTexCoord"); ck = N.new("ShaderNodeTexChecker"); ck.inputs["Scale"].default_value = 9; ck.inputs["Color2"].default_value = (0, 0, 0, 1)
    gr = N.new("ShaderNodeValToRGB"); G = gr.color_ramp.elements; G[0].color = (1., .15, .7, 1); G[1].color = (1., .4, .05, 1)
    sp = N.new("ShaderNodeSeparateXYZ"); L.new(tc.outputs["UV"], sp.inputs[0]); L.new(sp.outputs[0], gr.inputs["Fac"]); L.new(gr.outputs["Color"], ck.inputs["Color1"])
    L.new(tc.outputs["UV"], ck.inputs["Vector"]); L.new(ck.outputs["Color"], b.inputs["Emission Color"]); b.inputs["Emission Strength"].default_value = 2.2; return m

SHOTS = dict(ex_coral=ex_coral, ex_spin=ex_spin)
if __name__ == "__main__":
    for s in (args or list(SHOTS)): SHOTS[s]()
