# eXit (A1) film clips, round 2 (Clint 12/16 "Both, films first"): Cycles heroes from his own Vague Unit / Sortof Yes covers (his brand, cleared).
# Black studio, orange key + violet rim, cream ink; holo thin-film colour only on the liquid chrome.
# Run:  blender -b -P tools/blender/exit.py -- --gpu [shot ...]      (preview here: /opt/bvenv/bin/python tools/blender/exit.py --preview [shot])
# Shots (140 BPM, beat-locked):
#   ex_splash       8-beat loop: the mirrored liquid-chrome splash creature in front of an orange/violet sun; the bulbs swell on every kick,
#                   arms sway on a closed path, loose drops bob; camera drifts on a closed path. Metaballs, so the liquid joins and parts by itself.
#   ex_splash_drop  4-beat one-shot: the hit flings the arms long and sprays the loose drops (they neck off the tips), hang, everything snaps home.
#   ex_coral        16-beat loop: a holey bone-coral sculpture, ember light inside its holes, two chrome orbs riding tilted orbit rings, one full turn.
#   ex_trefoil      8-beat loop: a clear thin-film glass trefoil blob turning a third of a turn (3-fold symmetric, so it loops), pulsing on the kick.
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
        bp = N.new("ShaderNodeBump"); bp.inputs["Strength"].default_value = .35; L.new(nz.outputs["Fac"], bp.inputs["Height"]); L.new(bp.outputs["Normal"], b.inputs["Normal"])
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

# ---------------- the splash creature (metaballs: the liquid joins and parts on its own) ----------------
ARMS = [(.78, 1.25, .24), (-.02, 1.42, .21), (-.84, 1.2, .25)]   # angle, length, bulb radius
def creature():
    mb = bpy.data.metaballs.new("splash"); mb.resolution = .06; mb.render_resolution = .028 if RL.PREVIEW else .011; mb.threshold = .6
    o = bpy.data.objects.new("splash", mb); bpy.context.collection.objects.link(o); fin(o, "ex_chrome", smooth=False)
    E = {}
    def ball(key, r): e = mb.elements.new(); e.type = "BALL"; e.radius = r; e.stiffness = 2.; E[key] = (e, r); return e
    for k, (z, r) in enumerate(((.55, .46), (0., .38), (-.62, .48), (1.02, .2), (-1.12, .18), (.28, .26), (-.32, .28), (-.88, .2))): ball(("sp", k), r)
    for sd in (1, -1):
        for i in range(3):
            for j in range(12): ball(("arm", sd, i, j), 0)
        for i in range(3): ball(("drop", sd, i), 0)
    return o, E
SPINE_Z = (.55, 0., -.62, 1.02, -1.12, .28, -.32, -.88)
def pose(E, fr, a, k, fling=0., spray=0.):
    """a: loop phase (radians), k: kick envelope, fling/spray: drop amounts. Keyframes every element."""
    sw = lambda i, f=1.: math.sin(a * f + i * 1.9)
    for kk in range(8):
        e, r = E[("sp", kk)]; e.co = (0, .03 * sw(kk), SPINE_Z[kk] + .02 * sw(kk, 2)); e.radius = r * (1 + (.12 * k if kk in (0, 2) else .04 * k))
        e.keyframe_insert("co", frame=fr); e.keyframe_insert("radius", frame=fr)
    for sd in (1, -1):
        for i, (an0, L0, rb) in enumerate(ARMS):
            an = an0 + .07 * sw(i) * sd + .05 * math.sin(2 * a + i); L = L0 * (1 + .55 * fling) * (1 + .03 * math.sin(a + i * 2.4))
            curve = (.22 + .08 * sw(i, 1)) * (-1 if i == 0 else 1 if i == 2 else .3) * (1 + .6 * fling)
            for j in range(12):
                s = .1 + .9 * j / 11; aa = an + curve * s * .5
                x = sd * (.08 + math.cos(aa) * L * s); z = .02 + .12 * (1 - i) + math.sin(aa) * L * s
                y = .12 * math.sin(i * 2.3) * s
                r = (.06 + (rb - .06) * s ** 2.6) * 1.62 * (1 + (.3 * k if j == 11 else .1 * k))
                if fling > 0 and j == 11: r *= 1 + .25 * fling
                e, _ = E[("arm", sd, i, j)]; e.co = (x, y, z); e.radius = r; e.keyframe_insert("co", frame=fr); e.keyframe_insert("radius", frame=fr)
            # loose drop beyond the tip (between arms i and i+1 for the last three, beyond arm 0 for the first)
            an2 = an + (.42, -.4, -.38)[i]; d = L0 * 1.32 + .3 + 2.4 * spray * (.7 + .3 * math.sin(i * 3.1))
            e, _ = E[("drop", sd, i)]; e.co = (sd * (.1 + math.cos(an2) * d), .05 * math.sin(i + a), .02 + .12 * (1 - i) + math.sin(an2) * d + .05 * math.sin(a + i * 2))
            e.radius = (.12 + .03 * math.sin(i * 5.1)) * 1.6 * (1 + .25 * k) * (1 - .25 * spray); e.keyframe_insert("co", frame=fr); e.keyframe_insert("radius", frame=fr)

