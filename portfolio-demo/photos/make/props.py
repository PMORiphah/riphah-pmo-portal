"""Other furniture and equipment: washroom, desks and chairs, network racks, plants, solar panels, lamps."""
from .kit import *
from .kit import _key
from . import mats as T, site as S
from PIL import Image, ImageDraw, ImageFont, ImageFilter


# ── washroom ──────────────────────────────────────────────────────────────────────────────────────────────────

def basin(at, rot=0, w=.56, d=.44, tap=True, film=False, trap=True, pedestal=False):
    """Wall-hung ceramic basin with its mixer; its back on y = 0, facing -Y, rim at `at`.z."""
    ce = T.plastic((.80, .81, .80), .07, .6, 0.0); ch = T.chrome(.05)
    with Group(at, rot):
        def f(u, v):
            """profile rings from the outside bottom over the rim into the bowl"""
            a = TAU * u; c_, s_ = math.cos(a), math.sin(a); e = .52; sx = math.copysign(abs(c_) ** e, c_); sy = math.copysign(abs(s_) ** e, s_)
            pr = [(.26, -.165), (.44, -.155), (.66, -.12), (.86, -.065), (.97, -.022), (1.0, -.008), (.995, .0), (.975, .004), (.94, .002)]; bo = [(.90, -.004), (.86, -.022), (.80, -.060), (.66, -.100), (.42, -.122), (.14, -.128), (.0, -.129)]
            k = v * (len(pr) + len(bo) - 1); i = min(int(k), len(pr) + len(bo) - 2); t = k - i; al = pr + bo; r0, z0 = al[i]; r1, z1 = al[i + 1]; r = r0 + (r1 - r0) * t; z = z0 + (z1 - z0) * t
            inner = v * (len(al) - 1) >= len(pr) - .5; x, y = sx * r * w / 2, sy * r * d / 2
            if inner:
                q = min(1, (v * (len(al) - 1) - (len(pr) - 1))); x *= 1 - .02 * q; y = y * (1 - .13 * q) - .042 * q
            return (x, y - d / 2, z)
        o = surf(f, 64, 60, ce, wrap_u=True); subdiv(o, 1)
        lathe([(0, 0), (.022, .001), (.024, .004), (.016, .006), (0, .005)], ch, (0, -d / 2 - .042, -.127), seg=26)
        ob(lathe_me([(.010, 0), (.0085, .002), (.0085, .003)], 20), ch, (0, -d + .055, -.03), (62, 0, 0))
        if tap:
            y = -.060; lathe([(0, 0), (.026, 0), (.026, .006), (.021, .010), (.0195, .085), (.0215, .10), (.0215, .118), (.016, .124), (0, .125)], ch, (0, y, .0), seg=32); ob(tube_me(fillet([(0, y, .062), (0, y - .06, .075), (0, y - .135, .066), (0, y - .137, .045)], .03), .0118, 16), ch); bar((0, y + .004, .128), (0, y - .075, .150), .017, .008, ch, .003); ob(cyl_me(.0085, .008, .001, 18), T.steel(.35), (0, y - .137, .038))
            if film:
                surf(lambda u, v: ((.030 + .012 * mnoise.noise(Vector((math.cos(TAU * u) * 2, math.sin(TAU * u) * 2, v * 5)))) * math.cos(TAU * u) * (1.15 - .3 * v), y - .055 * min(1, v * 1.5) + (.034 + .05 * min(1, v * 1.6)) * math.sin(TAU * u), .012 + v * .165), 28, 22, T.sheeting(.30, .18), wrap_u=True)
        if trap:
            z = -.165; yy = -d / 2 - .042; cyl(.017, .07, ch, (0, yy, z - .07)); lathe([(0, 0), (.034, .003), (.036, .015), (.036, .10), (.030, .112), (.018, .115)], ch, (0, yy, z - .19), seg=32); ob(tube_me(fillet([(.0, yy, z - .10), (.0, yy + .06, z - .10), (.0, -.0, z - .10)], .02), .0155, 14), ch); lathe([(.016, 0), (.034, 0), (.032, .006), (.016, .010)], ch, (0, -.001, z - .10), (90, 0, 0), seg=30)
            for s in (-1, 1):
                x = s * .13; lathe([(0, 0), (.026, 0), (.024, .008), (0, .010)], ch, (x, -.001, z - .16), (90, 0, 0), seg=26); ob(cyl_me(.009, .05, .001), ch, (x, 0, z - .16), (90, 0, 0)); ob(cyl_me(.0125, .022, .002), ch, (x, -.044, z - .168)); ob(tube_me(spl([(x, -.045, z - .15), (x * .95, -.05, z - .05), (x * .35, -.055, z + .05), (x * .15, -.06, z + .13)], 8), .0055, 8), T.steel(.45, brush=3))


def tiles_wall(x0, x1, z0, z1, w=.30, h=.60, y=0.0, mat=None, gap=.0025, missing=None, t=.009, jitter=.0006, axis="y", off=0.0, face=-1):
    """Wall tiles set one by one on the wall at y (or at x = y when axis is "x"). missing(i, j) → True leaves one out. Returns (columns, rows)."""
    mat = mat or T.tile_face(); me = box_me(w - gap, t, h - gap, .0012, 1) if axis == "y" else box_me(t, w - gap, h - gap, .0012, 1); nx, nz = int(math.ceil((x1 - x0) / w - 1e-6)), int(math.ceil((z1 - z0) / h - 1e-6))
    for j in range(nz):
        for i in range(nx):
            if missing and missing(i, j):
                continue
            a = x0 + (i + .5) * w + (off if j % 2 else 0); z = z0 + (j + .5) * h; l = w
            m2 = me
            if a + w / 2 > x1 + 1e-4 or z + h / 2 > z1 + 1e-4:
                l = min(w, x1 - (a - w / 2)); hh = min(h, z1 - (z - h / 2))
                if l < .02 or hh < .02:
                    continue
                m2 = box_me(l - gap, t, hh - gap, .0012, 1) if axis == "y" else box_me(t, l - gap, hh - gap, .0012, 1); a = a - w / 2 + l / 2; z = z - h / 2 + hh / 2
            d = face * (t / 2 + rr(0, jitter)); q = (rr(-.12, .12), 0, rr(-.10, .10)) if axis == "y" else (0, rr(-.12, .12), rr(-.10, .10)); ob(m2, mat, (a, y + d, z) if axis == "y" else (y + d, a, z), q)
    return nx, nz


