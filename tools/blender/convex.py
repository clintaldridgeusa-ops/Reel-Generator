# Convex (A3) film clips (Dec 2026): THE CONVEX ASSEMBLY, an impossible optical organism of eight nested layers on one
# optical axis (outer lens, porous shell, capillary ring, checker sphere, ferrofluid spike layer, resonant rings, hot core,
# meniscus cap), in iridescent thin-film glass, black chrome and ferrofluid, orange key + violet rim on black.
# Our own design; Clint's exploded-assembly sheets set the mood only (no text, layouts or shapes copied).
# Run:  blender -b -P tools/blender/convex.py -- --gpu [shot ...]      (preview here: python ... --preview)
# Shots: cx_loop (8 beats, breathing), cx_drop (4-beat one-shot: blows apart, hangs, slams back), cx_dive (16-beat one-shot down
#        the axis into the core), cx_ferro (8-beat ferrofluid crown macro), cx_torus (8-beat glass flower), cx_funnel (8-beat checker
#        sphere in a checker funnel). All beat-locked at the track's tempo (143 BPM).
import bpy, bmesh, math, os, sys, random
from mathutils import Vector
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import render_loops as RL
from render_loops import setp, bsdf, nodes, camera, render, ob, bloom
RL.BPM = 143.0
ARGV = RL.ARGV; args = [a for a in ARGV if not a.startswith("--")]
OR, VI = (1.0, .38, .06, 1), (.42, .16, 1.0, 1)

def reset(): bpy.ops.wm.read_factory_settings(use_empty=True)
def active(): return bpy.context.active_object
def M(name):
    m = bpy.data.materials.get(name)
    if m: return m
    m = bpy.data.materials.new(name); m.use_nodes = True; b = bsdf(m); N, L = nodes(m)
    if name == "cx_glass":     # iridescent thin-film glass
        setp(b, Base=(1, 1, 1, 1), Rough=.02, Trans=1, IOR=1.5)
        for k, v in (("Thin Film Thickness", 420.), ("Thin Film IOR", 1.38)):
            if k in b.inputs: b.inputs[k].default_value = v
    elif name == "cx_glass2":  # thicker, faintly violet glass for the cap
        setp(b, Base=(.92, .88, 1, 1), Rough=.03, Trans=1, IOR=1.45)
        if "Thin Film Thickness" in b.inputs: b.inputs["Thin Film Thickness"].default_value = 620.
    elif name == "cx_chrome": setp(b, Base=(.55, .55, .58, 1), Metal=1, Rough=.06)
    elif name == "cx_iri":     # iridescent metal (porous shell)
        setp(b, Base=(.7, .7, .74, 1), Metal=1, Rough=.08)
        if "Thin Film Thickness" in b.inputs: b.inputs["Thin Film Thickness"].default_value = 330.; b.inputs["Thin Film IOR"].default_value = 1.5
    elif name == "cx_ferro": setp(b, Base=(.012, .012, .014, 1), Metal=.85, Rough=.04, Coat=1, **{"Coat Roughness": .02})
    elif name == "cx_check":   # checker sphere: glossy black/white checker on its UVs
        setp(b, Rough=.12, Coat=1, **{"Coat Roughness": .03}); ck = N.new("ShaderNodeTexChecker"); ck.inputs["Scale"].default_value = 16
        ck.inputs["Color1"].default_value = (.85, .85, .85, 1); ck.inputs["Color2"].default_value = (.01, .01, .01, 1)
        tc = N.new("ShaderNodeTexCoord"); L.new(tc.outputs["UV"], ck.inputs["Vector"]); L.new(ck.outputs["Color"], b.inputs["Base Color"])
    elif name == "cx_ring":    # dark metal ring with glowing orange grooves
        setp(b, Base=(.05, .05, .055, 1), Metal=1, Rough=.18, Emis=OR, EmisS=0)
        w = N.new("ShaderNodeTexWave"); w.wave_type = "RINGS"; w.inputs["Scale"].default_value = 5; tc = N.new("ShaderNodeTexCoord"); L.new(tc.outputs["Object"], w.inputs["Vector"])
        r = N.new("ShaderNodeMapRange"); r.inputs["From Min"].default_value = .82; r.inputs["From Max"].default_value = .98; L.new(w.outputs["Fac"], r.inputs["Value"])
        g = N.new("ShaderNodeMath"); g.operation = "MULTIPLY"; g.inputs[1].default_value = 3; g.name = "Glow"; L.new(r.outputs["Result"], g.inputs[0]); L.new(g.outputs[0], b.inputs["Emission Strength"])
    elif name == "cx_core":    # the hot core: orange plasma veined with violet
        N.clear(); out = N.new("ShaderNodeOutputMaterial"); e = N.new("ShaderNodeEmission"); e.name = "Core"; e.inputs["Strength"].default_value = 6
        nz = N.new("ShaderNodeTexNoise"); nz.inputs["Scale"].default_value = 3.5; nz.inputs["Detail"].default_value = 8; nz.name = "Plasma"
        vor = N.new("ShaderNodeTexVoronoi"); vor.feature = "DISTANCE_TO_EDGE"; vor.inputs["Scale"].default_value = 6
        tc = N.new("ShaderNodeTexCoord"); L.new(tc.outputs["Object"], nz.inputs["Vector"]); L.new(nz.outputs["Color"], vor.inputs["Vector"])
        vr = N.new("ShaderNodeMapRange"); vr.inputs["From Min"].default_value = .05; vr.inputs["From Max"].default_value = .0; L.new(vor.outputs["Distance"], vr.inputs["Value"])
        cr = N.new("ShaderNodeValToRGB"); cr.color_ramp.elements[0].color = (1., .09, .0, 1); cr.color_ramp.elements[1].color = (.35, .06, 1., 1)
        L.new(vr.outputs["Result"], cr.inputs["Fac"]); L.new(cr.outputs["Color"], e.inputs["Color"]); L.new(e.outputs[0], out.inputs["Surface"])
    elif name == "cx_floor": setp(b, Base=(.003, .003, .004, 1), Rough=.2, Coat=.6, **{"Coat Roughness": .05})
    return m
