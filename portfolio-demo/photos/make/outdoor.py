"""Open air: sky with clouds, sun, haze, buildings, trees, hills, the solar roof, masts and cameras."""
from .kit import *
from .kit import _key, _cache
from . import mats as T, site as S
import bpy


def sky(elev=35, azim=150, clouds=.45, sun_w=5.0, strength=.16, cover=.52, size=1.0, sun_c=(1, .93, .82), haze=.0, seed=0.0, soft=.20, disc=.6, cirrus=.35):
    """Clear air by Blender's own sky model, clouds drawn into it, and the sun as a lamp of its own.
    azim: 0 = the sun stands straight ahead (+Y), 90 = on the right (+X)."""
    w = bpy.data.worlds.new("sky"); bpy.context.scene.world = w; w.use_nodes = True; t = w.node_tree; n = t.nodes; n.clear(); m = T.M.__new__(T.M); m.m, m.t, m.n = w, t, n; m._tc = m._geo = m._oi = None; m.b = None
    out = m.node("OutputWorld"); st = m.node("TexSky"); kinds = [e.identifier for e in st.bl_rna.properties["sky_type"].enum_items]; st.sky_type = "MULTIPLE_SCATTERING" if "MULTIPLE_SCATTERING" in kinds else ("NISHITA" if "NISHITA" in kinds else kinds[0]); st.sun_disc = False; st.sun_elevation = rad(elev); st.sun_rotation = rad(azim)
    for a, v in (("altitude", 300), ("air_density", 1.0), ("aerosol_density", 1.2 + haze), ("dust_density", 1.2 + haze), ("ozone_density", 1.4)):
        if hasattr(st, a):
            setattr(st, a, v)
    d = m.node("TexCoord").outputs["Generated"]; x, y, z = m.xyz(d); zz = m.mx(z, .015); k = m.math("DIVIDE", 1.0, m.add(zz, .10)); p = m.comb(m.add(m.mul(m.mul(x, k), .9 * size), seed), m.mul(m.mul(y, k), .9 * size), seed * .37)
    sd = Vector((math.sin(rad(azim)), math.cos(rad(azim)), 0)) * .10; f = lambda v: m.noise(1.0, 9, .56, .25, vec=v); a = f(p); b_ = f(m.vadd(p, tuple(sd))); big = m.noise(.33, 2, .5, vec=p); den = m.rng(m.add(a, m.mul(m.sub(big, .5), .55)), cover, cover + soft, 0, 1, True); lit = m.rng(m.sub(a, b_), -.05, .07, .55, 1.0)
    ci = m.mul(m.rng(m.noise(1.3, 8, .62, 1.1, vec=m.map(p, (.35, 1.5, 1), (0, 0, 28))), .50, .85), cirrus); fade = m.rng(z, .01, .16, 0, 1, True); sc = m.mix(1.0, st.outputs[0], (1, 1, 1), "MULTIPLY"); bright = m.mix(1.0, (1.0, .985, .96), m.node("CombineColor", {0: m.mul(lit, 13), 1: m.mul(lit, 13), 2: m.mul(lit, 13.2)}).outputs[0], "MULTIPLY")
    sc = m.mix(m.mul(ci, fade), sc, (9.5, 9.6, 9.8)); sc = m.mix(m.mul(m.mul(den, fade), clouds), sc, bright); bg = m.node("Background", {"Color": sc, "Strength": strength}); t.links.new(bg.outputs[0], out.inputs[0])
    return sun(sun_w, elev, azim, sun_c, disc)