def adhesive_mat(c=(.46, .45, .42)):
    """Tile adhesive combed with the notched trowel."""
    if "adh" in T.CACHE:
        return T.CACHE["adh"]
    m = T.M("adh"); p = m.pos(); x, y, z = m.xyz(p); ar = m.noise(1.1, 2, vec=p); w = m.math("SINE", m.mul(m.add(m.add(z, m.mul(m.add(x, y), .18)), m.mul(ar, .22)), 620)); n = m.noise(30, 7, .7, vec=p); m.set_b(color=m.mix(m.rng(n, .3, .7), T.dk(c, .82), c), rough=.92, normal=m.bump(m.add(m.mul(w, 1.0), m.mul(n, .8)), .8, .004)); T.CACHE["adh"] = m.m; return m.m


def tile_box(at, rot=0, w=.62, d=.32, h=.10, seed=0, open_=False):
    S.carton(w, d, h, at, rot, seed=seed, mat=T.card((.50, .40, .29)), marks=True, tape=False)
    with Group(at, rot):
        for x in (-w * .28, w * .28):
            box(.012, d + .004, h + .003, T.plastic((.72, .72, .68), .35), (x, 0, 0), b=0)


def trowel(at, rot=0, tilt=(0, 0)):
    st = T.steel(.35)
    with Group(at, rot, tilt):
        box(.28, .11, .0015, st, (0, 0, .0), b=.0003); bar((-.07, 0, .035), (.07, 0, .035), .03, .024, T.wood(), .01); bar((-.05, 0, .0), (-.05, 0, .035), .01, .012, T.alu()); bar((.05, 0, .0), (.05, 0, .035), .01, .012, T.alu())


def cubicle(at, rot=0, w=.9, h=2.0, d=1.4, c=(.17, .30, .36), film=True, open_=0):
    """Toilet cubicle of compact laminate on steel feet: door and one side; front facing -Y, hinge side at x = 0."""
    p = T.plastic(c, .32); st = T.steel(.28)
    with Group(at, rot):
        box(.10, .013, h - .15, p, (.05, 0, .15), b=.001); box(.10, .013, h - .15, p, (w - .05, 0, .15), b=.001)
        with Group((.105, 0, 0), -open_):
            dw = w - .215; box(dw, .013, h - .20, p, (dw / 2, 0, .18), b=.001)
            if film:
                box(dw - .02, .002, h - .22, T.film_flat(blue=True, veil=.55), (dw / 2, -.0085, .19), b=0)
            slab(.05, .05, .02, .024, st, (dw - .06, -.01, 1.02), (90, 0, 0), b=.004); lathe([(0, 0), (.011, 0), (.012, .02), (0, .022)], st, (dw - .06, -.018, 1.02), (90, 0, 0), seg=20)
        box(w + .02, .035, .035, st, (w / 2, 0, h - .01), b=.004); box(.013, d, h - .15, p, (w, d / 2, .15), b=.001)
        for x in (.05, w - .05):
            cyl(.012, .15, st, (x, 0, 0)); cyl(.028, .008, st, (x, 0, 0))
        for z in (.35, 1.75):
            cyl(.009, .07, st, (.105, -.010, z))


# ── desks, chairs, seats ──────────────────────────────────────────────────────────────────────────────────────

def exam_desk(top=(.56, .42, .28), legs=(.10, .105, .11), w=.70, d=.50, h=.74, shelf=True, film=False):
    """Single examination desk; the candidate sits at -Y … facing +Y."""
    st = T.coated(legs, .38); tp = T.wood(top, T.dk(top, .74), .30, .6, "X"); ed = T.plastic((.05, .05, .055), .5)
    with Asset("desk") as A:
        for x in (-w / 2 + .04, w / 2 - .04):
            tube([(x, -d / 2 + .05, .012), (x, -d / 2 + .05, h - .04), (x, d / 2 - .05, h - .04), (x, d / 2 - .05, .012)], .0125, st, bend=.03)
            for y in (-d / 2 + .05, d / 2 - .05):
                cyl(.016, .022, ed, (x, y, 0), seg=16)
        for z, y in ((.14, d / 2 - .05), (h - .04, -d / 2 + .05), (h - .04, d / 2 - .05)):
            rod((-w / 2 + .04, y, z), (w / 2 - .04, y, z), .010, st)
        slab(w, d, .020, .025, tp, (0, 0, h - .020), b=.003); slab(w + .003, d + .003, .012, .026, ed, (0, 0, h - .018), b=.002)
        if shelf:
            for k in range(6):
                rod((-w / 2 + .05, -d / 2 + .10 + k * .055, h - .17), (w / 2 - .05, -d / 2 + .10 + k * .055, h - .17), .003, st, 8)
            for y in (-d / 2 + .10, d / 2 - .125):
                rod((-w / 2 + .05, y, h - .17), (-w / 2 + .05, y, h - .05), .004, st, 8); rod((w / 2 - .05, y, h - .17), (w / 2 - .05, y, h - .05), .004, st, 8)
        if film:
            slab(w + .02, d + .02, .03, .03, T.film(.7, 1.0, .12), (0, 0, h - .024), b=.004)
    return A


