"""What lies around on a building site: boxes, ladders, lamps, buckets, cables, tools, sheets."""
from .kit import *
from . import mats as T
from PIL import Image, ImageDraw, ImageFont, ImageFilter


# ── printed things (no readable words) ────────────────────────────────────────────────────────────────────────

def label_image(seed=0, w=360, h=240, kind="ship"):
    """A carton label: bar code, grey lines where the text would be."""
    q = random.Random(seed); im = Image.new("RGB", (w, h), (238, 237, 232)); d = ImageDraw.Draw(im); ink = (34, 34, 36)
    if kind == "ship":
        d.rectangle([8, 8, w - 9, h - 9], outline=ink, width=3); x = 24
        while x < w - 30:
            bw = q.choice([2, 2, 3, 4, 6]); d.rectangle([x, h * .56, x + bw, h * .86], fill=ink); x += bw + q.choice([2, 3, 4, 5])
        for i in range(5):
            d.rectangle([24, 26 + i * 20, 24 + q.uniform(.25, .62) * w, 26 + i * 20 + (12 if i == 0 else 7)], fill=ink if i == 0 else (92, 92, 94))
        d.rectangle([w * .74, 24, w * .92, 24 + w * .18], outline=ink, width=4)
        for _ in range(60):
            a, b = q.randrange(9), q.randrange(9); d.rectangle([w * .75 + a * 6.6, 28 + b * 6.6, w * .75 + a * 6.6 + 6, 28 + b * 6.6 + 6], fill=ink)
    else:
        for i in range(9):
            d.rectangle([22, 22 + i * 22, 22 + q.uniform(.3, .85) * w, 22 + i * 22 + 7], fill=(96, 96, 98))
    return im


def icon_image(kind="up", c=(58, 38, 22)):
    """Handling marks printed on cartons."""
    im = Image.new("RGBA", (200, 200), (0, 0, 0, 0)); d = ImageDraw.Draw(im); c = (*c, 215)
    if kind == "up":
        for x in (28, 112):
            d.polygon([(x + 30, 20), (x + 62, 74), (x - 2, 74)], fill=c); d.rectangle([x + 18, 74, x + 42, 150], fill=c)
        d.rectangle([14, 164, 186, 178], fill=c)
    elif kind == "glass":
        d.polygon([(56, 20), (144, 20), (130, 92), (108, 112), (92, 112), (70, 92)], fill=c); d.rectangle([94, 108, 106, 164], fill=c); d.rectangle([62, 164, 138, 178], fill=c)
    elif kind == "rain":
        d.pieslice([24, 48, 176, 200], 180, 360, fill=c); d.rectangle([96, 120, 104, 178], fill=c); d.arc([96, 160, 128, 190], 0, 180, fill=c, width=9)
        for x in (40, 80, 120, 160):
            d.line([x, 12, x - 8, 36], fill=c, width=7)
    return im


_pics = {}


def pic(key, fn, **k):
    kk = (id(bpy.context.scene), key)
    if kk not in _pics or key not in T.CACHE:
        T.CACHE[key] = _pics[kk] = T.picture(fn(), **k)
    return T.CACHE[key]


# ── cartons, crates, pallets ──────────────────────────────────────────────────────────────────────────────────

