# Builds Clint's Got That characters in Blender (headless) and exports one GLB per character.
# Run: python tools/blender/characters.py && python3 tools/glb2js.py   (needs the `bpy` wheel, Blender 4.x/5.x)
# Every object's origin is its joint, so the engine can pose it by rotating nodes. Materials carry flat base colours;
# the engine does the ink-and-cel shading. Faces are geometry (six dots + a smile), no textures.
import bpy, bmesh, math, os, sys
from mathutils import Vector, noise
OUT = os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "..", "assets", "3d")
C = dict(cream=(0.95, 0.90, 0.81), ink=(0.07, 0.06, 0.09), coffee=(0.23, 0.14, 0.09), band=(0.17, 0.15, 0.19), orange=(1.0, 0.54, 0.16),
         koiw=(0.98, 0.95, 0.90), koio=(1.0, 0.45, 0.12), tan=(0.85, 0.68, 0.48), grey=(0.55, 0.55, 0.60), lav=(0.70, 0.62, 0.92), pink=(1.0, 0.6, 0.8),
         lamp=(1.0, 0.86, 0.45), white=(0.98, 0.98, 0.96), red=(0.85, 0.25, 0.18), hair=(0.18, 0.13, 0.11),
         heart=(0.62, 0.04, 0.05), vein=(0.35, 0.02, 0.04), chrome=(0.72, 0.74, 0.80), dark=(0.06, 0.06, 0.07), birch=(0.80, 0.62, 0.40),
         glass=(0.70, 0.82, 0.92), eye=(1.0, 0.1, 0.08))

def reset():
    bpy.ops.wm.read_factory_settings(use_empty=True)
def mat(name):
    m = bpy.data.materials.get(name)
    if not m:
        m = bpy.data.materials.new(name); m.use_nodes = True
        b = m.node_tree.nodes.get("Principled BSDF"); b.inputs["Base Color"].default_value = (*C[name], 1); b.inputs["Roughness"].default_value = .6
        if name in ("lamp", "eye"): b.inputs["Emission Color"].default_value = (*C[name], 1); b.inputs["Emission Strength"].default_value = 3.0
    return m
def finish(o, m, sub=0, smooth=True, parent=None):
    o.data.materials.clear(); o.data.materials.append(mat(m))
    if sub:
        md = o.modifiers.new("s", "SUBSURF"); md.levels = sub; md.render_levels = sub
    if smooth:
        for p in o.data.polygons: p.use_smooth = True
    if parent: set_parent(o, parent)
    return o
def set_parent(o, p):
    bpy.context.view_layer.update()
    mw = o.matrix_world.copy(); o.parent = p; o.matrix_world = mw
def active(): return bpy.context.active_object
def empty(name, loc=(0, 0, 0), parent=None):
    o = bpy.data.objects.new(name, None); bpy.context.collection.objects.link(o); o.location = loc
    if parent: set_parent(o, parent)
    return o
def cyl(name, r, h, loc, m, verts=48, sub=0, parent=None, rot=(0, 0, 0)):
    bpy.ops.mesh.primitive_cylinder_add(vertices=verts, radius=r, depth=h, location=loc, rotation=rot); o = active(); o.name = name; return finish(o, m, sub, parent=parent)