def poly_chair(c=(.05, .13, .30), legs=(.10, .105, .11), film=False):
    """Stacking chair with a shell of polypropylene, facing +Y (its back at -Y)."""
    p = T.plastic(c, .38, tex=.12); st = T.coated(legs, .35) if legs else T.chrome(.1)
    with Asset("chair") as A:
        prof = [(.235, .452, .0), (.21, .455, .0), (.12, .438, .006), (0, .432, .008), (-.12, .440, .006), (-.175, .462, .004), (-.205, .515, .0), (-.225, .60, .0), (-.245, .72, .0), (-.262, .815, .0), (-.268, .835, .0)]; P = spl([(0, y, z) for y, z, _ in prof], 5); n = len(P)

        def f(u, v):
            k = v * (n - 1); i = min(int(k), n - 2); q = P[i].lerp(P[i + 1], k - i); s = (u - .5) * 2; w_ = .215 + .012 * math.sin(math.pi * min(1, v * 1.8)) - .035 * max(0, v - .6) / .4; back = max(0, min(1, (v - .52) / .2)); r = abs(s) ** 2.6
            e = 1 - (max(0, abs(2 * v - 1) - .86) / .14) ** 2 * .10
            return (s * w_ * e, q.y + r * .035 * back, q.z + r * .022 * (1 - back))
        o = surf(f, 26, 48, p); so = o.modifiers.new("t", "SOLIDIFY"); so.thickness = .0055; so.offset = 0
        for s in (-1, 1):
            x = s * .17; tube([(s * .215, .20, .008), (s * .185, .17, .425), (s * .175, -.14, .425), (s * .215, -.235, .008)], .0095, st, bend=.045)
            for y in (.20, -.235):
                cyl(.013, .018, T.rubber(), (s * .215, y, 0), seg=14)
        for y in (.12, -.10):
            rod((-.18, y, .424), (.18, y, .424), .008, st)
        if film:
            surf(lambda u, v: tuple(Vector(f(u, v)) + Vector((0, .010 + .008 * mnoise.noise(Vector((u * 4, v * 7, 2))), .012 + .010 * mnoise.noise(Vector((u * 5, v * 8, 1)))))), 26, 48, T.film(.8, 1.1, .14))
    return A


def task_chair(at, rot=0, c=(.03, .035, .045), arms=True):
    """Office swivel chair, facing -Y."""
    fb, bk, st = T.fabric(c, scale=.7), T.plastic((.03, .03, .032), .45), T.chrome(.1)
    with Group(at, rot):
        for k in range(5):
            a = TAU * k / 5 + .3; bar((0, 0, .095), (.29 * math.cos(a), .29 * math.sin(a), .07), .038, .026, bk, .008); S.castor((.29 * math.cos(a), .29 * math.sin(a), 0), .026, h=.06, rot=rr(0, 360), w=.034, lock=False, body=bk)
        cyl(.027, .22, bk, (0, 0, .09)); cyl(.018, .15, st, (0, 0, .28)); slab(.22, .28, .05, .04, bk, (0, 0, .40), b=.015); slab(.49, .48, .075, .12, fb, (0, 0, .445), b=.035, seg=5)
        surf(lambda u, v: ((u - .5) * (.45 - .06 * v ** 2), .215 + .05 * v - .055 * (2 * u - 1) ** 2 * (1 - .4 * v) + .03 * math.sin(math.pi * v), .60 + v * .48), 20, 20, fb).modifiers.new("t", "SOLIDIFY").thickness = .045
        bar((0, .20, .42), (0, .262, .80), .07, .02, bk, .008)
        if arms:
            for s in (-1, 1):
                tube([(s * .20, .05, .43), (s * .285, .05, .44), (s * .285, .05, .66)], .013, bk, bend=.03); slab(.075, .25, .025, .03, bk, (s * .285, 0, .655), b=.01)


# ── plants ────────────────────────────────────────────────────────────────────────────────────────────────────

def leaf_mat(c=(.055, .16, .035)):
    k = ("leaf", c)
    if k not in T.CACHE:
        m = T.M("leaf"); x, y, z = m.xyz(m.uv()); rib = m.rng(m.math("ABSOLUTE", m.sub(x, .5)), 0, .03, 1, 0); ve = m.rng(m.math("PINGPONG", m.add(m.mul(y, 9), m.math("ABSOLUTE", m.mul(m.sub(x, .5), 7))), .5), 0, .08, .6, 0); col = m.hsv(m.mix(m.mx(rib, ve), c, T.dk(c, 1.9)), h=m.rng(m.rnd(), 0, 1, .48, .52), v=m.rng(m.rnd(), 0, 1, .7, 1.25)); m.set_b(color=col, rough=.34, normal=m.bump(m.sub(0.0, ve), .2, .001)); t = m.node("BsdfTranslucent", {"Color": m.mix(0.5, col, (.22, .42, .05))}); T.CACHE[k] = m.surface(m.mixsh(.28, m.b.outputs[0], t.outputs[0]))
    return T.CACHE[k]


def leaf_me(l, w, droop=.35, curl=.18, kind="oval", n=10):
    k = _key("leaf", float(l), float(w), float(droop), float(curl), kind)
    from .kit import _cache
    if k in _cache:
        return _cache[k]
    V, F, UV = [], [], []
    for j in range(n + 1):
        t = j / n; ww = w * (math.sin(math.pi * min(1, t * .96 + .02)) ** (.75 if kind == "oval" else .45)) * (1 - .25 * t if kind == "oval" else 1 - .55 * t); a = droop * t * 1.5; y = l * (math.sin(a) / (droop * 1.5) if droop else t); z = -l * ((1 - math.cos(a)) / (droop * 1.5) if droop else 0)
        for i in range(5):
            s = (i / 4 - .5) * 2; V.append((s * ww / 2, y, z + abs(s) ** 1.5 * ww * curl)); UV.append((i / 4, t))
    q = []
    for j in range(n):
        for i in range(4):
            f = (j * 5 + i, j * 5 + i + 1, (j + 1) * 5 + i + 1, (j + 1) * 5 + i); F.append(f); q += [c for v in f for c in UV[v]]
    me = mesh(V, F, "smooth", "leaf"); me.uv_layers.new(name="uv").data.foreach_set("uv", q); _cache[k] = me; return me


