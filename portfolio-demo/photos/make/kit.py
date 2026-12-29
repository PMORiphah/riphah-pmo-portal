"""Kit for the demo's site-visit pictures: geometry, cloth, rooms, camera and rendering (Blender as a Python module).

Units are metres; X = right, Y = away from the camera, Z = up. Boxes stand on their base: `at` is the middle of
the base unless c=True. Everything here is drawn by us; no outside model, texture or photo is used.
"""
import math, os, random, sys, tempfile, time, warnings

if os.environ.get("BPY_PATH"):
    sys.path.insert(0, os.environ["BPY_PATH"])
warnings.filterwarnings("ignore", category=DeprecationWarning)
import bpy, bmesh                                   # noqa: E402
import numpy as np                                  # noqa: E402
from mathutils import Vector, Matrix, Euler, noise as mnoise   # noqa: E402

TAU = math.tau
rad = math.radians
R = random.Random(1)
_cur, _cache = [], {}


def rr(a, b):
    return R.uniform(a, b)


def reset(seed=1):
    bpy.ops.wm.read_factory_settings(use_empty=True)
    _cache.clear(); _cur.clear(); R.seed(seed); mnoise.seed_set(seed + 1)
    from . import mats
    mats.CACHE.clear()


def link(o):
    (_cur[-1] if _cur else bpy.context.scene.collection).objects.link(o)
    return o


class Asset:
    """A thing built once and placed many times:  with Asset("bed") as bed: …   bed.put((1, 2, 0), rot=90)"""

    def __init__(self, name, live=False):
        self.c = bpy.data.collections.new(name); self.live = live      # live: part of the scene while it is built (cloth needs that)

    def __enter__(self):
        if self.live:
            bpy.context.scene.collection.children.link(self.c)
        _cur.append(self.c); return self

    def __exit__(self, *a):
        _cur.pop()
        if self.live:
            bpy.context.view_layer.update(); bpy.context.scene.collection.children.unlink(self.c)

    def put(self, at=(0, 0, 0), rot=0, scale=1, tilt=(0, 0)):
        e = bpy.data.objects.new(self.c.name, None)
        e.instance_type = "COLLECTION"; e.instance_collection = self.c
        e.location = at; e.rotation_euler = (rad(tilt[0]), rad(tilt[1]), rad(rot))
        e.scale = (scale,) * 3 if not isinstance(scale, (tuple, list)) else scale
        return link(e)


class Group:
    """Real objects under one empty, for things placed once:  with Group((x, y, z), rot=30): …"""

    def __init__(self, at=(0, 0, 0), rot=0, tilt=(0, 0), scale=1):
        self.c = bpy.data.collections.new("group"); self.args = (at, rot, tilt, scale)

    def __enter__(self):
        _cur.append(self.c); return self

    def __exit__(self, *a):
        _cur.pop(); at, rot, tilt, scale = self.args
        e = bpy.data.objects.new("group", None); e.instance_type = "COLLECTION"; e.instance_collection = self.c
        e.location = at; e.rotation_euler = (rad(tilt[0]), rad(tilt[1]), rad(rot)); e.scale = (scale,) * 3
        link(e); self.o = e


# ── meshes ────────────────────────────────────────────────────────────────────────────────────────────────────

def shade(me, mode="hard"):
    """flat · smooth · angle (sharp over 35°) · hard (big faces stay flat, bevels round: normals weighted by area)"""
    if mode == "flat" or not len(me.polygons):
        return me
    n = len(me.polygons)
    me.polygons.foreach_set("use_smooth", np.ones(n, bool))
    if mode == "angle":
        me.set_sharp_from_angle(angle=rad(35))
    elif mode == "hard":
        nor = np.empty(n * 3, np.float32); me.polygons.foreach_get("normal", nor); nor = nor.reshape(-1, 3)
        area = np.empty(n, np.float32); me.polygons.foreach_get("area", area)
        tot = np.empty(n, np.int32); me.polygons.foreach_get("loop_total", tot)
        lv = np.empty(len(me.loops), np.int32); me.loops.foreach_get("vertex_index", lv)
        acc = np.zeros((len(me.vertices), 3), np.float64)
        np.add.at(acc, lv, np.repeat(nor * (area[:, None] ** 2 + 1e-16), tot, axis=0))
        ln = np.linalg.norm(acc, axis=1); acc[ln > 0] /= ln[ln > 0][:, None]
        me.normals_split_custom_set_from_vertices(acc.tolist())
    return me