def haze(D=900, c=(.62, .72, .86), power=.75, skip=()):
    """Air between the camera and far things: every material fades into the light blue of the air with distance."""
    for mt in bpy.data.materials:
        if not mt.use_nodes or mt.name in skip:
            continue
        t = mt.node_tree; o = next((x for x in t.nodes if x.bl_idname == "ShaderNodeOutputMaterial"), None)
        if not o or not o.inputs["Surface"].is_linked:
            continue
        src = o.inputs["Surface"].links[0].from_socket; lp = t.nodes.new("ShaderNodeLightPath"); e = t.nodes.new("ShaderNodeEmission"); e.inputs[0].default_value = (*c, 1); e.inputs[1].default_value = power; ex = t.nodes.new("ShaderNodeMath"); ex.operation = "DIVIDE"; ex.inputs[1].default_value = -D; t.links.new(lp.outputs["Ray Length"], ex.inputs[0]); q = t.nodes.new("ShaderNodeMath"); q.operation = "EXPONENT"; t.links.new(ex.outputs[0], q.inputs[0]); r = t.nodes.new("ShaderNodeMath"); r.operation = "SUBTRACT"; r.inputs[0].default_value = 1; t.links.new(q.outputs[0], r.inputs[1]); u = t.nodes.new("ShaderNodeMath"); u.operation = "MULTIPLY"; t.links.new(r.outputs[0], u.inputs[0]); t.links.new(lp.outputs["Is Camera Ray"], u.inputs[1]); mx = t.nodes.new("ShaderNodeMixShader"); t.links.new(u.outputs[0], mx.inputs[0]); t.links.new(src, mx.inputs[1]); t.links.new(e.outputs[0], mx.inputs[2]); t.links.new(mx.outputs[0], o.inputs["Surface"])


# ── green ─────────────────────────────────────────────────────────────────────────────────────────────────────

def foliage(c=(.052, .105, .025), var=.35):
    k = ("fol", c)
    if k not in T.CACHE:
        m = T.M("foliage"); r = m.node("NewGeometry").outputs["Random Per Island"]; col = m.hsv(m.mix(r, T.dk(c, .72), T.dk(T.mixc(c, (.16, .17, .03), .25), 1.35)), h=m.rng(m.rnd(), 0, 1, .485, .515), v=m.rng(m.rnd(), 0, 1, 1 - var * .4, 1 + var * .4)); m.set_b(color=col, rough=.72, spec=.12); t = m.node("BsdfTranslucent", {"Color": m.mix(.5, col, (.20, .30, .03))}); T.CACHE[k] = m.surface(m.mixsh(.35, m.b.outputs[0], t.outputs[0]))
    return T.CACHE[k]


def tree(h=9.0, r=3.2, n=15000, seed=0, c=(.052, .105, .025), leaf=.30, crown=.72, clumps=26, trunk=(.16, .12, .085)):
    """Broad-leaved tree of some thousand leaves in clumps."""
    q = random.Random(seed); np_ = np.random.default_rng(seed); br = T.wood(trunk, T.dk(trunk, .6), .9)
    with Asset("tree") as A:
        zc = h * (1 - crown / 2); hub = Vector((0, 0, h * (1 - crown) * .9)); C = []
        for i in range(clumps):
            a = i * 2.39996; t = (i + .5) / clumps; zz = 1 - 2 * t; rr_ = math.sqrt(max(0, 1 - zz * zz)); d = q.uniform(.62, 1.0); C.append((Vector((math.cos(a) * rr_ * r * d, math.sin(a) * rr_ * r * d, zc + zz * h * crown / 2 * .86 * d)), q.uniform(.34, .52) * r))
        P = spl([(0, 0, 0), (.08 * r * q.uniform(-1, 1), .05 * r, h * .2), hub, (0, 0, zc + h * .12)], 6); ob(tube_me(P, [h * .022 * (1 - .75 * i / (len(P) - 1)) for i in range(len(P))], 10), br)
        for p, _ in C[::2]:
            b0 = hub.lerp(Vector((0, 0, zc)), q.random()); ob(tube_me(spl([b0, b0.lerp(p, .5) + Vector((0, 0, .06 * h)), p], 5), [h * .009, h * .008, h * .007, h * .006, h * .005, h * .005, h * .004, h * .004, h * .003, h * .003, h * .002], 6), br)
        k = np_.integers(0, len(C), n); cen = np.array([tuple(C[i][0]) for i in range(len(C))])[k]; rad_ = np.array([C[i][1] for i in range(len(C))])[k]; v = np_.normal(size=(n, 3)); v /= np.linalg.norm(v, axis=1)[:, None]; pos = cen + v * (rad_ * np_.uniform(.55, 1.05, n) ** .6)[:, None]; pos[:, 2] -= .12 * rad_ * np_.uniform(0, 1, n)
        nr = v + np_.normal(size=(n, 3)) * .6 + np.array([0, 0, .5]); nr /= np.linalg.norm(nr, axis=1)[:, None]; a = np.cross(nr, np_.normal(size=(n, 3))); a /= np.linalg.norm(a, axis=1)[:, None] + 1e-9; b = np.cross(nr, a); s = (leaf * np_.uniform(.6, 1.2, n))[:, None]
        V = np.stack([pos - a * s * .5, pos + b * s * .28 + nr * s * .06, pos + a * s * .5, pos - b * s * .28 + nr * s * .06], 1).reshape(-1, 3); me = bpy.data.meshes.new("leaves"); me.vertices.add(n * 4); me.vertices.foreach_set("co", V.astype(np.float32).ravel()); me.loops.add(n * 4); me.loops.foreach_set("vertex_index", np.arange(n * 4)); me.polygons.add(n); me.polygons.foreach_set("loop_start", np.arange(n) * 4); me.update(calc_edges=True); ob(me, foliage(c))
    return A


