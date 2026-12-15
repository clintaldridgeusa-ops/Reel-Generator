# Heart Machine hero models (Dec 2026): Clint's refs (machined billet part, glowing heart in a machined acrylic box with clamp band and
# braided hoses, chrome heart with circuit traces and pipes). Detailed machined geometry; materials are named by kind and the engine
# shades them (vj/heartmachine-hero.js): h_alu brushed aluminium, h_chrome mirror, h_anod black anodised, h_red red anodised,
# h_acryl acrylic glass, h_heart emissive heart tissue, h_hose braided hose, h_grille perforated plate, h_cone paper cone,
# h_circ chrome with circuit traces, h_pcb black board with glowing pins, h_led emissive red strip.
# Run: /opt/bvenv/bin/python tools/blender/hero.py [hbox hbil hchr] && python3 tools/glb2js.py
import bpy, bmesh, math, os, sys
from mathutils import Vector
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import characters as ch
from characters import reset, empty, active, set_parent, set_origin, export

KIND = dict(h_alu=(.8, .8, .82), h_chrome=(.95, .95, .97), h_anod=(.05, .05, .06), h_red=(.6, .03, .03), h_acryl=(.8, .85, .9),
            h_heart=(1., .08, .04), h_hose=(.03, .03, .035), h_grille=(.12, .12, .13), h_cone=(.08, .08, .08), h_circ=(.95, .95, .97),
            h_pcb=(.02, .03, .025), h_led=(1., .05, .02))
ch.C.update(KIND)

def mat(name): return ch.mat(name)
def fin(o, m, parent=None, smooth=True, bevel=0, seg=3, sub=0):
    o.data.materials.clear(); o.data.materials.append(mat(m))
    if bevel:
        b = o.modifiers.new("b", "BEVEL"); b.width = bevel; b.segments = seg; b.limit_method = "ANGLE"; b.angle_limit = math.radians(40)
        w = o.modifiers.new("w", "WEIGHTED_NORMAL"); w.keep_sharp = True
    if sub:
        s = o.modifiers.new("s", "SUBSURF"); s.levels = sub; s.render_levels = sub
    for p in o.data.polygons: p.use_smooth = smooth or bool(bevel)
    if parent: set_parent(o, parent)
    return o
def box(name, size, loc, m, parent=None, bevel=.01, rot=(0, 0, 0)):
    bpy.ops.mesh.primitive_cube_add(size=1, location=loc, rotation=rot); o = active(); o.name = name; o.scale = size
    bpy.ops.object.transform_apply(scale=True); return fin(o, m, parent, smooth=False, bevel=bevel)
def cyl(name, r, h, loc, m, parent=None, rot=(0, 0, 0), verts=48, bevel=.004):
    bpy.ops.mesh.primitive_cylinder_add(vertices=verts, radius=r, depth=h, location=loc, rotation=rot); o = active(); o.name = name
    return fin(o, m, parent, smooth=True, bevel=bevel, seg=2)
def tor(name, R, r, loc, m, parent=None, rot=(0, 0, 0), seg=(64, 16)):
    bpy.ops.mesh.primitive_torus_add(major_radius=R, minor_radius=r, major_segments=seg[0], minor_segments=seg[1], location=loc, rotation=rot); o = active(); o.name = name
    return fin(o, m, parent)
def tube(name, pts, r, m, parent=None, res=8):
    cu = bpy.data.curves.new(name, "CURVE"); cu.dimensions = "3D"; cu.bevel_depth = r; cu.bevel_resolution = res // 2; cu.use_fill_caps = True; cu.resolution_u = 16
    sp = cu.splines.new("BEZIER"); sp.bezier_points.add(len(pts) - 1)
    for bp, p in zip(sp.bezier_points, pts): bp.co = p; bp.handle_left_type = bp.handle_right_type = "AUTO"
    o = bpy.data.objects.new(name, cu); bpy.context.collection.objects.link(o)
    bpy.context.view_layer.objects.active = o; bpy.ops.object.select_all(action="DESELECT"); o.select_set(True); bpy.ops.object.convert(target="MESH"); o = active()
    return fin(o, m, parent)
