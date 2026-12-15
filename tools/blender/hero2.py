# Heart Machine v2 (Dec 2026): offline-render version of the glass-box Heart Machine, pushed toward Clint's own reference render:
# an anatomical heart (ventricles, atria, aortic arch, pulmonary trunk, venae cavae, coronary arteries on the surface), clamped by a
# bolted bracket with piston blocks, fed by braided hoses and red lines, on a turned base stack, inside a chamfered machined frame
# with edge-lit acrylic. Cycles only (dense voxel-remeshed heart): render_loops.py shot "hm_heart2".
import bpy, bmesh, math, os, sys, random
from mathutils import Vector
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import characters as ch
from characters import reset, empty, active, set_parent
from hero import fin, box, cyl, tor, tube, cut

ch.C.update(dict(h_heart2=(.25, .01, .01), h_vessel=(.3, .02, .02), h_redline=(.8, .02, .01)))

def ellip(name, c, r, rot=(0, 0, 0)):
    bpy.ops.mesh.primitive_uv_sphere_add(segments=48, ring_count=24, radius=1, location=c, rotation=rot); o = active(); o.name = name; o.scale = r
    bpy.ops.object.transform_apply(scale=True, rotation=True); return o
def raw_tube(name, pts, r):
    cu = bpy.data.curves.new(name, "CURVE"); cu.dimensions = "3D"; cu.bevel_depth = r; cu.bevel_resolution = 6; cu.use_fill_caps = True; cu.resolution_u = 24
    sp = cu.splines.new("BEZIER"); sp.bezier_points.add(len(pts) - 1)
    for bp, p in zip(sp.bezier_points, pts): bp.co = p; bp.handle_left_type = bp.handle_right_type = "AUTO"
    o = bpy.data.objects.new(name, cu); bpy.context.collection.objects.link(o); bpy.context.view_layer.objects.active = o
    bpy.ops.object.select_all(action="DESELECT"); o.select_set(True); bpy.ops.object.convert(target="MESH"); return active()

