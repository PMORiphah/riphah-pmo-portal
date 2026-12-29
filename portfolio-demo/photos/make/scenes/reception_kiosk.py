"""Entrance hall: two self-service kiosks stand ready beside the reception desk."""
from ..kit import *
from .. import mats as T, rooms as B, site as S, props as P

SIZE = (960, 1200)
SEED = 29
DEVELOP = dict(temp=.20, ev=.12, sat=1.28, contrast=1.58)


def kiosk_ui(k=0, w=540, h=900):
    """Start screen without words: a header, six tiles with icons, a bar below."""
    im = S.Image.new("RGB", (w, h), (238, 244, 246)); d = S.ImageDraw.Draw(im); d.rectangle([0, 0, w, 190], fill=(16, 96, 112)); d.ellipse([w / 2 - 46, 34, w / 2 + 46, 126], fill=(240, 250, 250)); d.rounded_rectangle([w * .24, 146, w * .76, 160], 7, fill=(170, 214, 218)); ac = [(24, 122, 138), (222, 142, 44), (64, 132, 84), (58, 96, 160), (178, 76, 70), (110, 92, 150)]
    for i in range(6):
        x, y = 34 + (i % 2) * 244, 224 + (i // 2) * 190; d.rounded_rectangle([x, y, x + 228, y + 172], 20, fill=(255, 255, 255)); c = ac[i]; d.ellipse([x + 78, y + 24, x + 150, y + 96], fill=c)
        [d.rectangle([x + 100, y + 44, x + 128, y + 76], fill=(255, 255, 255)), d.ellipse([x + 98, y + 44, x + 130, y + 76], fill=(255, 255, 255))][i % 2]
        d.rounded_rectangle([x + 46, y + 116, x + 182, y + 128], 6, fill=(96, 112, 124)); d.rounded_rectangle([x + 70, y + 138, x + 158, y + 146], 4, fill=(190, 200, 206))
    d.rounded_rectangle([34, 812, w - 34, 868], 28, fill=(16, 96, 112)); d.rounded_rectangle([w * .34, 834, w * .66, 846], 6, fill=(230, 244, 246)); return im


def kiosk(film=False, k=0):
    """Tall terminal: weighted foot, slim body, portrait screen leaning back, reader, printer slot, light edge. Faces -Y."""
    wh = T.coated((.70, .71, .71), .26); dk = T.coated((.022, .025, .028), .3); tl = T.coated((.015, .12, .145), .3); st = T.steel(.28)
    with Asset("kiosk") as A:
        slab(.62, .46, .022, .06, st, (0, .06, 0), b=.004); prism([(-.09, 0), (.13, 0), (.13, 1.02), (.10, 1.10), (-.09, .92)], .40, wh, (-.20, .02, .02), (90, 0, 90), b=.012) if False else slab(.42, .20, .92, .05, wh, (0, .10, .02), b=.012); slab(.424, .012, .70, .004, tl, (0, -.002, .10), b=.003)
        with Group((0, .02, .90), 0, (-17, 0)):
            slab(.56, .07, .98, .03, dk, (0, .035, 0), b=.012); plane(.505, .84, T.screen(kiosk_ui(k), 1.35, name=f"kio{k}"), (0, -.0008, .53), (90, 0, 0)); box(.545, .0025, .955, T.plastic((.012, .013, .015), .08), (0, .001, .012), b=.001); cyl(.006, .002, T.plastic((.05, .06, .10), .05), (0, -.0005, .967), (90, 0, 0), seg=16)
            for s in (-1, 1):
                box(.004, .05, .94, T.emit((.45, .92, 1), 3.2), (s * .2815, .035, .02), b=0)
            if film:
                box(.54, .001, .95, T.film(.8, .8, .10), (0, -.006, .015), b=0); box(.05, .003, .10, T.plastic((.60, .05, .03), .35), (.245, -.008, .86), (0, 24, 0), b=0)
        box(.20, .05, .11, dk, (-.07, -.015, .72), b=.008); box(.13, .012, .008, T.plastic((.002, .002, .002)), (-.07, -.036, .775), b=0); box(.075, .018, .10, dk, (.13, -.010, .73), b=.006); box(.05, .002, .018, T.emit((.2, .9, .4), 2.5), (.13, -.020, .795), b=0); plane(.055, .055, T.plastic((.10, .11, .12), .1), (.13, -.0205, .757), (90, 0, 0))
        tube([(0, .20, .06), (.04, .34, .02), (.16, .55, .008), (.20, 1.3, .008)], .005, T.rubber((.02, .02, .022)), bend=.05)
    return A


def bench(l=1.8, c=(.03, .12, .13)):
    with Asset("bench") as A:
        n = 3
        for k in range(n):
            slab(l / n - .02, .52, .11, .05, T.leather(c, .4), (-l / 2 + (k + .5) * l / n, 0, .34), b=.035, seg=4)
        for x in (-l / 2 + .2, l / 2 - .2):
            tube([(x, -.22, 0), (x, -.22, .32), (x, .22, .32), (x, .22, 0)], .014, T.steel(.25), bend=.04)
        bar((-l / 2 + .05, 0, .315), (l / 2 - .05, 0, .315), .05, .03, T.steel(.3))
    return A


def build():
    X0, X1, Y0, Y1, Z = -4.2, 4.4, -4.0, 9.5, 3.5; wl = T.paint((.71, .70, .665), .5, .06)
    fl = T.floor_tile((.56, .54, .495), .80, .002, .07, .05, .06, (.42, .40, .37), veins=.35, vein_c=(.40, .36, .30)); box(9, 14, .1, fl, (0, 2.7, -.1), b=0)
    # left side: glass front to the forecourt
    fr = T.coated((.045, .05, .055), .32); ys = [-3.0 + k * 1.55 for k in range(9)]
    for y in ys:
        box(.09, .06, 3.3, fr, (X0, y, 0), b=.004)
    for z in (0, 2.35, 3.24):
        box(.09, 12.4, .06, fr, (X0, 3.2, z), b=.004)
    for a, b in zip(ys, ys[1:]):
        box(.010, b - a - .06, 3.2, T.glass((.95, .97, .965), .0, .04), (X0, (a + b) / 2, .04), b=0); B.daylight("x", X0 + .12, (a + b) / 2, 1.7, b - a - .1, 3.0, 105)
    B.wall("x", X0, Y0 - .5, -3.0, 4, wl, out=-1); B.wall("x", X0, 9.4, Y1, 4, wl, out=-1); box(.2, 13, .5, wl, (X0, 3, 3.3), b=0); B.backdrop(B.outside("campus", 1800, 800, 21, pale=.5), 34, 14, 10, (X0 - 8, 4, 3.2), (90, 0, 90)); sun(5.4, 33, 292, (1, .90, .75), .7); box(12, 20, .1, T.concrete((.45, .44, .41)), (X0 - 6.1, 3, -.12), b=0)
    B.wall("x", X1, Y0, Y1, 4, wl, out=1); sw = T.wood((.52, .37, .23), (.39, .265, .155), .4, .7, "Z", vary=.10); B.wall("y", Y1, X0, X1, 4, wl, [(-3.4, -1.7, 0, 2.4)], out=1); B.wall("y", Y0, X0, X1, 4, wl, out=-1)
    for k in range(44):
        box(.05, .035, 3.5, sw, (-.95 + k * .118, Y1 - .02, 0), b=.004)
    B.door(1.7, 2.4, fr, glass=True).put((-2.55, Y1, 0)); box(9, 14, .1, T.paint((.70, .70, .68), .8, 0), (0, 2.7, Z), b=0)
    for k in range(5):      # light rings and lines in the ceiling
        y = -1.8 + k * 2.5; box(6.2, .07, .012, T.emit((1, .95, .86), 9), (.1, y, Z - .012), b=0); area(6.0, .10, 62, (.1, y, Z - .03), (.1, y, 0), (1, .94, .85), 160)
    for x, y, r_, z in ((1.5, 6.2, .62, 2.55), (2.7, 6.6, .42, 2.85), (.5, 6.7, .36, 2.95)):
        ob(tube_me([(x + r_ * math.cos(TAU * i / 60), y + r_ * math.sin(TAU * i / 60), z) for i in range(60)], .022, 10, closed=True), T.emit((1, .90, .74), 11)); [cable([(x + r_ * math.cos(a), y + r_ * math.sin(a), z), (x, y, Z)], .0015, T.steel(.3), 4) for a in (0, 2.09, 4.19)]
    # reception desk: slatted front, stone top, monitor backs
    tp = T.plastic((.66, .655, .63), .14); box(3.7, .80, 1.04, T.felt((.03, .034, .036)), (1.75, 6.7, .02), b=.02)
    for k in range(46):
        box(.052, .03, .96, sw, (-.07 + k * .081, 6.285, .06), b=.004)
    slab(3.86, .52, .045, .02, tp, (1.75, 6.42, 1.06), b=.005); box(3.7, .02, .02, T.emit((1, .88, .70), 7), (1.75, 6.262, 1.035), b=0); box(3.6, .04, .06, T.steel(.3), (1.75, 6.31, 0), b=.002)
    for x in (1.0, 2.5):
        slab(.54, .33, .022, .01, T.plastic((.03, .032, .035), .3), (x, 6.86, 1.28), (90, 0, 0), b=.005)
    # the two kiosks on their floor boxes, one still in film; carton and foam next to it
    a, b = kiosk(False, 0), kiosk(True, 1); a.put((-.35, 1.55, 0), 9); b.put((.85, 2.05, 0), 3); S.carton(.70, .50, .62, (2.05, 2.75, 0), 14, seed=9, open_=True, inside=S.packing); slab(.62, 1.6, .012, .01, T.card(), (3.75, 3.4, .82), (80, 0, -78)); [slab(.10, .30, .10, .01, T.foam(), (2.0 + k * .22, 2.18 + k * .06, 0), 20 + k * 50, b=.01) for k in range(2)]
    for x, y in ((-1.55, 3.2), (-1.55, 5.4)):    # queue posts with a belt
        lathe([(0, 0), (.16, 0), (.165, .008), (.12, .022), (.025, .03), (.025, .94), (.035, .945), (.035, .985), (0, .99)], T.steel(.2), (x, y, 0), seg=44)
    P_ = hang((-1.55, 3.2, .95), (-1.55, 5.4, .95), .05, 14); surf(lambda u, v: P_[min(14, int(u * 14 + 1e-6))] + Vector((0, 0, (v - .5) * .05)), 14, 1, T.fabric((.02, .10, .12)))
    be = bench(); be.put((3.75, .55, 0), -90); be.put((-3.45, 4.9, 0), 90); P.plant((-3.6, 2.7, 0), 1.9, "ficus", (.055, .057, .06), 5); P.plant((3.85, 5.6, 0), 1.7, "strelitzia", (.60, .58, .53), 4); P.plant((-3.6, 7.6, 0), 2.1, "ficus", (.055, .057, .06), 8)
    slab(1.5, .84, .05, .02, T.plastic((.02, .02, .022), .25), (X1 - .05, 3.4, 2.25), (90, 0, -90), b=.006); plane(1.44, .78, T.dark_screen(), (X1 - .104, 3.4, 2.25), (90, 0, -90)); B.socket((X1 - .002, .9, .4), -90, 2)
    camera((-.35, -1.35, 1.52), (.32, 3.0, 1.12), 27, roll=-.6, fstop=5, focus=3.0)
