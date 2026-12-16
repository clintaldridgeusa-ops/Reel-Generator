# Got That round 2 (Clint 12/16): the koi rider rebuilt at mug-head detail (rider turned to the camera), the floating island,
# a cloud puff, and the HWR-1 resonator as a 3D cutaway. Reuses the helpers in characters.py.
# Run: /opt/bvenv/bin/python tools/blender/gotthat2.py [koi2] [hwr] && python3 tools/glb2js.py
import bpy, bmesh, math, os, sys, random
from mathutils import Vector, noise
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import characters as ch
from characters import empty, cyl, sph, tor, tube, set_origin, finish, active, export, set_parent

ch.C.update(koir=(0.93, 0.30, 0.08), fin=(1.0, 0.80, 0.55), ray=(0.90, 0.52, 0.22), lip=(0.95, 0.55, 0.45), eyew=(0.99, 0.97, 0.92),
            poncho=(0.90, 0.78, 0.58), jeans=(0.45, 0.46, 0.58), sole=(0.97, 0.95, 0.92), upper=(0.45, 0.36, 0.62), bag=(0.72, 0.55, 0.36),
            strap=(0.30, 0.27, 0.30), roll=(0.80, 0.62, 0.40), rock=(0.50, 0.40, 0.42), grass=(0.62, 0.66, 0.50), dome=(0.78, 0.72, 0.80),
            water=(0.80, 0.92, 1.0), cloud=(1.0, 0.96, 0.94), mask=(0.97, 0.93, 0.84),
            steel=(0.62, 0.65, 0.72), blue=(0.02, 0.16, 0.85), bluel=(0.55, 0.75, 1.0), node=(0.95, 0.25, 0.18), paper=(0.93, 0.95, 0.98), navy=(0.10, 0.14, 0.30))

def ysig(prefix, parent, c, s, axis="y", m="ink", r=.012):
    """the Y sigil (Y with two crossbars), drawn as tubes on a plane facing -axis at centre c, size s"""
    cx, cy, cz = c
    def P(u, v): return (cx + u * s, cy, cz + v * s) if axis == "y" else (cx, cy + u * s, cz + v * s)
    tube(f"{prefix}_a", [P(-.5, .55), P(0, 0)], r, m, parent=parent); tube(f"{prefix}_b", [P(.5, .55), P(0, 0)], r, m, parent=parent)
    tube(f"{prefix}_c", [P(0, 0), P(0, -.6)], r, m, parent=parent)
    tube(f"{prefix}_d", [P(-.32, -.15), P(.32, -.15)], r, m, parent=parent); tube(f"{prefix}_e", [P(-.32, -.38), P(.32, -.38)], r, m, parent=parent)

def sheet(name, pts, m, parent, origin=None, th=.012):
    me = bpy.data.meshes.new(name); n = len(pts); verts = [Vector(p) for p in pts] + [Vector(p) + Vector((0, th, 0)) for p in pts]
    faces = [list(range(n)), list(range(2 * n - 1, n - 1, -1))] + [[i, (i + 1) % n, n + (i + 1) % n, n + i] for i in range(n)]
    me.from_pydata([tuple(v) for v in verts], [], faces); o = bpy.data.objects.new(name, me); bpy.context.collection.objects.link(o)
    bpy.context.view_layer.objects.active = o
    if origin is not None: set_origin(o, origin)
    return finish(o, m, smooth=False, parent=parent)