def carton(w=.5, d=.4, h=.35, at=(0, 0, 0), rot=0, open_=False, marks=True, seed=0, mat=None, flaps=(112, 128, 100, 134), inside=None, tape=True, tilt=(0, 0)):
    """Cardboard box with taped seams, handling marks and a label; or opened, with its flaps out."""
    q = random.Random(seed * 7 + 3); c = mat or T.card(); t = .005
    with Group(at, rot, tilt):
        if not open_:
            o = box(w, d, h, c, b=.006, seg=2); me = o.data
            if tape:
                tp = T.tape(); box(w + .002, .048, .0012, tp, (0, 0, h - .0002), b=0)
                for s in (-1, 1):
                    box(.0012, .048, .07, tp, (s * (w / 2 + .0004), 0, h - .07), b=0)
            box(w - .004, .003, .0008, T.card((.16, .10, .06)), (0, 0, h), b=0)
        else:
            for s in (-1, 1):
                box(w, t, h, c, (0, s * (d / 2 - t / 2), 0), b=.0015); box(t, d - 2 * t, h, c, (s * (w / 2 - t / 2), 0, 0), b=.0015)
            box(w - 2 * t, d - 2 * t, t, c, b=0); fl = min(w, d) * .48
            for k, (x, y, r_, ln) in enumerate(((0, -d / 2, 0, w), (0, d / 2, 180, w), (-w / 2, 0, 270, d), (w / 2, 0, 90, d))):
                a = flaps[k] + q.uniform(-9, 9)
                with Group((x, y, h), r_, (a, 0)):
                    surf(lambda u, v: ((u - .5) * (ln - .01), .0 - 0 * v, 0) if False else ((u - .5) * (ln - .01), v * fl, .010 * math.sin(v * 2.2) * math.sin(u * 3 + k)), 8, 6, T.card(), mode="smooth"); surf(lambda u, v: ((u - .5) * (ln - .01), v * fl, .004 + .010 * math.sin(v * 2.2) * math.sin(u * 3 + k)), 8, 6, T.card(), mode="smooth")
            if inside:
                inside(w - 2 * t, d - 2 * t, h)
        if marks:
            for s, r_ in ((-1, 0), (1, 180)):
                if q.random() < .8:
                    k = q.choice(["up", "glass", "rain"]); z = min(.10, h * .3)
                    plane(z, z, pic("i-" + k, lambda: icon_image(k), rough=.85), (s * (w * .28), s * (d / 2 + .0006), h * .62), (90, 0, r_)); plane(z, z, pic("i-up", lambda: icon_image("up"), rough=.85), (s * (w * .28 - z * 1.25), s * (d / 2 + .0006), h * .62), (90, 0, r_))
            for s, r_ in ((-1, 270), (1, 90)):
                if q.random() < .75:
                    n = q.randrange(4); lw = min(.16, d * .5); plane(lw, lw * .667, pic(f"l-{n}", lambda: label_image(n), rough=.4), (s * (w / 2 + .0007), d * .08, h * .52), (90, 0, r_))
            n = q.randrange(4); lw = min(.15, w * .4); plane(lw, lw * .667, pic(f"l-{n}", lambda: label_image(n), rough=.4), (w * .22, -d / 2 - .0007, h * .3), (90, 0, 0))


def packing(w, d, h):
    """Foam corners and plastic in an opened box."""
    f = T.foam(); q = R
    for i in range(3):
        slab(w * .3, d * .8, h * .5, .02, f, (-w * .3 + i * w * .3, 0, h * .42 + q.uniform(-.02, .05)), (q.uniform(-14, 14), q.uniform(-16, 16), q.uniform(-20, 20)), b=.008)


def crumpled(size, at, mat, seed=0, flat=.35, n=26):
    """A thrown-down ball of plastic film or paper."""
    s = Vector((seed * 3.1, seed * 1.7, seed));

    def f(u, v):
        a, b = TAU * u, math.pi * (v * .98 + .01); p = Vector((math.sin(b) * math.cos(a), math.sin(b) * math.sin(a), math.cos(b)))
        k = 1 + .55 * mnoise.noise(p * 1.4 + s) + .32 * abs(mnoise.noise(p * 3.6 + s)) + .16 * mnoise.noise(p * 8 + s); q = p * k * size; q.z = max(-size * .62 * flat * 1.6, q.z * flat); return q
    return surf(f, n * 2, n, mat, (at[0], at[1], at[2] + size * flat), wrap_u=True, mode="angle")


