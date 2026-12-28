"""Finished faculty lounge: sofas around a low table, a coffee counter, evening sun through the windows."""
from ..kit import *
from .. import mats as T, rooms as B, site as S, props as P, med2 as K
from .library_pods import carpet

SIZE = (1200, 800)
SEED = 43
DEVELOP = dict(temp=.20, ev=.02, sat=1.28, contrast=1.56)


def pad(w, d, h, mat, at=(0, 0, 0), rot=(0, 0, 0), puff=.035, r=.07):
    """Upholstered cushion: rounded block, its faces swollen, a seam around."""
    o = slab(w, d, h, r, mat, at, rot, b=min(h * .42, .055), seg=5); return o


def sofa(n=3, c=(.055, .115, .115), l=2.2, legs=(.42, .29, .18), seed=0):
    f = T.fabric(c, scale=.9, sheen=.35, melange=.25); q = random.Random(seed); wd = T.wood(legs, T.dk(legs, .7), .4, .7, "Z")
    with Asset("sofa") as A:
        box(l - .04, .80, .13, f, (0, .42, .15), b=.02)
        for s in (-1, 1):
            pad(.16, .86, .46, f, (s * (l / 2 - .08), .43, .15), r=.06)
        slab(l - .06, .18, .62, .05, f, (0, .82, .15), (-7, 0, 0), b=.05, seg=5); w = (l - .34) / n
        for k in range(n):
            x = -l / 2 + .17 + (k + .5) * w; surf(lambda u, v, x=x: (x + (u - .5) * (w - .014), .03 + v * .66, .28 + .155 * (1 - abs(2 * u - 1) ** 9) ** .5 * (1 - abs(2 * v - 1) ** 9) ** .5 + .022 * math.sin(math.pi * u) * math.sin(math.pi * v)), 36, 36, f); pad(w - .014, .62, .12, f, (x, .35, .28), r=.05)
            with Group((x, .73, .42), 0, (-13 + q.uniform(-1.5, 1.5), 0)):
                pad(w - .02, .15, .40, f, (0, 0, 0), r=.055)
        for x in (-l / 2 + .12, l / 2 - .12):
            for y in (.10, .76):
                cyl(.015, .15, wd, (x, y, 0), r2=.022)
    return A


def armchair(c=(.42, .25, .055), seed=0):
    return sofa(1, c, .86, seed=seed)


def scatter(at, rot, c, s=.44, tilt=-24):
    """Loose cushion."""
    f = T.fabric(c, scale=.7, sheen=.25)
    with Group(at, rot, (tilt, 0)):
        h = lambda u, v: .062 * ((1 - abs(2 * u - 1) ** 2.6) * (1 - abs(2 * v - 1) ** 2.6)) ** .55; e = lambda t, o: 1 - .05 * (1 - (2 * o - 1) ** 2) if False else 1
        for g in (-1, 1):
            surf(lambda u, v, g=g: ((u - .5) * s * (1 - .07 * math.sin(math.pi * v)), g * h(u, v), v * s + .02 * math.sin(math.pi * u) * (1 if v < .5 else -1) * abs(2 * v - 1)), 24, 24, f)


def cup(at, c=(.72, .71, .68)):
    m = T.plastic(c, .15); lathe([(0, 0), (.026, 0), (.030, .004), (.039, .060), (.041, .078), (.038, .078), (.034, .012), (0, .010)], m, at, seg=36); lathe([(0, .064), (.0365, .064)], T.plastic((.05, .022, .010), .08), at, seg=30); tube([(at[0] + .036, at[1], at[2] + .062), (at[0] + .064, at[1], at[2] + .056), (at[0] + .060, at[1], at[2] + .022), (at[0] + .031, at[1], at[2] + .018)], .0045, m, bend=.012); lathe([(0, 0), (.05, .001), (.072, .010), (.073, .012), (.05, .004), (0, .003)], m, (at[0], at[1], at[2] - .003), seg=40)