def sph(name, r, loc, m, scale=(1, 1, 1), parent=None, seg=32):
    bpy.ops.mesh.primitive_uv_sphere_add(segments=seg, ring_count=seg // 2, radius=r, location=loc); o = active(); o.name = name; o.scale = scale
    bpy.ops.object.transform_apply(scale=True); return finish(o, m, parent=parent)
def tor(name, R, r, loc, m, rot=(0, 0, 0), arc=None, parent=None):
    bpy.ops.mesh.primitive_torus_add(major_radius=R, minor_radius=r, major_segments=64, minor_segments=16, location=loc, rotation=rot); o = active(); o.name = name
    if arc is not None:   # keep only part of the ring (angles in the torus' local XY, radians)
        bm = bmesh.new(); bm.from_mesh(o.data); a0, a1 = arc
        kill = [v for v in bm.verts if not (a0 <= math.atan2(v.co.y, v.co.x) <= a1)]
        bmesh.ops.delete(bm, geom=kill, context="VERTS"); bm.to_mesh(o.data); bm.free()
    return finish(o, m, parent=parent)
def tube(name, pts, r, m, parent=None, origin=None, caps=True):
    cu = bpy.data.curves.new(name, "CURVE"); cu.dimensions = "3D"; cu.bevel_depth = r; cu.bevel_resolution = 4; cu.use_fill_caps = caps
    sp = cu.splines.new("BEZIER"); sp.bezier_points.add(len(pts) - 1)
    for bp, p in zip(sp.bezier_points, pts): bp.co = p; bp.handle_left_type = bp.handle_right_type = "AUTO"
    o = bpy.data.objects.new(name, cu); bpy.context.collection.objects.link(o)
    bpy.context.view_layer.objects.active = o; o.select_set(True); bpy.ops.object.convert(target="MESH"); o = active()
    if origin is not None: set_origin(o, origin)
    return finish(o, m, parent=parent)
def set_origin(o, p):
    bpy.context.scene.cursor.location = p; bpy.ops.object.select_all(action="DESELECT"); o.select_set(True); bpy.context.view_layer.objects.active = o
    bpy.ops.object.origin_set(type="ORIGIN_CURSOR")
def face6(prefix, parent, cx, cz, front_y, dx=.13, dz=.12, r=.055, smile=.2, sm_z=None, normal_y=-1):
    """six dots (2 columns x 3 rows) and a smile, on a surface facing -Y at depth front_y"""
    for i, (x, z) in enumerate([(-dx, dz), (dx, dz), (-dx, 0), (dx, 0), (-dx, -dz), (dx, -dz)]):
        sph(f"{prefix}_dot{i}", r, (cx + x, front_y, cz + z), "ink", scale=(1, .45, 1), parent=parent, seg=16)
    sz = cz - dz * 1.6 if sm_z is None else sm_z
    tor(f"{prefix}_smile", smile, r * .42, (cx, front_y - .01, sz + smile * .45), "ink", rot=(math.pi / 2, 0, 0), arc=(-math.pi * .82, -math.pi * .18), parent=parent)
def export(name):
    bpy.ops.object.select_all(action="SELECT")
    bpy.ops.export_scene.gltf(filepath=os.path.join(OUT, name + ".glb"), export_format="GLB", export_apply=True, export_yup=True,
                              export_materials="EXPORT", export_normals=True, export_texcoords=False, export_animations=False, use_selection=False)

# ---------- MUG HEAD: cream mug, coffee, handle, six-dot face, over-ear headphones with the triangle ----------
def mug():
    reset(); root = empty("mug")
    bpy.ops.mesh.primitive_cylinder_add(vertices=64, radius=.62, depth=1.15, location=(0, 0, 0)); body = active(); body.name = "mug_body"
    bm = bmesh.new(); bm.from_mesh(body.data)
    for v in bm.verts: k = .96 + .04 * (v.co.z + .575) / 1.15; v.co.x *= k; v.co.y *= k   # a touch of taper
    top = [f for f in bm.faces if f.normal.z > .9]; r = bmesh.ops.inset_region(bm, faces=top, thickness=.07); bmesh.ops.translate(bm, vec=(0, 0, -.12), verts=list({v for f in top for v in f.verts}))
    bm.to_mesh(body.data); bm.free(); finish(body, "cream", sub=1, parent=root)
    bev = body.modifiers.new("b", "BEVEL"); bev.width = .03; bev.segments = 2; body.modifiers.move(1, 0)
    cyl("mug_coffee", .53, .02, (0, 0, .46), "coffee", parent=root)
    tor("mug_handle", .3, .075, (.68, 0, .02), "cream", rot=(math.pi / 2, 0, 0), arc=(-math.pi * .62, math.pi * .62), parent=root)
    face6("mug", root, 0, .05, -.6, dx=.15, dz=.14, r=.06, smile=.22)
    for k in range(3):   # steam: straight wisps, waved in the shader
        x = (k - 1) * .2; st = empty(f"mug_steam{k}", (x, 0, .5), root)
        tube(f"mug_steam{k}_wisp", [(x, 0, .5), (x, 0, .9), (x, 0, 1.3), (x, 0, 1.6 + k * .1)], .035 - k * .004, "white", parent=st, origin=(x, 0, .5))
    hp = empty("mug_phones", (0, 0, .2), root)
    tor("mug_band", .78, .055, (0, 0, .2), "band", rot=(math.pi / 2, 0, 0), arc=(.05, math.pi - .05), parent=hp)
    for s, nm in ((-1, "L"), (1, "R")):
        cup = empty(f"mug_cup{nm}", (s * .7, 0, .2), hp)
        cyl(f"mug_cup{nm}_shell", .26, .16, (s * .73, 0, .2), "band", rot=(0, math.pi / 2, 0), sub=0, parent=cup)
        cyl(f"mug_cup{nm}_pad", .23, .07, (s * .64, 0, .2), "ink", rot=(0, math.pi / 2, 0), parent=cup)
        bpy.ops.mesh.primitive_cone_add(vertices=3, radius1=.12, radius2=.12, depth=.03, location=(s * .82, 0, .2), rotation=(0, math.pi / 2, -math.pi / 2)); t = active(); t.name = f"mug_cup{nm}_tri"; finish(t, "orange", smooth=False, parent=cup)
    export("mug")

# ---------- KOI RIDER: koi with orange patches, fins, barbels; rider in a poncho with scarf, six-dot mask, headphones, mug, lantern ----------
def koi():
    reset(); root = empty("koi")
    fish = empty("koi_fish", (0, 0, 0), root)
    bpy.ops.mesh.primitive_uv_sphere_add(segments=64, ring_count=32, radius=1, location=(0, 0, 0)); b = active(); b.name = "koi_body"
    bm = bmesh.new(); bm.from_mesh(b.data)
    for v in bm.verts:   # spine along +X (head) .. -X (tail); profile thick behind the head, thin tail stalk
        u = (v.co.x + 1) / 2; prof = (math.sin(min(1, u * 1.15) * math.pi) ** .6) * (.25 + .75 * u ** .5)
        v.co.x *= 1.6; v.co.y *= .42 * prof + .02; v.co.z *= .5 * prof + .03
        if v.co.z < 0: v.co.z *= .85
    bm.to_mesh(b.data); bm.free(); finish(b, "koiw", sub=1, parent=fish)
    b.data.materials.append(mat("koio"))
    for p in b.data.polygons:
        c = p.center; n = noise.noise(Vector((c.x * 1.4, c.y * 1.4, c.z * 1.4 + 3.1)))
        if n > -.02 and c.x < 1.35 and c.z > -.3: p.material_index = 1
    def fin(name, pts, m="koio", parent=fish, origin=None):
        me = bpy.data.meshes.new(name); n = len(pts); verts = [Vector(p) for p in pts] + [Vector(p) + Vector((0, .012, 0)) for p in pts]
        faces = [list(range(n)), list(range(2 * n - 1, n - 1, -1))] + [[i, (i + 1) % n, n + (i + 1) % n, n + i] for i in range(n)]
        me.from_pydata([tuple(v) for v in verts], [], faces); o = bpy.data.objects.new(name, me); bpy.context.collection.objects.link(o)
        bpy.context.view_layer.objects.active = o
        if origin is not None: set_origin(o, origin)
        return finish(o, m, smooth=False, parent=parent)
    tail = [(-1.5, 0, 0), (-2.25, 0, .62), (-2.05, 0, .2), (-2.15, 0, 0), (-2.05, 0, -.2), (-2.25, 0, -.62)]
    fin("koi_tail", tail, origin=(-1.5, 0, 0))
    fin("koi_dorsal", [(.5, 0, .42), (.1, 0, .72), (-.6, 0, .55), (-.9, 0, .28)])
    for s, nm in ((-1, "L"), (1, "R")):
        o = fin(f"koi_pec{nm}", [(.75, s * .3, -.2), (.35, s * .75, -.45), (.2, s * .55, -.3)], origin=(.75, s * .3, -.2))
        tube(f"koi_barbel{nm}", [(1.5, s * .12, -.12), (1.85, s * .35, -.3), (2.1, s * .3, -.6)], .018, "koio", parent=fish, origin=(1.5, s * .12, -.12))
        sph(f"koi_eye{nm}", .055, (1.28, s * .23, .14), "ink", parent=fish, seg=16)
    rider = empty("koi_rider", (.15, 0, .48), root)
    bpy.ops.mesh.primitive_cone_add(vertices=48, radius1=.5, radius2=.14, depth=.85, location=(.15, 0, .88)); pon = active(); pon.name = "koi_poncho"; finish(pon, "tan", sub=1, parent=rider)
    for s in (-1, 1):
        tube(f"koi_leg{'L' if s < 0 else 'R'}", [(.1, s * .2, .62), (.42, s * .38, .5), (.45, s * .42, .12)], .085, "grey", parent=rider)
        sph(f"koi_shoe{'L' if s < 0 else 'R'}", .1, (.52, s * .43, .08), "ink", scale=(1.6, .9, .7), parent=rider)
    head = empty("koi_head", (.15, 0, 1.35), rider)
    sph("koi_skull", .26, (.15, 0, 1.52), "cream", scale=(.95, .95, 1.1), parent=head)
    # the mask faces +X (the way it flies); rebuild the six-dot face rotated onto that side
    for i, (y, z) in enumerate([(-.07, .07), (.07, .07), (-.07, 0), (.07, 0), (-.07, -.07), (.07, -.07)]):
        sph(f"koi_dot{i}", .032, (.4, y, 1.55 + z), "ink", scale=(.45, 1, 1), parent=head, seg=12)
    tor("koi_smile", .1, .014, (.405, 0, 1.47), "ink", rot=(math.pi / 2, 0, math.pi / 2), arc=(-math.pi * .82, -math.pi * .18), parent=head)
    tor("koi_band", .29, .03, (.15, 0, 1.55), "band", rot=(0, 0, 0), arc=None, parent=head); bpy.data.objects["koi_band"].rotation_euler = (math.pi / 2, 0, 0)
    for s in (-1, 1): cyl(f"koi_cup{'L' if s < 0 else 'R'}", .1, .08, (.15, s * .29, 1.53), "red", rot=(math.pi / 2, 0, 0), parent=head)
    for k in range(7):   # dreads, rooted on the back of the head
        a = (k - 3) * .28; tube(f"koi_hair{k}", [(.0, math.sin(a) * .2, 1.62), (-.3, math.sin(a) * .35, 1.55 - abs(a) * .1), (-.62, math.sin(a) * .5, 1.35)], .035, "hair", parent=head, origin=(0, math.sin(a) * .2, 1.62))
    scarf = bpy.data.meshes.new("koi_scarf"); n = 10; verts = []; faces = []
    for i in range(n + 1):
        x = -i * .16; w = .1 * (1 - i / n * .4); verts += [(.1 + x, -.05, 1.25 + w), (.1 + x, -.05, 1.25 - w)]
        if i: faces.append([2 * i - 2, 2 * i - 1, 2 * i + 1, 2 * i])
    scarf.from_pydata(verts, [], faces); so = bpy.data.objects.new("koi_scarf", scarf); bpy.context.collection.objects.link(so)
    sol = so.modifiers.new("t", "SOLIDIFY"); sol.thickness = .02; finish(so, "orange", parent=rider)
    arm = empty("koi_arm", (.32, .26, 1.08), rider)
    tube("koi_armR", [(.32, .26, 1.08), (.55, .4, .95), (.72, .42, 1.05)], .06, "tan", parent=arm)
    cyl("koi_cup", .07, .14, (.76, .42, 1.1), "cream", parent=arm)
    lan = empty("koi_lantern", (-.15, -.42, 1.0), rider)
    tube("koi_lanternArm", [(.1, -.25, 1.08), (-.1, -.4, 1.0), (-.15, -.42, .95)], .05, "tan", parent=lan)
    cyl("koi_lanternBody", .08, .16, (-.15, -.45, .78), "lamp", parent=lan); cyl("koi_lanternCap", .095, .04, (-.15, -.45, .88), "ink", parent=lan)
    export("koi")

# ---------- TUBE DANCER: capsule body with the six-dot face, rubber-hose arms/legs (bent in the shader), gloves, sneakers; + a pillar ghost ----------
def tubeman():
    reset(); root = empty("tube")
    bpy.ops.mesh.primitive_cylinder_add(vertices=48, radius=.34, depth=1.5, location=(0, 0, 1.55)); b = active(); b.name = "tube_body"
    bm = bmesh.new(); bm.from_mesh(b.data); tops = [f for f in bm.faces if abs(f.normal.z) > .9]
    bmesh.ops.inset_region(bm, faces=tops, thickness=.0); bm.to_mesh(b.data); bm.free(); finish(b, "cream", sub=2, parent=root)
    for p in b.data.polygons: p.use_smooth = True
    face6("tube", root, 0, 1.95, -.335, dx=.09, dz=.085, r=.04, smile=.13)
    for k in range(5):
        a = (k - 2) * .35; tube(f"tube_hair{k}", [(math.sin(a) * .15, 0, 2.25), (math.sin(a) * .3, .05, 2.55), (math.sin(a) * .45, .1, 2.6)], .03, "hair", parent=root, origin=(math.sin(a) * .15, 0, 2.25))
    for s, nm in ((-1, "L"), (1, "R")):   # limbs hang straight down from their joint; the shader curls them
        tube(f"tube_arm{nm}", [(s * .3, 0, 1.75), (s * .3, 0, 1.35), (s * .3, 0, .95)], .055, "cream", parent=root, origin=(s * .3, 0, 1.75))
        sph(f"tube_arm{nm}_glove", .1, (s * .3, 0, .9), "white", parent=bpy.data.objects[f"tube_arm{nm}"])
        tube(f"tube_leg{nm}", [(s * .14, 0, .95), (s * .14, 0, .5), (s * .14, 0, .14)], .06, "grey", parent=root, origin=(s * .14, 0, .95))
        sph(f"tube_leg{nm}_shoe", .1, (s * .14, -.08, .08), "orange", scale=(1, 1.7, .75), parent=bpy.data.objects[f"tube_leg{nm}"])
    g = empty("ghost", (4, 0, 0))
    bpy.ops.mesh.primitive_cylinder_add(vertices=32, radius=.3, depth=1.6, location=(4, 0, .8)); gb = active(); gb.name = "ghost_body"
    bm = bmesh.new(); bm.from_mesh(gb.data); top = [f for f in bm.faces if f.normal.z > .9]; bmesh.ops.delete(bm, geom=[], context="VERTS"); bm.to_mesh(gb.data); bm.free()
    finish(gb, "lav", sub=2, parent=g)
    for s in (-1, 1): sph(f"ghost_eye{'L' if s < 0 else 'R'}", .05, (4 + s * .1, -.29, 1.25), "ink", scale=(1, .5, 1.4), parent=g, seg=12)
    export("tube")

# ---------- WACKY INFLATABLE TUBE MAN: blower box, tall striped tube, six-dot grin, crown frills, two floppy arms ----------
def inflatable():
    reset(); root = empty("inflat")
    bpy.ops.mesh.primitive_cube_add(size=1, location=(0, 0, .25)); bx = active(); bx.name = "inflat_blower"; bx.scale = (.9, .7, .5); bpy.ops.object.transform_apply(scale=True)
    bv = bx.modifiers.new("b", "BEVEL"); bv.width = .06; bv.segments = 3; finish(bx, "band", smooth=False, parent=root)
    cyl("inflat_fan", .2, .03, (0, -.36, .25), "ink", rot=(math.pi / 2, 0, 0), parent=root)
    pts = [(0, 0, .45 + k * .45) for k in range(9)]
    body = tube("inflat_body", pts, .34, "orange", parent=root); body.data.materials.clear(); body.data.materials.append(mat("orange"))
    for k, z in enumerate((1.1, 1.9, 2.7)): tor(f"inflat_stripe{k}", .345, .035, (0, 0, z), "white", parent=root)
    face6("inflat", root, 0, 3.55, -.33, dx=.1, dz=.1, r=.05, smile=.17)
    for k in range(7):
        a = (k - 3) * .4; tube(f"inflat_frill{k}", [(math.sin(a) * .2, math.cos(a) * .05, 4.05), (math.sin(a) * .35, math.cos(a) * .1, 4.35), (math.sin(a) * .5, math.cos(a) * .15, 4.45)], .045, "pink", parent=root, origin=(math.sin(a) * .2, 0, 4.05))
    for s2, nm in ((-1, "L"), (1, "R")):
        tube(f"inflat_arm{nm}", [(s2 * .3, 0, 3.0), (s2 * .3, 0, 2.5), (s2 * .3, 0, 2.0), (s2 * .3, 0, 1.6)], .11, "orange", parent=root, origin=(s2 * .3, 0, 3.0))
    export("inflat")

# ---------- HEART MACHINE: a heart (metaballs) in a chrome cage on a plinth, plumbed up through glass tubes ----------
def heart():
    reset(); root = empty("hm")
    bpy.ops.mesh.primitive_uv_sphere_add(segments=64, ring_count=40, radius=.5, location=(0, 0, 0)); h = active(); h.name = "hm_heart"
    bm = bmesh.new(); bm.from_mesh(h.data)
    for v in bm.verts:   # sphere -> heart: point at the bottom, two lobes and a cleft on top, a little lean
        x, y, z = v.co.x, v.co.y, v.co.z; zn = z / .5
        if zn < 0: k = 1 + zn * .85; x *= k; y *= k * 1.05; z *= 1.25
        else: x *= 1 + .3 * zn; z -= .22 * math.exp(-(x / .14) ** 2) * zn
        y *= .8; v.co = Vector((x + .06 * zn, y, z))
    bm.to_mesh(h.data); bm.free(); h.location = (0, 0, 1.25); h.rotation_euler = (0, -.18, 0)
    hb = empty("hm_beat", (0, 0, 1.25), root); finish(h, "heart", parent=hb)
    for k, pts in enumerate([[(-.25, -.33, 1.55), (-.05, -.42, 1.25), (.1, -.36, .95)], [(.2, -.32, 1.5), (.05, -.42, 1.2), (-.12, -.38, .9)], [(.35, -.2, 1.35), (.45, -.15, 1.0)]]):
        tube(f"hm_vein{k}", pts, .025, "vein", parent=hb)
    for k, (x, c) in enumerate([(-.16, "heart"), (.08, "vein"), (.26, "chrome")]):
        tube(f"hm_tube{k}", [(x, 0, 1.5), (x * 1.3, 0, 2.0), (x * 2.2, .1, 2.6), (x * 3.5, .2, 3.6)], .065, c if c != "chrome" else "glass", parent=root)
    cyl("hm_plinth", .55, .14, (0, 0, .07), "chrome", parent=root); cyl("hm_post", .1, .55, (0, 0, .42), "chrome", parent=root); cyl("hm_cradle", .25, .05, (0, 0, .7), "chrome", parent=root)
    cage = empty("hm_cage", (0, 0, 1.25), root)
    for z in (.5, 2.05): tor(f"hm_ring{int(z*10)}", .78, .035, (0, 0, z), "chrome", parent=cage)
    for k in range(12):
        a = k / 12 * math.tau; bar = empty(f"hm_bar{k}", (math.cos(a) * .78, math.sin(a) * .78, 1.27), cage)
        cyl(f"hm_bar{k}_rod", .022, 1.55, (math.cos(a) * .78, math.sin(a) * .78, 1.27), "chrome", verts=12, parent=bar)
    for k in range(4):
        a = k / 4 * math.pi; tor(f"hm_dome{k}", .78, .03, (0, 0, 2.05), "chrome", rot=(math.pi / 2, 0, a), arc=(0, math.pi), parent=cage)
    for s2, nm in ((-1, "L"), (1, "R")):
        cl = empty(f"hm_clamp{nm}", (s2 * .5, 0, 1.25), root)
        cyl(f"hm_clamp{nm}_arm", .05, .5, (s2 * .95, 0, 1.25), "chrome", rot=(0, math.pi / 2, 0), parent=cl)
        cyl(f"hm_clamp{nm}_pad", .14, .06, (s2 * .7, 0, 1.25), "dark", rot=(0, math.pi / 2, 0), parent=cl)
    export("heart")

# ---------- HORN CABINET: square HF horn flare over a folded LF horn mouth, birch edges, two ports; the LF cone pumps ----------
def horn():
    reset(); root = empty("cab")
    bpy.ops.mesh.primitive_cube_add(size=1, location=(0, 0, .65)); bx = active(); bx.name = "cab_box"; bx.scale = (1.0, .9, 1.3); bpy.ops.object.transform_apply(scale=True)
    bm = bmesh.new(); bm.from_mesh(bx.data); front = [f for f in bm.faces if f.normal.y < -.9]
    r = bmesh.ops.inset_region(bm, faces=front, thickness=.06); bmesh.ops.translate(bm, vec=(0, .02, 0), verts=list({v for f in front for v in f.verts})); bm.to_mesh(bx.data); bm.free()
    bv = bx.modifiers.new("b", "BEVEL"); bv.width = .03; bv.segments = 2; finish(bx, "dark", smooth=False, parent=root)
    for z in (0.0, 1.3):
        bpy.ops.mesh.primitive_cube_add(size=1, location=(0, 0, z)); e = active(); e.name = f"cab_edge{int(z*10)}"; e.scale = (1.02, .92, .04); bpy.ops.object.transform_apply(scale=True); finish(e, "birch", smooth=False, parent=root)
    for x in (-.51, .51):
        bpy.ops.mesh.primitive_cube_add(size=1, location=(x, 0, .65)); e = active(); e.name = f"cab_side{'L' if x < 0 else 'R'}"; e.scale = (.03, .92, 1.32); bpy.ops.object.transform_apply(scale=True); finish(e, "birch", smooth=False, parent=root)
    bpy.ops.mesh.primitive_cone_add(vertices=4, radius1=.6, radius2=.12, depth=.4, location=(0, -.32, 1.0), rotation=(-math.pi / 2, math.pi / 4, 0)); hf = active(); hf.name = "cab_hf"
    bm = bmesh.new(); bm.from_mesh(hf.data); bmesh.ops.delete(bm, geom=[f for f in bm.faces if len(f.verts) == 4 and f.normal.dot(Vector((0, 0, -1))) > .9], context="FACES"); bm.to_mesh(hf.data); bm.free()
    sol = hf.modifiers.new("s", "SOLIDIFY"); sol.thickness = .02; finish(hf, "chrome", smooth=False, parent=root)
    cyl("cab_hfthroat", .1, .05, (0, -.12, 1.0), "dark", rot=(math.pi / 2, 0, 0), parent=root)
    bpy.ops.mesh.primitive_cube_add(size=1, location=(0, -.4, .45)); m2 = active(); m2.name = "cab_mouth"; m2.scale = (.82, .1, .55); bpy.ops.object.transform_apply(scale=True); finish(m2, "dark", smooth=False, parent=root)
    lf = empty("cab_lf", (0, -.36, .45), root)
    bpy.ops.mesh.primitive_cone_add(vertices=48, radius1=.26, radius2=.06, depth=.14, location=(0, -.4, .45), rotation=(math.pi / 2, 0, 0)); c2 = active(); c2.name = "cab_cone"; finish(c2, "chrome", parent=lf)
    sph("cab_cap", .07, (0, -.47, .45), "dark", scale=(1, .5, 1), parent=lf, seg=16)
    for x in (-.3, .3): cyl(f"cab_port{'L' if x < 0 else 'R'}", .06, .04, (x, -.46, .13), "dark", rot=(math.pi / 2, 0, 0), parent=root)
    export("horn")

# ---------- CYBORG OCTOPUS: chrome dome head, red eye, eight tapered tentacles (curled in the shader), in a rounded triangle ----------
def octo():
    reset(); root = empty("oc")
    sph("oc_head", .55, (0, 0, 1.55), "chrome", scale=(1, .95, 1.25), parent=root)
    tor("oc_seam", .5, .03, (0, 0, 1.5), "dark", parent=root); bpy.data.objects["oc_seam"].scale = (1.05, 1.0, 1)
    sph("oc_eyering", .17, (0, -.5, 1.5), "dark", scale=(1, .4, 1), parent=root, seg=24); sph("oc_eye", .1, (0, -.56, 1.5), "eye", scale=(1, .5, 1), parent=root, seg=16)
    for k in range(5): cyl(f"oc_rivet{k}", .025, .02, (math.sin((k - 2) * .35) * .53, -math.cos((k - 2) * .35) * .53 + .02, 1.9), "dark", rot=(math.pi / 2 - .3, 0, (k - 2) * .35), verts=10, parent=root)
    for k in range(8):
        a = k / 8 * math.tau + math.pi / 8; x, y = math.cos(a) * .32, math.sin(a) * .32
        bpy.ops.mesh.primitive_cone_add(vertices=20, radius1=.11, radius2=.02, depth=1.5, location=(x, y, .35)); t = active(); t.name = f"oc_arm{k}"
        bm = bmesh.new(); bm.from_mesh(t.data); bmesh.ops.subdivide_edges(bm, edges=[e for e in bm.edges if abs(e.verts[0].co.z - e.verts[1].co.z) > .5], cuts=24, use_grid_fill=False); bm.to_mesh(t.data); bm.free()
        set_origin(t, (x, y, 1.1)); finish(t, "chrome", parent=root)
        for r in range(5):
            z = 1.0 - r * .25; sph(f"oc_arm{k}_ring{r}", .1 - r * .015, (x, y, z), "dark", scale=(1, 1, .35), parent=t, seg=12)
    bpy.ops.mesh.primitive_torus_add(major_radius=1.9, minor_radius=.06, major_segments=3, minor_segments=12, location=(0, .2, 1.1), rotation=(math.pi / 2, math.pi / 2, 0)); tr = active(); tr.name = "oc_tri"
    finish(tr, "white", smooth=False, parent=root)
    export("octo")

if __name__ == "__main__":
    os.makedirs(OUT, exist_ok=True); which = sys.argv[1:] or ["mug", "koi", "tube", "inflat", "heart", "horn", "octo"]
    for w in which: {"mug": mug, "koi": koi, "tube": tubeman, "inflat": inflatable, "heart": heart, "horn": horn, "octo": octo}[w]()
    print("exported", which, "->", os.path.abspath(OUT))