def pallet(at, rot=0, w=1.2, d=1.0):
    p = T.ply((.55, .41, .27))
    with Group(at, rot):
        for y in (-d / 2 + .05, 0, d / 2 - .05):
            for x in (-w / 2 + .07, 0, w / 2 - .07):
                box(.14, .09, .085, p, (x, y, .02), b=.004)
            box(w, .10, .02, p, (0, y, 0), b=.003); box(w, .10, .02, p, (0, y, .105), b=.003)
        n = 7
        for i in range(n):
            box(.10, d, .02, p, (-w / 2 + .05 + i * (w - .1) / (n - 1), 0, .125), rot=rr(-.4, .4), b=.003)


# ── ladders, scaffolding, lamps ───────────────────────────────────────────────────────────────────────────────

def ladder(at, rot=0, h=1.9, steps=6, spread=24, folded=False, yellow=False):
    """Aluminium step ladder; the steps face -Y."""
    a = T.alu(.36); p = T.plastic((.07, .07, .08), .5); red = T.plastic((.55, .06, .04) if not yellow else (.75, .45, .03), .4); wb, wt = .50, .34; s = math.sin(rad(spread * (.04 if folded else .55))); back = math.sin(rad(spread * (.0 if folded else .55)))
    with Group(at, rot):
        top = h; dy = h * s; db = h * back
        for x in (-1, 1):
            bar((x * wb / 2, -dy, .02), (x * wt / 2, 0, top), .024, .066, a, .003, up=(0, 1, .3)); bar((x * (wb / 2 + .01), db + .05, .02), (x * (wt / 2 + .004), .05, top - .03), .022, .045, a, .003, up=(0, 1, 0))
            box(.036, .09, .045, p, (x * wb / 2, -dy, 0), b=.008); box(.036, .06, .045, p, (x * (wb / 2 + .01), db + .05, 0), b=.008)
        for i in range(steps):
            t = (i + 1) / (steps + .75); y, z, w = -dy * (1 - t), top * t, wb + (wt - wb) * t; box(w - .024, .085, .024, a, (0, y + .008, z - .012), b=.003)
            for k in range(5):
                box(w - .03, .006, .003, a, (0, y - .022 + k * .014, z + .0118), b=.0008)
        for z in (.45, h * .62):
            t = z / h; bar((-(wb + (wt - wb) * t) / 2, db * (1 - t) + .05, z), ((wb + (wt - wb) * t) / 2, db * (1 - t) + .05, z), .02, .03, a, .002)
        slab(wt + .07, .25, .03, .03, red, (0, .02, top - .005), b=.008)
        tube([(-wt / 2 - .01, -.03, top), (-wt / 2 - .01, -.03, top + .34), (wt / 2 + .01, -.03, top + .34), (wt / 2 + .01, -.03, top)], .012, a, bend=.06)
        if not folded:
            for x in (-1, 1):
                k = .55; bar((x * (wb + (wt - wb) * k) / 2, -dy * (1 - k), h * k), (x * (wb + (wt - wb) * k) / 2, db * (1 - k) + .05, h * k), .003, .022, T.steel(.4), .001)