def fin(o, m, sub=0, smooth=True):
    o.data.materials.clear(); o.data.materials.append(M(m))
    if sub: md = o.modifiers.new("s", "SUBSURF"); md.levels = md.render_levels = sub
    if smooth:
        for p in o.data.polygons: p.use_smooth = True
    return o
def empty(name, loc=(0, 0, 0)):
    o = bpy.data.objects.new(name, None); bpy.context.collection.objects.link(o); o.location = loc; return o
def parent(o, p): o.parent = p
def lens(name, R, thick, m, front=1, back=1):
    """biconvex / plano-convex / meniscus lens as a squashed sphere, axis = X"""
    bpy.ops.mesh.primitive_uv_sphere_add(segments=96, ring_count=48, radius=1); o = active(); o.name = name
    bm = bmesh.new(); bm.from_mesh(o.data)
    for v in bm.verts:
        x = v.co.x; v.co.y *= R; v.co.z *= R; v.co.x = thick * (x * (front if x < 0 else back))
    bm.to_mesh(o.data); bm.free(); return fin(o, m)
def porous_shell(name, R, m, half=True, sub=3, keep=.62):
    """shell full of rounded holes: inset every face of an ico sphere, drop the centres, thicken, smooth"""
    bpy.ops.mesh.primitive_ico_sphere_add(subdivisions=sub, radius=R); o = active(); o.name = name
    bm = bmesh.new(); bm.from_mesh(o.data)
    if half: bmesh.ops.delete(bm, geom=[f for f in bm.faces if f.calc_center_median().x > R * .05], context="FACES")
    orig = list(bm.faces); bmesh.ops.inset_individual(bm, faces=orig, thickness=R * .055 * (4 / (sub + 1)), use_even_offset=True)
    bmesh.ops.delete(bm, geom=orig, context="FACES")   # the inset faces are the holes
    bm.to_mesh(o.data); bm.free()
    so = o.modifiers.new("so", "SOLIDIFY"); so.thickness = R * .035; so.offset = 0
    return fin(o, m, sub=2)