def cut(o, cutter):
    md = o.modifiers.new("cut", "BOOLEAN"); md.object = cutter; md.operation = "DIFFERENCE"; md.solver = "EXACT"
    bpy.context.view_layer.objects.active = o; bpy.ops.object.modifier_apply(modifier="cut"); bpy.data.objects.remove(cutter)
def apply_mods(o):
    bpy.context.view_layer.objects.active = o
    for md in list(o.modifiers): bpy.ops.object.modifier_apply(modifier=md.name)
def fitting(name, loc, parent, rot=(0, 0, 0)):
    """a chrome hose fitting: hex nut + collar"""
    cyl(name + "_nut", .055, .05, loc, "h_chrome", parent, rot, verts=6, bevel=.006)
    l2 = Vector(loc) + (Matrix_rot(rot) @ Vector((0, 0, .045))); cyl(name + "_col", .04, .05, tuple(l2), "h_chrome", parent, rot, verts=32)
def Matrix_rot(rot):
    from mathutils import Euler; return Euler(rot).to_matrix()

def heart_mesh(name, s=1.0):
    """a heart that reads as a heart from the front (two full lobes, a cleft, a point) with a slight anatomical lean; a deformed sphere"""
    bpy.ops.mesh.primitive_uv_sphere_add(segments=96, ring_count=64, radius=.5 * s, location=(0, 0, 0)); h = active(); h.name = name
    bm = bmesh.new(); bm.from_mesh(h.data); R = .5 * s
    for v in bm.verts:
        x, y, z = v.co.x / R, v.co.y / R, v.co.z / R
        if z < 0: k = 1 + z * .88; x *= k; y *= k; z *= 1.32          # taper to the point
        else: x *= 1 + .38 * z                                       # widen into two lobes
        z -= .3 * math.exp(-(x / .17) ** 2) * max(z, 0) ** 1.5         # the cleft between the lobes
        z += .06 * math.cos(x * 3.) * (z > 0)                          # round the lobe tops
        y *= .78 - .1 * max(-z, 0)                                     # flatter front to back
        v.co = Vector(((x + .05 * z) * R, y * R, z * R))
    bm.to_mesh(h.data); bm.free(); return h

