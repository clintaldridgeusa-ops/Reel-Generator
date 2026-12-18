# Break of Dawn (Clint 12/18): the beige computer + filing cabinet from the game's night-mode clip, as a real model.
# One drawer full of hanging files; the BREAK OF DAWN folder (own pixel lettering, drawn here as voxels); the monitor screen is a
# flat quad named bdc_screen whose local x/y span the picture (the engine maps the hand-cursor clip onto it); an arm + hand that
# reach in from the top left to pull the folder.
# Run: /opt/bvenv/bin/python tools/blender/breakofdawn.py && python3 tools/glb2js.py
import bpy, bmesh, math, os, sys
from mathutils import Vector
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import characters as ch
from characters import empty, cyl, sph, tube, set_origin, finish, active, export, set_parent

ch.C.update(beige=(0.86, 0.82, 0.70), beige2=(0.78, 0.74, 0.62), desk=(0.42, 0.40, 0.42), manila=(0.93, 0.80, 0.52), manila2=(0.88, 0.74, 0.46),
            screen=(0.9, 0.9, 0.9), led=(0.5, 1.0, 0.55), skin=(0.95, 0.90, 0.81), sleeve=(0.36, 0.38, 0.50), slot=(0.05, 0.05, 0.06), tabw=(0.97, 0.96, 0.92))

# 5x7 pixel font (our own), only the letters the label needs
FONT = {
 "B": ["####.", "#...#", "#...#", "####.", "#...#", "#...#", "####."],
 "R": ["####.", "#...#", "#...#", "####.", "#.#..", "#..#.", "#...#"],
 "E": ["#####", "#....", "#....", "####.", "#....", "#....", "#####"],
 "A": [".###.", "#...#", "#...#", "#####", "#...#", "#...#", "#...#"],
 "K": ["#...#", "#..#.", "#.#..", "##...", "#.#..", "#..#.", "#...#"],
 "O": [".###.", "#...#", "#...#", "#...#", "#...#", "#...#", ".###."],
 "F": ["#####", "#....", "#....", "####.", "#....", "#....", "#...."],
 "D": ["####.", "#...#", "#...#", "#...#", "#...#", "#...#", "####."],
 "W": ["#...#", "#...#", "#...#", "#.#.#", "#.#.#", "##.##", "#...#"],
 "N": ["#...#", "##..#", "#.#.#", "#..##", "#...#", "#...#", "#...#"],
 " ": ["....."] * 7,
}