def mesh(verts, faces, mode="hard", name="m"):
    me = bpy.data.meshes.new(name); me.from_pydata([tuple(map(float, v)) for v in verts], [], faces); me.update()
    return shade(me, mode)


def from_bm(bm, mode="hard", name="m"):
    me = bpy.data.meshes.new(name); bm.normal_update(); bm.to_mesh(me); bm.free()
    return shade(me, mode)


def ob(me, mat=None, at=(0, 0, 0), rot=(0, 0, 0), scale=None, name=None):
    o = bpy.data.objects.new(name or me.name, me); link(o)
    o.location = at
    o.rotation_euler = tuple(rad(a) for a in (rot if isinstance(rot, (tuple, list)) else (0, 0, rot)))
    if scale is not None:
        o.scale = scale if isinstance(scale, (tuple, list)) else (scale,) * 3
    if mat is not None:
        ms = mat if isinstance(mat, (list, tuple)) else [mat]
        while len(me.materials) < len(ms):
            me.materials.append(None)
        for i, m in enumerate(ms):
            o.material_slots[i].link = "OBJECT"; o.material_slots[i].material = m
    return o


def _key(*a):
    return tuple(round(x, 5) if isinstance(x, float) else x for x in a)


def box_me(w, d, h, b=0.004, seg=2):
    k = _key("box", float(w), float(d), float(h), float(b), seg)
    if k in _cache:
        return _cache[k]
    bm = bmesh.new(); bmesh.ops.create_cube(bm, size=1)
    for v in bm.verts:
        v.co = (v.co.x * w, v.co.y * d, v.co.z * h)
    b = min(b, min(w, d, h) * 0.45)
    if b > 0:
        bmesh.ops.bevel(bm, geom=bm.edges[:], offset=b, segments=seg, profile=0.5, affect="EDGES")
    _cache[k] = from_bm(bm, "hard" if b > 0 else "flat", "box")
    return _cache[k]


def box(w, d, h, mat, at=(0, 0, 0), rot=0, b=0.004, seg=2, c=False):
    x, y, z = at
    return ob(box_me(w, d, h, b, seg), mat, (x, y, z if c else z + h / 2), rot)


def lathe_me(prof, seg=40, mode="angle", arc=360):
    """Turned shape from (radius, z) points, bottom to top (or any order)."""
    full = arc >= 359.9; n = seg if full else seg + 1
    verts, rings = [], []
    for r, z in prof:
        if r < 1e-6:
            rings.append([len(verts)]); verts.append((0, 0, z))
        else:
            rings.append(list(range(len(verts), len(verts) + n)))
            verts += [(r * math.cos(rad(arc) * i / seg), r * math.sin(rad(arc) * i / seg), z) for i in range(n)]
    faces = []
    for a, b_ in zip(rings, rings[1:]):
        for i in range(seg):
            j = (i + 1) % n if full else i + 1
            if len(a) == 1 and len(b_) == 1:
                continue
            if len(a) == 1:
                faces.append((a[0], b_[j], b_[i]))
            elif len(b_) == 1:
                faces.append((a[i], a[j], b_[0]))
            else:
                faces.append((a[i], a[j], b_[j], b_[i]))
    return mesh(verts, faces, mode, "lathe")


def lathe(prof, mat, at=(0, 0, 0), rot=0, seg=40, mode="angle"):
    return ob(lathe_me(prof, seg, mode), mat, at, rot)


def cyl_me(r, h, b=0.002, seg=32, r2=None):
    r2 = r if r2 is None else r2
    k = _key("cyl", float(r), float(h), float(b), seg, float(r2))
    if k in _cache:
        return _cache[k]
    b = min(b, h * 0.45, r * 0.9, r2 * 0.9 if r2 > 0 else 1)
    if b > 0:
        c = b * 0.3
        p = [(0, 0), (r - b, 0), (r - c, c), (r, b), (r2, h - b), (r2 - c, h - c), (r2 - b, h), (0, h)]
    else:
        p = [(0, 0), (r, 0), (r2, h), (0, h)]
    _cache[k] = lathe_me(p, seg, "hard" if b > 0 else "angle")
    return _cache[k]