# ---------- 1. THE HEART MACHINE: a glowing heart clamped in a machined aluminium frame with acrylic walls, braided hoses, red edge light ----------
def hbox():
    reset(); root = empty("hx"); W, D, H = 1.05, .72, 1.05; zc = 1.15
    # the frame: 12 square-section rails with chamfers, corner blocks with four cap screws each
    for sx in (-1, 1):
        for sy in (-1, 1): box(f"hx_post{sx}{sy}", (.07, .07, H * 2), (sx * W, sy * D, zc), "h_alu", root, .008)
        for sz in (-1, 1): box(f"hx_railx{sx}{sz}", (.07, D * 2, .07), (sx * W, 0, zc + sz * H), "h_alu", root, .008)
    for sy in (-1, 1):
        for sz in (-1, 1): box(f"hx_raily{sy}{sz}", (W * 2, .07, .07), (0, sy * D, zc + sz * H), "h_alu", root, .008)
    for sx in (-1, 1):
        for sy in (-1, 1):
            for sz in (-1, 1):
                p = (sx * W, sy * D, zc + sz * H); box(f"hx_blk{sx}{sy}{sz}", (.17, .17, .17), p, "h_alu", root, .018)
                for k, (dx, dz) in enumerate([(-.04, -.04), (.04, -.04), (-.04, .04), (.04, .04)]):
                    cyl(f"hx_scr{sx}{sy}{sz}{k}", .014, .012, (p[0] + dx, p[1] + sy * .088, p[2] + dz), "h_chrome", root, (math.pi / 2, 0, 0), verts=16, bevel=.002)
    # acrylic walls front/back/sides and a red anodised top plate with hose ports
    for sy in (-1, 1): box(f"hx_paneY{sy}", (W * 2 - .06, .012, H * 2 - .06), (0, sy * (D - .01), zc), "h_acryl", root, .002)
    for sx in (-1, 1): box(f"hx_paneX{sx}", (.012, D * 2 - .06, H * 2 - .06), (sx * (W - .01), 0, zc), "h_acryl", root, .002)
    box("hx_top", (W * 2 - .1, D * 2 - .1, .04), (0, 0, zc + H - .02), "h_anod", root, .006)
    # base: stepped machined plinth with a red anodised ring and LED strips along the bottom rails
    cyl("hx_base0", .62, .08, (0, 0, zc - H + .1), "h_alu", root, bevel=.01); cyl("hx_base1", .46, .06, (0, 0, zc - H + .17), "h_anod", root, bevel=.008)
    tor("hx_ring", .53, .012, (0, 0, zc - H + .145), "h_led", root); cyl("hx_stem", .06, .42, (0, 0, zc - H + .4), "h_chrome", root)
    cyl("hx_cradle", .2, .04, (0, 0, zc - H + .6), "h_alu", root, bevel=.008)
    for sy in (-1, 1): box(f"hx_led{sy}", (W * 2 - .2, .02, .02), (0, sy * (D - .06), zc - H + .05), "h_led", root, .003)
    # the heart (beats), its clamp band and two pistons out to the side rails
    hb = empty("hx_beat", (0, 0, zc + .05), root)
    h = heart_mesh("hx_heart", .92); h.location = (0, 0, zc + .05); h.rotation_euler = (0, -.12, 0); fin(h, "h_heart", hb, sub=1)
    band = empty("hx_band", (0, 0, zc - .02), root)
    bpy.ops.mesh.primitive_cylinder_add(vertices=96, radius=.5, depth=.14, location=(0, 0, zc - .02)); b = active(); b.name = "hx_bandring"; b.scale = (1.06, .78, 1)
    bpy.ops.object.transform_apply(scale=True); bpy.ops.mesh.primitive_cylinder_add(vertices=96, radius=.46, depth=.3, location=(0, 0, zc - .02)); c = active(); c.scale = (1.06, .78, 1)
    bpy.ops.object.transform_apply(scale=True); cut(b, c); fin(b, "h_anod", band, bevel=.008)
    for k in range(10):
        a = k / 10 * math.tau; cyl(f"hx_bolt{k}", .016, .03, (math.cos(a) * .53 * 1.06, math.sin(a) * .53 * .78, zc - .02), "h_chrome", band, (0, math.pi / 2, a), verts=6, bevel=.002)
    for sx in (-1, 1):
        cyl(f"hx_pist{sx}", .035, .42, (sx * .78, 0, zc - .02), "h_chrome", band, (0, math.pi / 2, 0))
        cyl(f"hx_pcyl{sx}", .06, .2, (sx * .93, 0, zc - .02), "h_alu", root, (0, math.pi / 2, 0), bevel=.006)
        box(f"hx_pblk{sx}", (.08, .2, .2), (sx * (W - .06), 0, zc - .02), "h_alu", root, .012)
    # braided hoses from the heart's top to fittings in the top plate, two red tubes that pump
    for k, (x0, x1, y1, m) in enumerate([(-.22, -.62, .3, "h_hose"), (-.07, -.2, -.35, "h_led"), (.08, .25, .33, "h_hose"), (.23, .62, -.28, "h_led")]):
        z0 = zc + .36; zt = zc + H - .04
        tube(f"hx_hose{k}", [(x0, 0, z0), (x0 * 1.3, y1 * .3, z0 + .25), (x1 * .9, y1 * .8, zt - .2), (x1, y1, zt)], .045 if m == "h_hose" else .032, m, hb if False else root, res=10)
        cyl(f"hx_fit{k}a", .06, .06, (x0, 0, z0 - .01), "h_chrome", root, verts=6, bevel=.006)
        cyl(f"hx_fit{k}b", .065, .05, (x1, y1, zt - .02), "h_chrome", root, verts=6, bevel=.006)
    export("hbox")

