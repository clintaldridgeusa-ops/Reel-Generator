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

def cut(name, size, loc, targets):
    """hidden box that boolean-subtracts an opening from each target (first in the stack, before the bevel)"""
    bpy.ops.mesh.primitive_cube_add(size=1, location=loc); c = bpy.context.active_object; c.name = name; c.scale = size; c.hide_render = True; c.hide_viewport = True
    for o in targets:
        bo = o.modifiers.new(name, "BOOLEAN"); bo.object = c; bo.operation = "DIFFERENCE"; bo.solver = "EXACT"
        with bpy.context.temp_override(object=o): bpy.ops.object.modifier_move_to_index(modifier=name, index=0)
    return c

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
    sc = box("hs_subcab", (W, D, 1.0), (0, 0, .5), "h_tolex", sub, .02)
    sb = box("hs_subbaf", (W - .08, .02, .92), (0, -D / 2 - .005, .52), "h_anod", sub, .006)
    woofer("hs_w1", (0, -D / 2 - .02, .58), .4, sub, .26)
    # two real bass-reflex slot ports: cut through the front, a dark tunnel behind with a lit back wall, a rounded chrome lip
    for sx in (-1, 1):
        cut(f"hs_pcut{sx}", (.4, .5, .075), (sx * .33, -D / 2 + .15, .095), (sc, sb))
        box(f"hs_ptun{sx}", (.4, .36, .075), (sx * .33, -D / 2 + .19, .095), "h_surround", sub, .004).modifiers.new("s", "SOLIDIFY").thickness = -.012
        box(f"hs_plip{sx}", (.42, .02, .095), (sx * .33, -D / 2 - .012, .095), "h_chrome", sub, .01).modifiers.new("w", "WIREFRAME").thickness = .012
    # ---- top box: big horn between two mids, driver behind ----
    top = empty("hs_top", (0, 0, 1.0), root)
    tc = box("hs_topcab", (W, D, .78), (0, 0, 1.4), "h_tolex", top, .02)
    tb = box("hs_topbaf", (W - .08, .02, .7), (0, -D / 2 - .005, 1.4), "h_anod", top, .006)
    # layout like a real 3-way top: the horn across the top, two mids side by side under it, breathing room between all of them
    HZ, MZ = 1.6, 1.19
    cut("hs_cut", (.515, .4, .255), (0, -D / 2 + .1, HZ), (tc, tb))   # open the horn mouth through the cabinet front and baffle
    hn = empty("hs_horn", (0, -D / 2 - .02, HZ), top); horn("hs_hornf", (0, -D / 2 - .02, HZ), (.52, .26), (.06, .06), .5, hn)
    box("hs_hornfr", (.56, .02, .3), (0, -D / 2 - .03, HZ), "h_alu", hn, .008).modifiers.new("w", "WIREFRAME").thickness = .026
    cyl("hs_throat", .045, .01, (0, -D / 2 + .47, HZ), "h_led", hn, (math.pi / 2, 0, 0), verts=32)
    dr = empty("hs_drv", (0, -D / 2 + .55, HZ), top)
    cyl("hs_drvmag", .13, .14, (0, -D / 2 + .58, HZ), "h_anod", dr, (math.pi / 2, 0, 0), verts=64, bevel=.01); cyl("hs_drvcap", .09, .06, (0, -D / 2 + .68, HZ), "h_chrome", dr, (math.pi / 2, 0, 0), verts=64, bevel=.01)
    for sx in (-1, 1): woofer(f"hs_m{'L' if sx < 0 else 'R'}", (sx * .27, -D / 2 - .02, MZ), .12, top, .08)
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