def cyl(r, h, mat, at=(0, 0, 0), rot=0, b=0.002, seg=32, r2=None):
    """Stands on its base; turn it with rot (it turns around the middle of its base)."""
    return ob(cyl_me(r, h, b, seg, r2), mat, at, rot)


def rod(a, b, r, mat, seg=12):
    """Straight round bar between two points."""
    a, b = Vector(a), Vector(b); d = b - a
    o = ob(cyl_me(r, d.length, min(r * 0.25, 0.002), seg), mat, a)
    o.rotation_euler = d.to_track_quat("Z", "Y").to_euler()
    return o


def bar(a, b, w, d, mat, bev=0.002, up=(0, 0, 1)):
    """Straight rectangular bar between two points (w across, d in the up direction)."""
    a, b = Vector(a), Vector(b); v = b - a
    z = v.normalized(); u = Vector(up)
    if abs(z.dot(u)) > 0.98:
        u = Vector((0, 1, 0))
    x = u.cross(z).normalized(); y = z.cross(x)
    o = ob(box_me(w, d, v.length, bev), mat, (a + b) / 2)
    o.rotation_euler = Matrix((x, y, z)).transposed().to_euler()
    return o


def fillet(pts, radius, seg=6, closed=False):
    """Round the corners of a path."""
    P = [Vector(p) for p in pts]; n = len(P); out = []
    rng = range(n) if closed else range(1, n - 1)
    if not closed:
        out.append(P[0])
    for i in rng:
        a, b, c = P[i - 1], P[i], P[(i + 1) % n]
        u, v = (a - b), (c - b); lu, lv = u.length, v.length
        u.normalize(); v.normalize(); ang = u.angle(v)
        if ang > math.pi - 0.02:
            out.append(b); continue
        t = min(radius / math.tan(ang / 2), lu * 0.48, lv * 0.48); r = t * math.tan(ang / 2)
        p0, p1 = b + u * t, b + v * t; bis = (u + v).normalized(); ctr = b + bis * (r / math.sin(ang / 2))
        q0, q1 = p0 - ctr, p1 - ctr; sweep = q0.angle(q1); ax = q0.cross(q1)
        ax = ax.normalized() if ax.length > 1e-9 else Vector((0, 0, 1))
        for k in range(seg + 1):
            out.append(ctr + Matrix.Rotation(sweep * k / seg, 3, ax) @ q0)
    if not closed:
        out.append(P[-1])
    return out


def spl(pts, n=10, closed=False):
    """Smooth curve through points."""
    P = [Vector(p) for p in pts]; m = len(P); out = []
    if m < 3 and not closed:
        return [P[0].lerp(P[-1], i / n) for i in range(n + 1)]
    segs = m if closed else m - 1
    for i in range(segs):
        p1, p2 = P[i], P[(i + 1) % m]
        p0 = P[i - 1] if (closed or i > 0) else p1 * 2 - p2
        p3 = P[(i + 2) % m] if (closed or i + 2 < m) else p2 * 2 - p1
        for k in range(n):
            t = k / n; t2, t3 = t * t, t * t * t
            out.append(0.5 * ((2 * p1) + (p2 - p0) * t + (2 * p0 - 5 * p1 + 4 * p2 - p3) * t2 + (3 * p1 - p0 - 3 * p2 + p3) * t3))
    if not closed:
        out.append(P[-1])
    return out