# ---------- 2. BILLET HORN CABINET: a machined aluminium enclosure, compression driver + horn + 15in cone + magnet + grille as separate parts ----------
def hbil():
    reset(); root = empty("hb"); Wc, Dc, Hc = .42, .5, .7; zc = .75
    bpy.ops.mesh.primitive_cube_add(size=1, location=(0, 0, zc)); body = active(); body.name = "hb_body"; body.scale = (Wc * 2, Dc * 2, Hc * 2); bpy.ops.object.transform_apply(scale=True)
    bpy.ops.mesh.primitive_cone_add(vertices=4, radius1=.48, radius2=.07, depth=.6, location=(0, -Dc + .28, zc + .3), rotation=(-math.pi / 2, 0, math.pi / 4)); hc = active(); hc.scale = (1.0, .72, 1); bpy.ops.object.transform_apply(scale=True)
    cut(body, hc)
    bpy.ops.mesh.primitive_cylinder_add(vertices=96, radius=.31, depth=.5, location=(0, -Dc + .2, zc - .3), rotation=(math.pi / 2, 0, 0)); cut(body, active())
    for k in range(9):   # machined fins down each side
        for sx in (-1, 1):
            bpy.ops.mesh.primitive_cube_add(size=1, location=(sx * Wc, .05, zc - Hc + .16 + k * .15)); g = active(); g.scale = (.05, Dc * 1.6, .05); bpy.ops.object.transform_apply(scale=True); cut(body, g)
    fin(body, "h_alu", root, bevel=.012, seg=3)
    for sx in (-1, 1):
        for sz in (-1, 1):
            cyl(f"hb_scr{sx}{sz}", .02, .015, (sx * (Wc - .05), -Dc - .002, zc + sz * (Hc - .05)), "h_chrome", root, (math.pi / 2, 0, 0), verts=24, bevel=.002)
    # exploding parts, each on its own node so the engine slides it out along -Y
    hf = empty("hb_hf", (0, -Dc + .1, zc + .3), root)
    bpy.ops.mesh.primitive_cone_add(vertices=4, radius1=.46, radius2=.06, depth=.56, location=(0, -Dc + .27, zc + .3), rotation=(-math.pi / 2, 0, math.pi / 4)); fl = active(); fl.name = "hb_flare"; fl.scale = (1.0, .72, 1); bpy.ops.object.transform_apply(scale=True)
    bm = bmesh.new(); bm.from_mesh(fl.data); bmesh.ops.delete(bm, geom=[f for f in bm.faces if len(f.verts) == 4], context="FACES"); bm.to_mesh(fl.data); bm.free()
    so = fl.modifiers.new("so", "SOLIDIFY"); so.thickness = .012; fin(fl, "h_chrome", hf, smooth=False)
    drv = empty("hb_drv", (0, -Dc + .6, zc + .3), root)
    cyl("hb_drvcan", .12, .16, (0, Dc * .2, zc + .3), "h_anod", drv, (math.pi / 2, 0, 0), bevel=.01)
    for k in range(6): cyl(f"hb_drvfin{k}", .14, .008, (0, Dc * .2 - .06 + k * .024, zc + .3), "h_alu", drv, (math.pi / 2, 0, 0), bevel=.001)
    cyl("hb_drvneck", .05, .12, (0, Dc * .2 - .13, zc + .3), "h_chrome", drv, (math.pi / 2, 0, 0))
    lf = empty("hb_lf", (0, -Dc + .08, zc - .3), root)
    bpy.ops.mesh.primitive_cone_add(vertices=96, radius1=.29, radius2=.07, depth=.14, location=(0, -Dc + .1, zc - .3), rotation=(math.pi / 2, 0, 0)); cn = active(); cn.name = "hb_cone"
    bm = bmesh.new(); bm.from_mesh(cn.data); bmesh.ops.delete(bm, geom=[f for f in bm.faces if len(f.verts) > 4], context="FACES"); bm.to_mesh(cn.data); bm.free()
    so = cn.modifiers.new("so", "SOLIDIFY"); so.thickness = .008; fin(cn, "h_cone", lf)
    tor("hb_surround", .29, .022, (0, -Dc + .03, zc - .3), "h_anod", lf, (math.pi / 2, 0, 0)); tor("hb_basket", .31, .012, (0, -Dc + .05, zc - .3), "h_chrome", lf, (math.pi / 2, 0, 0))
    bpy.ops.mesh.primitive_uv_sphere_add(segments=32, ring_count=16, radius=.075, location=(0, -Dc + .15, zc - .3)); dc = active(); dc.name = "hb_cap"; dc.scale = (1, .45, 1); bpy.ops.object.transform_apply(scale=True); fin(dc, "h_anod", lf)
    mg = empty("hb_mag", (0, -Dc + .3, zc - .3), root)
    cyl("hb_magnet", .15, .07, (0, -Dc + .3, zc - .3), "h_anod", mg, (math.pi / 2, 0, 0), bevel=.008); cyl("hb_plate", .16, .018, (0, -Dc + .25, zc - .3), "h_chrome", mg, (math.pi / 2, 0, 0))
    cyl("hb_pole", .045, .1, (0, -Dc + .36, zc - .3), "h_red", mg, (math.pi / 2, 0, 0))
    gr = empty("hb_gr", (0, -Dc - .03, zc), root)
    bpy.ops.mesh.primitive_cube_add(size=1, location=(0, -Dc - .03, zc)); gp = active(); gp.name = "hb_grille"; gp.scale = (Wc * 2 - .02, .014, Hc * 2 - .02); bpy.ops.object.transform_apply(scale=True)
    bpy.ops.mesh.primitive_cube_add(size=1, location=(0, -Dc - .03, zc + .3)); w = active(); w.scale = (.62, .2, .4); bpy.ops.object.transform_apply(scale=True); cut(gp, w)
    fin(gp, "h_grille", gr, smooth=False, bevel=.004)
    box("hb_badge", (.1, .01, .03), (Wc - .14, -Dc - .04, zc - Hc + .06), "h_red", gr, .003)
    export("hbil")

