# Heart Machine speaker v2 (Dec 2026, Clint: the old billet "looks like a computer case … needs to obviously be a speaker").
# A club stack that reads as a speaker at a glance: a sub cabinet with one huge woofer (surround, ribbed paper cone, dust cap, chrome
# trim ring and bolts, ports) under a top box with a big flared mid/high horn (chrome compression driver behind it) between two mids.
# Black textured cabinet, steel corners, handles. Every driver is its own node so the stack can pump and blow apart.
# Cycles only: render_loops.py shots "hm_spk" (loop) and "hm_spk_drop" (one-shot).
import bpy, bmesh, math, os, sys
from mathutils import Vector
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import characters as ch
from characters import reset, empty, active, set_parent
from hero import fin, box, cyl, tor

ch.C.update(dict(h_tolex=(.03, .03, .03), h_surround=(.02, .02, .02), h_paper=(.05, .05, .05)))

def woofer(name, c, R, parent, depth=.22):
    """front-facing (-y) driver at c: chrome trim ring + bolts, rubber surround, ribbed cone, dust cap. Node `name` moves the moving parts."""
    W = empty(name + "_trim", c, parent); mv = empty(name, c, parent)
    tor(name + "_ring", R + .04, .022, c, "h_chrome", W, rot=(math.pi / 2, 0, 0), seg=(96, 12))
    for k in range(8):
        a = k / 8 * math.tau; cyl(f"{name}_bolt{k}", .016, .02, (c[0] + math.cos(a) * (R + .04), c[1] - .025, c[2] + math.sin(a) * (R + .04)), "h_chrome", W, (math.pi / 2, 0, 0), verts=6, bevel=.003)
    tor(name + "_surr", R - .02, .035, (c[0], c[1] + .01, c[2]), "h_surround", mv, rot=(math.pi / 2, 0, 0), seg=(96, 16))
    bpy.ops.mesh.primitive_cone_add(vertices=96, radius1=R - .045, radius2=R * .22, depth=depth, location=(c[0], c[1] + depth / 2 + .01, c[2]), rotation=(-math.pi / 2, 0, 0)); cn = active(); cn.name = name + "_cone"
    fin(cn, "h_paper", mv)
    bpy.ops.mesh.primitive_uv_sphere_add(segments=48, ring_count=24, radius=R * .24, location=(c[0], c[1] + depth + .01, c[2])); dc = active(); dc.name = name + "_cap"; dc.scale = (1, .45, 1); bpy.ops.object.transform_apply(scale=True)
    fin(dc, "h_anod", mv)
    return mv

def horn(name, c, mouth, throat, L, parent, steps=20):
    """rectangular exponential horn, mouth at c facing -y, throat L deep behind it"""
    me = bpy.data.meshes.new(name); bm = bmesh.new(); rings = []
    for i in range(steps + 1):
        t = i / steps; k = math.exp(-3.2 * t); w = throat[0] + (mouth[0] - throat[0]) * (k - math.exp(-3.2)) / (1 - math.exp(-3.2)); h = throat[1] + (mouth[1] - throat[1]) * (k - math.exp(-3.2)) / (1 - math.exp(-3.2))
        y = c[1] + t * L; ring = [bm.verts.new((c[0] + sx * w / 2, y, c[2] + sz * h / 2)) for sx, sz in ((-1, -1), (1, -1), (1, 1), (-1, 1))]; rings.append(ring)
    for a, b in zip(rings, rings[1:]):
        for j in range(4): bm.faces.new((a[j], a[(j + 1) % 4], b[(j + 1) % 4], b[j]))
    bm.to_mesh(me); bm.free(); o = bpy.data.objects.new(name, me); bpy.context.collection.objects.link(o)
    sol = o.modifiers.new("t", "SOLIDIFY"); sol.thickness = .012; bpy.context.view_layer.objects.active = o
    return fin(o, "h_red", parent, bevel=.004, seg=2)

def hspk():
    reset(); root = empty("hs"); W, D = 1.3, .9
    # ---- sub cabinet: one huge woofer, two ports ----
    sub = empty("hs_sub", (0, 0, 0), root)
    box("hs_subcab", (W, D, 1.0), (0, 0, .5), "h_tolex", sub, .02)
    box("hs_subbaf", (W - .08, .02, .92), (0, -D / 2 - .005, .52), "h_anod", sub, .006)
    woofer("hs_w1", (0, -D / 2 - .02, .58), .4, sub, .26)
    for sx in (-1, 1): box(f"hs_port{sx}", (.42, .03, .07), (sx * .36, -D / 2 - .01, .1), "h_surround", sub, .01)
    # ---- top box: big horn between two mids, driver behind ----
    top = empty("hs_top", (0, 0, 1.0), root)
    tc = box("hs_topcab", (W, D, .78), (0, 0, 1.4), "h_tolex", top, .02)
    tb = box("hs_topbaf", (W - .08, .02, .7), (0, -D / 2 - .005, 1.4), "h_anod", top, .006)
    bpy.ops.mesh.primitive_cube_add(size=1, location=(0, -D / 2 + .1, 1.42)); cut = bpy.context.active_object; cut.name = "hs_cut"; cut.scale = (.575, .4, .355); cut.hide_render = True; cut.hide_viewport = True
    for o in (tc, tb):   # open the horn mouth through the cabinet front and baffle
        bo = o.modifiers.new("cut", "BOOLEAN"); bo.object = cut; bo.operation = "DIFFERENCE"; bo.solver = "EXACT"
        with bpy.context.temp_override(object=o): bpy.ops.object.modifier_move_to_index(modifier="cut", index=0)
    hn = empty("hs_horn", (0, -D / 2 - .02, 1.42), top); horn("hs_hornf", (0, -D / 2 - .02, 1.42), (.58, .36), (.07, .07), .5, hn)
    box("hs_hornfr", (.62, .02, .4), (0, -D / 2 - .03, 1.42), "h_alu", hn, .008).modifiers.new("w", "WIREFRAME").thickness = .03
    cyl("hs_throat", .05, .01, (0, -D / 2 + .47, 1.42), "h_led", hn, (math.pi / 2, 0, 0), verts=32)
    dr = empty("hs_drv", (0, -D / 2 + .55, 1.42), top)
    cyl("hs_drvmag", .14, .14, (0, -D / 2 + .58, 1.42), "h_anod", dr, (math.pi / 2, 0, 0), verts=64, bevel=.01); cyl("hs_drvcap", .1, .06, (0, -D / 2 + .68, 1.42), "h_chrome", dr, (math.pi / 2, 0, 0), verts=64, bevel=.01)
    for sx in (-1, 1): woofer(f"hs_m{'L' if sx < 0 else 'R'}", (sx * .48, -D / 2 - .02, 1.42), .14, top, .09)
    # ---- steel corners, handles, feet ----
    for sx in (-1, 1):
        for sy in (-1, 1):
            for z in (0, 1.0, 1.78):
                box(f"hs_crn{sx}{sy}{z}", (.08, .08, .08), (sx * (W / 2 - .02), sy * (D / 2 - .02), z + (.02 if z == 0 else -.02 if z == 1.78 else 0)), "h_alu", root, .012)
        box(f"hs_hdl{sx}", (.03, .22, .06), (sx * (W / 2 + .01), 0, 1.45), "h_alu", root, .01)
    for sx in (-1, 1):
        for sy in (-1, 1): cyl(f"hs_foot{sx}{sy}", .05, .04, (sx * .5, sy * .3, -.02), "h_surround", root, verts=24)
    return root

if __name__ == "__main__":
    hspk()
