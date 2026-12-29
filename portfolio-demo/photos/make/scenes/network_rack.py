"""Network room: the racks are patched and running."""
from ..kit import *
from .. import mats as T, rooms as B, site as S, props as P

SIZE = (960, 1200)
SEED = 51
DEVELOP = dict(temp=.02, ev=-.22, contrast=1.55, sat=1.36, glow=.22, grain=.002, sharp=.25, soft=.7)


def build():
    X0, X1, Y0, Y1, Z = -1.9, 3.2, -3.0, 2.4, 3.0; wl = T.paint((.66, .68, .69), .5, .08)
    box(6.4, 6.4, .1, T.floor_tile((.50, .52, .53), .60, .0025, .24, .03, .16, (.10, .10, .105)), (.6, -.3, -.1), b=0)
    for x, y in ((.0, -.30), (.6, -.30), (1.2, -.9)):
        m = T.CACHE.get("pfl")
        if m is None:
            mm = T.M("pfl"); a, b_, c_ = mm.xyz(mm.obj()); h = mm.math("LESS_THAN", mm.voro(38, vec=mm.obj(), rnd=0), .24); mm.set_b(color=mm.mix(h, (.50, .52, .53), (.01, .01, .01)), rough=.35); m = T.CACHE["pfl"] = mm.m
        box(.592, .592, .002, m, (x, y, .0), b=0)
    B.wall("x", X0, Y0, Y1, 3.4, wl, out=-1); B.wall("x", X1, Y0, Y1, 3.4, wl, out=1); B.wall("y", Y1, X0, X1, 3.4, wl, out=1); B.wall("y", Y0, X0, X1, 3.4, wl, out=-1)
    lamps = [(2, 3), (5, 3), (2, 7), (5, 7), (7, 5)]; cs = B.grid_ceiling(X0, X1, Y0, Y1, Z, lamps, missing=[(3, 5), (4, 5)], power=3.0); B.lamps_light(cs, Z, 10, (.92, .97, 1)); box(6, 6, .1, T.concrete((.2, .2, .2)), (.6, 0, 3.5), b=0)
    # racks in a row
    P.net_rack((-.62, .0, 0), 0, "pmspmspmsb" "vvvbVVVbvvvbbVVbbb" "bbbuu", 3, patched=.85, colours=("blue", "blue", "grey", "yellow"))
    P.net_rack((.0, .0, 0), 0, "psmpsmpsmpsb" "vvbVVvvvvbVVbbvvb" "bbbuu", 1, patched=.88, colours=("blue", "blue", "blue", "yellow", "grey"))
    P.net_rack((.62, .0, 0), 0, "ppmssmppmssb" "vvvvbVVVbbvvvbb" "bbbbbbuu", 2, patched=.8, colours=("blue", "yellow", "red", "grey", "blue"))
    P.net_rack((1.24, .0, 0), 0, "bbbbevveVVeeeuu", 5, patched=.5, door=28); P.net_rack((1.86, .0, 0), 0, "bbbbevveVVeeeuu", 6, patched=.5, door=2)
    # basket above, bundles going down behind the racks
    wr = T.galv()
    for y in (.38, .68):
        rod((X0, y, 2.42), (X1, y, 2.42), .004, wr); rod((X0, y, 2.50), (X1, y, 2.50), .004, wr)
    for i in range(50):
        x = X0 + .05 + i * .10; tube([(x, .38, 2.50), (x, .38, 2.42), (x, .68, 2.42), (x, .68, 2.50)], .0028, wr, 6)
    for i in range(6):
        y = .42 + i * .045; rod((X0, y, 2.424), (X1, y, 2.424), .0026, wr, 6)
    for x in (-1.5, -.3, .95, 2.2):
        for y in (.36, .70):
            rod((x, y, 2.40), (x, y, 3.0), .004, wr)
    P.cable_bundle((X0, .53, 2.42), (X1, .53, 2.42), 34, .24, .0033, seed=4, mats=[T.rubber(P.CABLES["blue"], .42)] * 3 + [T.rubber(P.CABLES["grey"], .42)]); q = random.Random(7)
    for rx in (-.62, .0, .62):
        for k in range(18):
            x = rx + q.uniform(-.13, .13); y = .50 + q.uniform(-.06, .06); m = T.rubber(P.CABLES["blue" if q.random() < .8 else "grey"], .42); cable([(x - q.uniform(.15, .4), y, 2.445), (x - .06, y, 2.455), (x, y, 2.40), (x + q.uniform(-.02, .02), y + .02, 2.2), (x, y, 2.0)], .0033, m, 6)
        box(.34, .05, .006, T.plastic((.03, .03, .03)), (rx, .50, 2.24), b=.001)
    area(1.5, 1.2, 16, (-.5, -2.6, 1.5), (.3, 0, .6), (.93, .97, 1))
    # bits left by the installers
    S.carton(.46, .34, .24, (-1.35, -.45, 0), 14, seed=4, open_=True); ob(tube_me(coil(.13, 6, .0066, (-.98, -.92, 0)), .0033, 6), T.rubber(P.CABLES["blue"], .42)); ob(tube_me(coil(.11, 4, .0066, (-1.36, -.45, .16)), .0033, 6), T.rubber(P.CABLES["yellow"], .42)); S.drill((-.58, -.95, 0), 65); S.bits(30, -.9, .3, -.9, -.1, T.rubber(P.CABLES["blue"], .42), (.004, .012))
    box(.62, .28, .75, T.coated((.62, .63, .63), .3), (2.7, 2.2, 1.9), b=.02)
    camera((-.62, -1.72, 1.52), (.24, .06, 1.30), 25, roll=-.7, fstop=5.6, focus=1.75)
