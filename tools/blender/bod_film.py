# Break of Dawn (Clint 12/18) Cycles film: bd_dive, the folder dive, 70 beats at 130 BPM (2:10 -> the 2:42 long pull), one shot.
# Same model and choreography as the live bdCabDive (vj/breakofdawn-cab.js), but with real light: a low dawn sun through window
# blinds casts true slat shadows across the desk, the cabinet and the folder; soft bounce; shallow depth of field on the push-in.
# The film ends with the folder cover filling the frame; the mixer's doors transition opens it on the drop.
# Run:  blender -b -P tools/blender/bod_film.py -- --gpu      (preview here: /opt/bvenv/bin/python tools/blender/bod_film.py --preview)
import bpy, math, os, sys
from mathutils import Vector
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import render_loops as RL
from render_loops import setp, bsdf, render, ob
import breakofdawn as BD
BD.export = lambda name: None
RL.BPM = 130.0
L_BEATS = 70

def ease(x): x = max(0., min(1., x)); return x * x * x * (x * (x * 6 - 15) + 10)
def win(b, a, z): return ease((b - a) / (z - a))
def gl2b(p): return (p[0], -p[2], p[1])   # live-clip (glTF, y up) coords -> Blender (z up)
CAM = [[0, [-.6, 2.6, 5.4], [.2, .8, -.2]], [12, [1.2, 2.3, 4.2], [.6, .9, -.2]], [20, [2.2, 2.0, 2.8], [.95, 1.3, .1]], [24, [2.2, 2.25, 3.0], [.95, 1.8, .15]], [28, [2.1, 2.3, 3.0], [.95, 1.95, .2]], [34, [1.9, 2.2, 3.0], [.97, 1.95, .3]],
       [52, [1.3, 2.2, 2.4], [.97, 2.05, .33]], [64, [1.02, 2.08, 1.6], [.97, 2.05, .33]], [69.5, [.97, 2.05, 1.32], [.97, 2.05, .33]], [70, [.97, 2.05, 1.3], [.97, 2.05, .33]]]
def track(b):
    i = 0
    while i < len(CAM) - 2 and b > CAM[i + 1][0]: i += 1
    A, B = CAM[i], CAM[i + 1]; k = ease((b - A[0]) / (B[0] - A[0])); m = lambda a, c: [a[j] + (c[j] - a[j]) * k for j in range(3)]
    return gl2b(m(A[1], B[1])), gl2b(m(A[2], B[2]))

# the grab, ported 1:1 from armRig() in vj/breakofdawn-cab.js (glTF coords, y up); see there for the why
FOLD_GL, LU, LF, SH0 = (.97, .79, -.42), 1.05, .95, (-2.3, 3.0, .9)
def sp(x): return 0. if x <= 0 else 1 - math.exp(-5 * x) * (math.cos(7 * x) + 5 / 7 * math.sin(7 * x))
def bump(x): return 0. if x <= 0 or x >= 1 else math.sin(math.pi * x)
def arm_rig(b, t0, liftH, D, bt):
    V = Vector; tG = t0 + 4.2; tL = tG + 2.2; fz = FOLD_GL[2] + D
    dip = -.035 * bump((b - tL) / .9); lk = sp((b - tL - .45) / 5); lift = liftH * lk + dip + math.sin(bt * math.pi) * .018 * sp((b - tL - 3.5) / 2)
    lag = liftH * sp((b - tL - .45 - .15) / 5) + dip
    grip = V((FOLD_GL[0] - .22, FOLD_GL[1] + .70 + lift + .13, fz - .03))
    k1, k2, curl = sp((b - t0) / 4.2), sp((b - tG) / 1.1), sp((b - tG - .5) / .9) * 1.15
    frm = V((-1.5, 3.3, 1.6)); hov = V((grip.x - .05, grip.y + .24, grip.z + .06)); ctl = V(((frm.x + hov.x) / 2, max(frm.y, hov.y) + .5, (frm.z + hov.z) / 2))
    u = min(1.08, k1); q = 1 - u; H = frm * (q * q) + ctl * (2 * q * u) + hov * (u * u); H = H * (1 - k2) + grip * k2
    S = V(SH0); w0 = H - S; S = H + (S - H).normalized() * min(LU + LF - .12, max(1.4, w0.length))
    fd = (H - S).normalized(); hy = .55 * math.atan2(fd.x, fd.z)
    W = H + V((-math.sin(hy) * .14, .04, -math.cos(hy) * .14)); d = W - S; dl = min(d.length, LU + LF - .01); dn = d.normalized()
    a = (LU * LU - LF * LF + dl * dl) / (2 * dl); h = math.sqrt(max(0, LU * LU - a * a))
    pole = V((.15, -1, .5)); pole = (pole - dn * pole.dot(dn)).normalized(); E = S + dn * a + pole * h
    return dict(S=S, E=E, W=W, H=H, hy=hy, curl=curl, lift=lag, tilt=(lift - lag) * -1.6, yawF=.05 * math.sin(bt * math.pi * .5) * lk, on=b > t0 - .2)