def plant(at, h=1.5, kind="ficus", pot=(.70, .69, .66), seed=0, scale=1.0, pot_h=.42, pot_r=.19):
    """Potted plant: ficus (small tree), strelitzia (big leaves), snake (upright), fern."""
    q = random.Random(seed); po = T.plastic(pot, .45, tex=.2) if pot else None; soil = T.concrete((.045, .032, .022), .95, 6, 0, 0, 0)
    with Group(at, 0, scale=scale):
        if pot:
            lathe([(0, 0), (pot_r * .74, 0), (pot_r * .78, .01), (pot_r, pot_h - .006), (pot_r * .99, pot_h), (pot_r * .93, pot_h), (pot_r * .92, pot_h - .05), (0, pot_h - .05)], po, seg=56); lathe([(0, .012), (pot_r * .5, .006), (pot_r * .92, 0)], soil, (0, 0, pot_h - .055), seg=30)
        z0 = pot_h - .05
        if kind == "ficus":
            br = T.wood((.20, .15, .10), (.12, .085, .055), .8); top = []
            for b in range(3):
                a = q.uniform(0, TAU); P = spl([(.02 * math.cos(a), .02 * math.sin(a), z0), (.05 * math.cos(a), .05 * math.sin(a), z0 + (h - z0) * .4), (.03 * math.cos(a + 1), .03 * math.sin(a + 1), z0 + (h - z0) * .75), (.10 * math.cos(a + .5), .10 * math.sin(a + .5), h * .97)], 8); ob(tube_me(P, [.013 - .009 * i / (len(P) - 1) for i in range(len(P))], 8), br); top += P[int(len(P) * .42):]
            for i in range(int(230)):
                p = q.choice(top); a, e = q.uniform(0, TAU), q.uniform(-.3, .9); r = q.uniform(.04, .30) * (1 - .35 * (p.z - z0) / (h - z0)); c = p + Vector((math.cos(a) * r, math.sin(a) * r, r * .6 * e)); o = ob(leaf_me(.115 * q.uniform(.8, 1.25), .058, .5), leaf_mat((.045, .13, .028)), c); o.rotation_euler = (rad(q.uniform(-45, 25)), rad(q.uniform(-25, 25)), a - math.pi / 2)
        elif kind == "strelitzia":
            for i in range(11):
                a = TAU * i / 11 * 2.4 + q.uniform(-.3, .3); hh = q.uniform(.55, 1.0) * (h - z0); r = q.uniform(.10, .38); P = spl([(.03 * math.cos(a), .03 * math.sin(a), z0), (.06 * math.cos(a), .06 * math.sin(a), z0 + hh * .5), (r * .6 * math.cos(a), r * .6 * math.sin(a), z0 + hh * .85)], 8); ob(tube_me(P, [.010 - .005 * k / (len(P) - 1) for k in range(len(P))], 8), leaf_mat((.07, .17, .04))); o = ob(leaf_me(.48 * q.uniform(.8, 1.1), .20, .55, .10), leaf_mat((.045, .14, .035)), P[-1]); o.rotation_euler = (rad(q.uniform(35, 62)), rad(q.uniform(-20, 20)), a - math.pi / 2)
        elif kind == "snake":
            m = leaf_mat((.05, .12, .05))
            for i in range(22):
                a = q.uniform(0, TAU); r = q.uniform(.01, pot_r * .62); o = ob(leaf_me((h - z0) * q.uniform(.55, 1), .060, .10, .22, "long"), m, (r * math.cos(a), r * math.sin(a), z0)); o.rotation_euler = (rad(q.uniform(78, 88)), 0, a - math.pi / 2 + q.uniform(-.8, .8))
        else:
            m = leaf_mat((.07, .20, .045))
            for i in range(60):
                a = q.uniform(0, TAU); o = ob(leaf_me((h - z0) * q.uniform(.7, 1.15), .055, .95, .05, "long"), m, (.02 * math.cos(a), .02 * math.sin(a), z0)); o.rotation_euler = (rad(q.uniform(35, 80)), 0, a - math.pi / 2)




# ── library ───────────────────────────────────────────────────────────────────────────────────────────────────

BOOKS = [(.30, .05, .04), (.05, .10, .22), (.06, .16, .10), (.42, .30, .10), (.50, .46, .38), (.12, .11, .11), (.32, .15, .06), (.10, .22, .28), (.55, .52, .47), (.22, .06, .12), (.36, .38, .36), (.44, .16, .05)]


def books(x0, x1, y, z, h=.30, q=None, fill=.86, depth=.20):
    """A shelf of books, spines towards -Y."""
    q = q or R; x = x0
    while x < x1 - .02:
        if q.random() > fill:
            x += q.uniform(.04, .16); continue
        run = q.randint(2, 9); c = q.choice(BOOKS); hh = q.uniform(.62, .94) * h
        for _ in range(run):
            t = q.uniform(.012, .046); 
            if q.random() < .5:
                c = q.choice(BOOKS); hh = q.uniform(.60, .94) * h
            if x + t > x1:
                return
            m = T.plastic(tuple(round(v * 1.0, 3) for v in c), .5); d = depth * q.uniform(.75, 1.0); lean = q.uniform(5, 13) if _ == run - 1 and q.random() < .4 else 0
            box(t - .001, d, hh, m, (x + t / 2 + (hh * .5 * math.sin(rad(lean))), y + d / 2 + q.uniform(0, .02), z), (0, lean, 0), b=.0012, seg=1)
            if q.random() < .6:
                box(t - .0004, .001, hh * .10, T.plastic(q.choice([(.62, .58, .48), (.55, .40, .12), (.65, .65, .63)]), .5), (x + t / 2 + (hh * .5 * math.sin(rad(lean))), y - .0004 + 0, z + hh * q.uniform(.55, .8)), (0, lean, 0), b=0)
            x += t + (hh * math.sin(rad(lean)) if lean else 0)