def spike_mesh(name, R, n_sp=70, h=.42, w=.16, half=False):
    """ferrofluid: a smooth ball whose shape key 'spikes' raises a Rosensweig lattice of cones (Fibonacci directions)"""
    bpy.ops.mesh.primitive_ico_sphere_add(subdivisions=6, radius=R); o = active(); o.name = name
    if half:
        bm = bmesh.new(); bm.from_mesh(o.data); bmesh.ops.delete(bm, geom=[v for v in bm.verts if v.co.x > R * .2], context="VERTS"); bm.to_mesh(o.data); bm.free()
    dirs = []
    for k in range(n_sp):
        y = 1 - (k + .5) / n_sp * 2; r = math.sqrt(1 - y * y); a = k * 2.39996; dirs.append(Vector((math.cos(a) * r, y, math.sin(a) * r)))
    o.shape_key_add(name="Basis"); sk = o.shape_key_add(name="spikes")
    for i, v in enumerate(o.data.vertices):
        d = v.co.normalized(); bump = 0.
        for q in dirs:   # smooth sum of narrow cones: no creases where two spikes' territories meet
            c = q.dot(d)
            if c > math.cos(w): ang = math.acos(min(1., c)); bump += h * (1 - ang / w) ** 2.6
        sk.data[i].co = v.co + d * bump * R
    return fin(o, "cx_ferro")

def assembly():
    """eight layers on the X axis, each under its own empty (L0..L7) so shots can explode them"""
    root = empty("cx"); root.location = (0, 0, 1.45); L = []
    for i in range(8): e = empty(f"L{i}"); parent(e, root); L.append(e)
    o = lens("cx_lens", .95, .26, "cx_glass"); parent(o, L[0])                                          # 1 outer biconvex lens
    o = porous_shell("cx_shell", .9, "cx_iri", sub=2); o.rotation_euler = (0, 0, 0); parent(o, L[1])          # 2 porous half shell (opens toward the core)
    bpy.ops.mesh.primitive_cylinder_add(vertices=64, radius=.82, depth=.22, rotation=(0, math.pi / 2, 0)); o = active(); o.name = "cx_cap_ring"
    bm = bmesh.new(); bm.from_mesh(o.data); bmesh.ops.subdivide_edges(bm, edges=[e for e in bm.edges if abs(e.verts[0].co.z - e.verts[1].co.z) > .1], cuts=5); bm.to_mesh(o.data); bm.free()
    wf = o.modifiers.new("wf", "WIREFRAME"); wf.thickness = .018; fin(o, "cx_chrome", sub=1); parent(o, L[2])   # 3 woven capillary ring
    bpy.ops.mesh.primitive_uv_sphere_add(segments=64, ring_count=32, radius=.5); o = active(); o.name = "cx_check"; o.rotation_euler = (0, math.pi / 2, 0); fin(o, "cx_check"); parent(o, L[3])   # 4 checker sphere
    o = spike_mesh("cx_spk", .58, n_sp=60, h=.75, w=.2); parent(o, L[4])                                # 5 ferrofluid spike ball
    for k, (R, r) in enumerate(((.88, .03), (.74, .045), (.6, .028))):                                 # 6 resonant rings
        bpy.ops.mesh.primitive_torus_add(major_radius=R, minor_radius=r, major_segments=128, minor_segments=16, rotation=(0, math.pi / 2, 0)); o = active(); o.name = f"cx_ring{k}"
        fin(o, "cx_ring"); parent(o, L[5])
    bpy.ops.mesh.primitive_uv_sphere_add(segments=64, ring_count=32, radius=.34); o = active(); o.name = "cx_core"; fin(o, "cx_core"); parent(o, L[6])   # 7 hot core
    o = lens("cx_coreglass", .46, .46, "cx_glass"); parent(o, L[6])                                    #   in a glass bubble
    pl = bpy.data.lights.new("coreL", "POINT"); pl.energy = 25; pl.color = OR[:3]; pl.shadow_soft_size = .3; lo = bpy.data.objects.new("coreL", pl); bpy.context.collection.objects.link(lo); parent(lo, L[6])
    o = lens("cx_capl", 1.0, .3, "cx_glass2", front=.35, back=1.); parent(o, L[7])                      # 8 meniscus cap
    return root, L