def room():
    # back wall + a window with real blinds between the sun and the desk
    bpy.ops.mesh.primitive_plane_add(size=1, location=(0, 3.2, 2), rotation=(math.pi / 2, 0, 0)); w = bpy.context.active_object; w.scale = (14, 8, 1)
    m = bpy.data.materials.new("wall"); m.use_nodes = True; setp(bsdf(m), Base=(.16, .12, .15, 1), Rough=.9); w.data.materials.append(m)
    sl = bpy.data.materials.new("slat"); sl.use_nodes = True; setp(bsdf(sl), Base=(.8, .78, .72, 1), Rough=.6)
    for k in range(26):   # the blinds: out of shot, up and to the right; the sun shines through the gaps
        bpy.ops.mesh.primitive_cube_add(size=1, location=(4.6, -.6, .6 + k * .19), rotation=(0, 0, -.5)); o = bpy.context.active_object; o.scale = (.03, 5., .11); o.rotation_euler[1] = .35
        o.data.materials.append(sl); o.visible_camera = False
    sun = bpy.data.lights.new("sun", "SUN"); sun.energy = 5.5; sun.color = (1., .62, .38); sun.angle = .012
    so = bpy.data.objects.new("sun", sun); bpy.context.collection.objects.link(so); so.rotation_euler = (math.radians(74), 0, math.radians(62))
    fill = bpy.data.lights.new("fill", "AREA"); fill.size = 6; fill.energy = 120; fill.color = (.55, .6, .85)
    fo = bpy.data.objects.new("fill", fill); bpy.context.collection.objects.link(fo); fo.location = (-3, -4, 4); fo.rotation_euler = (math.radians(50), 0, math.radians(-35))
    # the monitor: a cool glow (the live clip's hand cursors are only on screen in the first seconds; the film keeps a soft phosphor)
    sm = bpy.data.materials.get("screen")
    if sm:
        N, Lk = sm.node_tree.nodes, sm.node_tree.links; b = sm.node_tree.nodes.get("Principled BSDF"); b.inputs["Emission Color"].default_value = (.55, .9, .75, 1); b.inputs["Emission Strength"].default_value = .9
        b.inputs["Base Color"].default_value = (0, 0, 0, 1)

def bd_dive():
    BD.cabinet(); RL.studio(accent=(1., .6, .35))
    for n in ("top", "side", "rim", "front", "pTop", "pLeft", "pRight", "pBack", "pFront", "pRim", "floor") + tuple(o.name for o in bpy.data.objects if o.name.startswith("back")):
        if n in bpy.data.objects: bpy.data.objects.remove(bpy.data.objects[n])
    room(); sc = bpy.context.scene; sc.world.node_tree.nodes["Background"].inputs["Color"].default_value = (.01, .008, .012, 1)
    cam, tgt = RL.camera((0, -5, 2), (0, 0, 1), lens=26.3); cam.data.dof.aperture_fstop = 4.0   # matches the live clip (vertical fov .6 rad at 20:9)
    dr, fol, hand = ob("bdc_drawer"), ob("bdc_folder"), ob("bdc_hand")
    up, upp, fo, fop = ob("bdc_upper"), ob("bdc_upper_p"), ob("bdc_fore"), ob("bdc_fore_p")
    fingers = [ob("bdc_finger%d" % k) for k in range(4)]; thumb = ob("bdc_thumb")
    ob("bdc_file4").hide_render = True
    for o in ob("bdc_file4").children_recursive: o.hide_render = True
    files = [ob("bdc_file%d" % k) for k in range(12) if k != 4]; f0 = {o.name: o.location.copy() for o in files}
    fol0 = fol.location.copy()
    n = RL.frames(L_BEATS)
    def fn(fr, b):
        ph = b % 1; kick = math.exp(-ph * 8)
        e, a = track(b); cam.location = e; tgt.location = a; cam.keyframe_insert("location", frame=fr); tgt.keyframe_insert("location", frame=fr)
        u = max(0, b - 3) * 60 / RL.BPM; D = 0 if b < 3 else .78 * (1 - math.exp(-u * 4) * math.cos(u * 7)) + kick * .012
        dr.location = (0, -D, 0); dr.keyframe_insert("location", frame=fr)
        R = arm_rig(b, 14, .95, D, b)
        fol.location = (fol0.x, fol0.y, fol0.z + R["lift"]); fol.rotation_euler = (R["tilt"], 0, R["yawF"]); fol.keyframe_insert("location", frame=fr); fol.keyframe_insert("rotation_euler", frame=fr)
        hand.location = gl2b(R["H"]); hand.rotation_euler = (0, 0, R["hy"]); hand.keyframe_insert("location", frame=fr); hand.keyframe_insert("rotation_euler", frame=fr)
        for k, f_ in enumerate(fingers): f_.rotation_euler = (R["curl"] * (.75 + k * .05), 0, 0); f_.keyframe_insert("rotation_euler", frame=fr)
        thumb.rotation_euler = (R["curl"] * .5, R["curl"] * .3, 0); thumb.keyframe_insert("rotation_euler", frame=fr)
        for (y_, p_, A, B) in ((up, upp, R["S"], R["E"]), (fo, fop, R["E"], R["W"])):
            A, B = Vector(gl2b(A)), Vector(gl2b(B)); d = B - A
            y_.location = A; y_.rotation_euler = (0, 0, math.atan2(d.y, d.x)); p_.rotation_euler = (0, -math.atan2(d.z, math.hypot(d.x, d.y)), 0)
            y_.keyframe_insert("location", frame=fr); y_.keyframe_insert("rotation_euler", frame=fr); p_.keyframe_insert("rotation_euler", frame=fr)
        for k, o in enumerate(files):   # a wave runs front to back through the files on every beat
            q = b * math.pi - k * .55; w = max(0, math.sin(q)); p0 = f0[o.name]
            o.location = (p0.x, p0.y, p0.z + w * w * (.02 + .04 * kick)); o.rotation_euler = (math.sin(q) * .07, 0, 0)
            o.keyframe_insert("location", frame=fr); o.keyframe_insert("rotation_euler", frame=fr)
    RL.key_beats(n, fn)
    render("bd_dive", n)

SHOTS = dict(bd_dive=bd_dive)
if __name__ == "__main__":
    for s in ([a for a in RL.ARGV if not a.startswith("--")] or list(SHOTS)): SHOTS[s]()