def bookshelf(w=.95, h=2.1, d=.30, n=6, seed=0, fill=.88, wood=(.50, .36, .23), side=None, back=True):
    q = random.Random(seed); wd = T.wood(wood, T.dk(wood, .72), .4, .7, "Z", vary=.04); wx = T.wood(wood, T.dk(wood, .72), .4, .7, "X", vary=.04); sd = side or wd
    with Asset("shelf") as A:
        for x in (-w / 2 + .0125, w / 2 - .0125):
            box(.025, d, h, sd, (x, d / 2, 0), b=.002)
        if back:
            box(w - .05, .008, h - .05, wd, (0, d - .006, .04), b=0)
        box(w, d, .025, wx, (0, d / 2, h - .025), b=.002); box(w - .05, d - .03, .07, sd, (0, d / 2 + .01, 0), b=.001); p = (h - .12) / n
        for i in range(n):
            z = .07 + i * p; box(w - .05, d - .01, .022, wx, (0, d / 2, z), b=.0015); books(-w / 2 + .03, w / 2 - .03, .025, z + .022, p - .045, q, fill)
    return A


def ui_image(k=0, w=960, h=560):
    """Screen content without words: search page, plan, reading list."""
    im = Image.new("RGB", (w, h), (244, 247, 249)); d = ImageDraw.Draw(im); q = random.Random(k); ac = [(20, 110, 112), (34, 82, 150), (150, 92, 30)][k % 3]; d.rectangle([0, 0, w, 54], fill=ac); d.ellipse([20, 13, 48, 41], fill=(255, 255, 255)); d.rectangle([64, 22, 210, 32], fill=(230, 240, 242)); d.rounded_rectangle([w * .42, 14, w * .82, 40], 12, fill=(255, 255, 255))
    if k % 3 == 1:
        d.rectangle([24, 78, w * .66, h - 24], fill=(226, 234, 240))
        for i in range(7):
            for j in range(4):
                c = (70, 160, 110) if q.random() < .6 else (214, 96, 78); d.rounded_rectangle([48 + i * 82, 104 + j * 104, 48 + i * 82 + 58, 104 + j * 104 + 68], 8, fill=c)
        for i in range(8):
            d.rectangle([w * .70, 92 + i * 52, w * (.76 + q.uniform(.05, .19)), 104 + i * 52], fill=(120, 134, 148)); d.rectangle([w * .70, 110 + i * 52, w * (.74 + q.uniform(.03, .15)), 116 + i * 52], fill=(188, 198, 206))
    else:
        for i in range(4):
            for j in range(2):
                x, y = 30 + i * (w - 60) / 4, 84 + j * 232; c = tuple(int(255 * (12.92 * v if v < .0031 else 1.055 * v ** (1 / 2.4) - .055)) for v in q.choice(BOOKS)); d.rectangle([x, y, x + 128, y + 158], fill=c); d.rectangle([x + 16, y + 30, x + 100, y + 42], fill=(245, 240, 226)); d.rectangle([x, y + 170, x + q.uniform(90, 170), y + 180], fill=(84, 98, 112)); d.rectangle([x, y + 188, x + q.uniform(60, 130), y + 194], fill=(176, 186, 194))
    return im


def pod(c=(.07, .15, .125), w=1.36, d=.86, h=1.48, k=0, on=True, wood=(.56, .42, .28), accent=(.42, .26, .055), film=False):
    """Study pod: three felt walls with round edges, timber top, screen, lamp strip, sockets. Open towards -Y, its back at y = d."""
    fo, fi = T.felt(c), T.felt(T.mixc(c, (.42, .44, .40), .35)); tp = T.wood(wood, T.dk(wood, .72), .32, .7, "X", vary=.05); al = T.coated((.06, .065, .07), .4); t = .056
    with Asset("pod") as A:
        def panel(l, at, rot, m, hh=h):
            prism(rrect(l, hh, .09, 8), t, m, (at[0], at[1], at[2] + hh / 2), (90, 0, rot), b=.016, seg=3)
        panel(w, (0, d, .06), 0, fo)
        for s in (-1, 1):
            panel(d - .02, (s * (w / 2 - (0 if s > 0 else -t) + (0 if s > 0 else 0)) - (t if s > 0 else t) + (t if s > 0 else 0), d / 2 - .01, .06), 90, fo)
        plane(w - .20, h - .92, fi, (0, d - t - .002, .06 + .80 + (h - .92) / 2), (90, 0, 0)) if False else None
        for x in (-w / 2 + .04, w / 2 - .04):
            for y in (.10, d - .06):
                cyl(.018, .06, al, (x, y, 0), seg=18)
        slab(w - .13, .62, .026, .02, tp, (0, d - .06 - .31, .735), b=.003); slab(w - .13, .06, .05, .01, al, (0, d - .10, .68), b=.004)
        zs = 1.13; bar((0, d - .08, .80), (0, d - .08, zs), .045, .02, al, .004); slab(.62, .375, .022, .014, T.plastic((.022, .024, .026), .3), (0, d - .15, zs), (90, 0, 0), b=.006); plane(.60, .345, H_screen(("ui", k), lambda: ui_image(k), 1.35) if on else T.dark_screen(), (0, d - .1725, zs + .006), (90, 0, 0))
        slab(w - .30, .10, .030, .02, al, (0, d - .11, 1.375), b=.006); box(w - .36, .045, .004, T.emit((1, .87, .68), 9), (0, d - .11, 1.370), b=0); area(w - .4, .05, 5.5, (0, d - .12, 1.36), (0, d - .22, .7), (1, .86, .66), 150)
        slab(.22, .055, .04, .012, al, (w / 2 - .30, d - .12, .762), b=.006)
        for i in range(2):
            box(.05, .003, .026, T.plastic((.55, .56, .55), .3), (w / 2 - .345 + i * .08, d - .149, .769), b=.002)
        prism(rrect(.16, .16, .03, 5), .004, T.felt(accent), (-w / 2 + .20, d - t - .001, 1.12), (90, 0, 0), b=.001)
        keyboard((-.02, d - .46, .762), 0); mouse((.27, d - .45, .762))
        if film:
            box(w - .14, .62, .003, T.film(.6, .6, .12), (0, d - .37, .762), b=0)
    return A


def H_screen(key, fn, power):
    if key not in T.CACHE:
        T.CACHE[key] = T.screen(fn(), power)
    return T.CACHE[key]


