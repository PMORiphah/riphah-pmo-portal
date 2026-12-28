"""Finished solar roof: rows of panels in the morning sun, campus buildings and trees behind."""
from ..kit import *
from .. import mats as T, rooms as B, site as S, outdoor as O

SIZE = (1200, 800)
SEED = 8
DEVELOP = dict(temp=.14, ev=.12, sat=1.38, contrast=1.7, grain=.005, shadows=.25)
BOUNCES = 2


def roof(X0=-16, X1=20, Y0=-7, Y1=27, h=8.0, para=.95):
    """The flat roof and the ground far below it."""
    box(X1 - X0, Y1 - Y0, .3, T.roofing((.50, .485, .455), .55), ((X0 + X1) / 2, (Y0 + Y1) / 2, -.3), b=0); pw = T.paint((.56, .535, .48), .85, .5, 1, .6); cp = T.concrete((.48, .47, .44), .85, 1, .5, .2, .2)
    for a in ((X0, X1, Y1), (X0, X1, Y0)):
        box(a[1] - a[0], .18, para, pw, ((a[0] + a[1]) / 2, a[2], 0), b=.01); box(a[1] - a[0] + .1, .28, .06, cp, ((a[0] + a[1]) / 2, a[2], para), b=.008)
    for x in (X0, X1):
        box(.18, Y1 - Y0, para, pw, (x, (Y0 + Y1) / 2, 0), b=.01); box(.28, Y1 - Y0 + .1, .06, cp, (x, (Y0 + Y1) / 2, para), b=.008)
    box(12000, 7000, .1, T.concrete((.17, .20, .10), .95, .06, .6, 0, 0), (0, 600, -h - .1), b=0); box(X1 - X0, Y1 - Y0, h - .3, pw, ((X0 + X1) / 2, (Y0 + Y1) / 2, -h), b=0)


def campus(h=8.0, seed=2, near=True):
    q = random.Random(seed); b1 = O.building(46, 15, 4, 14, (.50, .43, .33), (.60, .56, .49), seed=1); b2 = O.building(34, 14, 5, 11, (.58, .55, .49), (.40, .25, .17), seed=2, fins=True); b3 = O.building(60, 16, 3, 20, (.44, .30, .21), (.62, .59, .53), seed=3); t = [O.tree(9.5, 4.2, 42000, seed=1, c=(.062, .088, .040), leaf=.19, clumps=44), O.tree(11, 4.0, 42000, seed=2, c=(.056, .080, .042), leaf=.18, clumps=48), O.tree(8.2, 4.4, 42000, seed=3, c=(.074, .094, .040), leaf=.19, clumps=40)]
    b1.put((-34, 74, -h), 8); b2.put((22, 88, -h), -6); b3.put((78, 128, -h), -14); b3.put((-92, 150, -h), 16); b1.put((5, 170, -h), 2); b2.put((-10, 230, -h), 10); b1.put((120, 220, -h), -20)
    for i in range(120):
        x, y = q.uniform(-120, 140), q.uniform(98, 270); s = q.uniform(.8, 1.35)
        if (abs(x + 34) < 27 and 62 < y < 84) or (abs(x - 22) < 21 and 78 < y < 98) or (abs(x - 78) < 34 and 112 < y < 142) or (abs(x + 92) < 34 and 136 < y < 164):
            continue
        q.choice(t).put((x, y, -h), q.uniform(0, 360), s)
    for i in range(46):   # a loose belt of trees well behind the parapet
        x = q.uniform(-70, 75); y = q.uniform(66, 98)
        if abs(x + 34) < 25 and y > 64 or abs(x - 22) < 20 and y > 78:
            y = 60 + q.uniform(-3, 3)
        q.choice(t).put((x, y, -h), q.uniform(0, 360), q.uniform(.8, 1.12))
    O.hills(1500, 9000, 210, 3, (.09, .12, .07)); O.hills(1000, 8000, 90, 7, (.09, .13, .06))


def build():
    O.sky(40, 128, clouds=.95, sun_w=5.4, strength=.115, cover=.47, seed=7.7, sun_c=(1, .92, .79)); roof(); campus()
    pv = O.pv_panel(); rk = O.rack(9, 2, 15, pv=pv); xs = -1.2
    for j in range(5):
        for i in range(-1, 3):
            if (i, j) in ((2, 4), (-1, 4)):
                continue
            rk.put((xs + i * 9.6, 1.1 + j * 5.1, 0), 0)
    # cable run, junction boxes, walkway, plant on the roof
    ga = T.galv(); 
    for y in (.45,):
        box(30, .15, .06, ga, (2, y, .10), b=.004); box(30, .152, .004, ga, (2, y, .16), b=.001)
        for i in range(16):
            box(.10, .24, .10, T.concrete((.45, .44, .41), .9, 2, .4, 0, .4, world=False), (-12 + i * 1.95, y, 0), b=.006)
    for x in (3.62,):
        box(.42, .18, .55, T.coated((.60, .61, .60), .4), (x, .15, .45), b=.008); box(.04, .04, .5, ga, (x - .15, .2, 0)); box(.04, .04, .5, ga, (x + .15, .2, 0)); tube([(x, .2, .45), (x, .2, .2), (x, .42, .2)], .02, T.plastic((.3, .3, .3)), bend=.05)
    box(5.2, 4.2, 3.0, T.paint((.56, .535, .48), .85, .4, 1, .6), (-12.4, 22.2, 0), b=.02); box(5.6, 4.6, .16, T.concrete((.48, .47, .44)), (-12.4, 22.2, 3.0), b=.02); O.water_tank((14.6, 24.4, .5), .95, 1.6); O.water_tank((17.1, 24.2, .5), .95, 1.6); box(5.6, 2.6, .5, T.concrete((.42, .41, .38)), (15.8, 24.3, 0), b=.02)
    for i in range(3):
        O.ac_unit((-8.6 + i * 1.5, 25.6, 0), rr(-3, 3))
    O.haze(620, (.70, .77, .87), .82)
    camera((-5.9, -3.3, 2.35), (2.3, 9.5, .72), 25, roll=.6, fstop=11, focus=8)