def palm(h=8, seed=0):
    q = random.Random(seed); br = T.wood((.22, .17, .12), (.12, .09, .06), .9); fo = foliage((.06, .12, .03))
    with Asset("palm") as A:
        P = spl([(0, 0, 0), (.1, .05, h * .4), (.22, .06, h)], 12); ob(tube_me(P, [.17 - .06 * i / (len(P) - 1) + (.012 if i % 2 else 0) for i in range(len(P))], 12), br)
        for i in range(26):
            a = i * 2.4; e = q.uniform(-.25, 1.15); L = q.uniform(2.0, 2.6); pts = [Vector((.22, .06, h)) + Vector((math.cos(a), math.sin(a), 0)) * (L * t * math.cos(e * (1 - t))) + Vector((0, 0, L * t * math.sin(e) - 1.5 * t * t)) for t in (j / 14 for j in range(15))]
            V, F = [], []
            for j in range(1, 15):
                p, dd = pts[j], (pts[j] - pts[j - 1]).normalized(); sd = dd.cross(Vector((0, 0, 1))).normalized(); w = .55 * math.sin(math.pi * (.12 + .86 * j / 14)) ** .7
                for s in (-1, 1):
                    for o_ in (0, .5):
                        b0 = pts[j - 1].lerp(p, o_); k = len(V); V += [b0 - dd * .02, b0 + dd * .03, b0 + sd * s * w + dd * .22 - Vector((0, 0, .22 * w)), b0 + sd * s * w * .55 + dd * .14 - Vector((0, 0, .05))]; F.append((k, k + 1, k + 2, k + 3))
            ob(mesh(V, F, "flat"), fo); ob(tube_me(pts, .014, 5), br)
    return A


def hills(y=900, w=3000, h=120, seed=1, c=(.10, .14, .07), n=160, rough=1.0):
    m = T.concrete(c, .95, .02, .6, 0, 0)
    return surf(lambda u, v: ((u - .5) * w, y + v * 500, max(0, (1 - (2 * v - 1) ** 2)) * h * (.35 + .65 * (.5 + .5 * mnoise.fractal(Vector((u * 5 * rough + seed, v * 2, seed)), 1.0, 2.1, 6))) * (.75 + .25 * math.sin(u * 9 + seed))), n, 12, m)


# ── buildings ─────────────────────────────────────────────────────────────────────────────────────────────────