GAP = [-4.6, -3.3, -2.25, -1.2, 0., 1.15, 2.2, 3.5]   # exploded x of each layer (assembled = scaled toward 0)
def place(L, ex):
    for i, e in enumerate(L): e.location = (GAP[i] * ex, 0, 0)

def scene(accent=OR):
    RL.studio(accent=accent)
    for nm, v in (("pFront", 1.1), ("pTop", 4.5), ("pLeft", 2.2), ("pRight", 2.4), ("pBack", .2)):
        bpy.data.materials[nm].node_tree.nodes["Emission"].inputs["Strength"].default_value = v
    bpy.data.materials["pRim"].node_tree.nodes["Emission"].inputs["Strength"].default_value = 6
    # a second rim in violet from the other side
    bpy.ops.mesh.primitive_plane_add(size=1, location=(-4.5, 3.5, 3.), rotation=(1.5708, 0, -2.3)); o = active(); o.scale = (.5, 2.5, 1)
    mm = bpy.data.materials.new("pRim2"); mm.use_nodes = True; N = mm.node_tree.nodes; N.clear(); e = N.new("ShaderNodeEmission"); e.inputs["Strength"].default_value = 10; e.inputs["Color"].default_value = VI
    out = N.new("ShaderNodeOutputMaterial"); mm.node_tree.links.new(e.outputs[0], out.inputs[0]); o.data.materials.append(mm); o.visible_camera = False; o.visible_shadow = False
    fl = bpy.data.objects.get("floor")
    if fl: fl.hide_render = True   # floating on pure black, like the plates
    bloom()
def beat2(ph): return math.exp(-ph * 8)

def cx_loop():   # 8 beats: the assembly breathes (layers ease out on the kick, settle back), rings counter-rotate, spikes rise and fall, core pulses
    reset(); root, L = assembly(); scene(); n = RL.frames(8); cam, tgt = camera((1.4, -8.4, 1.9), (-.3, 0, 1.85), 40); cam.data.dof.aperture_fstop = 5.6
    sk = ob("cx_spk").data.shape_keys.key_blocks["spikes"]; core = bpy.data.materials["cx_core"].node_tree.nodes["Core"].inputs["Strength"]
    rg = bpy.data.materials["cx_ring"].node_tree.nodes["Glow"].inputs[1]; rings = [ob(f"cx_ring{k}") for k in range(3)]
    def f(fr, b):
        k = beat2(b % 1); a = math.tau * (fr - 1) / n; ex = .62 + .1 * k + .05 * math.sin(a)
        for i, e in enumerate(L): e.location = (GAP[i] * ex, 0, .03 * math.sin(a + i)); e.keyframe_insert("location", frame=fr)
        for j, r in enumerate(rings): r.rotation_euler = (a * (1 if j % 2 else -1) * (j + 1), math.pi / 2, 0); r.keyframe_insert("rotation_euler", frame=fr)
        ob("cx_check").rotation_euler = (a, math.pi / 2, 0); ob("cx_check").keyframe_insert("rotation_euler", frame=fr)
        sk.value = .35 + .65 * k; sk.keyframe_insert("value", frame=fr); core.default_value = .7 + 1.6 * k; core.keyframe_insert("default_value", frame=fr)
        rg.default_value = .5 + 2.5 * k; rg.keyframe_insert("default_value", frame=fr)
        root.rotation_euler = (0, 0, -.42 + .1 * math.sin(a)); root.keyframe_insert("rotation_euler", frame=fr)
    RL.key_beats(n, f); render("cx_loop", n)