# ---------- 3. CHROME HEART: mirror-chrome heart with vessels and collars; its right half is a circuit board (shader) with a chip ----------
def hchr():
    reset(); root = empty("hc"); zc = 1.25
    hb = empty("hc_beat", (0, 0, zc), root)
    h = heart_mesh("hc_heart", 1.2); h.location = (0, 0, zc); h.rotation_euler = (0, -.1, 0); fin(h, "h_circ", hb, sub=1)
    vs = [([(-.16, 0, .45), (-.2, -.02, .8), (-.22, 0, 1.15)], .1), ([(.05, .02, .48), (.07, 0, .85), (.06, 0, 1.2)], .085),
          ([(.2, -.04, .42), (.35, -.06, .75), (.62, -.06, .82), (.78, -.06, .7)], .07), ([(-.33, .08, .3), (-.52, .12, .62), (-.6, .12, .9)], .06)]
    for k, (pts, r) in enumerate(vs):
        P = [(x, y, z + zc) for (x, y, z) in pts]; tube(f"hc_ves{k}", P, r, "h_chrome", hb, res=12)
        e = P[-1]; tor(f"hc_col{k}", r * 1.18, r * .28, e, "h_chrome", hb, (0, 0, 0) if k != 2 else (0, math.pi / 2, 0), seg=(48, 12))
        tor(f"hc_col{k}b", r * 1.12, r * .2, tuple(Vector(e) * .97 + Vector(P[-2]) * .03 - Vector((0, 0, .05 if k != 2 else 0))), "h_chrome", hb, (0, 0, 0) if k != 2 else (0, math.pi / 2, 0), seg=(48, 12))
    box("hc_chip", (.18, .04, .18), (.28, -.5, zc - .08), "h_pcb", hb, .006)
    for k in range(7):
        for sd in (-1, 1): box(f"hc_pin{k}{sd}", (.012, .02, .03), (.28 - .075 + k * .025, -.49, zc - .08 + sd * .1), "h_chrome", hb, .001)
    export("hchr")

if __name__ == "__main__":
    os.makedirs(ch.OUT, exist_ok=True); which = sys.argv[1:] or ["hbox", "hbil", "hchr"]
    for w in which: {"hbox": hbox, "hbil": hbil, "hchr": hchr}[w]()
    print("exported", which)