def scaffold(at, rot=0, w=1.35, l=1.9, levels=2, lift=1.9, board=True, rails=True):
    """Mobile aluminium tower with a platform, guard rails and castors."""
    a = T.alu(.38); r = .0255; blk = T.plastic((.05, .05, .05), .5); h = levels * lift
    with Group(at, rot):
        for x in (-l / 2, l / 2):
            for y in (-w / 2, w / 2):
                rod((x, y, .22), (x, y, h + (1.05 if rails else .1)), r, a, 14); castor((x, y, 0), .075, h=.22, rot=rr(0, 180))
            n = int((h + 1.0) / .5)
            for i in range(n):
                z = .35 + i * .5
                rod((x, -w / 2, z), (x, w / 2, z), .021, a, 12)
        for k in range(levels):
            z0 = .40 + k * lift
            for y in (-w / 2, w / 2):
                rod((-l / 2, y, z0), (l / 2, y, z0), .021, a, 12); rod((-l / 2, y + .03, z0 + .1), (l / 2, y + .03, z0 + lift * .86), .019, a, 12)
                for x, zz in ((-l / 2 + .02, z0), (l / 2 - .02, z0)):
                    box(.05, .06, .05, T.coated((.55, .22, .03)), (x, y, zz - .025), b=.008)
        if board:
            z = h - .1
            for y in (-w * .24, w * .24):
                box(l - .04, w * .44, .012, T.ply((.34, .24, .16)), (0, y, z), b=.002)
                for s in (-1, 1):
                    box(l, .03, .05, a, (0, y + s * w * .22, z - .04), b=.003)
            for y in (-w / 2, w / 2):
                box(l, .022, .15, T.ply(), (0, y, z + .02), b=.002)
        if rails:
            for zz in (.5, 1.0):
                for y in (-w / 2, w / 2):
                    rod((-l / 2, y, h + zz), (l / 2, y, h + zz), .021, a, 12)
                for x in (-l / 2, l / 2):
                    rod((x, -w / 2, h + zz), (x, w / 2, h + zz), .021, a, 12)


def castor(at, r=.0625, h=.16, rot=0, tyre=None, body=None, w=.03, lock=True):
    tyre = tyre or T.rubber((.13, .13, .135), .5); body = body or T.plastic((.42, .43, .44), .35)
    with Group(at, rot):
        o = .035; ob(lathe_me([(0, -w / 2), (r * .72, -w / 2), (r * .74, -w * .42), (r * .93, -w * .42), (r, -w * .2), (r, w * .2), (r * .93, w * .42), (r * .74, w * .42), (r * .72, w / 2), (0, w / 2)], 28), tyre, (0, o, r), (0, 90, 0)); ob(cyl_me(r * .45, w * 1.12, .002, 20), body, (-w * .56, o, r), (0, 90, 0))
        for s in (-1, 1):
            bar((s * (w / 2 + .006), o, r), (s * (w / 2 + .004), .004, r * 2.05), .005, .034, body, .002, up=(0, 1, 0))
        slab(w + .022, .062, .014, .012, body, (0, .012, r * 2.0), b=.004); cyl(.0085, max(.01, h - r * 2), T.steel(.3), (0, 0, r * 2))
        if lock:
            box(w * .9, .045, .008, T.plastic((.55, .07, .05), .4), (0, o + r * .62, r * 1.72), (24, 0, 0), b=.003)


def work_light(at, rot=0, h=1.7, twin=True, power=0, tilt=12, on=True, watt=220, col=(1, .78, .52)):
    """LED or halogen flood lamps on a yellow tripod, facing -Y."""
    ye = T.coated((.72, .42, .02), .4); bl = T.black_steel(); g = T.glass(dirt=.02); wire = T.steel(.3)
    with Group(at, rot):
        for k in range(3):
            a = TAU * k / 3 + .5; rod((.52 * math.cos(a), .52 * math.sin(a), .012), (.03 * math.cos(a), .03 * math.sin(a), .62), .0125, ye); rod((.27 * math.cos(a), .27 * math.sin(a), .31), (.025 * math.cos(a), .025 * math.sin(a), .22), .007, bl); slab(.05, .05, .02, .02, T.rubber(), (.52 * math.cos(a), .52 * math.sin(a), 0), b=.004)
        cyl(.0165, h * .62, ye, (0, 0, .2)); cyl(.0125, h - .62, bl, (0, 0, .6)); lathe([(0, 0), (.025, 0), (.025, .05), (0, .05)], bl, (0, 0, .62)); lathe([(0, 0), (.022, 0), (.022, .05), (0, .05)], bl, (0, 0, h * .62 + .18))
        xs = (-.17, .17) if twin else (0,)
        if twin:
            box(.52, .03, .03, ye, (0, 0, h), b=.004)
        for x in xs:
            with Group((x, -.02, h + .14), rot=rr(-8, 8), tilt=(tilt, 0)):
                slab(.24, .19, .06, .02, bl, (0, .01, 0), (90, 0, 0), b=.008)
                for i in range(7):
                    box(.20, .035, .003, bl, (0, .035, -.075 + i * .025), b=0)
                plane(.205, .155, T.emit((1, .86, .66), 60) if on else T.plastic((.62, .62, .58), .2), (0, -.056, 0)); tube([(-.13, 0, 0), (-.13, .0, -.12), (.13, .0, -.12), (.13, 0, 0)], .006, ye, bend=.02)
                for i in range(4):
                    rod((-.11, -.066, -.06 + i * .04), (.11, -.066, -.06 + i * .04), .0014, wire, 6)
        cable([(0, .02, h), (.05, .06, h * .7), (.02, .10, .4), (.12, .3, .02), (.5, .55, .008), (.9, .4, .008)], .0045, T.rubber((.6, .28, .02)))
    if on and watt:
        a = rad(rot); lo = (at[0] + .10 * math.sin(a), at[1] - .10 * math.cos(a), at[2] + h + .14); area(.4 if twin else .2, .16, watt, lo, (lo[0] + math.sin(a), lo[1] - math.cos(a), lo[2] - math.tan(rad(tilt))), col, 130)