def building(w=36, d=14, floors=4, bays=12, wall=(.52, .46, .37), band=(.60, .57, .51), glass_c=(.045, .065, .085), fh=3.5, win=(.62, .52), side=True, roof=True, seed=0, fins=False, recess=.22):
    """Block with rows of windows, front facing -Y, its middle at the origin. Windows are recessed, some blinds half down."""
    q = random.Random(seed); wl = T.paint(wall, .85, .15, .3, .2); bd = T.paint(band, .8, .1, .3, .2); gl = T.plastic(glass_c, .06, .8); fr = T.coated((.62, .63, .63), .4); bl = T.fabric((.55, .54, .50), scale=.2, sheen=0); H_ = floors * fh
    with Asset("building") as A:
        box(w - .1, d - .1, H_, gl, (0, 0, 0), b=0)

        def face(L, off, rot, n):
            with Group((0, 0, 0), rot):
                p = L / n; y = -off
                for f in range(floors + 1):
                    z = f * fh; hh = fh * (1 - win[1]); z0 = max(0, z - hh * .45); z1 = min(H_ + (.9 if f == floors else 0), z + hh * .55) if f < floors else H_ + .9
                    box(L, recess, z1 - z0, wl if f % 1 == 0 else bd, (0, y - recess / 2 + .05, z0), b=.01)
                    if 0 < f < floors:
                        box(L + .06, recess + .05, .12, bd, (0, y - recess / 2 + .02, z0), b=.01)
                for i in range(n + 1):
                    x = -L / 2 + i * p; ww = p * (1 - win[0]); xx = max(-L / 2 + ww / 4, min(L / 2 - ww / 4, x)); box(ww if 0 < i < n else ww / 2, recess - .02, H_, wl, (xx, y - recess / 2 + .05, 0), b=.01)
                    if fins and 0 < i < n:
                        box(.12, recess + .35, H_, bd, (x, y - recess / 2 - .1, 0), b=.01)
                for f in range(floors):
                    for i in range(n):
                        x = -L / 2 + (i + .5) * p; zb = f * fh + fh * (1 - win[1]) * .55; hh = fh * win[1]; box(.05, .05, hh, fr, (x, y - .01, zb), b=0); box(p * win[0], .05, .05, fr, (x, y - .01, zb + hh * .68), b=0)
                        if q.random() < .4:
                            dr = q.uniform(.25, .9) * hh; box(p * win[0] - .06, .01, dr, bl, (x, y + .02, zb + hh - dr), b=0)
        face(w, d / 2, 0, bays)
        if side:
            nb = max(2, int(bays * d / w)); face(d, w / 2, 90, nb); face(d, w / 2, -90, nb)
        if roof:
            for _ in range(5):
                x, y = q.uniform(-.4, .4) * w, q.uniform(-.3, .3) * d; box(q.uniform(1, 2.6), q.uniform(1, 2), q.uniform(1, 2.2), T.coated((.55, .56, .55), .5), (x, y, H_ + .1), b=.02)
            box(5, 4, 2.9, wl, (w * .28, 0, H_), b=.02)
    return A


# ── solar roof ────────────────────────────────────────────────────────────────────────────────────────────────

def pv_mat(cells=(6, 12), dust=.12):
    """Front of a solar panel: dark blue-black cells with cut corners, hair-thin silver lines, glass over it."""
    k = ("pv", cells, dust)
    if k in T.CACHE:
        return T.CACHE[k]
    m = T.M("pv"); x, y, z = m.xyz(m.uv()); u, v = m.mul(x, cells[0]), m.mul(y, cells[1]); fu, fv = m.math("FRACT", u), m.math("FRACT", v); au, av = m.math("ABSOLUTE", m.sub(fu, .5)), m.math("ABSOLUTE", m.sub(fv, .5)); gap = m.mx(m.math("GREATER_THAN", au, .485), m.math("GREATER_THAN", av, .485)); corner = m.math("GREATER_THAN", m.add(au, av), .90)
    white = m.mx(gap, corner); bus = m.math("GREATER_THAN", m.math("ABSOLUTE", m.sub(m.math("FRACT", m.mul(fu, 5)), .5)), .482); fing = m.math("SINE", m.mul(fv, 420)); idc = m.node("TexWhiteNoise", {"Vector": m.comb(m.math("FLOOR", u), m.math("FLOOR", v), m.mul(m.rnd(), 99))}).outputs[0]
    col = m.mix(m.rng(idc, 0, 1), (.0052, .0085, .024), (.0075, .0125, .034)); col = m.mix(m.mul(m.rng(fing, .7, 1), .10), col, (.12, .13, .15)); col = m.mix(m.mul(bus, .55), col, (.30, .31, .33)); col = m.mix(m.mul(white, .85), col, (.40, .42, .45)); p = m.pos(); du = m.rng(m.noise(1.4, 9, .7, vec=p), .35, .8); low = m.rng(y, 0, .035, 1, 0); col = m.mix(m.mn(m.mul(dust, m.add(m.mul(du, .8), m.mul(low, 1.6))), .7), col, (.40, .36, .30))
    m.set_b(color=col, rough=.35, coat=1.0, coat_rough=m.add(.035, m.mul(du, .10)), coat_normal=m.bump(m.noise(1.1, 2, vec=p), .05, .01), spec=.4); T.CACHE[k] = m.m; return m.m