def cx_drop():   # 4-beat one-shot: compressed tight, then the hit throws every layer out along the axis (overshoot), hang, slam back on beat 4
    reset(); root, L = assembly(); scene(); n = RL.frames(4); cam, tgt = camera((1.6, -10.5, 2.0), (0, 0, 1.8), 30); cam.data.dof.aperture_fstop = 5.6
    sk = ob("cx_spk").data.shape_keys.key_blocks["spikes"]; core = bpy.data.materials["cx_core"].node_tree.nodes["Core"].inputs["Strength"]
    def f(fr, b):
        if b < 3: ex = .35 + 1.0 * (1 - math.exp(-b * 6)) + .18 * math.exp(-b * 3) * math.sin(b * 12)
        else: u = b - 3; ex = .35 + 1.0 * (1 - u * u * (3 - 2 * u))
        for i, e in enumerate(L): e.location = (GAP[i] * ex, 0, .06 * math.sin(i * 1.7) * min(1, ex)); e.rotation_euler = (.25 * math.sin(i * 2.3) * max(0, ex - .5), 0, 0)
        for e in L: e.keyframe_insert("location", frame=fr); e.keyframe_insert("rotation_euler", frame=fr)
        sk.value = min(1, .2 + ex * .8); sk.keyframe_insert("value", frame=fr); core.default_value = 1 + 5 * math.exp(-b * 2.5); core.keyframe_insert("default_value", frame=fr)
    RL.key_beats(n, f); render("cx_drop", n)
def cx_dive():   # 16-beat one-shot: start square on the axis outside the lens, push through every layer (they part slightly as we pass), end inside the core
    reset(); root, L = assembly(); scene(); n = RL.frames(16); place(L, .9)
    cam, tgt = camera((-7.5, 0, 1.45), (0, 0, 1.45), 26); cam.data.dof.use_dof = False
    core = bpy.data.materials["cx_core"].node_tree.nodes["Core"].inputs["Strength"]
    def f(fr, b):
        t = b / 16; e = t * t * (3 - 2 * t); x = -7.5 + (GAP[6] * .9 + 7.5) * e; cam.location = (x, .12 * math.sin(b * .7), 1.45 + .1 * math.sin(b * .5)); cam.keyframe_insert("location", frame=fr)
        tgt.location = (x + 3, 0, 1.45); tgt.keyframe_insert("location", frame=fr)
        cam.data.lens = 26 - 8 * e; cam.data.keyframe_insert("lens", frame=fr)
        for i, eo in enumerate(L[:6]):   # each layer parts sideways like a door just before the camera reaches it (spheres are solid: never fly inside one)
            d = GAP[i] * .9 - x; op = 1 / (1 + math.exp(-(1.6 - d) * 3.5)); sd = 1 if i % 2 else -1
            eo.location = (GAP[i] * .9, sd * 2.2 * op, .5 * op * (1 if i % 3 else -1)); eo.rotation_euler = (0, 0, sd * .6 * op); eo.keyframe_insert("location", frame=fr); eo.keyframe_insert("rotation_euler", frame=fr)
        core.default_value = .8 + 1.2 * beat2(b % 1) + 3 * (max(0, t - .85) / .15) ** 2; core.keyframe_insert("default_value", frame=fr)
    RL.key_beats(n, f); render("cx_dive", n)
def cx_ferro():   # 8 beats: macro on a ferrofluid crown in a dish, spikes stand up on the kick and slump between
    reset(); RL.studio(accent=OR); bloom()
    o = spike_mesh("cx_spk", .8, n_sp=80, h=.75, w=.17, half=False); o.location = (0, 0, .1); o.scale = (1, 1, .45)   # a crown: the lower half sinks into the pool
    bpy.ops.mesh.primitive_cylinder_add(vertices=128, radius=1.35, depth=.04, location=(0, 0, .14)); pool = active(); fin(pool, "cx_ferro")   # the ferrofluid pool it rises from
    bpy.ops.mesh.primitive_cylinder_add(vertices=96, radius=1.5, depth=.12, location=(0, 0, .06)); d = active(); fin(d, "cx_chrome")
    bpy.data.objects["floor"].hide_render = True
    for nm, v in (("pFront", .3), ("pTop", 7.), ("pBack", 2.5)): bpy.data.materials[nm].node_tree.nodes["Emission"].inputs["Strength"].default_value = v
    cam, tgt = camera((.9, -3.1, .95), (0, 0, .42), 45); cam.data.dof.aperture_fstop = 2.8; n = RL.frames(8); sk = o.data.shape_keys.key_blocks["spikes"]
    def f(fr, b):
        k = beat2(b % 1); sk.value = .25 + .75 * k ** .6; sk.keyframe_insert("value", frame=fr); a = math.tau * (fr - 1) / n
        o.rotation_euler = (0, 0, a * .25); o.keyframe_insert("rotation_euler", frame=fr)
    RL.key_beats(n, f); render("cx_ferro", n)