# ── buckets, bags, tools ──────────────────────────────────────────────────────────────────────────────────────

def bucket(at, rot=0, c=(.03, .03, .035), r=.15, h=.30, full=None, handle="down", spill=None):
    p = T.plastic(c, .42)
    with Group(at, rot):
        lathe([(0, .004), (r * .78, .004), (r * .80, 0), (r * .82, .004), (r * .985, h - .03), (r * 1.05, h - .03), (r * 1.055, h - .012), (r * 1.0, h - .010), (r * 1.01, h), (r * .985, h), (r * .80, .012), (0, .012)], p, seg=48)
        if full:
            lathe([(0, 0), (r * .5, .004), (r * .9, -.003), (r * .955, .004)], full, (0, 0, h * .72), seg=40, mode="smooth");
        st = T.steel(.35); ang = {"down": 88, "up": 4, "half": 50}[handle]; pts = [(-r * 1.03, 0, 0)] + [(-r * 1.05 * math.cos(math.pi * i / 14), 0, r * 1.0 * math.sin(math.pi * i / 14)) for i in range(1, 14)] + [(r * 1.03, 0, 0)]
        with Group((0, 0, h - .035), 0, (ang, 0)):
            ob(tube_me(pts, .0026, 8), st); ob(tube_me(pts[5:10], .008, 10), p)
        if spill:
            for i in range(5):
                a = rr(0, TAU); surf(lambda u, v: ((r * .9 + .012 * math.sin(math.pi * u)) * math.cos(a + (u - .5) * .12), (r * .9 + .012 * math.sin(math.pi * u)) * math.sin(a + (u - .5) * .12), h - .02 - v * rr(.05, .06) * 2), 6, 6, spill)