def keyboard(at, rot=0, w=.42, c=(.035, .036, .038)):
    b, k = T.plastic(c, .45), T.plastic(tuple(v * 1.6 for v in c), .5)
    with Group(at, rot):
        slab(w, .135, .012, .01, b, (0, 0, 0), b=.004); me = box_me(.0165, .0165, .006, .0015, 1)
        for i in range(21):
            for j in range(5):
                ob(me, k, (-w / 2 + .021 + i * .0189, .046 - j * .0232, .0145))


def mouse(at, rot=6, c=(.035, .036, .038)):
    lathe([(0, 0), (.028, .001), (.031, .008), (.029, .020), (.020, .031), (0, .035)], T.plastic(c, .35), at, seg=28, mode="smooth").scale = (1, 1.75, 1)


def felt_lamp(at, ceil, r=.36, c=(.07, .15, .125), on=True, watt=26):
    """Pendant lamp with a felt dome."""
    x, y, z = at; f = T.felt(c); lathe([(r, 0), (r * .985, .06), (r * .88, .17), (r * .66, .265), (r * .34, .32), (.05, .335), (.05, .325), (r * .33, .308), (r * .645, .252), (r * .86, .162), (r * .965, .058), (r * .98, 0), (r, 0)], f, at, seg=72, mode="smooth"); cyl(r * .55, .02, T.emit((1, .88, .70), 7) if on else T.plastic((.7, .7, .68)), (x, y, z + .12)); tube([(x, y, z + .33), (x, y, ceil)], .003, T.rubber()); lathe([(0, 0), (.05, 0), (.05, -.03), (0, -.03)], T.coated((.05, .05, .05)), (x, y, ceil))
    if on:
        area(r, r, watt, (x, y, z + .10), (x, y, 0), (1, .86, .66), 140)


# ── partitions and ceiling services ───────────────────────────────────────────────────────────────────────────

def stud_wall(axis, at, a0, a1, h, board=None, pitch=.6, w=.075, holes=True, doors=()):
    """Metal stud partition: tracks and C-studs; board = [(from, to, side)] already closed with plasterboard. doors = [(from, to)]"""
    g = T.galv((.50, .52, .53), .40); t = .0012; L = a1 - a0

    def piece(l, d, hh, p, zz):
        box(l, d, hh, g, (p, at, zz), b=0) if axis == "y" else box(d, l, hh, g, (at, p, zz), b=0)
    segs = [(a0, a1)]
    for p, q in doors:
        segs = [s for a, b in segs for s in (((a, p), (q, b)) if a < p and q < b else ((a, b),))]
    for a, b in segs:
        piece(b - a, w, t, (a + b) / 2, 0)
        for s in (-1, 1):
            (box(b - a, t, .04, g, ((a + b) / 2, at + s * w / 2, 0), b=0) if axis == "y" else box(t, b - a, .04, g, (at + s * w / 2, (a + b) / 2, 0), b=0))
    piece(L, w, t, (a0 + a1) / 2, h)
    for s in (-1, 1):
        (box(L, t, .04, g, ((a0 + a1) / 2, at + s * w / 2, h - .04), b=0) if axis == "y" else box(t, L, .04, g, (at + s * w / 2, (a0 + a1) / 2, h - .04), b=0))
    n = int(round(L / pitch)); xs = [a0 + .02 + i * (L - .04) / n for i in range(n + 1)] + [v for p, q in doors for v in (p - .02, q + .02)]
    for x in xs:
        if any(p + .03 < x < q - .03 for p, q in doors):
            z0 = 2.1
        else:
            z0 = 0
        with Group((x, at, z0) if axis == "y" else (at, x, z0), 0 if axis == "y" else 90):
            hh = h - z0; web = [(-w / 2, 0, hh)]
            if holes and hh > 1:   # service holes in the web
                zz = [0] + [v for k in range(int(hh / .6)) for v in (.42 + k * .6, .52 + k * .6)] + [hh]
                for i in range(0, len(zz) - 1, 2):
                    box(t, w - .004, zz[i + 1] - zz[i], g, (-.024, 0, zz[i]), b=0)
                for i in range(1, len(zz) - 2, 2):
                    for s in (-1, 1):
                        box(t, w * .28, zz[i + 1] - zz[i], g, (-.024, s * w * .36, zz[i]), b=0)
            else:
                box(t, w - .004, hh, g, (-.024, 0, 0), b=0)
            for s in (-1, 1):
                box(.048, t, hh, g, (0, s * (w / 2 - .0015), 0), b=0); box(t, .008, hh, g, (.024, s * (w / 2 - .005), 0), b=0)
    for p, q in doors:
        piece(q - p, w, t, (p + q) / 2, 2.1)
    for item in (board or []):
        p, q, s = item[:3]; hh = item[3] if len(item) > 3 else h; gy = T.gypsum() if s > 0 or True else None; n = max(1, round((q - p) / 1.2)); bw = (q - p) / n
        for i in range(n):
            c = p + (i + .5) * bw; o = at + s * (w / 2 + .007)
            (box(bw - .003, .0125, hh - .012, gy, (c, o, .010), b=.001) if axis == "y" else box(.0125, bw - .003, hh - .012, gy, (o, c, .010), b=.001))
            for k in range(9):    # screw heads
                for e in (-bw / 2 + .02, 0, bw / 2 - .02):
                    z = .12 + k * (hh - .24) / 8; ob(cyl_me(.0042, .0012, 0, 10), T.black_steel(), (c + e, o + s * .0064, z) if axis == "y" else (o + s * .0064, c + e, z), (90, 0, 0) if axis == "y" else (0, 90, 0))


def board_stack(at, rot=0, n=14, w=1.2, l=2.4, c=None):
    m = T.gypsum(); e = T.gypsum((.70, .69, .66))
    with Group(at, rot):
        for y in (-l * .36, 0, l * .36):
            box(w, .09, .07, T.ply(), (0, y, 0), b=.004)
        for i in range(n):
            box(w, l, .0122, m, (rr(-.004, .004), rr(-.006, .006), .07 + i * .0127), rot=rr(-.12, .12), b=.0012)