def anatomical_heart(c, s, parent):
    """voxel-union of chambers and great vessels -> one smooth organ; coronary arteries shrink-wrapped onto it"""
    P = lambda x, y, z: (c[0] + x * s, c[1] + y * s, c[2] + z * s)
    parts = [ellip("lv", P(.07, .02, -.08), (.40 * s, .36 * s, .56 * s), (0, -.35, 0)),          # left ventricle, apex down and to the viewer's right
             ellip("rv", P(-.14, -.1, -.0), (.36 * s, .3 * s, .44 * s), (0, -.2, 0)),           # right ventricle wraps the front-left
             ellip("ra", P(-.33, .02, .33), (.22 * s, .2 * s, .2 * s)),                         # right atrium
             ellip("la", P(.26, .14, .34), (.2 * s, .18 * s, .17 * s)),                         # left atrium
             ellip("aur", P(.32, -.12, .3), (.13 * s, .07 * s, .09 * s), (0, .5, .3))]          # left auricle flap
    parts += [raw_tube("ao", [P(.02, .02, .3), P(.0, .05, .72), P(.22, .1, .92), P(.45, .2, .8), P(.5, .3, .5)], .12 * s),      # ascending aorta + arch
              raw_tube("pa", [P(-.1, -.16, .28), P(-.08, -.2, .62), P(.05, -.12, .82)], .1 * s),                               # pulmonary trunk (front)
              raw_tube("svc", [P(-.34, .04, .4), P(-.35, .04, .95)], .085 * s),                                                 # superior vena cava
              raw_tube("ivc", [P(-.3, .08, -.1), P(-.32, .12, -.55)], .08 * s)]
    for k, (x, z) in enumerate([(.06, .95), (.18, 1.02), (.3, .98)]): parts.append(raw_tube(f"br{k}", [P(x, .08, .86), P(x * 1.05, .08, z + .12)], .035 * s))   # arch branches
    base = parts[0]; bpy.ops.object.select_all(action="DESELECT")
    for o in parts: o.select_set(True)
    bpy.context.view_layer.objects.active = base; bpy.ops.object.join()
    rm = base.modifiers.new("rm", "REMESH"); rm.mode = "VOXEL"; rm.voxel_size = .011 * s; rm.use_smooth_shade = True
    sm = base.modifiers.new("sm", "CORRECTIVE_SMOOTH"); sm.iterations = 12; sm.smooth_type = "LENGTH_WEIGHTED"
    bpy.ops.object.modifier_apply(modifier="rm"); bpy.ops.object.modifier_apply(modifier="sm")
    base.name = "hv_heart"; fin(base, "h_heart2", parent)
    # coronary arteries: curves drawn over the surface, shrink-wrapped onto it, a little proud
    random.seed(7); cor = []
    paths = [[(-.02, -.5, .3), (.0, -.52, .0), (.06, -.45, -.3), (.14, -.32, -.55)],               # anterior descending
             [(-.2, -.42, .25), (-.4, -.3, .1), (-.45, -.1, -.1), (-.4, .1, -.2)],                   # right coronary
             [(.15, -.35, .28), (.38, -.25, .18), (.48, -.05, .0), (.45, .15, -.1)]]                  # circumflex
    for k in range(9):   # branches off the main three
        a = paths[k % 3]; i = 1 + k % 2; p0 = Vector(a[i]); d = Vector((random.uniform(-.2, .2), random.uniform(-.05, .05), -random.uniform(.15, .35)))
        paths.append([tuple(p0), tuple(p0 + d * .5 + Vector((random.uniform(-.05, .05), 0, 0))), tuple(p0 + d)])
    for k, pts in enumerate(paths):
        o = raw_tube(f"hv_cor{k}", [P(*p) for p in pts], (.022 if k < 3 else .012) * s)
        sw = o.modifiers.new("sw", "SHRINKWRAP"); sw.target = base; sw.wrap_mode = "OUTSIDE_SURFACE"; sw.offset = .012 * s
        bpy.context.view_layer.objects.active = o; bpy.ops.object.modifier_apply(modifier="sw"); fin(o, "h_vessel", parent); cor.append(o)
    return base