def tube_me(pts, r, seg=10, closed=False, cap=True, flat=1.0):
    P = [Vector(p) for p in pts]; n = len(P)
    rs = list(r) if isinstance(r, (list, tuple)) else [r] * n
    T = []
    for i in range(n):
        a = P[i - 1] if (i > 0 or closed) else P[i]; b = P[(i + 1) % n] if (i < n - 1 or closed) else P[i]
        t = b - a; T.append(t.normalized() if t.length > 1e-9 else Vector((0, 0, 1)))
    up = Vector((0, 0, 1)) if abs(T[0].z) < 0.9 else Vector((1, 0, 0))
    N = (up - T[0] * up.dot(T[0])).normalized(); frames = [N]
    for i in range(1, n):
        ax = T[i - 1].cross(T[i])
        if ax.length > 1e-7:
            N = Matrix.Rotation(T[i - 1].angle(T[i]), 3, ax.normalized()) @ N
        N = (N - T[i] * N.dot(T[i])).normalized(); frames.append(N)
    rings = []
    if cap and not closed:
        rings.append((P[0] - T[0] * 0.0, rs[0] * 0.8, frames[0], T[0])); rings.append((P[0] + T[0] * rs[0] * 0.2, rs[0], frames[0], T[0]))
        mid = range(1, n - 1)
    else:
        mid = range(n)
    for i in mid:
        rings.append((P[i], rs[i], frames[i], T[i]))
    if cap and not closed:
        rings.append((P[-1] - T[-1] * rs[-1] * 0.2, rs[-1], frames[-1], T[-1])); rings.append((P[-1], rs[-1] * 0.8, frames[-1], T[-1]))
    V, F = [], []
    for p, rr_, nn, t in rings:
        bb = t.cross(nn)
        for k in range(seg):
            a = TAU * k / seg
            V.append(p + nn * (math.cos(a) * rr_ * flat) + bb * (math.sin(a) * rr_))
    m = len(rings)
    for i in range(m if closed else m - 1):
        a0, b0 = i * seg, ((i + 1) % m) * seg
        for k in range(seg):
            j = (k + 1) % seg
            F.append((a0 + k, a0 + j, b0 + j, b0 + k))
    if cap and not closed:
        F.append(tuple(reversed(range(seg)))); F.append(tuple((m - 1) * seg + k for k in range(seg)))
    return mesh(V, F, "angle", "tube")


def tube(pts, r, mat, seg=10, closed=False, bend=0, flat=1.0):
    if bend:
        pts = fillet(pts, bend, closed=closed)
    return ob(tube_me(pts, r, seg, closed, flat=flat), mat)


def cable(pts, r, mat, n=10, seg=8):
    return ob(tube_me(spl(pts, n), r, seg), mat)


def hang(a, b, sag, n=16):
    """Points of a cable hanging between two points."""
    a, b = Vector(a), Vector(b)
    return [a.lerp(b, t) - Vector((0, 0, sag * 4 * t * (1 - t))) for t in (i / n for i in range(n + 1))]