def cable_tray(p, q, w=.30, h=.06, z=None, mat=None, rods=None, rungs=.0, ladder_=False):
    """Perforated cable tray from p to q (same height), hung on threaded rods up to `rods`."""
    g = mat or T.galv(); a, b = Vector(p), Vector(q); d = (b - a); L = d.length; d.normalize(); ang = math.degrees(math.atan2(d.y, d.x))
    with Group(tuple(a), ang):
        for s in (-1, 1):
            box(L, .0015, h, g, (L / 2, s * w / 2, 0), b=0); box(L, .012, .0015, g, (L / 2, s * (w / 2 - .006), h), b=0)
        if ladder_:
            for i in range(int(L / .3)):
                box(.03, w, .012, g, (.15 + i * .3, 0, .002), b=.002)
        else:
            m = T.CACHE.get("perf")
            if m is None:
                mm = T.M("perf"); x, y, zz = mm.xyz(mm.obj()); u = mm.math("PINGPONG", x, .025); v = mm.math("PINGPONG", mm.add(y, .5), .0165); hole = mm.mul(mm.math("LESS_THAN", u, .0145), mm.math("LESS_THAN", v, .0036)); mm.set_b(color=(.52, .54, .55), metal=.9, rough=.42, alpha=mm.inv(hole)); m = T.CACHE["perf"] = mm.m
            surf(lambda u, v: (u * L, (v - .5) * w, .001), 1, 1, m)
        if rods:
            for i in range(max(2, int(L / 1.5))):
                x = .3 + i * (L - .6) / max(1, int(L / 1.5) - 1)
                for s in (-1, 1):
                    rod((x, s * (w / 2 + .03), -.03), (x, s * (w / 2 + .03), rods - a.z), .004, g, 6)
                box(.04, w + .10, .022, g, (x, 0, -.026), b=.001)


def cable_bundle(p, q, n=24, w=.26, r=.0034, c=(.03, .16, .42), z=.004, seed=0, wob=.012, layers=3, mats=None):
    """Cables lying in a tray from p to q."""
    rg = random.Random(seed); a, b = Vector(p), Vector(q); d = b - a; L = d.length; d.normalize(); sd = Vector((-d.y, d.x, 0)); k = max(6, int(L / .35)); ms = mats or [T.rubber(c, .42)]
    for i in range(n):
        o = rg.uniform(-w / 2, w / 2); lay = rg.randrange(layers); ph = rg.uniform(0, 99); pts = [a + d * (L * j / k) + sd * max(-w / 2, min(w / 2, o + wob * 2.4 * mnoise.noise(Vector((j * .22, ph, 1))))) + Vector((0, 0, z + r + lay * r * 1.7 + wob * .3 * abs(mnoise.noise(Vector((j * .4, ph, 5)))))) for j in range(k + 1)]; ob(tube_me(spl(pts, 3), r, 6), rg.choice(ms))


# ── network rack ──────────────────────────────────────────────────────────────────────────────────────────────

U = .04445
CABLES = {"blue": (.02, .12, .42), "yellow": (.70, .42, .01), "grey": (.40, .41, .42), "red": (.52, .03, .02), "green": (.03, .28, .09), "white": (.66, .67, .66), "orange": (.70, .20, .01)}


def port(x, z, y, m_in, w=.0135, h=.0115):
    box(w, .003, h, m_in, (x, y, z - h / 2), b=0)