def bag(at, rot=0, w=.42, d=.62, h=.11, c=(.55, .54, .50), print_=(.10, .22, .42), seed=0, tilt=(0, 0)):
    """Paper sack of adhesive or plaster, slumped, with a printed band."""
    s = seed * 5.3; m = T.M("sack"); x, y, z = m.xyz(m.obj()); bnd = m.mul(m.rng(y, -.13, -.125), m.rng(y, .10, .105, 1, 0)); st = m.mul(m.rng(y, .15, .155), m.rng(y, .18, .185, 1, 0)); col = m.mix(m.mx(bnd, st), c, print_); n = m.noise(7, 7, .65); col = m.mix(m.rng(n, .4, .75, 0, .5), col, (.52, .50, .46)); m.set_b(color=col, rough=.75, normal=m.bump(m.noise(16, 6, .6, dist=.8), .35, .004))

    def f(u, v):
        a = TAU * u; c_, s_ = math.cos(a), math.sin(a); e = .42; px = math.copysign(abs(c_) ** e, c_) * w / 2; pz = math.copysign(abs(s_) ** .75, s_) * h / 2; t = (v - .5) * 2; k = (1 - abs(t) ** 6) ** .5 if abs(t) < 1 else 0; kk = .10 + .90 * k; py = t * d / 2
        q = Vector((px * (.93 + .07 * k), py, pz * kk)); nn = mnoise.noise(Vector((px * 5 + s, py * 5, pz * 5))) * .018 + mnoise.noise(Vector((px * 14 + s, py * 14, pz * 9))) * .007; q.z += nn * (1 if pz > 0 else .2); q.x += nn * .5; q.z = max(q.z, -h / 2 + .002); return q
    with Group(at, rot, tilt):
        surf(f, 40, 30, m.m, (0, 0, h / 2), wrap_u=True)