def coil(r, turns, wire, at=(0, 0, 0), flat=True, loose=0.15, n=40):
    """Points of a cable coil lying on the floor (or standing when flat is False)."""
    out = []
    for i in range(int(turns * n)):
        a = TAU * i / n; k = 1 + loose * (mnoise.noise((i * 0.013, 3.1, r)) + 0.35 * math.sin(i * 0.37))
        lay = wire * (0.9 + 1.7 * (i // n)) * 0.55
        p = (r * k * math.cos(a), r * k * math.sin(a), wire + lay + wire * 0.6 * math.sin(i * 0.9))
        out.append((at[0] + p[0], at[1] + p[1], at[2] + p[2]) if flat else (at[0] + p[0], at[1] + p[2], at[2] + p[1]))
    return out


def prism_me(poly, h, b=0.003, seg=2, sides=True):
    """Extrude a flat outline (x, y) upwards; edges softened."""
    bm = bmesh.new(); vs = [bm.verts.new((x, y, 0)) for x, y in poly]
    f = bm.faces.new(vs); bm.normal_update()
    if f.normal.z > 0:
        f.normal_flip()
    r = bmesh.ops.extrude_face_region(bm, geom=[f])
    top = [g for g in r["geom"] if isinstance(g, bmesh.types.BMVert)]
    for v in top:
        v.co.z += h
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces[:])
    if b > 0:
        ed = [e for e in bm.edges if e.is_manifold and e.calc_face_angle(0) > rad(25)] if sides else \
             [e for e in bm.edges if e.is_manifold and abs(e.verts[0].co.z - e.verts[1].co.z) < 1e-6 and e.calc_face_angle(0) > rad(25)]
        bmesh.ops.bevel(bm, geom=ed, offset=b, segments=seg, profile=0.5, affect="EDGES", clamp_overlap=True)
    return from_bm(bm, "hard", "prism")


def prism(poly, h, mat, at=(0, 0, 0), rot=0, b=0.003, seg=2, sides=True):
    return ob(prism_me(poly, h, b, seg, sides), mat, at, rot)


def rrect(w, d, r, seg=6):
    """Outline of a rectangle with round corners, around the origin."""
    r = min(r, w / 2 - 1e-4, d / 2 - 1e-4); out = []
    for cx, cy, a0 in ((w / 2 - r, d / 2 - r, 0), (-w / 2 + r, d / 2 - r, 90), (-w / 2 + r, -d / 2 + r, 180), (w / 2 - r, -d / 2 + r, 270)):
        out += [(cx + r * math.cos(rad(a0 + 90 * i / seg)), cy + r * math.sin(rad(a0 + 90 * i / seg))) for i in range(seg + 1)]
    return out


def slab(w, d, h, r, mat, at=(0, 0, 0), rot=0, b=0.004, seg=3, c=False):
    """Block with round upright corners (radius r) and softened top and bottom edges."""
    k = _key("slab", float(w), float(d), float(h), float(r), float(b), seg)
    if k not in _cache:
        rings, V, F = [], [], []; b = min(b, h * 0.45, r if r > 0 else b)
        for i in range(seg + 1):
            a = math.pi / 2 * i / seg; rings.append((b * (1 - math.sin(a)), b * (1 - math.cos(a))))
        rings += [(i_, h - z_) for i_, z_ in reversed(rings)]
        m = None
        for ins, z in rings:
            o = rrect(w - 2 * ins, d - 2 * ins, max(r - ins, 0.0005)); m = len(o); V += [(x, y, z) for x, y in o]
        for i in range(len(rings) - 1):
            for j in range(m):
                k2 = (j + 1) % m; F.append((i * m + j, i * m + k2, (i + 1) * m + k2, (i + 1) * m + j))
        F.append(tuple(reversed(range(m)))); F.append(tuple((len(rings) - 1) * m + j for j in range(m)))
        _cache[k] = mesh(V, F, "hard", "slab")
    x, y, z = at
    if c:   # centre anchored: shift the mesh origin by a parent-less trick (separate copy)
        k3 = k + ("c",)
        if k3 not in _cache:
            me = _cache[k].copy(); me.transform(Matrix.Translation((0, 0, -h / 2))); _cache[k3] = me
        return ob(_cache[k3], mat, at, rot)
    return ob(_cache[k], mat, at, rot)


def surf(fn, nu, nv, mat=None, at=(0, 0, 0), rot=0, wrap_u=False, mode="smooth", uv=False):
    """Grid surface: fn(u, v) → (x, y, z), u and v from 0 to 1."""
    cu = nu if wrap_u else nu + 1
    V = [fn(i / nu, j / nv) for j in range(nv + 1) for i in range(cu)]
    F = [(j * cu + i, j * cu + (i + 1) % cu, (j + 1) * cu + (i + 1) % cu, (j + 1) * cu + i) for j in range(nv) for i in range(nu)]
    me = mesh(V, F, mode, "surf")
    if uv:
        L = me.uv_layers.new(name="uv"); q = []
        for j in range(nv):
            for i in range(nu):
                q += [i / nu, j / nv, (i + 1) / nu, j / nv, (i + 1) / nu, (j + 1) / nv, i / nu, (j + 1) / nv]
        L.data.foreach_set("uv", q)
    return ob(me, mat, at, rot)


def plane(w, h, mat, at=(0, 0, 0), rot=(90, 0, 0), sub=0, warp=None):
    """Flat picture plane with UV 0…1, standing (facing the camera) by default; at = its middle."""
    if sub or warp:
        n = sub or 12
        return surf(lambda u, v: ((u - .5) * w, (v - .5) * h, warp(u, v) if warp else 0), n, n, mat, at, rot, uv=True)
    k = _key("plane", float(w), float(h))
    if k not in _cache:
        me = mesh([(-w / 2, -h / 2, 0), (w / 2, -h / 2, 0), (w / 2, h / 2, 0), (-w / 2, h / 2, 0)], [(0, 1, 2, 3)], "flat", "plane")
        me.uv_layers.new(name="uv").data.foreach_set("uv", [0, 0, 1, 0, 1, 1, 0, 1]); _cache[k] = me
    return ob(_cache[k], mat, at, rot)


def loft(rings, mat=None, at=(0, 0, 0), rot=0, caps=True, mode="smooth"):
    """Skin over closed rings of points (all with the same number of points)."""
    n = len(rings[0]); V = [p for r in rings for p in r]
    F = [(i * n + k, i * n + (k + 1) % n, (i + 1) * n + (k + 1) % n, (i + 1) * n + k) for i in range(len(rings) - 1) for k in range(n)]
    if caps:
        F.append(tuple(reversed(range(n)))); F.append(tuple((len(rings) - 1) * n + k for k in range(n)))
    return ob(mesh(V, F, mode, "loft"), mat, at, rot)


def melt(parts, mat=None, at=(0, 0, 0), rot=0, voxel=0.012, smooth=6):
    """One organic body from ellipsoids (x, y, z, rx, ry, rz[, (turn x, y, z)]) and limbs ((x, y, z), (x, y, z), r0, r1): united by voxels, then smoothed."""
    bm = bmesh.new()

    def ell(c, r, q=None):
        m = Matrix.Translation(c) @ (q.to_matrix().to_4x4() if q else Matrix()) @ Matrix.Diagonal((*r, 1)); bmesh.ops.create_uvsphere(bm, u_segments=28, v_segments=16, radius=1.0, matrix=m)
    for p in parts:
        if isinstance(p[0], (tuple, list, Vector)):
            a, b = Vector(p[0]), Vector(p[1]); r0, r1 = p[2], p[3]; ell(a, (r0,) * 3); ell(b, (r1,) * 3); d = b - a; bmesh.ops.create_cone(bm, cap_ends=True, segments=28, radius1=r0, radius2=r1, depth=d.length, matrix=Matrix.Translation((a + b) / 2) @ d.to_track_quat("Z", "Y").to_matrix().to_4x4())
        else:
            ell(Vector(p[:3]), p[3:6], Euler(tuple(rad(k) for k in p[6])).to_quaternion() if len(p) > 6 else None)
    o = ob(from_bm(bm, "smooth", "melt"), mat, at, rot); r = o.modifiers.new("r", "REMESH"); r.mode = "VOXEL"; r.voxel_size = voxel; r.use_smooth_shade = True
    if smooth:
        q = o.modifiers.new("s", "SMOOTH"); q.factor = .5; q.iterations = smooth
    hidden = bool(_cur)                            # inside an asset the object is not part of the scene yet
    if hidden:
        bpy.context.scene.collection.objects.link(o)
    freeze(o); shade(o.data, "smooth")
    if hidden:
        bpy.context.scene.collection.objects.unlink(o)
    return o


def subdiv(o, levels=2):
    m = o.modifiers.new("s", "SUBSURF"); m.levels = m.render_levels = levels
    return o


def cage(verts, faces, mat, at=(0, 0, 0), rot=0, levels=2):
    """Smooth organic shape from a rough cage."""
    return subdiv(ob(mesh(verts, faces, "smooth", "cage"), mat, at, rot), levels)


def displace(o, fn):
    """Move every point of the object's own mesh: fn(Vector) → Vector."""
    me = o.data
    for v in me.vertices:
        v.co = fn(v.co.copy())
    me.update()
    return o


def freeze(o):
    """Bake the modifiers of an object into its mesh."""
    dg = bpy.context.evaluated_depsgraph_get(); dg.update()
    me = bpy.data.meshes.new_from_object(o.evaluated_get(dg)); mats = [s.material for s in o.material_slots]
    o.modifiers.clear(); o.data = me
    for i, m in enumerate(mats):
        if i < len(o.material_slots):
            o.material_slots[i].link = "OBJECT"; o.material_slots[i].material = m
    return o


# ── cloth ─────────────────────────────────────────────────────────────────────────────────────────────────────

def drape(w, d, at, mat, over, res=0.03, frames=45, stiff=1.0, mass=0.15, pins=None, rot=0, thick=0.0, seed=0, crumple=0.0, quality=5, friction=8, smooth=True, gap=0.004):
    """Let a sheet fall on the things in `over` (mesh objects of the scene) and keep the folds."""
    nx, ny = max(4, int(w / res)), max(4, int(d / res))
    cr, sr = math.cos(rad(rot)), math.sin(rad(rot))

    def f(u, v):
        x, y = (u - .5) * w, (v - .5) * d
        z = crumple * (mnoise.noise((x * 5 + seed, y * 5, seed * 1.7)) + .5 * mnoise.noise((x * 13, y * 13 + seed, 4)))
        return (x * cr - y * sr, x * sr + y * cr, z)
    o = surf(f, nx, ny, mat, at)
    if pins:
        vg = o.vertex_groups.new(name="pin")
        vg.add([i for i, v in enumerate(o.data.vertices) if pins((o.matrix_world @ v.co) if False else (v.co + Vector(at)))], 1.0, "ADD")
    m = o.modifiers.new("cloth", "CLOTH"); s = m.settings
    s.quality = quality; s.mass = mass
    s.tension_stiffness = s.compression_stiffness = 15 * stiff; s.shear_stiffness = 5 * stiff; s.bending_stiffness = 0.5 * stiff
    s.tension_damping = s.compression_damping = 5; s.air_damping = 1
    if pins:
        s.vertex_group_mass = "pin"
    m.collision_settings.use_collision = True; m.collision_settings.distance_min = gap; m.collision_settings.collision_quality = 3
    m.collision_settings.use_self_collision = False; m.collision_settings.friction = friction
    added = []
    for c in over:
        if c.type == "MESH" and not any(k.type == "COLLISION" for k in c.modifiers):
            k = c.modifiers.new("col", "COLLISION"); c.collision.thickness_outer = gap; c.collision.cloth_friction = friction; added.append((c, k))
    sc = bpy.context.scene; sc.frame_start, sc.frame_end = 1, frames; m.point_cache.frame_start, m.point_cache.frame_end = 1, frames
    for i in range(1, frames + 1):
        sc.frame_set(i)
    freeze(o)
    for c, k in added:
        c.modifiers.remove(k)
    sc.frame_set(1)
    if smooth:
        md = o.modifiers.new("sm", "SMOOTH"); md.factor = 0.4; md.iterations = 1
        subdiv(o, 1)
    if thick:
        so = o.modifiers.new("t", "SOLIDIFY"); so.thickness = thick; so.offset = 1
    shade(o.data, "smooth")
    return o


# ── light, camera, sky ────────────────────────────────────────────────────────────────────────────────────────

def kelvin(k):
    """Colour of a light, relative to a camera balanced for about 4900 K (linear)."""
    def bb(t):
        t /= 100.0
        r = 255 if t <= 66 else 329.7 * (t - 60) ** -0.1332
        g = 99.47 * math.log(t) - 161.12 if t <= 66 else 288.12 * (t - 60) ** -0.0755
        b = 255 if t >= 66 else (0 if t <= 19 else 138.52 * math.log(t - 10) - 305.04)
        return [(max(0, min(255, c)) / 255) ** 2.2 for c in (r, g, b)]
    a, b = bb(k), bb(4900); c = [x / y for x, y in zip(a, b)]; m = max(c)
    return tuple(x / m for x in c)


def area(w, h, power, at, look, color=(1, 1, 1), spread=180, camera=False):
    L = bpy.data.lights.new("area", "AREA"); L.shape = "RECTANGLE"; L.size, L.size_y = w, h
    L.energy = power; L.color = color; L.spread = rad(spread)
    o = bpy.data.objects.new("area", L); link(o); o.location = at
    o.rotation_euler = (Vector(look) - Vector(at)).to_track_quat("-Z", "Y").to_euler()
    o.visible_camera = camera; o.visible_glossy = camera
    return o


def point(power, at, color=(1, 1, 1), r=0.03, camera=False):
    L = bpy.data.lights.new("p", "POINT"); L.energy = power; L.color = color; L.shadow_soft_size = r
    o = bpy.data.objects.new("p", L); link(o); o.location = at; o.visible_camera = camera
    return o


def spot(power, at, look, color=(1, 1, 1), size=60, blend=0.4, r=0.04):
    L = bpy.data.lights.new("s", "SPOT"); L.energy = power; L.color = color; L.spot_size = rad(size); L.spot_blend = blend; L.shadow_soft_size = r
    o = bpy.data.objects.new("s", L); link(o); o.location = at
    o.rotation_euler = (Vector(look) - Vector(at)).to_track_quat("-Z", "Y").to_euler()
    return o


def sun(strength, elev, azim, color=(1, .95, .86), angle=0.6):
    """azim: where the sun stands, 0 = straight ahead (+Y), 90 = to the right (+X)."""
    L = bpy.data.lights.new("sun", "SUN"); L.energy = strength; L.color = color; L.angle = rad(angle)
    o = bpy.data.objects.new("sun", L); link(o)
    d = Vector((math.sin(rad(azim)) * math.cos(rad(elev)), math.cos(rad(azim)) * math.cos(rad(elev)), math.sin(rad(elev))))
    o.rotation_euler = d.to_track_quat("Z", "Y").to_euler()
    return o


def camera(at, look, lens=26, roll=0.0, shift=(0, 0), fstop=8.0, focus=None):
    c = bpy.data.cameras.new("cam"); o = bpy.data.objects.new("cam", c); link(o)
    c.sensor_width = 36; c.lens = lens; c.shift_x, c.shift_y = shift; c.clip_start = 0.02; c.clip_end = 3000
    o.location = at; d = Vector(look) - Vector(at)
    q = d.to_track_quat("-Z", "Y"); o.rotation_euler = (q @ Euler((0, 0, rad(roll))).to_quaternion()).to_euler()
    c.dof.use_dof = True; c.dof.aperture_fstop = fstop
    c.dof.focus_distance = focus if focus else d.length
    bpy.context.scene.camera = o
    return o


# ── render ────────────────────────────────────────────────────────────────────────────────────────────────────

def render(path, w=1200, h=800, spp=64, crop=None, threads=2, fast=True, bounces=3, clamp=8.0, adaptive=0.02, denoise=True, transparent=16):
    """Render to `path`.npz: linear RGB (half floats). crop = (x0, y0, x1, y1) in 0…1 of the picture, from the top left."""
    sc = bpy.context.scene; r = sc.render; c = sc.cycles
    r.engine = "CYCLES"; c.device = "CPU"; r.threads_mode = "FIXED"; r.threads = threads
    r.resolution_x, r.resolution_y, r.resolution_percentage = w, h, 100
    c.samples = spp; c.use_adaptive_sampling = True; c.adaptive_threshold = adaptive; c.adaptive_min_samples = min(16, spp)
    c.use_denoising = denoise; c.denoiser = "OPENIMAGEDENOISE"; c.denoising_input_passes = "RGB_ALBEDO_NORMAL"; c.denoising_prefilter = "ACCURATE"; c.denoising_quality = "HIGH"
    c.max_bounces = max(8, bounces + 3); c.diffuse_bounces = bounces; c.glossy_bounces = max(3, bounces); c.transmission_bounces = 8; c.transparent_max_bounces = transparent
    c.caustics_reflective = c.caustics_refractive = False; c.sample_clamp_indirect = clamp; c.sample_clamp_direct = 0; c.blur_glossy = 0.8
    c.use_fast_gi = fast; c.ao_bounces_render = 2; c.fast_gi_method = "REPLACE"
    if sc.world is None:
        sc.world = bpy.data.worlds.new("w")
    sc.world.light_settings.distance = 4; sc.world.light_settings.ao_factor = 1.0
    c.seed = 7; c.pixel_filter_type = "BLACKMAN_HARRIS"; c.filter_width = 1.35
    r.film_transparent = False; sc.view_settings.view_transform = "Standard" if "Standard" in [v.identifier for v in sc.view_settings.bl_rna.properties["view_transform"].enum_items] else sc.view_settings.view_transform
    r.use_border = bool(crop); r.use_crop_to_border = bool(crop)
    if crop:
        r.border_min_x, r.border_max_x = crop[0], crop[2]; r.border_min_y, r.border_max_y = 1 - crop[3], 1 - crop[1]
    s = r.image_settings; s.file_format = "OPEN_EXR"; s.color_mode = "RGB"; s.color_depth = "16"
    try:
        s.exr_codec = "ZIP"
    except Exception:
        pass
    tmp = os.path.splitext(path)[0] + "-tmp.exr"; r.filepath = tmp; t = time.time()
    bpy.ops.render.render(write_still=True)
    im = bpy.data.images.load(tmp); im.colorspace_settings.name = "Non-Color" if "Non-Color" in [x.identifier for x in im.colorspace_settings.bl_rna.properties["name"].enum_items] else im.colorspace_settings.name
    W, H = im.size; a = np.empty(W * H * im.channels, np.float32); im.pixels.foreach_get(a)
    a = a.reshape(H, W, im.channels)[::-1, :, :3]
    np.savez_compressed(os.path.splitext(path)[0] + ".npz", rgb=np.minimum(a, 60000).astype(np.float16)); os.remove(tmp)
    print(f"rendered {os.path.basename(path)} {W}x{H} {spp} samples in {time.time() - t:.0f} s, median {np.median(a):.4f}", flush=True)
    return a


def objects_of(o):
    return [o]