def net_rack(at, rot=0, layout="ppssppsse", seed=0, h_u=42, patched=.8, colours=("blue", "blue", "blue", "grey", "yellow"), door=0, side=True, lights=True, w=.60, d=.95, film=()):
    """Rack from the front (-Y). layout from the top: p = patch panel, s = switch, m = cable manager, v = server, u = battery unit, e = empty, b = blanking plate."""
    q = random.Random(seed); fr, bk = T.coated((.016, .017, .019), .38), T.plastic((.012, .012, .013), .5); al = T.coated((.030, .032, .036), .35); gn, am, bl = T.emit((.10, 1, .22), 26), T.emit((1, .48, .05), 26), T.emit((.12, .42, 1), 26); H_ = h_u * U + .16; st = T.steel(.3); ports = {"p": [], "s": []}
    with Group(at, rot):
        for x in (-w / 2 + .03, w / 2 - .03):
            for y in (.03, d - .03):
                box(.06, .06, H_, fr, (x, y, 0), b=.004)
        for z in (0, H_ - .05):
            box(w, d, .05, fr, (0, d / 2, z), b=.004)
        if side:
            for x in (-w / 2, w / 2):
                box(.004, d - .1, H_ - .1, fr, (x, d / 2, .05), b=0)
        box(w - .1, .005, H_ - .1, bk, (0, d - .06, .05), b=0)
        for x in (-.2415, .2415):    # rails with their square holes
            box(.034, .003, h_u * U, al, (x, .085, .07), b=0)
            for i in range(h_u * 3):
                box(.0095, .002, .0095, bk, (x, .0832, .07 + (i + .5) * U / 3 - .0047), b=0)
        z = .07 + h_u * U
        for ch in layout:
            n = {"p": 1, "s": 1, "m": 1, "v": 1, "V": 2, "u": 3, "e": 1, "b": 1, "S": 2}[ch]; z -= n * U; zc = z + n * U / 2; y = .078
            if ch == "e":
                continue
            depth = {"p": .10, "m": .06, "b": .004}.get(ch, .55); hh = n * U - .0012
            if ch in "pmb":
                box(.482, .003, hh, fr if ch != "p" else al, (0, y, z), b=.0008)
            else:
                box(.44, depth, hh - .002, fr, (0, y + depth / 2, z), b=.001); box(.482, .004, hh, al, (0, y, z), b=.001)
            for x in (-.232, .232):
                for k in (.25, .75):
                    ob(cyl_me(.0040, .0028, .0006, 12), st, (x, y - .0015, z + hh * k), (90, 0, 0))
            if ch == "p":
                for i in range(24):
                    x = -.2025 + i * .0170 + (i // 6) * .0045; box(.0152, .006, .0195, bk, (x, y - .003, zc - .0125), b=.001); port(x, zc + .001, y - .0062, T.plastic((.002, .002, .002), .8)); box(.0135, .001, .0035, T.plastic((.60, .61, .60), .5), (x, y - .002, zc + .0125), b=0); ports["p"].append((x, y - .006, zc - .003))
            elif ch in "sS":
                for k in range(4):
                    for i in range(6):
                        for j in range(2):
                            x = -.205 + k * .0905 + i * .0142; zz = zc + (.0085 if j == 0 else -.0065); port(x, zz + .0055, y - .0032, T.plastic((.002, .002, .002), .8), .0118, .0098); ports["s"].append((x, y - .004, zz))
                            if lights and q.random() < .74:
                                ob(cyl_me(.0011, .001, 0, 8), am if q.random() < .16 else gn, (x + (.003 if j else -.003), y - .0034, zc + .0172), (90, 0, 0))
                for i in range(4):
                    box(.0128, .003, .0095, st, (.165 + i * .0158, y - .003, zc - .0065), b=0)
                if lights:
                    for i, m in enumerate((gn, gn, bl)):
                        ob(cyl_me(.0014, .001, 0, 8), m, (-.222, y - .0034, zc + .010 - i * .008), (90, 0, 0))
            elif ch == "m":
                for i in range(5):
                    x = -.18 + i * .09; tube([(x - .014, y, zc - .016), (x - .014, y - .055, zc - .016), (x - .014, y - .055, zc + .016), (x - .014, y, zc + .016)], .0022, al, 6, bend=.008)
            elif ch in "vV":
                box(.40, .003, hh * .8, bk, (-.01, y - .002, z + hh * .1), b=0)
                for i in range(8 if ch == "v" else 12):
                    c_ = i % 8 if ch == "v" else i % 6; r_ = 0 if ch == "v" else i // 6; ww = .048 if ch == "v" else .064; hhh = hh * .74 if ch == "v" else hh * .40; x = -.182 + c_ * (ww + .002); zz = z + hh * .13 + r_ * hh * .43; box(ww, .010, hhh, T.plastic((.05, .052, .056), .35), (x, y - .006, zz), b=.0015); box(.010, .003, hhh * .72, st, (x + ww * .36, y - .012, zz + hhh * .14), b=.001)
                    for g in range(5):
                        box(ww * .55, .001, .0016, bk, (x - ww * .10, y - .0113, zz + hhh * (.18 + .15 * g)), b=0)
                    if lights:
                        ob(cyl_me(.0012, .001, 0, 8), bl if q.random() < .3 else gn, (x + ww * .36, y - .0138, zz + hhh * .90), (90, 0, 0))
            elif ch == "u":
                for g in range(16):
                    box(.40, .002, .0028, bk, (-.01, y - .003, z + .014 + g * .0068), b=0)
                plane(.055, .032, H_screen("ups", lambda: _ups_img(), 1.6), (.165, y - .0045, zc + .02), (90, 0, 0))
        # patch leads: out of the panel, down the side, back into the switch
        ps, ss = list(ports["p"]), list(ports["s"]); q.shuffle(ss)
        for i, (x, y, zz) in enumerate(ps):
            if q.random() > patched or not ss:
                continue
            tgt = min(ss[:16], key=lambda t: abs(t[2] - zz) + .25 * abs(t[0] - x)); ss.remove(tgt); c = CABLES[q.choice(colours)]; m = T.rubber(c, .38); dist = abs(tgt[2] - zz); a = Vector((x, y, zz)); b = Vector(tgt); far = dist > .16
            for e in (a, b):
                box(.0112, .022, .0078, T.plastic(tuple(v * .8 for v in c), .35), (e.x, e.y - .009, e.z - .0039), b=.001)
            out = q.uniform(.045, .085); dz = q.uniform(.012, .04)
            if far or q.random() < .35:
                s = 1 if x > 0 else -1; xs = s * q.uniform(.236, .272); yo = -.012 - q.uniform(.0, .045); pts = [a - Vector((0, .018, 0)), a - Vector((0, out * .8, dz * .4)), Vector((x + (xs - x) * .55, a.y - out, a.z - dz)), Vector((xs, yo + .05, a.z - dz - .035)), Vector((xs + q.uniform(-.008, .008), yo + .04, (a.z + b.z) / 2)), Vector((xs, yo + .05, b.z + .02)), Vector((b.x + (xs - b.x) * .5, b.y - out * .9, b.z - dz * .6)), b - Vector((0, out * .7, dz * .2)), b - Vector((0, .018, 0))]
            else:
                pts = [a - Vector((0, .018, 0)), a - Vector((0, out, dz * .5)), a.lerp(b, .5) - Vector((q.uniform(-.02, .02), out * 1.15, dz)), b - Vector((0, out, dz * .5)), b - Vector((0, .018, 0))]
            ob(tube_me(spl(pts, 7), .0026, 7), m)
        if door:
            with Group((-w / 2, -.004, .02), -door):
                m = T.CACHE.get("mesh")
                if m is None:
                    mm = T.M("mesh"); v = mm.voro(170, vec=mm.obj(), rnd=0.0); hole = mm.math("LESS_THAN", v, .36); mm.set_b(color=(.02, .021, .023), rough=.4, alpha=mm.inv(hole)); m = T.CACHE["mesh"] = mm.m
                surf(lambda u, v: (.04 + u * (w - .08), 0, .05 + v * (H_ - .14)), 1, 1, m)
                for x in (.02, w - .02):
                    box(.04, .03, H_ - .04, fr, (x, 0, 0), b=.003)
                for zz in (0, H_ - .09):
                    box(w, .03, .05, fr, (w / 2, 0, zz), b=.003)
                box(.022, .03, .16, st, (w - .02, -.02, H_ * .48), b=.004)


def _ups_img():
    im = Image.new("RGB", (160, 92), (10, 30, 60)); d = ImageDraw.Draw(im); d.rectangle([12, 14, 100, 44], fill=(120, 200, 255))
    for i in range(5):
        d.rectangle([12 + i * 20, 58, 26 + i * 20, 78], fill=(90, 230, 140) if i < 4 else (40, 60, 80))
    return im