def box(name, x0, x1, y0, y1, z0, z1, m, parent=None, bevel=0.0, origin=None):
    bpy.ops.mesh.primitive_cube_add(size=1, location=((x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2)); o = active(); o.name = name
    o.scale = (x1 - x0, y1 - y0, z1 - z0); bpy.ops.object.transform_apply(scale=True)
    if bevel:
        md = o.modifiers.new("b", "BEVEL"); md.width = bevel; md.segments = 3; md.limit_method = "ANGLE"
    if origin is not None: set_origin(o, origin)
    return finish(o, m, smooth=False, parent=parent)

def pixels(name, text, x0, y, z0, px, m, parent, depth=.006, lines=None):
    """voxel lettering on a plane facing -Y at depth y; (x0, z0) = top-left; one mesh"""
    bm = bmesh.new(); rows = lines or [text]
    for li, line in enumerate(rows):
        for ci, chr_ in enumerate(line):
            g = FONT[chr_]
            for r in range(7):
                for c in range(5):
                    if g[r][c] != "#": continue
                    x = x0 + (ci * 6 + c) * px; z = z0 - (li * 9 + r) * px
                    vs = [bm.verts.new((x + dx, y + dy, z - dz)) for dx, dy, dz in
                          [(0, 0, 0), (px, 0, 0), (px, 0, px), (0, 0, px), (0, -depth, 0), (px, -depth, 0), (px, -depth, px), (0, -depth, px)]]
                    for f in [(0, 1, 2, 3), (7, 6, 5, 4), (0, 4, 5, 1), (1, 5, 6, 2), (2, 6, 7, 3), (3, 7, 4, 0)]: bm.faces.new([vs[i] for i in f])
    me = bpy.data.meshes.new(name); bm.to_mesh(me); bm.free(); o = bpy.data.objects.new(name, me); bpy.context.collection.objects.link(o)
    bpy.context.view_layer.objects.active = o; return finish(o, m, smooth=False, parent=parent)

def quad(name, w, h, loc, m, parent):
    """a flat picture plane facing -Y, origin at its centre, local x in [-w/2, w/2], local z in [-h/2, h/2]"""
    me = bpy.data.meshes.new(name); me.from_pydata([(-w / 2, 0, -h / 2), (w / 2, 0, -h / 2), (w / 2, 0, h / 2), (-w / 2, 0, h / 2)], [], [(0, 1, 2, 3)])
    o = bpy.data.objects.new(name, me); bpy.context.collection.objects.link(o); o.location = loc
    return finish(o, m, smooth=False, parent=parent)

def emis(names, strength=3.0):
    for n in names:
        m = ch.mat(n); b = m.node_tree.nodes.get("Principled BSDF"); b.inputs["Emission Color"].default_value = (*ch.C[n], 1); b.inputs["Emission Strength"].default_value = strength

def cabinet():
    ch.reset(); root = empty("bdc"); emis(["screen"], 2.0); emis(["led"], 3.0)
    box("bdc_desk", -2.6, 2.6, -1.6, 1.6, -.1, 0, "desk", root)
    # filing cabinet, behind and to the right; the drawer opening is a dark recess in its front
    cab = empty("bdc_cab", (0, 0, 0), root)
    box("bdc_cab_body", .1, 1.85, 0, 1.25, 0, 1.3, "beige2", cab, bevel=.03)
    box("bdc_cab_hole", .2, 1.75, -.004, .2, .74, 1.17, "slot", cab)
    box("bdc_cab_kick", .14, 1.81, -.02, .02, .02, .1, "beige", cab)
    for k in range(5): box(f"bdc_cab_vent{k}", 1.3, 1.7, -.012, 0, .6 - k * .045, .615 - k * .045, "ink", cab)
    box("bdc_cab_drawer2", .2, 1.75, -.03, 0, .18, .62, "beige", cab, bevel=.01)          # the lower drawer stays shut
    box("bdc_cab_pull2", .8, 1.15, -.07, -.03, .38, .42, "beige2", cab, bevel=.01)
    # the drawer (origin at its front face, slides along -Y)
    dr = empty("bdc_drawer", (0, 0, 0), cab)
    box("bdc_drawer_front", .18, 1.77, -.05, 0, .74, 1.17, "beige", dr, bevel=.012)
    box("bdc_drawer_pull", .78, 1.17, -.1, -.05, .93, .98, "beige2", dr, bevel=.01)
    box("bdc_drawer_card", 1.25, 1.55, -.052, -.05, 1.0, 1.08, "tabw", dr)                 # label card holder
    box("bdc_drawer_l", .22, .25, 0, 1.15, .76, 1.05, "beige2", dr); box("bdc_drawer_r", 1.70, 1.73, 0, 1.15, .76, 1.05, "beige2", dr)
    box("bdc_drawer_b", .22, 1.73, 1.12, 1.15, .76, 1.05, "beige2", dr); box("bdc_drawer_bot", .22, 1.73, 0, 1.15, .76, .79, "beige2", dr)
    # hanging files: broad faces toward the camera, stacked back along the drawer; tabs staggered
    for k in range(12):
        y = .08 + k * .085; hero = k == 4
        f = empty(f"bdc_file{k}", (.97, y, .79), dr)
        mm = "manila" if k % 2 == 0 else "manila2"
        X, Z = .97, .79   # parenting keeps world placement, so parts are built at their final world spot
        box(f"bdc_file{k}_body", X - .68, X + .68, y - .01, y + .01, Z, Z + .36, mm, f)
        tx = X - .5 + (k % 4) * .3
        box(f"bdc_file{k}_tab", tx - .14, tx + .14, y - .011, y + .011, Z + .36, Z + .43, "tabw", f)
        box(f"bdc_file{k}_ink", tx - .09, tx + .09, y - .013, y - .011, Z + .385, Z + .40, "ink", f)
    # the BREAK OF DAWN folder: own node (origin = its bottom centre) so the hand can lift it out; the engine hides file4 under it
    FX, FY, FZ = .97, .08 + 4 * .085, .79
    hf = empty("bdc_folder", (FX, FY, FZ), dr)
    def fb(n, x0, x1, y0, y1, z0, z1, m): return box(n, FX + x0, FX + x1, FY + y0, FY + y1, FZ + z0, FZ + z1, m, hf)
    fb("bdc_folder_body", -.62, .62, -.014, .014, 0, .62, "manila")
    fb("bdc_folder_flap", -.62, .62, -.03, -.014, 0, .56, "manila2")
    fb("bdc_folder_tab", -.62, .28, -.03, .014, .62, .7, "manila")
    pixels("bdc_folder_tabtxt", "", FX - .58, FY - .031, FZ + .685, .0105, "ink", hf, lines=["BREAK OF DAWN"])
    pixels("bdc_folder_label", "", FX - .5, FY - .031, FZ + .55, .024, "ink", hf, lines=["BREAK", "OF DAWN"])
    fb("bdc_folder_rule", -.5, .5, -.032, -.03, .1, .115, "ink")
    # the computer, front left: a beige all-in-one with a wide screen
    pc = empty("bdc_pc", (0, 0, 0), root)
    box("bdc_pc_body", -1.8, -.15, -1.0, -.1, 0, 1.05, "beige", pc, bevel=.04)
    box("bdc_pc_bezel", -1.66, -.29, -1.02, -.99, .3, .9, "beige2", pc, bevel=.01)
    box("bdc_pc_well", -1.6, -.35, -1.03, -1.0, .34, .86, "slot", pc)
    quad("bdc_screen", 1.2, .5, (-.975, -1.032, .6), "screen", pc)
    box("bdc_pc_slot", -.85, -.4, -1.02, -.99, .14, .17, "slot", pc)
    cyl("bdc_pc_led", .025, .02, (-1.62, -1.01, .155), "led", verts=16, parent=pc, rot=(math.pi / 2, 0, 0))
    box("bdc_pc_chin", -1.8, -.15, -1.02, -.98, .24, .25, "beige2", pc)
    # the arm and hand reach in from the top left; the engine aims the arm (yaw node, then pitch/length node) and places the hand
    # the arm: two bones (upper arm + forearm) the engine solves with 2-bone IK; each bone = yaw empty -> pitch empty -> mesh along +X from the origin
    def bone(name, L, r0, r1, joint):
        y_ = empty(f"bdc_{name}", (0, 0, 0), root); p_ = empty(f"bdc_{name}_p", (0, 0, 0), y_)
        bpy.ops.mesh.primitive_cone_add(vertices=32, radius1=r0, radius2=r1, depth=L, location=(L / 2, 0, 0), rotation=(0, math.pi / 2, 0)); m_ = active(); m_.name = f"bdc_{name}_m"
        finish(m_, "sleeve", smooth=True, parent=p_)
        for e_ in m_.data.edges: pass
        sph(f"bdc_{name}_j", joint, (0, 0, 0), "sleeve", parent=p_, seg=24)
        return y_
    bone("upper", 1.05, .095, .08, .1); bone("fore", .95, .078, .065, .085)
    hand = empty("bdc_hand", (0, 0, 0), root)
    sph("bdc_palm", .13, (0, 0, 0), "skin", scale=(1.1, .8, .45), parent=hand)
    for k in range(4):
        x = -.075 + k * .05
        tube(f"bdc_finger{k}", [(x, -.08, -.02), (x, -.17, -.06), (x, -.2, -.14)], .022, "skin", parent=hand)
    tube("bdc_thumb", [(-.11, 0, -.02), (-.17, -.07, -.07), (-.15, -.12, -.12)], .025, "skin", parent=hand)
    cyl("bdc_cuff", .1, .08, (0, .14, .02), "sleeve", verts=24, parent=hand, rot=(math.pi / 2, 0, 0))
    export("bdcab")

if __name__ == "__main__":
    os.makedirs(ch.OUT, exist_ok=True); cabinet(); print("exported bdcab")