def pv_panel(w=1.0, l=1.96, film=False):
    """Panel lying flat, its middle at the origin, long side along Y, face up."""
    al = T.alu(.30, (.70, .705, .71), "Y"); wh = T.plastic((.70, .71, .72), .5)
    with Asset("pv") as A:
        for x in (-w / 2 + .006, w / 2 - .006):
            box(.012, l, .035, al, (x, 0, -.035), b=.001); box(.028, l, .002, al, (x * .985, 0, -.035), b=0)
        for y in (-l / 2 + .006, l / 2 - .006):
            box(w, .012, .035, al, (0, y, -.035), b=.001)
        plane(w - .018, l - .018, pv_mat(), (0, 0, -.003), (0, 0, 0)); plane(w - .018, l - .018, wh, (0, 0, -.007), (180, 0, 0)); box(.11, .09, .022, T.plastic((.02, .02, .02)), (0, l / 2 - .16, -.030), b=.003)
    return A


def rack(n=8, rows=2, tilt=16, panels=None, w=1.0, l=1.96, front=.32, blocks=True, gap=.02, pv=None, legs_every=2, rails=True, film=False):
    """Row of panels on an aluminium frame, facing -Y (low edge in front). panels(i, r) → False leaves the place empty. Its low edge starts at y = 0."""
    al = T.alu(.34); ga = T.galv(); pv = pv or pv_panel(w, l); L = n * (w + gap); D = rows * (l + gap); c, s = math.cos(rad(tilt)), math.sin(rad(tilt)); cb = T.concrete((.42, .41, .385), .9, 1.5, .4, .1, .5, world=False)
    at = lambda t, dz=0: (t * c - dz * s, front + t * s + dz * c)
    with Asset("rack") as A:
        for i in range(0, n + 1, legs_every):
            x = -L / 2 + min(max(i * (w + gap), .25), L - .25); y0, z0 = at(.35, -.085); y1, z1 = at(D - .35, -.085)
            bar((x, y0 - .25, z0 - .25 * s / c), (x, y1 + .2, z1 + .2 * s / c), .04, .06, al, .002); bar((x, y0, .09), (x, y0, z0), .04, .04, al, .002); bar((x, y1, .09), (x, y1, z1), .04, .04, al, .002); bar((x + .03, y0 + .1, .16), (x + .03, y1, z1 * .9), .005, .035, al, .001); bar((x, y0 - .1, .075), (x, y1 + .1, .075), .04, .04, al, .002)
            for y in (y0, y1):
                box(.09, .12, .006, ga, (x, y, .092), b=.001)
                if blocks:
                    box(.32, .52, .075, cb, (x, y, 0), rot=rr(-1, 1), b=.006); box(.32, .52, .13, cb, (x + .36, y, 0), rot=rr(-2, 2), b=.006) if False else None
        if rails:
            for r in range(rows):
                for t in (.42, l - .42):
                    y, z = at(r * (l + gap) + t, -.055); bar((-L / 2 - .12, y, z), (L / 2 + .12, y, z), .04, .04, al, .002, up=(0, -s, c))
        for r in range(rows):
            for i in range(n):
                if panels and not panels(i, r):
                    continue
                x = -L / 2 + (i + .5) * (w + gap); y, z = at(r * (l + gap) + l / 2); e = pv.put((x, y, z + .0), 0, tilt=(tilt, 0))
                for t in (.42, l - .42):
                    yy, zz = at(r * (l + gap) + t, .003); o = box(.035, .05, .010, al, (x + (w + gap) / 2, yy, zz), (tilt, 0, 0), b=.002)
    return A


