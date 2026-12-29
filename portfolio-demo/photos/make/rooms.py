"""Walls with openings, windows, doors, ceilings, skirtings, and what is fixed to them."""
from .kit import *
from . import mats as T
from PIL import Image, ImageDraw, ImageFilter


def wall(axis, at, a0, a1, h, mat, holes=(), thick=0.16, z0=0.0, out=1):
    """A wall. axis "y": stands at y = `at`, runs along X from a0 to a1; axis "x": at x = `at`, runs along Y.
    holes = [(from, to, bottom, top)]; `out` = which side the thickness goes to."""
    m = at + out * thick / 2

    def piece(p, q, lo, hi):
        if q - p < 1e-4 or hi - lo < 1e-4:
            return
        c, l = (p + q) / 2, q - p
        box(l, thick, hi - lo, mat, (c, m, z0 + lo), b=0) if axis == "y" else box(thick, l, hi - lo, mat, (m, c, z0 + lo), b=0)
    x = a0
    for p, q, lo, hi in sorted(holes):
        piece(x, p, 0, h); piece(p, q, 0, lo); piece(p, q, hi, h); x = q
    piece(x, a1, 0, h)


def skirting(axis, at, a0, a1, mat, h=0.10, t=0.012, out=-1, skip=()):
    x = a0
    for p, q in list(sorted(skip)) + [(a1, a1)]:
        if p - x > .02:
            c, l = (x + p) / 2, p - x
            box(l, t, h, mat, (c, at + out * t / 2, 0), b=.003) if axis == "y" else box(t, l, h, mat, (at + out * t / 2, c, 0), b=.003)
        x = q