def cable_reel(at, rot=0, c=(.55, .13, .02), standing=True):
    """Extension lead on its drum."""
    p = T.plastic((.05, .05, .055), .4); cc = T.rubber(c, .45)
    with Group(at, rot):
        for y in (-.075, .075):
            ob(lathe_me([(0, -.004), (.13, -.004), (.14, 0), (.13, .004), (0, .004)], 40), p, (0, y, .19), (90, 0, 0))
        ob(cyl_me(.06, .15, .002), p, (0, .075, .19), (90, 0, 0)); pts = [(math.cos(i * .3) * (.085 + .004 * (i // 42)), -.062 + (.0059 * ((i / 21) % 21)), .19 + math.sin(i * .3) * (.085 + .004 * (i // 42))) for i in range(440)]; ob(tube_me(pts, .0048, 6), cc)
        tube([(-.10, .10, 0), (-.10, .10, .36), (.10, .10, .36), (.10, .10, 0)], .009, T.steel(.35), bend=.05); tube([(-.13, -.10, .009), (-.13, .13, .009), (.13, .13, .009), (.13, -.10, .009)], .009, T.steel(.35), bend=.03)
        for k in range(3):
            slab(.04, .04, .012, .018, T.plastic((.1, .1, .1)), (.055 * math.cos(k * 2.1), -.082, .19 + .055 * math.sin(k * 2.1)), (90, 0, 0), b=.003)


def tool_bag(at, rot=0, c=(.035, .04, .05), trim=(.55, .24, .03)):
    f = T.fabric(c, scale=.5, sheen=.15); o = T.plastic(trim, .5); st = T.steel(.3)
    with Group(at, rot):
        w, d, h = .42, .22, .25
        surf(lambda u, v: (Vector((math.copysign(abs(math.cos(TAU * u)) ** .45, math.cos(TAU * u)) * (w / 2 - .02 * v), math.copysign(abs(math.sin(TAU * u)) ** .45, math.sin(TAU * u)) * (d / 2 - .035 * v ** 2), v * h)) + Vector((1, 1, 0)) * .012 * mnoise.noise(Vector((math.cos(TAU * u) * 2, math.sin(TAU * u) * 2, v * 3)))), 48, 12, f, wrap_u=True); slab(w - .02, d - .02, .02, .03, f, (0, 0, .004))
        for s in (-1, 1):
            tube([(-.10, s * .085, h * .7), (-.09, s * .06, h + .10), (.09, s * .06, h + .10), (.10, s * .085, h * .7)], .011, o, bend=.05)
            for x in (-.13, 0, .13):
                slab(.10, .025, .13, .01, f, (x, s * (d / 2 + .004), .03), b=.008)
        rod((-.12, .02, .1), (-.15, .03, .40), .011, T.plastic((.62, .05, .03), .4)); rod((-.02, -.03, .1), (-.01, -.05, .38), .009, T.wood()); bar((.10, .02, .1), (.14, .02, .42), .012, .03, st); box(.03, .11, .03, T.black_steel(), (-.01, -.05, .37), (10, 0, 0), b=.004)


def drill(at, rot=0, c=(.02, .16, .20)):
    """Cordless drill lying on its side; at = the floor point under its body."""
    b = T.plastic(c, .4); k = T.plastic((.03, .03, .032), .5); st = T.steel(.3)
    with Group((at[0], at[1], at[2] + .036), rot):
        ob(lathe_me([(0, 0), (.030, .004), (.034, .02), (.034, .11), (.026, .135), (.022, .14), (.022, .175), (.012, .19), (0, .19)], 28), b, (0, .09, 0), (90, 0, 0)); ob(cyl_me(.0045, .09), st, (0, -.095, 0), (90, 0, 0)); bar((.02, .03, 0), (.15, .055, -.002), .038, .044, k, .012, up=(0, 0, 1)); slab(.055, .105, .064, .012, k, (.185, .055, -.034), b=.010); slab(.022, .095, .062, .010, b, (.150, .05, -.033), b=.006)
        box(.02, .03, .018, T.plastic((.5, .05, .03)), (.035, .005, -.009), b=.004)


def spirit_level(at, rot=0, l=1.0, mat=None, tilt=(0, 0)):
    m = mat or T.coated((.68, .50, .03), .4)
    with Group(at, rot, tilt):
        box(l, .025, .055, m, b=.002)
        for x in (-l * .36, 0, l * .36):
            box(.06, .027, .028, T.plastic((.05, .05, .05)), (x, 0, .014), b=.003); box(.036, .0285, .012, T.plastic((.45, .62, .06), .1), (x, 0, .022), b=.003)


def broom(at, lean, mat=None):
    """Broom standing at `at`, handle end at `lean`."""
    a, b = Vector(at), Vector(lean); rod(a + Vector((0, 0, .06)), b, .012, T.wood((.60, .42, .22), (.50, .33, .17))); d = (b - a).normalized()
    slab(.36, .055, .035, .015, T.ply(), (a.x, a.y, .055), b=.006)
    for i in range(70):
        x = rr(-.165, .165); y = rr(-.02, .02); rod((a.x + x, a.y + y, .06), (a.x + x * 1.08 + rr(-.01, .01), a.y + y * 1.5 + rr(-.01, .01), .002), .0018, T.plastic((.10, .16, .30)), 5)


def cone(at, h=.5):
    o = T.plastic((.80, .12, .015), .45); w = T.plastic((.78, .78, .76), .3); x, y, z = at; k = h / .5
    slab(.29 * k, .29 * k, .025, .03, o, at, b=.006); lathe([(.105 * k, .025), (.028 * k, h), (.022 * k, h), (.022 * k, h - .01), (0, h - .01)], o, at, seg=36)
    for a, b in ((.38, .52), (.66, .76)):
        r = lambda t: (.105 + (.028 - .105) * t) * k + .0012
        lathe([(r(a), .025 + a * (h - .025)), (r(b), .025 + b * (h - .025))], w, at, seg=36)


def barrier_tape(pts, w=.07, mat=None):
    """Red-white tape between posts."""
    if mat is None:
        m = T.M("btape"); x, y, z = m.xyz(m.obj()); s = m.math("PINGPONG", m.mul(m.add(m.add(x, y), m.mul(z, .8)), 1), .11); m.set_b(color=m.mix(m.math("GREATER_THAN", s, .055), (.74, .74, .72), (.62, .03, .025)), rough=.4); mat = m.m
    for a, b in zip(pts, pts[1:]):
        P = hang(a, b, .03 * (Vector(b) - Vector(a)).length, 14); tw = rr(-.6, .6)
        surf(lambda u, v: P[min(14, int(u * 14 + 1e-6))] + Vector((0, math.sin(tw * u * 4) * w * (v - .5) * .5, (v - .5) * w)), 14, 2, mat)


def floor_paper(x0, x1, y0, y1, mat=None, seam=.9, z=.0015):
    """Protective board laid over a new floor, taped along the joints."""
    mat = mat or T.card((.40, .27, .16), .4, .05); n = max(1, round((x1 - x0) / seam)); w = (x1 - x0) / n
    for i in range(n):
        cx = x0 + (i + .5) * w; q = rr(0, 9)
        surf(lambda u, v: (cx + (u - .5) * (w - .004), y0 + v * (y1 - y0), z + .006 * max(0, mnoise.noise(Vector((u * 2 + q, v * 5, 1)))) + .004 * abs(2 * u - 1) ** 8 * (.5 + mnoise.noise(Vector((q, v * 9, 3))))), 14, 40, mat)
    tp = T.plastic((.10, .20, .34), .35)
    for i in range(n + 1):
        box(.05, y1 - y0, .0012, tp, (x0 + i * w, (y0 + y1) / 2, z + .009), b=0)


def dust_heap(at, r=.2, h=.06, mat=None, seed=0):
    mat = mat or T.concrete((.55, .53, .49), .95, 4, 0, 0, 0)
    surf(lambda u, v: (at[0] + r * v * math.cos(TAU * u) * (1 + .3 * mnoise.noise(Vector((math.cos(TAU * u), math.sin(TAU * u), seed)))), at[1] + r * v * math.sin(TAU * u) * (1 + .3 * mnoise.noise(Vector((math.cos(TAU * u), math.sin(TAU * u), seed)))), at[2] + h * (1 - v) ** 1.4 * (1 + .5 * mnoise.noise(Vector((u * 9, v * 9, seed))))), 36, 12, mat, wrap_u=True)


def bits(n, x0, x1, y0, y1, mat, size=(.01, .04), flat=True, z=0):
    """Offcuts and crumbs."""
    for _ in range(n):
        s = rr(*size); box(s, s * rr(.3, 1), s * (.12 if flat else rr(.3, .8)), mat, (rr(x0, x1), rr(y0, y1), z), (0, 0, rr(0, 180)), b=min(.001, s * .1))


def paper_roll(at, rot=0, l=.6, r=.05, mat=None, lying=True):
    mat = mat or T.plastic((.72, .74, .75), .3);
    ob(lathe_me([(.019, 0), (r, 0), (r, l), (.019, l), (.019, 0)], 32, "angle"), mat, (at[0], at[1], at[2] + (r if lying else 0)), (90, 0, rot) if lying else (0, 0, rot))


def bottle(at, c=(.35, .55, .75), h=.22):
    lathe([(0, 0), (.031, 0), (.033, .01), (.033, h * .62), (.028, h * .75), (.013, h * .90), (.013, h * .93), (0, h * .93)], T.sheeting(.25, .1, c), at); lathe([(0, 0), (.015, 0), (.015, .018), (0, .018)], T.plastic((.08, .2, .5)), (at[0], at[1], at[2] + h * .93))


def helmet(at, rot=0, c=(.80, .78, .74)):
    p = T.plastic(c, .22)
    with Group(at, rot):
        surf(lambda u, v: (math.cos(TAU * u) * .105 * math.sin(math.pi / 2 * v) * (1 + .0), math.sin(TAU * u) * .13 * math.sin(math.pi / 2 * v), .135 * math.cos(math.pi / 2 * v) + (.006 if abs(math.cos(TAU * u)) < .16 and math.cos(math.pi / 2 * v) > .15 else 0)), 60, 20, p, (0, 0, .02), wrap_u=True)
        surf(lambda u, v: (math.cos(TAU * u) * (.104 + .012 * v), math.sin(TAU * u) * (.129 + (.012 + .035 * max(0, -math.sin(TAU * u)) ** 2) * v), .021 - .006 * v), 60, 3, p, wrap_u=True)