def cx_torus():   # 8 beats: an iridescent glass flower torus, lobes breathe with the beat, slow turn
    reset(); RL.studio(accent=VI); bloom()
    bpy.ops.mesh.primitive_torus_add(major_radius=.8, minor_radius=.42, major_segments=192, minor_segments=64, location=(0, 0, 1.2)); o = active(); o.name = "cx_flower"
    o.shape_key_add(name="Basis"); sk = o.shape_key_add(name="lobes")
    for i, v in enumerate(o.data.vertices):
        p = v.co; th = math.atan2(p.y, p.x); r = math.hypot(p.x, p.y); g = 1 + .22 * math.cos(9 * th)
        sk.data[i].co = Vector((p.x * g, p.y * g, p.z * (1 + .35 * math.cos(9 * th)) * (1.1 if r > .8 else .9)))
    fin(o, "cx_glass"); bpy.data.objects["floor"].hide_render = True
    cam, tgt = camera((0, -4.8, 3.4), (0, 0, 1.1), 42); n = RL.frames(8); kk = sk
    def f(fr, b):
        k = beat2(b % 1); kk.value = .55 + .45 * k; kk.keyframe_insert("value", frame=fr); a = math.tau * (fr - 1) / n
        o.rotation_euler = (0, 0, a / 9); o.keyframe_insert("rotation_euler", frame=fr)
    RL.key_beats(n, f); render("cx_torus", n)
def cx_funnel():   # 8 beats: a checker sphere sinking into a checker funnel (op-art), the funnel's rings scroll inward on the beat
    reset(); RL.studio(accent=OR); bloom()
    bm = bmesh.new()
    R0, R1, NR, NA = .55, 5., 60, 96; vs = []
    for i in range(NR + 1):
        r = R0 + (R1 - R0) * (i / NR) ** 1.6; z = -1.2 / (1 + (r - R0) * 2.2); row = []
        for j in range(NA): a = j / NA * math.tau; row.append(bm.verts.new((r * math.cos(a), r * math.sin(a), z + 1.2)))
        vs.append(row)
    for i in range(NR):
        for j in range(NA): bm.faces.new((vs[i][j], vs[i][(j + 1) % NA], vs[i + 1][(j + 1) % NA], vs[i + 1][j]))
    uv = bm.loops.layers.uv.new("UVMap"); bm.verts.index_update(); idx = {v: (i, j) for i, row in enumerate(vs) for j, v in enumerate(row)}
    for fc in bm.faces:
        js = [idx[lp.vert][1] for lp in fc.loops]; wrap = max(js) - min(js) > 1
        for lp in fc.loops:
            i, j = idx[lp.vert]; p = lp.vert.co; r = math.hypot(p.x, p.y); u = (j + (NA if wrap and j == 0 else 0)) / NA; lp[uv].uv = (u, math.log(r) * 1.3)
    me = bpy.data.meshes.new("funnel"); bm.to_mesh(me); bm.free(); f0 = bpy.data.objects.new("cx_funnel", me); bpy.context.collection.objects.link(f0)
    for p in me.polygons: p.use_smooth = True
    m = bpy.data.materials.new("cx_fun"); m.use_nodes = True; b = bsdf(m); N, Lk = nodes(m); setp(b, Rough=.35)
    ck = N.new("ShaderNodeTexChecker"); ck.inputs["Color1"].default_value = (.9, .9, .9, 1); ck.inputs["Color2"].default_value = (.01, .01, .01, 1); ck.inputs["Scale"].default_value = 1
    mp = N.new("ShaderNodeMapping"); mp.name = "Scroll"; mp.inputs["Scale"].default_value = (48, 14, 1); tc = N.new("ShaderNodeTexCoord")
    Lk.new(tc.outputs["UV"], mp.inputs["Vector"]); Lk.new(mp.outputs[0], ck.inputs["Vector"]); Lk.new(ck.outputs["Color"], b.inputs["Base Color"])
    f0.data.materials.clear(); f0.data.materials.append(m)
    bpy.ops.mesh.primitive_uv_sphere_add(segments=64, ring_count=32, radius=.52, location=(0, 0, .55)); s = active(); fin(s, "cx_check")
    cam, tgt = camera((0, -3.2, 4.2), (0, 0, .35), 32); cam.data.dof.aperture_fstop = 8; n = RL.frames(8); loc = mp.inputs["Location"]
    def f(fr, b):
        k = beat2(b % 1); loc.default_value = (0, -(b * .25 + .06 * (1 - k)), 0); mp.inputs["Location"].keyframe_insert("default_value", frame=fr)
        s.location = (0, 0, .55 - .05 * k); s.rotation_euler = (0, 0, b * math.tau / 32); s.keyframe_insert("location", frame=fr); s.keyframe_insert("rotation_euler", frame=fr)
    RL.key_beats(n, f); render("cx_funnel", n)