def outside(kind="trees", w=1400, h=560, seed=3, sky=(0.90, 0.95, 1.0), pale=.45, horizon=.62):
    """What is seen through a window: drawn, soft, pale and much too bright, as a phone shows it. Kinds: trees, campus, sky."""
    rng = np.random.default_rng(seed); im = np.ones((h, w, 3), np.float32) * np.array(sky, np.float32); yy = np.linspace(0, 1, h)[:, None]; im *= (.86 + .20 * yy / horizon).clip(0, 1.06)[..., None]
    n1 = np.asarray(Image.fromarray((rng.random((h // 24 + 1, w // 24 + 1)) * 255).astype(np.uint8)).resize((w, h), Image.BICUBIC), np.float32) / 255; im = im * (1 - .10 * (n1[..., None] < .5) * (.5 - n1[..., None]) * 2)

    def draw(img, fn):
        d = Image.fromarray((np.clip(img, 0, 1) * 255).astype(np.uint8)); fn(ImageDraw.Draw(d)); return np.asarray(d, np.float32) / 255

    def blobs(cy, spread, n, col, rs, var=.22):
        def f(dr):
            for _ in range(n):
                x, y, r = rng.uniform(-.05, 1.05) * w, (cy + rng.normal(0, spread)) * h, rng.uniform(*rs) * h; k = 1 + rng.uniform(-var, var); dr.ellipse([x - r, y - r * .8, x + r, y + r * .8], fill=tuple(int(255 * min(1, c * k)) for c in col))
        return f
    if kind != "sky":
        im[int(h * horizon):] = (.60, .62, .55)
        if kind == "campus":
            def houses(dr):
                x = -.02
                while x < 1.02:
                    bw, top = rng.uniform(.16, .30), horizon - rng.uniform(.12, .34); c = np.array([.80, .76, .69]) * rng.uniform(.92, 1.08); dr.rectangle([x * w, top * h, (x + bw) * w, horizon * h], fill=tuple(int(255 * min(1, v)) for v in c)); nx, z = int(bw * w / 34), top + .035
                    while z < horizon - .05:
                        for i in range(nx):
                            a = x * w + (i + .28) * bw * w / nx; dr.rectangle([a, z * h, a + bw * w / nx * .5, (z + .042) * h], fill=(150, 162, 172))
                        z += .080
                    x += bw + rng.uniform(.03, .10)
            im = draw(im, houses); im = draw(im, blobs(horizon - .02, .025, 170, (.40, .47, .36), (.02, .06)))
        else:
            im = draw(im, blobs(horizon - .14, .05, 260, (.52, .58, .50), (.03, .08))); im = draw(im, blobs(horizon - .06, .05, 320, (.40, .48, .35), (.02, .07)))
        im = draw(im, blobs(horizon + .05, .03, 200, (.44, .52, .37), (.012, .05)))
    g = im @ np.array([.3, .59, .11], np.float32); im = g[..., None] * .22 + im * .78; im = im * (1 - pale) + np.array(sky, np.float32) * pale; return Image.fromarray((np.clip(im, 0, 1) * 255).astype(np.uint8)).filter(ImageFilter.GaussianBlur(3.2))


def backdrop(im, w, h, power, at, rot=(90, 0, 0)):
    """A lit picture outside a window; seen by the camera and in reflections, gives no light itself."""
    m = T.M("backdrop"); c, _ = m.image(T.to_image(im)); e = m.node("Emission", {"Color": c, "Strength": power}); o = plane(w, h, m.surface(e.outputs[0]), at, rot)
    o.visible_diffuse = False; o.visible_shadow = False; return o


def window(w, h, frame=None, panes=2, transom=0.0, sill=True, depth=0.16, handles=True, dirt=.05, bars=0):
    """Aluminium window filling an opening of w × h; built facing -Y with its lower edge at z = 0. Returns the asset."""
    frame = frame or T.coated((.74, .75, .75), .3); rub = T.rubber()
    with Asset("window") as A:
        f = .055; y = depth * .62
        for z in (0, h - f):
            box(w, .06, f, frame, (0, y, z), b=.003)
        for x in (-w / 2 + f / 2, w / 2 - f / 2):
            box(f, .06, h, frame, (x, y, 0), b=.003)
        n = panes; pw = (w - 2 * f) / n; top = h - f - (transom or 0)
        if transom:
            box(w - 2 * f, .06, f * .9, frame, (0, y, top - f * .45), b=.003); box(w - 2 * f, .006, transom - f, T.glass(dirt=dirt), (0, y, top + f * .45), b=0)
        for i in range(n):
            x = -w / 2 + f + pw * (i + .5); s = .05; hh = top - f
            for z in (f, f + hh - s):
                box(pw - .004, .045, s, frame, (x, y - .012, z), b=.004)
            for q in (-pw / 2 + s / 2 + .002, pw / 2 - s / 2 - .002):
                box(s, .045, hh, frame, (x + q, y - .012, f), b=.004)
            box(pw - 2 * s + .01, .006, hh - 2 * s + .01, T.glass(dirt=dirt), (x, y, f + s - .005), b=0)
            for z in (f + s, f + hh - s - .008):
                box(pw - 2 * s, .012, .008, rub, (x, y - .034, z), b=0)
            if handles:
                hx = x + (pw / 2 - s / 2) * (1 if i % 2 == 0 else -1); box(.022, .014, .07, T.plastic((.12, .12, .13)), (hx, y - .04, f + hh * .48), b=.004); box(.014, .02, .11, T.plastic((.12, .12, .13)), (hx, y - .055, f + hh * .48 + .02), b=.005)
        for i in range(bars):
            rod((-w / 2 + f, y + .06, h * (i + 1) / (bars + 1)), (w / 2 - f, y + .06, h * (i + 1) / (bars + 1)), .007, frame)
        if sill:
            box(w + .06, .20, .028, T.floor_tile((.62, .60, .56), 3, 0, .25, dust=.4), (0, .0, -.028), b=.005)
    return A


def roller_blind(w, drop, mat=None, z=0.0):
    """Blind hanging in front of a window; z = top edge at 0, falls down by `drop`."""
    mat = mat or T.fabric((.62, .62, .58), scale=.6, sheen=.1, trans=.35)
    with Asset("blind") as A:
        o = ob(cyl_me(.022, w, .002), T.plastic((.7, .7, .68)), (-w / 2, 0, 0), (0, 90, 0)); box(w + .05, .055, .06, T.coated((.72, .72, .71)), (0, 0, -.02), b=.006)
        surf(lambda u, v: ((u - .5) * (w - .02), -.012 + .004 * math.sin(v * 9 + u * 2), -v * drop), 8, 24, mat); box(w - .015, .012, .025, T.plastic((.66, .66, .64)), (0, -.012, -drop - .02), b=.004)
        for s in (0, .012):
            tube(hang((w / 2 + .012 + s, -.02, 0), (w / 2 + .012 + s, -.02, -drop - .35), 0, 6), .0014, T.plastic((.75, .75, .73)), seg=6)
    return A


def door(w=0.95, h=2.1, leaf=None, frame=None, glass=True, swing=0, hinge=1, kick=True, closer=True, plate=True, wood=False):
    """Door in its frame, facing -Y, threshold at z = 0. swing = degrees it stands open (into the room)."""
    leaf = leaf or T.wood((.52, .37, .23), (.40, .27, .16), .35, .7, "Z"); frame = frame or T.coated((.42, .44, .45), .3); st = T.steel(.3)
    with Asset("door") as A:
        f = .05
        for x in (-w / 2 - f / 2, w / 2 + f / 2):
            box(f, .17, h + f, frame, (x, .06, 0), b=.004)
        box(w + 2 * f, .17, f, frame, (0, .06, h), b=.004)
        with Group((hinge * w / 2, .0, 0), rot=swing * hinge):
            s = -hinge; lx = s * w / 2; ww, wh, wz, wx = .16, .75, 1.12, s * (w * .70)
            if glass:
                l0, l1 = min(0, s * w), max(0, s * w); a, b_ = wx - ww / 2, wx + ww / 2
                for p, q, lo, hi in ((l0, a, 0, h), (b_, l1, 0, h), (a, b_, 0, wz), (a, b_, wz + wh, h)):
                    box(q - p, .042, hi - lo - .008, leaf, ((p + q) / 2, .02, lo + .006), b=0.0008)
                box(ww, .008, wh, T.glass(dirt=.03), (wx, .02, wz), b=0)
                for p, q, r_, z in ((ww + .02, .01, .01, wz - .01), (ww + .02, .01, .01, wz + wh)):
                    box(p, .05, q, frame, (wx, .02, z), b=.002)
                for x in (a - .005, b_ + .005):
                    box(.01, .05, wh, frame, (x, .02, wz), b=.002)
            else:
                box(w - .006, .042, h - .012, leaf, (lx, .02, .006), b=.0015)
            hx = s * (w - .07)
            for y in (-.045, .085):
                tube([(hx, .02, 1.02), (hx, y, 1.02), (hx - s * .12, y, 1.02)], .0095, st, bend=.02);
            box(.045, .05, .16, st, (hx, .02, .95), b=.004)
            if kick:
                box(w - .06, .045, .22, st, (lx, .02, .02), b=.001)
            if closer:
                box(.24, .05, .055, T.coated((.5, .5, .5)), (s * .2, -.03, h - .10), b=.008)
    return A


def grid_ceiling(x0, x1, y0, y1, z, lights=(), vents=(), missing=(), cell=0.6, power=11, col=(1, .97, .92), tile=None, bar=None, off=(), long=False):
    """Suspended ceiling of 60 × 60 tiles. lights/vents/missing/off are sets of (i, j) cells counted from x0, y0. Returns the middle of every lamp."""
    tile = tile or T.ceiling_tile(); bar = bar or T.coated((.78, .78, .77), .4); nx, ny = int(math.ceil((x1 - x0) / cell - 1e-6)), int(math.ceil((y1 - y0) / cell - 1e-6)); me = box_me(cell - .012, cell - .012, .014, .002, 1); lamps = []
    lights, vents, missing, off = set(lights), set(vents), set(missing), set(off)
    for i in range(nx):
        for j in range(ny):
            c = (x0 + (i + .5) * cell, y0 + (j + .5) * cell)
            if (i, j) in missing:
                continue
            if (i, j) in lights or (i, j) in off:
                on = (i, j) in lights; ob(box_me(cell - .05, cell - .05, .004, 0), T.led_panel(col, power) if on else T.plastic((.72, .72, .70), .3), (*c, z + .010))
                for s in (-1, 1):
                    box(cell - .012, .022, .012, bar, (c[0], c[1] + s * (cell / 2 - .018), z + .002), b=.002); box(.022, cell - .012, .012, bar, (c[0] + s * (cell / 2 - .018), c[1], z + .002), b=.002)
                lamps.append(c)
            elif (i, j) in vents:
                for k in range(4):
                    s = cell - .03 - k * .13
                    for a in range(4):
                        o = box(s, .055, .004, bar, (c[0] + (s / 2 - .02) * math.sin(math.pi / 2 * a), c[1] - (s / 2 - .02) * math.cos(math.pi / 2 * a), z + .018 - .0), (38, 0, 90 * a), b=0, c=True)
                box(cell - .02, cell - .02, .01, T.plastic((.05, .05, .05)), (*c, z + .06), b=0)
            else:
                ob(me, tile, (c[0] + rr(-.001, .001), c[1] + rr(-.001, .001), z + .010 + rr(0, .0012)), (rr(-.12, .12), rr(-.12, .12), 0))
    for i in range(nx + 1):
        box(.024, y1 - y0, .030, bar, (x0 + i * cell, (y0 + y1) / 2, z), b=.001)
    for j in range(ny + 1):
        box(x1 - x0, .024, .029, bar, ((x0 + x1) / 2, y0 + j * cell, z + .0005), b=.001)
    return lamps


def lamps_light(cs, z, watt, col=(1, .97, .92), size=0.55, spread=165):
    """The light of the ceiling panels (the panels themselves only look bright): cleaner and faster than glowing meshes."""
    for x, y in cs:
        area(size, size, watt, (x, y, z - .006), (x, y, 0), col, spread)


def daylight(axis, at, c, z, w, h, watt, into=1, col=(.80, .90, 1.0), spread=150):
    """Soft sky light entering through a window opening."""
    if axis == "x":
        return area(w, h, watt, (at, c, z), (at + into, c, z - .15), col, spread)
    return area(w, h, watt, (c, at, z), (c, at + into, z - .15), col, spread)


def socket(at, rot=0, n=1, mat=None, switch=False):
    mat = mat or T.plastic((.76, .76, .74), .25)
    with Group(at, rot):
        w = .086 * n if n < 2 else .147; slab(w, .086, .009, .006, mat, (0, 0, 0), (90, 0, 0), b=.003)
        dkm = T.plastic((.03, .03, .03), .5)
        for i in range(n):
            x = (i - (n - 1) / 2) * .072
            if switch:
                box(.028, .006, .05, mat, (x, -.011, -.025), (6, 0, 0), b=.002)
            else:
                for dx, dz, ww, hh in ((0, .017, .005, .010), (-.011, -.008, .009, .005), (.011, -.008, .009, .005)):
                    box(ww, .002, hh, dkm, (x + dx, -.0092, dz - hh / 2), b=0)


def conduit(pts, mat=None, r=0.010, clips=True, bend=0.05):
    mat = mat or T.plastic((.70, .70, .68), .3); P = fillet(pts, bend); ob(tube_me(P, r, 10), mat)


def sprinkler(at):
    s = T.chrome(.12); x, y, z = at; lathe([(0, 0), (.032, 0), (.034, -.004), (.012, -.010), (.010, -.03), (0, -.03)], T.coated((.75, .75, .74)), at); lathe([(0, -.045), (.016, -.045), (.016, -.047), (0, -.047)], s, at); rod((x, y, z - .02), (x, y, z - .046), .003, s, 8)


def smoke_detector(at):
    lathe([(0, 0), (.052, 0), (.054, -.012), (.045, -.028), (.036, -.036), (.030, -.045), (0, -.047)], T.plastic((.80, .80, .78), .3), at)


def tree_card(seed=0):
    return None