def cam_splash(lens=50, d=10.2):
    cam, tgt = camera((0, -d, .1), (0, 0, .02), lens); cam.data.dof.aperture_fstop = 8; return cam, tgt
def ex_splash():
    reset(); scene(); o, E = creature(); cam, tgt = cam_splash(); n = RL.frames(8)
    def f(fr, b):
        a = math.tau * (fr - 1) / n; k = kick(b % 1); pose(E, fr, a, k)
        cam.location = (1.1 * math.sin(a), -10.2 + .3 * math.cos(a), .1 + .35 * math.sin(2 * a)); cam.keyframe_insert("location", frame=fr)
    RL.key_beats(n, f); render("ex_splash", n)
def ex_splash_drop():
    reset(); scene(); o, E = creature(); cam, tgt = cam_splash(); n = RL.frames(4)
    def f(fr, b):
        if b < 3: fl = (1 - math.exp(-b * 7)) * (1 + .2 * math.exp(-b * 2.5) * math.sin(b * 11)); sp = 1 - math.exp(-b * 2.2)
        else: u = b - 3; e3 = u * u * (3 - 2 * u); fl = (1 - math.exp(-21)) * (1 - e3); sp = (1 - math.exp(-6.6)) * (1 - e3)
        pose(E, fr, .3 * b, kick(b % 1) * (.5 if b > .5 else 1.5), fl, sp)
        cam.location = (0, -10.2 + 1.6 * math.exp(-b * 1.5) - 1.6, .1); cam.keyframe_insert("location", frame=fr)
    RL.key_beats(n, f); render("ex_splash_drop", n)

# ---------------- bone coral with orbs ----------------
def coral():
    random.seed(11)
    bpy.ops.mesh.primitive_uv_sphere_add(segments=64, ring_count=32, radius=1); b = active(); b.scale = (1.65, .6, .78); b.rotation_euler = (0, -.55, .15)
    bpy.ops.object.transform_apply(scale=True, rotation=True)
    for k, (x, z, r) in enumerate(((-1.0, .45, .36), (-.38, .22, .33), (.22, -.12, .36), (.82, -.45, .3), (-.68, -.2, .22), (.55, .26, .22), (-.08, .55, .2), (.05, -.5, .22), (1.25, -.1, .18), (-1.3, -.1, .16))):
        bpy.ops.mesh.primitive_cylinder_add(vertices=48, radius=r, depth=4, location=(x, 0, z), rotation=(math.pi / 2 + random.uniform(-.35, .35), random.uniform(-.3, .3), 0)); c = active()
        md = b.modifiers.new(f"h{k}", "BOOLEAN"); md.operation = "DIFFERENCE"; md.object = c; md.solver = "MANIFOLD" if "MANIFOLD" in [i.identifier for i in md.bl_rna.properties["solver"].enum_items] else "EXACT"
        bpy.context.view_layer.objects.active = b; bpy.ops.object.modifier_apply(modifier=md.name); bpy.data.objects.remove(c)
    for k in range(5):   # a few horn spurs
        p = Vector((random.uniform(-1.3, 1.3), random.uniform(-.2, .2), random.uniform(-.5, .5)))
        bpy.ops.mesh.primitive_cone_add(vertices=24, radius1=.16, radius2=.02, depth=.7, location=p * 1.05, rotation=(random.uniform(0, 3), random.uniform(0, 3), 0)); s = active()
        md = b.modifiers.new(f"u{k}", "BOOLEAN"); md.operation = "UNION"; md.object = s; md.solver = "EXACT"
        bpy.context.view_layer.objects.active = b; bpy.ops.object.modifier_apply(modifier=md.name); bpy.data.objects.remove(s)
    rm = b.modifiers.new("rm", "REMESH"); rm.mode = "VOXEL"; rm.voxel_size = .03 if RL.PREVIEW else .014
    tx = bpy.data.textures.new("crag", "VORONOI"); tx.noise_scale = .22
    dp = b.modifiers.new("dp", "DISPLACE"); dp.texture = tx; dp.strength = .06; dp.mid_level = .6
    tx2 = bpy.data.textures.new("crag2", "CLOUDS"); tx2.noise_scale = .5; dp2 = b.modifiers.new("dp2", "DISPLACE"); dp2.texture = tx2; dp2.strength = .1
    bpy.context.view_layer.objects.active = b
    bpy.ops.object.modifier_apply(modifier="rm"); sm = b.modifiers.new("sm", "SMOOTH"); sm.factor = .9; sm.iterations = 12
    b.modifiers.move(len(b.modifiers) - 1, 0)
    for nm in ("sm", "dp", "dp2"): bpy.ops.object.modifier_apply(modifier=nm)
    b.name = "coral"; return fin(b, "ex_bone")