def ac_unit(at, rot=0, w=.95, d=.36, h=.80):
    b = T.coated((.62, .62, .59), .45); dkm = T.plastic((.03, .03, .032), .5)
    with Group(at, rot):
        box(w, d, h, b, (0, 0, .10), b=.012); lathe([(0, 0), (.30, 0), (.31, .012), (.29, .02)], dkm, (-.12, -d / 2 + .001, .10 + h / 2), (90, 0, 0))
        for k in range(9):
            ob(tube_me([(math.cos(TAU * i / 40) * (.03 + k * .031), 0, math.sin(TAU * i / 40) * (.03 + k * .031)) for i in range(40)], .0022, 5, closed=True), T.coated((.55, .55, .53)), (-.12, -d / 2 - .02, .10 + h / 2))
        for k in range(10):
            box(.20, .006, .012, dkm, (w * .36, -d / 2 - .001, .22 + k * .05), b=0)
        for x in (-w * .35, w * .35):
            box(.06, d + .1, .10, T.galv(), (x, 0, 0), b=.004)


def water_tank(at, r=.95, h=1.5, c=(.02, .02, .022)):
    p = T.plastic(c, .38); prof = [(0, 0), (r, 0)]; n = 9
    for i in range(n):
        z = h * .78 * i / n; prof += [(r, z + .01), (r * 1.018, z + .05), (r * 1.018, z + h * .078 - .03), (r, z + h * .078)]
    prof += [(r * .97, h * .82), (r * .55, h * .96), (r * .28, h), (r * .27, h * 1.05), (0, h * 1.06)]; lathe(prof, p, at, seg=56, mode="angle")


def cctv(at, rot=0, tilt=12, kind="bullet", c=(.74, .75, .75)):
    b = T.plastic(c, .3); k = T.plastic((.02, .02, .022), .12); st = T.steel(.3)
    with Group(at, rot):
        if kind == "bullet":      # looks towards -Y
            ob(lathe_me([(0, 0), (.052, 0), (.052, .012), (.03, .03), (0, .03)], 28), b, (0, .30, .10), (-90, 0, 0)); tube([(0, .29, .10), (0, .22, .10), (0, .17, .05)], .016, b, bend=.03)
            with Group((0, .14, .02), 0, (tilt, 0)):
                ob(lathe_me([(0, 0), (.042, 0), (.048, .01), (.048, .20), (.044, .21), (0, .21)], 36), b, (0, .08, 0), (90, 0, 0)); ob(lathe_me([(0, 0), (.041, 0), (.041, .002), (0, .004)], 32), k, (0, -.130, 0), (90, 0, 0)); ob(lathe_me([(0, 0), (.018, 0), (.016, .004), (0, .007)], 24), T.plastic((.01, .012, .03), .04), (0, -.133, 0), (90, 0, 0))
                surf(lambda u, v: (.056 * math.sin((u - .5) * 2.5), .10 - v * .28, .056 * math.cos((u - .5) * 2.5)), 16, 3, b).modifiers.new("t", "SOLIDIFY").thickness = .003
                for i in range(12):
                    a = TAU * i / 12; ob(cyl_me(.0035, .002, 0, 10), T.plastic((.25, .03, .03), .2), (.030 * math.cos(a), -.133, .030 * math.sin(a)), (90, 0, 0))
        else:                     # dome on a gooseneck
            tube([(0, .42, .20), (0, .20, .22), (0, 0, .20), (0, 0, .10)], .019, b, bend=.12); ob(lathe_me([(0, 0), (.05, 0), (.05, .01), (.02, .03), (0, .03)], 28), b, (0, .44, .20), (-90, 0, 0)); lathe([(0, .11), (.03, .108), (.075, .085), (.088, .06), (.088, .0), (.080, -.012), (.070, -.014)], b, seg=44); lathe([(.071, -.014), (.069, -.04), (.055, -.066), (.03, -.080), (0, -.085)], T.plastic((.010, .011, .014), .035), seg=44, mode="smooth")