def build():
    X0, X1, Y0, Y1, Z = -3.9, 4.3, -3.4, 7.2, 3.1; wl = T.paint((.70, .68, .625), .55, .05); ac = T.paint((.075, .135, .125), .55, .05); fl = T.planks((.47, .33, .21), (.34, .22, .13), .19, 1.5, .28, "Y", .03)
    box(8.6, 11, .1, fl, (.2, 1.9, -.1), b=0); wins = [(-2.4, -.2), (.8, 3.0), (4.0, 6.2)]; B.wall("x", X0, Y0, Y1, 3.5, wl, [(a, b, .28, 2.7) for a, b in wins], .28, out=-1); B.wall("x", X1, Y0, Y1, 3.5, wl, out=1); B.wall("y", Y1, X0, X1, 3.5, ac, out=1); B.wall("y", Y0, X0, X1, 3.5, wl, out=-1)
    B.backdrop(B.outside("trees", 1600, 700, 15, pale=.58), 26, 10, 11, (X0 - 6, 2, 2.4), (90, 0, 90)); sun(7.0, 24, 296, (1, .84, .62), .8); lin = T.fabric((.60, .56, .47), scale=.6, sheen=.1, trans=.35)
    for a, b in wins:
        B.window(b - a, 2.42, T.coated((.05, .055, .06), .35), panes=2, transom=0, handles=True).put((X0, (a + b) / 2, .28), 90); B.daylight("x", X0 + .1, (a + b) / 2, 1.5, b - a - .1, 2.3, 150)
        for s in (0, 1):     # linen curtains gathered at both sides
            y0 = a - .28 if s == 0 else b + .28; w_ = .46 if s == 0 else -.46; surf(lambda u, v, y0=y0, w_=w_: (X0 + .14 + .035 * math.sin(u * TAU * 5.5 + .5 * math.sin(v * 3)) * (.7 + .3 * v), y0 + u * w_, .02 + (1 - v) * 2.86), 110, 14, lin)
        rod((X0 + .14, a - .4, 2.90), (X0 + .14, b + .4, 2.90), .012, T.coated((.03, .03, .032)))
    box(8.6, 11, .1, T.paint((.71, .705, .68), .8, 0), (.2, 1.9, Z), b=0)
    for i in range(3):
        for j in range(5):
            x, y = -2.4 + i * 2.6, -2.2 + j * 2.1; lathe([(0, -.002), (.045, -.002), (.058, -.006), (.062, 0), (0, 0)], T.coated((.05, .05, .052), .3), (x, y, Z), seg=28); ob(cyl_me(.042, .001, 0, 24), T.emit((1, .87, .68), 16), (x, y, Z - .004)); spot(24, (x, y, Z - .02), (x, y, 0), (1, .86, .66), 86, .7)
    # rug, sofas, armchairs, low tables
    rg = T.fabric((.40, .385, .34), (.30, .30, .28), scale=.35, sheen=.2, melange=.7); slab(3.4, 2.7, .012, .03, rg, (.35, 2.2, 0), b=.004); s1 = sofa(3, (.055, .125, .12), 2.3, seed=1); s1.put((.25, 3.05, .012), 0); s2 = sofa(2, (.055, .125, .12), 1.62, seed=2); s2.put((-1.15, 2.1, .012), 90) if False else None; am = armchair((.46, .255, .05), 3); am.put((2.35, 2.55, .012), -68); am.put((2.25, 1.10, .012), -112); s2.put((-1.05, 2.0, .012), 90)
    scatter((-.55, 3.55, .47), 8, (.46, .255, .05)); scatter((.98, 3.56, .47), -10, (.50, .47, .40)); scatter((-1.52, 1.55, .47), 82, (.50, .47, .40)); tw = T.wood((.46, .31, .19), (.33, .21, .12), .32, .8, "X", vary=.04); bk = T.coated((.03, .032, .035), .35)
    for x, y, r_, h in ((.35, 1.95, .46, .36), (.98, 1.62, .30, .44)):
        cyl(r_, .028, tw, (x, y, h), b=.008, seg=72)
        for k in range(3):
            a = TAU * k / 3 + .5; rod((x + r_ * .55 * math.cos(a), y + r_ * .55 * math.sin(a), h), (x + r_ * .82 * math.cos(a), y + r_ * .82 * math.sin(a), .012), .010, bk)
    cup((.22, 1.80, .392)); cup((1.03, 1.66, .472), (.06, .13, .125)); q = random.Random(6); z = .388
    for k in range(3):
        t = q.uniform(.012, .026); slab(.20, .27, t, .003, T.plastic(q.choice(P.BOOKS), .4), (.52, 2.06, z), 18 + q.uniform(-9, 9), b=.002); z += t
    lathe([(0, 0), (.05, 0), (.075, .05), (.06, .13), (.032, .17), (.036, .20), (.030, .20), (.026, .17), (0, .16)], T.plastic((.62, .60, .55), .5), (.30, 2.16, .388), seg=40)
    # back wall: shelves, picture panels; right: coffee counter
    sh = [P.bookshelf(1.1, 2.2, .32, 6, k + 4, .62, (.44, .31, .20)) for k in range(2)]; sh[0].put((-2.9, Y1 - .34, 0), 0); sh[1].put((-1.78, Y1 - .34, 0), 0)
    for k, c in enumerate(((.46, .255, .05), (.50, .47, .40), (.10, .22, .21))):
        slab(.62, .86, .05, .012, T.felt(c), (.25 + k * .82, Y1 - .035, 1.72), (90, 0, 0), b=.012); lathe([(0, 0), (.17, 0), (.17, .004), (0, .004)], T.felt([(.10, .22, .21), (.46, .255, .05), (.52, .49, .42)][k]), (.25 + k * .82 + (-.08, .05, 0)[k], Y1 - .087, 1.80 + (.12, -.1, .05)[k]), (90, 0, 0), seg=48)
    cb = T.coated((.075, .135, .125), .35); st = T.plastic((.64, .63, .60), .14)
    for k in range(5):
        box(.60, .595, .82, cb, (X1 - .31, 3.3 + k * .6, .08), b=.004); box(.012, .14, .014, T.steel(.3), (X1 - .625, 3.3 + k * .6, .80), b=.003)
    box(.64, 3.06, .035, st, (X1 - .32, 4.5, .90), b=.005); box(.02, 3.06, .55, T.tile_face((.60, .60, .56), .1), (X1 - .012, 4.5, .935), b=0); box(.30, 3.0, .035, tw, (X1 - .16, 4.5, 1.72), b=.004); box(.05, 2.9, .008, T.emit((1, .87, .68), 9), (X1 - .20, 4.5, 1.712), b=0); area(.05, 2.8, 22, (X1 - .22, 4.5, 1.70), (X1 - .30, 4.5, .9), (1, .87, .68), 150)
    with Group((X1 - .32, 4.1, .935), -90):    # coffee machine
        dk = T.plastic((.025, .026, .028), .2); stl = T.steel(.22); box(.36, .40, .05, dk, (0, 0, 0), b=.008); box(.36, .16, .40, dk, (0, .12, 0), b=.012); box(.36, .40, .12, stl, (0, 0, .30), b=.012); cyl(.03, .05, stl, (0, -.08, .25)); tube([(.12, -.12, .30), (.13, -.15, .22), (.13, -.13, .10)], .005, stl, bend=.03); box(.10, .003, .03, T.emit((.4, .8, 1), 1.6), (0, -.202, .345), b=0)
    for k in range(6):
        cup((X1 - .16, 4.9 + (k % 3) * .11, 1.758), (.72, .71, .68) if k % 2 else (.46, .255, .05)) if k < 3 else None
    for k in range(3):
        P.stool_ = None
        with Group((X1 - 1.02, 3.7 + k * .72, 0), 0):
            cyl(.18, .03, tw, (0, 0, .66), b=.010, seg=44); [rod((.10 * math.cos(a), .10 * math.sin(a), .66), (.20 * math.cos(a), .20 * math.sin(a), 0), .009, bk) for a in (.78, 2.35, 3.93, 5.5)]; ob(tube_me([(.165 * math.cos(TAU * i / 40), .165 * math.sin(TAU * i / 40), .24) for i in range(40)], .006, 8, closed=True), bk)
    P.felt_lamp((.62, 1.9, 2.12), Z, .36, (.075, .135, .125), watt=26); P.felt_lamp((1.35, 2.35, 2.32), Z, .26, (.46, .255, .05), watt=16)
    P.plant((-3.25, 3.52, 0), 1.9, "ficus", (.055, .057, .06), 3); P.plant((3.35, 6.6, 0), 1.7, "strelitzia", (.60, .58, .53), 4); P.plant((-2.6, .1, 0), 1.1, "strelitzia", (.60, .58, .53), 7); slab(1.15, .68, .04, .01, T.plastic((.02, .02, .022), .2), (X1 - .035, 1.4, 1.75), (90, 0, -90), b=.005); B.socket((X1 - .002, .4, 1.25), -90, 1, switch=True); B.skirting("x", X1, Y0, 2.95, wl, .09, .014, -1); B.skirting("y", Y1, X0, X1, ac, .09, .014, -1)
    camera((-1.05, -1.75, 1.50), (.88, 3.2, .92), 25, roll=.4, fstop=5.6, focus=4.0)