def _breathe(L, rings, sk, core, rg, b, a, ex0=.78):
    k = beat2(b % 1); ex = ex0 + .08 * k + .04 * math.sin(a)
    for i, e in enumerate(L): e.location = (GAP[i] * ex, 0, .03 * math.sin(a + i)); e.keyframe_insert("location", frame=RL.cur)
    for j, r in enumerate(rings): r.rotation_euler = (a * (1 if j % 2 else -1) * (j + 1), math.pi / 2, 0); r.keyframe_insert("rotation_euler", frame=RL.cur)
    ob("cx_check").rotation_euler = (a, math.pi / 2, 0); ob("cx_check").keyframe_insert("rotation_euler", frame=RL.cur)
    sk.value = .35 + .65 * k; sk.keyframe_insert("value", frame=RL.cur); core.default_value = .7 + 1.6 * k; core.keyframe_insert("default_value", frame=RL.cur)
    rg.default_value = .5 + 2.5 * k; rg.keyframe_insert("default_value", frame=RL.cur)
def _parts():
    return (ob("cx_spk").data.shape_keys.key_blocks["spikes"], bpy.data.materials["cx_core"].node_tree.nodes["Core"].inputs["Strength"],
            bpy.data.materials["cx_ring"].node_tree.nodes["Glow"].inputs[1], [ob(f"cx_ring{k}") for k in range(3)])
def cx_glide():   # 16-beat seamless loop: a macro dolly that glides along the assembly at close range, shallow focus racking from layer to layer, then sweeps back wide over the top
    reset(); root, L = assembly(); scene(); n = RL.frames(16); cam, tgt = camera((-5, -3.2, 1.7), (-4, 0, 1.45), 70); cam.data.dof.aperture_fstop = 2.2
    sk, core, rg, rings = _parts()
    def f(fr, b):
        RL.cur = fr; a = math.tau * (fr - 1) / n; _breathe(L, rings, sk, core, rg, b, a)
        x = -3.1 * math.cos(a); y = -2.6 - 1.4 * (1 + math.cos(2 * a)) * .5; z = 1.55 + .9 * math.sin(a) ** 2
        cam.location = (x, y, z); cam.keyframe_insert("location", frame=fr)
        tgt.location = (x * .95 + .3 * math.sin(a), 0, 1.45); tgt.keyframe_insert("location", frame=fr)
        cam.data.lens = 70 - 25 * math.sin(a) ** 2; cam.data.keyframe_insert("lens", frame=fr)
    RL.key_beats(n, f); render("cx_glide", n)