def hbox2():
    reset(); root = empty("hv"); W, D, H = 1.1, .78, 1.12; zc = 1.2
    # ---- frame: square rails, chamfered corner brackets, 45-degree gusset plates on the front and back faces ----
    for sx in (-1, 1):
        for sy in (-1, 1): box(f"hv_post{sx}{sy}", (.09, .09, H * 2), (sx * W, sy * D, zc), "h_alu", root, .012)
        for sz in (-1, 1): box(f"hv_rx{sx}{sz}", (.09, D * 2, .09), (sx * W, 0, zc + sz * H), "h_alu", root, .012)
    for sy in (-1, 1):
        for sz in (-1, 1): box(f"hv_ry{sy}{sz}", (W * 2, .09, .09), (0, sy * D, zc + sz * H), "h_alu", root, .012)
    for sx in (-1, 1):
        for sy in (-1, 1):
            for sz in (-1, 1):
                p = Vector((sx * W, sy * D, zc + sz * H))
                bpy.ops.mesh.primitive_cube_add(size=1, location=p); b = active(); b.name = f"hv_blk{sx}{sy}{sz}"; b.scale = (.28, .28, .28); bpy.ops.object.transform_apply(scale=True)
                bv = b.modifiers.new("ch", "BEVEL"); bv.width = .075; bv.segments = 1; fin(b, "h_alu", root, bevel=.008, seg=2)
                for k, (dx, dz) in enumerate([(-.07, -.07), (.07, -.07), (-.07, .07), (.07, .07)]):
                    cyl(f"hv_scr{sx}{sy}{sz}{k}", .018, .014, (p.x + dx, p.y + sy * .142, p.z + dz), "h_chrome", root, (math.pi / 2, 0, 0), verts=24, bevel=.003)
                g = box(f"hv_gus{sx}{sy}{sz}", (.2, .05, .07), (p.x - sx * .17, p.y, p.z - sz * .17), "h_anod", root, .012, rot=(0, sx * sz * math.pi / 4, 0))
    # ---- acrylic walls with red light along every inner edge ----
    for sy in (-1, 1): box(f"hv_paneY{sy}", (W * 2 - .1, .014, H * 2 - .1), (0, sy * (D - .02), zc), "h_acryl", root, .003)
    for sx in (-1, 1): box(f"hv_paneX{sx}", (.014, D * 2 - .1, H * 2 - .1), (sx * (W - .02), 0, zc), "h_acryl", root, .003)
    for sy in (-1, 1):
        for sz in (-1, 1): box(f"hv_ledh{sy}{sz}", (W * 2 - .4, .012, .012), (0, sy * (D - .05), zc + sz * (H - .06)), "h_led", root, .002)
        for sx in (-1, 1): box(f"hv_ledv{sy}{sx}", (.012, .012, H * 2 - .4), (sx * (W - .06), sy * (D - .05), zc), "h_led", root, .002)
    box("hv_top", (W * 2 - .12, D * 2 - .12, .05), (0, 0, zc + H - .03), "h_anod", root, .008)
    # ---- turned base stack with glowing grooves, and a cradle ----
    z = zc - H + .06
    for k, (r, h, m) in enumerate([(.78, .07, "h_alu"), (.7, .05, "h_anod"), (.62, .08, "h_alu"), (.5, .05, "h_anod"), (.4, .07, "h_alu"), (.28, .05, "h_chrome")]):
        cyl(f"hv_base{k}", r, h, (0, 0, z + h / 2), m, root, bevel=.008, verts=96); z += h
        if k in (0, 2, 4): tor(f"hv_glow{k}", r - .03, .01, (0, 0, z + .002), "h_led", root, seg=(96, 8))
    for k in range(8):
        a = k / 8 * math.tau + math.pi / 8; box(f"hv_foot{k}", (.14, .1, .12), (math.cos(a) * .72, math.sin(a) * .72, zc - H + .16), "h_alu", root, .01, rot=(0, 0, a))
    cyl("hv_stem", .07, .3, (0, 0, z + .15), "h_chrome", root); cyl("hv_cup", .16, .06, (0, 0, z + .32), "h_alu", root, bevel=.01)
    # ---- the heart ----
    hb = empty("hv_beat", (0, 0, zc + .05), root)
    heart = anatomical_heart((0, 0, zc + .02), 1.22, hb)
    # ---- clamp: a bolted bracket arcing across the front of the heart, piston rods out to big cylinder blocks on the side posts ----
    zk = zc - .08; R, YS = .64, .98
    cl = empty("hv_clamp", (0, 0, zk), root)
    bpy.ops.mesh.primitive_torus_add(major_radius=R, minor_radius=.05, major_segments=96, minor_segments=4, location=(0, 0, zk)); t = active(); t.name = "hv_clampring"
    t.scale = (1, YS, 1.6); bpy.ops.object.transform_apply(scale=True)
    bm = bmesh.new(); bm.from_mesh(t.data); bmesh.ops.delete(bm, geom=[v for v in bm.verts if v.co.y > .02], context="VERTS"); bm.to_mesh(t.data); bm.free()
    fin(t, "h_alu", cl, bevel=.008)
    for k, a in enumerate((math.pi * 1.25, math.pi * 1.5, math.pi * 1.75)):
        x, y = math.cos(a) * R, math.sin(a) * R * YS - .04
        box(f"hv_cplate{k}", (.2, .05, .2), (x, y, zk), "h_anod", cl, .014, rot=(0, 0, a + math.pi / 2))
        for j, (u, v) in enumerate([(-.06, -.06), (.06, -.06), (-.06, .06), (.06, .06)]):
            cyl(f"hv_cbolt{k}{j}", .016, .03, (x + math.cos(a + math.pi / 2) * u, y - .03 + math.sin(a + math.pi / 2) * u * .3, zk + v), "h_chrome", cl, (math.pi / 2, 0, -(a - math.pi * 1.5)), verts=6, bevel=.003)
    for sx in (-1, 1):
        cyl(f"hv_rod{sx}", .04, .36, (sx * .76, 0, zk), "h_chrome", cl, (0, math.pi / 2, 0))
        cyl(f"hv_pcyl{sx}", .12, .28, (sx * .93, 0, zk), "h_alu", root, (0, math.pi / 2, 0), bevel=.012, verts=64)
        for k in range(4): tor(f"hv_pring{sx}{k}", .122, .008, (sx * (.83 + k * .06), 0, zk), "h_anod", root, (0, math.pi / 2, 0), seg=(64, 8))
        box(f"hv_pblk{sx}", (.12, .34, .34), (sx * (W - .1), 0, zk), "h_alu", root, .02)
        for k, (dy, dz) in enumerate([(-.12, -.12), (.12, -.12), (-.12, .12), (.12, .12)]):
            cyl(f"hv_pscr{sx}{k}", .016, .014, (sx * (W - .17), dy, zk + dz), "h_chrome", root, (0, math.pi / 2, 0), verts=24, bevel=.003)
    # ---- plumbing: fittings on the vessels, braided hoses and red lines up through the top plate, two lines down to the base ----
    zt = zc + H - .06; lines = [((.0, .05, zc + .72), (-.12, .05, zt), "h_hose", .055), ((.45, .2, zc + .78), (.55, .25, zt), "h_hose", .05),
        ((-.35, .04, zc + .95), (-.42, .1, zt), "h_hose", .05), ((.06, .08, zc + 1.0), (.1, -.1, zt), "h_redline", .03), ((.18, .08, zc + 1.08), (.3, -.05, zt), "h_redline", .03),
        ((-.06, -.2, zc + .74), (-.3, -.3, zt), "h_redline", .032), ((.3, .08, zc + 1.06), (.75, .3, zt), "h_hose", .04), ((-.3, .12, zc - .55), (-.7, .4, zc - H + .45), "h_hose", .05),
        ((.48, .3, zc + .5), (.8, .45, zc - H + .45), "h_hose", .045),
        ((-.2, .15, zc + .9), (-.75, -.2, zt), "h_hose", .045), ((.12, .2, zc + .95), (.5, -.35, zt), "h_redline", .028), ((-.12, .1, zc + .98), (-.15, -.4, zt), "h_redline", .028),
        ((.38, .1, zc + .9), (.85, .05, zt), "h_hose", .04), ((-.45, .2, zc + .6), (-.9, .5, zt), "h_redline", .03)]
    for k, (a, b, m, r) in enumerate(lines):
        a, b = Vector(a), Vector(b); mid = (a + b) / 2 + Vector((random.uniform(-.15, .15), random.uniform(-.1, .1), .15 if b.z > a.z else -.1))
        tube(f"hv_line{k}", [tuple(a), tuple(a.lerp(mid, .5) + Vector((0, 0, .1))), tuple(mid), tuple(b)], r, m, root, res=12)
        for e, nm in ((a, "a"), (b, "b")):
            cyl(f"hv_fit{k}{nm}n", r * 1.35, .05, tuple(e), "h_chrome", root, verts=6, bevel=.005); cyl(f"hv_fit{k}{nm}c", r * 1.15, .07, tuple(e + Vector((0, 0, .055 if nm == "a" else -.055))), "h_chrome", root, verts=32)
    for k in range(5): cyl(f"hv_port{k}", .07, .05, (-.6 + k * .3, .45, zt + .04), "h_chrome", root, verts=6, bevel=.006)
    cyl("hv_topcol", .1, .3, (0, 0, zc + H + .12), "h_chrome", root, bevel=.01); cyl("hv_topcap", .14, .06, (0, 0, zc + H + .3), "h_alu", root, bevel=.01)