def fan(name, base, tips, m, parent, origin, rays=True):
    """a flowing fin: a fan from base points out to scalloped tips, with ray lines"""
    o = sheet(name, base + tips, m, parent, origin)
    if rays:
        for k, t in enumerate(tips[1:-1:2]):
            b = base[min(len(base) - 1, k * len(base) // max(1, len(tips) // 2))]
            tube(f"{name}_ray{k}", [b, ((b[0] + t[0]) / 2, (b[1] + t[1]) / 2 - .004, (b[2] + t[2]) / 2), t], .006, "ray", parent=o)
    return o

# ---------- KOI RIDER v2: big carp (blunt head, lips, 2 pairs of barbels, flowing fins with rays, harness + Y saddlebags);
#            rider in a poncho with the Y, jeans, sneakers, bedroll + pack, scarf, dreads, orange headphones, Y mug with steam, smiley lantern.
#            Fish flies +X. The rider's head and torso turn toward -Y (the camera side) so we see the six-dot face. ----------
def koi2():
    ch.reset(); root = empty("koi"); random.seed(7)
    fish = empty("koi_fish", (0, 0, 0), root)
    bpy.ops.mesh.primitive_uv_sphere_add(segments=96, ring_count=48, radius=1, location=(0, 0, 0)); b = active(); b.name = "koi_body"
    bm = bmesh.new(); bm.from_mesh(b.data)
    for v in bm.verts:   # u: 0 tail .. 1 snout; blunt rounded head, deep shoulders, thin tail stalk
        u = min(1, max(0, (v.co.x + 1) / 2))
        prof = math.sqrt(max(0, 1 - ((u - .7) / .32) ** 2)) ** .55 if u > .7 else .14 + .86 * math.sin(u / .7 * math.pi / 2) ** 1.3   # blunt round head, deep shoulders, thin stalk
        v.co.x *= 2.0; v.co.y *= .5 * prof + .025; v.co.z *= .58 * prof + .03
        if v.co.z < 0: v.co.z *= .82
    bm.to_mesh(b.data); bm.free(); finish(b, "koiw", sub=1, parent=fish)
    b.data.materials.append(ch.mat("koio")); b.data.materials.append(ch.mat("koir"))
    for p in b.data.polygons:   # kohaku patches: big orange saddles on the back, a red cap on the head, cream belly
        c = p.center; n = noise.noise(Vector((c.x * 1.1, c.y * 1.6, c.z * 1.6 + 3.1)))
        if c.z > -.12 and c.x < 1.75 and n > -.05: p.material_index = 1
        if c.x > 1.45 and c.z > .05 and abs(c.y) < .3: p.material_index = 2
        if c.z < -.2: p.material_index = 0
    tor("koi_lips", .1, .045, (1.98, 0, -.06), "lip", rot=(0, math.pi / 2, 0), parent=fish)
    for s, nm in ((-1, "L"), (1, "R")):
        sph(f"koi_eye{nm}", .085, (1.62, s * .3, .12), "eyew", scale=(1, .6, 1), parent=fish, seg=24)
        sph(f"koi_pupil{nm}", .05, (1.65, s * .345, .13), "ink", scale=(1, .5, 1), parent=fish, seg=16)
        tor(f"koi_gill{nm}", .38, .012, (1.25, s * .36, -.02), "ray", rot=(math.pi / 2, 0, 0), arc=(-.9, .9), parent=fish)
        bpy.data.objects[f"koi_gill{nm}"].scale = (.6, 1, 1)
        for j, (L, dz) in enumerate(((1.0, -.05), (.55, -.12))):   # long barbel + short barbel, each its own wave root
            o = tube(f"koi_barbel{nm}{j}", [(1.95, s * .1, dz), (2.25, s * (.2 + j * .05), dz - .15), (2.15 + L * .2, s * .28, dz - .2 * L), (2.1 + L * .3, s * .24, dz - .38 * L)],
                     .022 - j * .005, "koio", parent=fish, origin=(1.95, s * .1, dz))
        fan(f"koi_pec{nm}", [(1.05, s * .4, -.28), (.85, s * .42, -.32)], [(.85, s * .55, -.5), (.6, s * 1.0, -.72), (.45, s * .95, -.6), (.3, s * .8, -.48), (.55, s * .6, -.38)],
            "fin", fish, (1.05, s * .4, -.28))
        fan(f"koi_pelv{nm}", [(-.1, s * .2, -.45), (-.3, s * .18, -.42)], [(-.25, s * .35, -.75), (-.5, s * .4, -.82), (-.55, s * .3, -.6)], "fin", fish, (-.1, s * .2, -.45), rays=False)
        for k in range(14):   # scale crescents along the flank (detail like the mug's hatching)
            x = 1.1 - k * .17; z = .18 if k % 2 else .02; y = s * (.5 * (max(0, math.sin(min(1, ((x / 2 + 1) / 2) * 1.04) * math.pi)) ** .42) * (.18 + .82 * ((x / 2 + 1) / 2) ** .35) + .02)
            if abs(y) > .12: tor(f"koi_scale{nm}{k}", .07, .008, (x, y, z), "ray", rot=(math.pi / 2, 0, math.pi / 2 * 0), arc=(-2.2, -.9), parent=fish)
    tail = [(-1.75, 0, 0), (-2.1, 0, .35), (-2.75, 0, 1.0), (-2.95, 0, .9), (-3.0, 0, .55), (-2.7, 0, .12), (-2.95, 0, -.25), (-3.05, 0, -.7), (-2.8, 0, -.95), (-2.1, 0, -.3)]
    t = sheet("koi_tail", tail, "fin", fish, (-1.75, 0, 0))
    for k, z in enumerate((.85, .5, .15, -.25, -.65)): tube(f"koi_tail_ray{k}", [(-1.8, .006, 0), (-2.4, .006, z * .6), (-2.85, .006, z)], .007, "ray", parent=t)
    fan("koi_dorsal", [(.6, 0, .5), (-.9, 0, .4)], [(.4, 0, .75), (0, 0, .95), (-.4, 0, .9), (-.8, 0, .78), (-1.2, 0, .55), (-1.3, 0, .35)], "fin", fish, (.6, 0, .5))
    # harness: a strap round the shoulders, girth strap, saddlebags with the Y on both flanks
    tor("koi_girth", .62, .035, (.3, 0, .0), "strap", rot=(0, math.pi / 2, 0), parent=fish); bpy.data.objects["koi_girth"].scale = (1, .82, 1)
    tube("koi_rein", [(1.55, -.38, .12), (1.0, -.5, .3), (.55, -.35, .62)], .02, "strap", parent=fish)
    for s, nm in ((-1, "L"), (1, "R")):
        bpy.ops.mesh.primitive_cube_add(size=1, location=(.0, s * .55, .05)); bg = active(); bg.name = f"koi_bag{nm}"; bg.scale = (.42, .14, .32)
        bpy.ops.object.transform_apply(scale=True); bv = bg.modifiers.new("b", "BEVEL"); bv.width = .04; bv.segments = 3; finish(bg, "bag", smooth=False, parent=fish)
        bpy.ops.mesh.primitive_cube_add(size=1, location=(.0, s * .62, .18)); fl = active(); fl.name = f"koi_flap{nm}"; fl.scale = (.43, .03, .14); bpy.ops.object.transform_apply(scale=True); finish(fl, "roll", smooth=False, parent=fish)
        ysig(f"koi_bagY{nm}", fish, (.0, s * .63 - (.002 if s < 0 else -.002), -.02), .16, m="ink", r=.01)
        cyl(f"koi_buckle{nm}", .035, .02, (.0, s * .64, .11), "steel", rot=(math.pi / 2, 0, 0), parent=fish)
    # ---- rider (sits at x~.35 on the back; torso yawed ~35 deg to the camera) ----
    rider = empty("koi_rider", (.35, 0, .55), root)
    tor("koi_roll", .2, .12, (-.25, 0, .72), "roll", rot=(math.pi / 2, 0, 0), parent=rider); bpy.data.objects["koi_roll"].scale = (1, 1, 1)
    cyl("koi_rollcore", .2, .5, (-.25, 0, .72), "roll", rot=(math.pi / 2, 0, 0), parent=rider)
    tor("koi_rollspiral", .1, .015, (-.25, -.25, .72), "ink", rot=(math.pi / 2, 0, 0), arc=(-3.0, 2.2), parent=rider)
    for s, nm in ((-1, "L"), (1, "R")):   # legs astride: thigh forward and down the flank, shin down, sneaker
        tube(f"koi_leg{nm}", [(.3, s * .18, .7), (.62, s * .42, .58), (.7, s * .58, .22), (.62, s * .6, -.05)], .1, "jeans", parent=rider)
        tor(f"koi_cuff{nm}", .1, .025, (.63, s * .6, .02), "jeans", parent=rider)
        sph(f"koi_shoe{nm}", .13, (.72, s * .62, -.16), "upper", scale=(1.7, .85, .75), parent=rider)
        sph(f"koi_sole{nm}", .13, (.72, s * .62, -.21), "sole", scale=(1.75, .9, .3), parent=rider)
        for k in range(3): tube(f"koi_lace{nm}{k}", [(.68 + k * .06, s * .54, -.1), (.68 + k * .06, s * .7, -.1)], .008, "sole", parent=rider)
    torso = empty("koi_torso", (.35, 0, .85), rider)
    bpy.ops.mesh.primitive_cone_add(vertices=64, radius1=.55, radius2=.16, depth=.95, location=(.35, 0, 1.08)); pon = active(); pon.name = "koi_poncho"
    bm = bmesh.new(); bm.from_mesh(pon.data)
    for v in bm.verts:   # soft folds in the hem
        if v.co.z < 0: a = math.atan2(v.co.y, v.co.x); v.co.x *= 1 + .06 * math.sin(a * 7); v.co.y *= 1 + .06 * math.sin(a * 7)
    bm.to_mesh(pon.data); bm.free(); finish(pon, "poncho", sub=1, parent=torso)
    for k in range(16):   # triangle hem band
        a = k / 16 * math.tau; x, y = .35 + math.cos(a) * .5, math.sin(a) * .5
        bpy.ops.mesh.primitive_cone_add(vertices=3, radius1=.06, depth=.01, location=(x, y, .7), rotation=(math.pi / 2, 0, a + math.pi / 2)); tr = active(); tr.name = f"koi_hem{k}"
        finish(tr, "ink", smooth=False, parent=torso)
    ysig("koi_chestY", torso, (.33, -.3, 1.08), .2, r=.013)
    sc = tor("koi_scarfwrap", .17, .07, (.35, 0, 1.5), "orange", parent=torso)
    scarf = bpy.data.meshes.new("koi_scarf"); n = 14; verts = []; faces = []
    for i in range(n + 1):
        x = -i * .17; w = .11 * (1 - i / n * .35); verts += [(.25 + x, .08, 1.45 + w), (.25 + x, .08, 1.45 - w)]
        if i: faces.append([2 * i - 2, 2 * i - 1, 2 * i + 1, 2 * i])
    scarf.from_pydata(verts, [], faces); so = bpy.data.objects.new("koi_scarf", scarf); bpy.context.collection.objects.link(so)
    sol = so.modifiers.new("t", "SOLIDIFY"); sol.thickness = .025; finish(so, "orange", parent=torso)
    bpy.ops.mesh.primitive_cube_add(size=1, location=(.05, .0, 1.15)); pk = active(); pk.name = "koi_pack"; pk.scale = (.22, .36, .42); bpy.ops.object.transform_apply(scale=True)
    bv = pk.modifiers.new("b", "BEVEL"); bv.width = .05; bv.segments = 3; finish(pk, "bag", smooth=False, parent=torso)
    # near arm (camera side) holds the Y mug up; far arm holds the lantern out behind
    arm = empty("koi_arm", (.42, -.3, 1.3), torso)
    tube("koi_armN", [(.42, -.3, 1.3), (.7, -.42, 1.02), (.98, -.4, 1.1)], .075, "poncho", parent=arm)
    sph("koi_handN", .07, (1.01, -.4, 1.14), "mask", parent=arm)
    cup = empty("koi_cup", (1.05, -.42, 1.2), arm)
    cyl("koi_mug", .1, .2, (1.05, -.42, 1.23), "mask", parent=cup); cyl("koi_mugcoffee", .085, .01, (1.05, -.42, 1.33), "coffee", parent=cup)
    tor("koi_mughandle", .055, .016, (1.16, -.42, 1.23), "mask", rot=(math.pi / 2, 0, 0), arc=(-1.6, 1.6), parent=cup)
    ysig("koi_mugY", cup, (1.05, -.525, 1.23), .1, r=.007)
    for k in range(2):
        x = 1.03 + k * .05; st = empty(f"koi_steam{k}", (x, -.42, 1.35), cup)
        tube(f"koi_steam{k}_wisp", [(x, -.42, 1.35), (x + .05, -.42, 1.5), (x + .15, -.42, 1.62), (x + .3, -.42, 1.7 + k * .08)], .02 - k * .004, "white", parent=st, origin=(x, -.42, 1.35))
    lan = empty("koi_lantern", (.15, .42, 1.2), torso)
    tube("koi_armF", [(.3, .28, 1.3), (.05, .45, 1.15), (-.25, .55, 1.15)], .07, "poncho", parent=lan)
    sph("koi_handF", .065, (-.28, .56, 1.15), "mask", parent=lan)
    lb = empty("koi_lanternBody", (-.3, .56, 1.1), lan)
    tube("koi_lanternBail", [(-.36, .56, 1.0), (-.3, .56, 1.1), (-.24, .56, 1.0)], .01, "ink", parent=lb)
    cyl("koi_lanternCap", .1, .05, (-.3, .56, .98), "ink", parent=lb); cyl("koi_lanternBase", .1, .04, (-.3, .56, .72), "ink", parent=lb)
    cyl("koi_lanternGlass", .085, .22, (-.3, .56, .85), "lamp", parent=lb)
    for k in range(4): a = k / 4 * math.tau + .4; tube(f"koi_lanternBar{k}", [(-.3 + math.cos(a) * .088, .56 + math.sin(a) * .088, .74), (-.3 + math.cos(a) * .088, .56 + math.sin(a) * .088, .97)], .008, "ink", parent=lb)
    # head: an egg mask turned toward the camera; orange headphones with the triangle, dreads streaming back
    head = empty("koi_head", (.38, 0, 1.78), torso)
    sph("koi_skull", .3, (.38, 0, 1.8), "mask", scale=(.92, .9, 1.12), parent=head)
    sph("koi_hairback", .29, (.32, 0, 1.85), "hair", scale=(.85, .86, 1.08), parent=head)
    for i, (y, z) in enumerate([(-.075, .075), (.075, .075), (-.075, 0), (.075, 0), (-.075, -.075), (.075, -.075)]):   # six dots on the +X face
        sph(f"koi_dot{i}", .036, (.645, y, 1.86 + z), "ink", scale=(.45, 1, 1), parent=head, seg=14)
    tor("koi_smile", .12, .016, (.645, 0, 1.75), "ink", rot=(math.pi / 2, 0, math.pi / 2), arc=(-math.pi * .82, -math.pi * .18), parent=head)
    tor("koi_band", .32, .032, (.38, 0, 1.85), "band", rot=(0, -math.pi / 2, 0), arc=(-math.pi / 2 - .05, math.pi / 2 + .05), parent=head)
    for s, nm in ((-1, "L"), (1, "R")):
        hp = empty(f"koi_phone{nm}", (.38, s * .28, 1.8), head)
        cyl(f"koi_phone{nm}_shell", .12, .1, (.38, s * .3, 1.8), "orange", rot=(math.pi / 2, 0, 0), parent=hp)
        cyl(f"koi_phone{nm}_rim", .125, .03, (.38, s * .25, 1.8), "band", rot=(math.pi / 2, 0, 0), parent=hp)
        bpy.ops.mesh.primitive_cone_add(vertices=3, radius1=.06, depth=.012, location=(.38, s * .355, 1.8), rotation=(math.pi / 2, 0, 0)); tr = active(); tr.name = f"koi_phone{nm}_tri"
        finish(tr, "ink", smooth=False, parent=hp)
    for k in range(12):   # dreads: rooted round the back of the skull, stream to -X; each is a wave root
        a = (k - 5.5) / 5.5; y0 = a * .24; z0 = 1.93 - abs(a) * .12 + (k % 3) * .03
        tube(f"koi_hair{k}", [(.2, y0, z0), (-.1, y0 * 1.4, z0 + .05), (-.45, y0 * 1.9, z0 - .02), (-1.1 - (k % 4) * .1, y0 * 2.6, z0 - .2)], .034 - (k % 3) * .004, "hair", parent=head, origin=(.2, y0, z0))
    # turn torso + head toward the camera (-Y side)
    torso.rotation_euler = (0, 0, -.3); head.rotation_euler = (0, 0, -.85)
    # ---- floating island (separate root, drawn far behind) ----
    isle = empty("isle", (0, 0, 0))
    bpy.ops.mesh.primitive_cone_add(vertices=24, radius1=1.6, radius2=.02, depth=1.8, location=(0, 0, -.9), rotation=(math.pi, 0, 0)); rk = active(); rk.name = "isle_rock"
    bm = bmesh.new(); bm.from_mesh(rk.data); bmesh.ops.subdivide_edges(bm, edges=bm.edges[:], cuts=3, use_grid_fill=True)
    for v in bm.verts: d = noise.noise(v.co * 2.2) * .22 + noise.noise(v.co * 6) * .06; v.co += v.co.normalized() * d if v.co.length > 0 else Vector()
    bm.to_mesh(rk.data); bm.free(); finish(rk, "rock", smooth=False, parent=isle)
    cyl("isle_top", 1.6, .12, (0, 0, .02), "grass", verts=24, parent=isle)
    for k, (x, y, r) in enumerate(((-.5, .2, .45), (.35, -.1, .55), (.9, .3, .3))):
        sph(f"isle_dome{k}", r, (x, y, .05), "dome", scale=(1, 1, .8), parent=isle)
        tor(f"isle_domering{k}", r * .98, .015, (x, y, .08), "ink", parent=isle)
    for k, (x, y, h) in enumerate(((-.95, -.2, 1.2), (.1, .5, 1.6), (1.25, -.25, .9))):
        cyl(f"isle_tower{k}", .06, h, (x, y, h / 2), "dome", verts=12, parent=isle); sph(f"isle_towerball{k}", .1, (x, y, h + .05), "dome", parent=isle, seg=12)
        cyl(f"isle_towerdish{k}", .2, .03, (x, y, h * .8), "dome", verts=16, parent=isle)
    for k, x in enumerate((-.2, .25)):   # waterfalls off the near edge
        bpy.ops.mesh.primitive_plane_add(size=1, location=(x, -1.45, -.8), rotation=(math.pi / 2, 0, 0)); w = active(); w.name = f"isle_fall{k}"; w.scale = (.18 + k * .06, 1.6, 1)
        bpy.ops.object.transform_apply(scale=True); finish(w, "water", smooth=False, parent=isle)
    # ---- cloud puff (separate root, instanced near the camera on the drop) ----
    cl = empty("cloud", (0, 0, 0))
    for k, (x, z, r) in enumerate(((-.6, 0, .45), (0, .2, .6), (.6, .05, .5), (1.05, -.05, .35), (-1.0, -.08, .32))):
        sph(f"cloud_p{k}", r, (x, 0, z), "cloud", scale=(1, .7, .85), parent=cl, seg=24)
    export("koi2")

# ---------- HWR-1 HARMONIC WAVEFIELD RESONATOR: a cutaway assembly along X (front half of the housing cut away, -Y faces the camera).
#            Every group is an empty so the engine can explode it on the drop. Strands are straight tubes the shader bends into standing waves. ----------
def bolts(prefix, parent, x, R, n, r=.035, axis_x=True):
    for k in range(n):
        a = k / n * math.tau; sph(f"{prefix}{k}", r, (x, math.cos(a) * R, math.sin(a) * R), "steel", parent=parent, seg=10)
def hwr():
    ch.reset(); root = empty("hwr"); L = 2.4
    base = empty("hwr_base", (0, 0, -.95), root)
    bpy.ops.mesh.primitive_cube_add(size=1, location=(0, .05, -1.02)); sl = active(); sl.name = "hwr_rail"; sl.scale = (3.6, .9, .1); bpy.ops.object.transform_apply(scale=True)
    bv = sl.modifiers.new("b", "BEVEL"); bv.width = .03; finish(sl, "steel", smooth=False, parent=base)
    for x in (-1.1, 1.1):
        bpy.ops.mesh.primitive_cube_add(size=1, location=(x, .05, -.82)); ft = active(); ft.name = f"hwr_foot{'L' if x < 0 else 'R'}"; ft.scale = (.35, .7, .32); bpy.ops.object.transform_apply(scale=True)
        bv = ft.modifiers.new("b", "BEVEL"); bv.width = .04; finish(ft, "navy", smooth=False, parent=base)
    shell = empty("hwr_shell", (0, .2, 0), root)
    bpy.ops.mesh.primitive_cylinder_add(vertices=64, radius=.72, depth=L, location=(0, 0, 0), rotation=(0, math.pi / 2, 0)); sh = active(); sh.name = "hwr_housing"
    bm = bmesh.new(); bm.from_mesh(sh.data); bmesh.ops.delete(bm, geom=[f for f in bm.faces if f.calc_center_median().y < .02 or abs(f.normal.x) > .9], context="FACES"); bm.to_mesh(sh.data); bm.free()
    so = sh.modifiers.new("t", "SOLIDIFY"); so.thickness = .06; so.offset = 1; finish(sh, "steel", parent=shell)
    bpy.ops.mesh.primitive_cylinder_add(vertices=64, radius=.66, depth=L - .05, location=(0, 0, 0), rotation=(0, math.pi / 2, 0)); ln = active(); ln.name = "hwr_liner"
    bm = bmesh.new(); bm.from_mesh(ln.data); bmesh.ops.delete(bm, geom=[f for f in bm.faces if f.calc_center_median().y < .02 or abs(f.normal.x) > .9], context="FACES")
    bmesh.ops.reverse_faces(bm, faces=bm.faces[:]); bm.to_mesh(ln.data); bm.free(); finish(ln, "bluel", parent=shell)
    hump = empty("hwr_hump", (0, .1, .75), root)
    bpy.ops.mesh.primitive_cube_add(size=1, location=(0, .25, .82)); hb = active(); hb.name = "hwr_humpbox"; hb.scale = (1.3, .5, .22); bpy.ops.object.transform_apply(scale=True)
    bv = hb.modifiers.new("b", "BEVEL"); bv.width = .08; bv.segments = 4; finish(hb, "navy", smooth=False, parent=hump)
    for k in range(5): cyl(f"hwr_fin{k}", .02, .45, (-.5 + k * .25, .25, .97), "steel", rot=(math.pi / 2, 0, 0), parent=hump)
    ph = empty("hwr_phase", (.9, -.1, .85), root)
    bpy.ops.mesh.primitive_cube_add(size=1, location=(.9, -.1, .85)); pb = active(); pb.name = "hwr_phasebox"; pb.scale = (.3, .3, .25); bpy.ops.object.transform_apply(scale=True); finish(pb, "orange", smooth=False, parent=ph)
    cyl("hwr_knob", .08, .1, (.9, -.27, .88), "ink", rot=(math.pi / 2, 0, 0), parent=ph); cyl("hwr_knobtick", .012, .05, (.9, -.33, .93), "white", parent=ph)
    glass = empty("hwr_glass", (0, 0, 0), root)
    for k in range(5): tor(f"hwr_ring{k}", .52, .012, (-1.1 + k * .55, 0, 0), "bluel", rot=(0, math.pi / 2, 0), parent=glass)
    for k in range(4): a = k / 4 * math.tau + math.pi / 4; cyl(f"hwr_rod{k}", .012, L - .2, (0, math.cos(a) * .52, math.sin(a) * .52), "bluel", rot=(0, math.pi / 2, 0), parent=glass)
    for s, nm in ((-1, "L"), (1, "R")):
        fl = empty(f"hwr_fl{nm}", (s * 1.25, 0, 0), root)
        cyl(f"hwr_fl{nm}_disc", .88, .1, (s * 1.25, 0, 0), "steel", rot=(0, math.pi / 2, 0), parent=fl); bolts(f"hwr_fl{nm}_b", fl, s * 1.25 + s * .06, .78, 12)
        cp = empty(f"hwr_cp{nm}", (s * .85, 0, 0), root)
        tor(f"hwr_cp{nm}_ring", .6, .06, (s * .85, 0, 0), "orange", rot=(0, math.pi / 2, 0), parent=cp); tor(f"hwr_cp{nm}_ring2", .6, .025, (s * .95, 0, 0), "ink", rot=(0, math.pi / 2, 0), parent=cp)
        wg = empty(f"hwr_wg{nm}", (s * 1.55, 0, 0), root)
        bpy.ops.mesh.primitive_cone_add(vertices=48, radius1=.62, radius2=.3, depth=.55, location=(s * 1.58, 0, 0), rotation=(0, s * math.pi / 2, 0)); c = active(); c.name = f"hwr_wg{nm}_cone"; finish(c, "steel", parent=wg)
        for k in range(4): tor(f"hwr_wg{nm}_rib{k}", .58 - k * .08, .015, (s * (1.36 + k * .12), 0, 0), "ink", rot=(0, math.pi / 2, 0), parent=wg)
        tr = empty(f"hwr_in{nm}", (s * 2.05, 0, 0), root)
        cyl(f"hwr_in{nm}_body", .34, .5, (s * 2.08, 0, 0), "navy", rot=(0, math.pi / 2, 0), parent=tr)
        cyl(f"hwr_in{nm}_flange", .5, .08, (s * 1.85, 0, 0), "steel", rot=(0, math.pi / 2, 0), parent=tr); bolts(f"hwr_in{nm}_b", tr, s * 1.8, .43, 8, r=.028)
        cyl(f"hwr_in{nm}_cap", .22, .1, (s * 2.36, 0, 0), "steel", rot=(0, math.pi / 2, 0), parent=tr)
        tor(f"hwr_in{nm}_band", .345, .02, (s * 2.15, 0, 0), "orange", rot=(0, math.pi / 2, 0), parent=tr)
    strings = empty("hwr_str", (-1.15, 0, 0), root)
    for k in range(13):   # 13 strands (tubes with many rings along X, so the shader can bend them into sin(n*pi*s/L)), amplitudes fanned -1..1
        tube(f"hwr_s{k}", [(-1.15 + q * 2.3 / 7, -.01 * (k % 2), 0) for q in range(8)], .009 if k != 6 else .018, "blue", parent=strings, origin=(-1.15, 0, 0))
    nd = empty("hwr_node", (0, 0, 0)); sph("hwr_nodeball", .05, (0, 0, 0), "node", parent=nd, seg=16)
    export("hwr")

if __name__ == "__main__":
    os.makedirs(ch.OUT, exist_ok=True); which = sys.argv[1:] or ["koi2"]
    for w in which: {"koi2": koi2, "hwr": hwr}[w]()
    print("exported", which)