def cx_orbit():   # 16-beat seamless loop: one full slow orbit around the breathing assembly, the orbit plane tilted and precessing so we pass over, under and down the axis
    reset(); root, L = assembly(); scene(); n = RL.frames(16); cam, tgt = camera((0, -9, 2.5), (0, 0, 1.45), 32); cam.data.dof.aperture_fstop = 4
    sk, core, rg, rings = _parts()
    def f(fr, b):
        RL.cur = fr; a = math.tau * (fr - 1) / n; _breathe(L, rings, sk, core, rg, b, a, .7)
        R = 6.4 + .7 * math.cos(2 * a); el = .32 * math.sin(a) + .12 * math.sin(3 * a)
        cam.location = (R * math.sin(a) * math.cos(el), -R * math.cos(a) * math.cos(el), 1.45 + R * math.sin(el)); cam.keyframe_insert("location", frame=fr)
        tgt.location = (.6 * math.sin(2 * a), 0, 1.05); tgt.keyframe_insert("location", frame=fr)
    RL.key_beats(n, f); render("cx_orbit", n)
def cx_torzoom():   # 32-beat seamless loop: an endless zoom into nested glass/chrome flower tori, each level spinning against its neighbours (Clint 12/16)
    # 8 levels, each .42x the one outside it; over the loop every level grows by 1/.42^2, so level i ends exactly where level i-2 started
    # (same material parity, spin advances a whole lobe sector), and the frame at the end is the frame at the start.
    reset(); RL.studio(accent=VI); bloom(); bpy.data.objects["floor"].hide_render = True
    def flower(nm, mat):
        bpy.ops.mesh.primitive_torus_add(major_radius=.8, minor_radius=.22, major_segments=192, minor_segments=48, location=(0, 0, 0)); o = active(); o.name = nm
        o.shape_key_add(name="Basis"); k = o.shape_key_add(name="lobes")
        for i, v in enumerate(o.data.vertices):
            p = v.co; th = math.atan2(p.y, p.x); r = math.hypot(p.x, p.y); g = 1 + .22 * math.cos(9 * th)
            k.data[i].co = Vector((p.x * g, p.y * g, p.z * (1 + .35 * math.cos(9 * th)) * (1.1 if r > .8 else .9)))
        fin(o, mat); return o, k
    LV = list(range(-2, 7)); Q = .36; obs = [flower(f"cx_tz{i + 2}", "cx_glass" if i % 2 == 0 else "cx_iri") for i in LV]
    for nm, v in (("pFront", 1.2), ("pTop", 6.), ("pBack", 3.)):
        if nm in bpy.data.materials: bpy.data.materials[nm].node_tree.nodes["Emission"].inputs["Strength"].default_value = v
    bpy.ops.mesh.primitive_uv_sphere_add(segments=48, ring_count=24, radius=.05); core = active(); core.name = "cx_tzcore"; fin(core, "cx_core")
    cam, tgt = camera((0, -1.4, 3.0), (0, .25, 0), 30); cam.data.dof.aperture_fstop = 8; n = RL.frames(32)
    def f(fr, b):
        RL.cur = fr; u = (fr - 1) / n; a = math.tau * u; k = beat2(b % 1)
        for i, (o, sk) in zip(LV, obs):
            sc = Q ** i * Q ** (-2 * u); o.scale = (sc, sc, sc); o.keyframe_insert("scale", frame=fr)
            o.rotation_euler = (0, 0, (1 if i % 2 == 0 else -1) * (math.tau / 9) * u); o.keyframe_insert("rotation_euler", frame=fr)
            sk.value = .5 + .4 * k; sk.keyframe_insert("value", frame=fr)
        cam.location = (.25 * math.sin(a), -1.4 + .15 * math.sin(2 * a), 3.0 + .15 * math.cos(a)); cam.keyframe_insert("location", frame=fr)
        tgt.location = (.3 * math.sin(a), .25 + .12 * math.cos(a), 0); tgt.keyframe_insert("location", frame=fr)
    RL.key_beats(n, f)
    render("cx_torzoom", n)
SHOTS = dict(cx_torzoom=cx_torzoom, cx_glide=cx_glide, cx_orbit=cx_orbit, cx_loop=cx_loop, cx_drop=cx_drop, cx_dive=cx_dive, cx_ferro=cx_ferro, cx_torus=cx_torus, cx_funnel=cx_funnel)
if __name__ == "__main__":
    for s in (args or list(SHOTS)): SHOTS[s]()