def ex_coral():
    reset(); scene(sun=False); c = coral()
    bpy.ops.mesh.primitive_plane_add(size=1, location=(.55, 2.2, .0)); bar = active(); bar.scale = (.75, 3.4, 1); bar.rotation_euler = (math.pi / 2, 0, 0)
    fin(bar, emis_grad("ex_bar", (1., .45, .05, 1), (.35, .08, .9, 1), 1.4, "Y"), smooth=False)
    rings = []; orbs = []
    for k, (rx, rz, R) in enumerate(((1.15, .3, 2.05), (-.95, -.5, 1.75))):
        bpy.ops.mesh.primitive_torus_add(major_radius=R, minor_radius=.008, major_segments=256, minor_segments=8, rotation=(rx, 0, rz)); r = active(); fin(r, "ex_ring"); rings.append(r)
        bpy.ops.mesh.primitive_uv_sphere_add(segments=64, ring_count=32, radius=.2 - .05 * k); s = active(); fin(s, "ex_orb"); orbs.append((s, r, R))
    cam, tgt = camera((.4, -8.6, .9), (0, 0, 0), 50); cam.data.dof.aperture_fstop = 6.3; n = RL.frames(16)
    def f(fr, b):
        a = math.tau * (fr - 1) / n; k = kick(b % 1)
        c.rotation_euler = (.15 * math.sin(a), .1 * math.sin(2 * a), a); c.keyframe_insert("rotation_euler", frame=fr)
        for j, (s, r, R) in enumerate(orbs):
            th = a * (1 if j == 0 else -2) + j * 2.1; p = Vector((math.cos(th) * R, math.sin(th) * R, 0)); p.rotate(r.rotation_euler)
            s.location = p; s.keyframe_insert("location", frame=fr)
        c.data.materials[0].node_tree.nodes["Principled BSDF"].inputs["Emission Strength"].default_value = 2.5 + 3.5 * k
        c.data.materials[0].node_tree.nodes["Principled BSDF"].inputs["Emission Strength"].keyframe_insert("default_value", frame=fr)
    RL.key_beats(n, f); render("ex_coral", n)

# ---------------- glass trefoil ----------------
def trefoil():   # three overlapping tori at 120 degrees, voxel-joined and smoothed: a liquid three-lobed ring with three holes
    parts = []
    for k in range(3):
        th = math.tau * k / 3 + math.pi / 2; c = (math.cos(th) * .42, 0, math.sin(th) * .42)
        bpy.ops.mesh.primitive_torus_add(major_radius=.5, minor_radius=.19, major_segments=96, minor_segments=32, location=c, rotation=(math.pi / 2, .25 * math.sin(k * 2.1), 0)); parts.append(active())
    bpy.ops.mesh.primitive_uv_sphere_add(segments=48, ring_count=24, radius=.26); parts.append(active())
    bpy.ops.object.select_all(action="DESELECT")
    for o in parts: o.select_set(True)
    o = parts[0]; bpy.context.view_layer.objects.active = o; bpy.ops.object.transform_apply(location=False, rotation=True, scale=True); bpy.ops.object.join()
    rm = o.modifiers.new("rm", "REMESH"); rm.mode = "VOXEL"; rm.voxel_size = .025 if RL.PREVIEW else .01
    bpy.ops.object.modifier_apply(modifier="rm"); sm = o.modifiers.new("sm", "SMOOTH"); sm.factor = 1.; sm.iterations = 40; bpy.ops.object.modifier_apply(modifier="sm")
    o.name = "tref"; return fin(o, "ex_glass")
def ex_trefoil():
    reset(); scene(sun=False); o = trefoil()
    bpy.ops.mesh.primitive_plane_add(size=1, location=(-.15, 2.4, 0)); bar = active(); bar.scale = (.8, 3.6, 1); bar.rotation_euler = (math.pi / 2, 0, 0)
    fin(bar, emis_grad("ex_bar", (1., .42, .04, 1), (.4, .08, .9, 1), 2.2, "Y"), smooth=False)
    for k, (x, z, r) in enumerate(((-1.75, -.95, .2), (1.65, .95, .13))):
        bpy.ops.mesh.primitive_uv_sphere_add(segments=64, ring_count=32, radius=r, location=(x, -.3, z)); fin(active(), "ex_orb")
    cam, tgt = camera((0, -8.2, .5), (0, 0, 0), 50); cam.data.dof.aperture_fstop = 8; n = RL.frames(8)
    def f(fr, b):
        u = (fr - 1) / n; a = math.tau * u; k = kick(b % 1)
        o.rotation_euler = (.22 * math.sin(a), math.tau / 3 * u, .18 * math.cos(a)); o.keyframe_insert("rotation_euler", frame=fr)
        s = 1 + .035 * k; o.scale = (s, s, s); o.keyframe_insert("scale", frame=fr)
    RL.key_beats(n, f); render("ex_trefoil", n)

SHOTS = dict(ex_splash=ex_splash, ex_splash_drop=ex_splash_drop, ex_coral=ex_coral, ex_trefoil=ex_trefoil)
if __name__ == "__main__":
    for s in (args or list(SHOTS)): SHOTS[s]()
