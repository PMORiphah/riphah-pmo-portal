"""Examination hall: row after row of new desks, some still in film, morning sun from the high windows."""
from ..kit import *
from .. import mats as T, rooms as B, site as S, props as P

SIZE = (1200, 750)
SEED = 41
DEVELOP = dict(temp=.16, ev=.05)


def build():
    X0, X1, Y0, Y1, Z = -8.6, 8.6, -4.0, 30.0, 6.6
    wl = T.paint((.71, .69, .635), .55, .15); lo = T.wood((.50, .35, .22), (.38, .25, .15), .42, .7, "Z", vary=.05); fl = T.floor_tile((.50, .47, .42), .60, .002, .10, .06, .10, (.36, .34, .30), veins=.12, vein_c=(.34, .29, .23))
    box(X1 - X0 + .6, Y1 - Y0, .1, fl, (0, (Y0 + Y1) / 2, -.1), b=0); wins = [(-3 + i * 4.1, -3 + i * 4.1 + 2.9) for i in range(8)]
    for x, s in ((X0, -1), (X1, 1)):
        B.wall("x", x, Y0, Y1, Z, wl, [(a, b, 2.7, 5.6) for a, b in wins], .35, out=s); box(.03, Y1 - Y0, 1.25, lo, (x - s * .015, (Y0 + Y1) / 2, 0), b=.002); box(.05, Y1 - Y0, .05, T.wood((.36, .24, .14), (.26, .16, .09), .4), (x - s * .02, (Y0 + Y1) / 2, 1.25), b=.004)
        for a, b in wins:
            B.window(b - a, 2.9, T.coated((.62, .63, .63), .3), panes=3, transom=.8, handles=False, sill=False).put((x, (a + b) / 2, 2.7), 90 if s < 0 else -90)
            B.daylight("x", x - s * .12, (a + b) / 2, 4.1, b - a, 2.7, 210 if s < 0 else 330, -s)
            box(.38, .55, Z, wl, (x - s * .10, a - .6, 0), b=.01)
    B.backdrop(B.outside("sky"), 44, 14, 13, (X0 - 8, 13, 5), (90, 0, 90)); B.backdrop(B.outside("trees", 1800, 600, 5), 44, 14, 14, (X1 + 8, 13, 5), (90, 0, -90)); sun(9.0, 37, 74, (1, .90, .75), .6)
    B.wall("y", Y1, X0, X1, Z, wl, out=1); B.wall("y", Y0, X0, X1, Z, wl, out=-1)
    # end wall: stage, screen, doors
    box(11, 2.6, .55, lo, (0, Y1 - 1.3, 0), b=.01); box(11, 2.6, .03, T.planks((.46, .30, .17), (.32, .20, .11), axis="X"), (0, Y1 - 1.3, .55), b=.004); slab(5.2, 2.95, .06, .02, T.plastic((.76, .77, .77), .5), (0, Y1 - .10, 3.45), (90, 0, 0), b=.01)
    for s in (-1, 1):
        B.door(1.0, 2.15, T.wood((.36, .23, .13), (.25, .15, .08), .4, .7, "Z")).put((s * 7.0, Y1 - .02, 0)); surf(lambda u, v: (s * (3.4 + u * 1.5), Y1 - .30 + .08 * math.sin(u * 40), .58 + v * 4.6), 90, 4, T.fabric((.20, .035, .035), sheen=.5)) if False else None
    # ceiling: steel beams, boards, lamps
    box(X1 - X0, Y1 - Y0, .1, T.paint((.70, .70, .67), .8, 0), (0, (Y0 + Y1) / 2, Z), b=0); bm = T.coated((.60, .61, .61), .4)
    for i in range(9):
        y = -3.2 + i * 4.1; box(X1 - X0, .22, .50, bm, (0, y, Z - .5), b=.01)
    for i in range(8):
        for x in (-5.4, -1.8, 1.8, 5.4):
            y = -1.15 + i * 4.1; box(.32, 1.3, .07, T.coated((.70, .71, .71), .3), (x, y, Z - .75), b=.01); box(.26, 1.22, .006, T.led_panel((1, .97, .92), 10), (x, y, Z - .756), b=0)
            for dy in (-.5, .5):
                rod((x, y + dy, Z - .68), (x, y + dy, Z), .003, bm, 6)
            if i % 2 == 0:
                area(.3, 1.2, 60, (x, y, Z - .77), (x, y, 0), (1, .96, .90), 150)
    # desks and chairs, slightly out of line as in life
    dk = [P.exam_desk((.60, .45, .30), (.09, .095, .10)), P.exam_desk((.60, .45, .30), (.09, .095, .10), film=True)]; ch = [P.poly_chair((.035, .115, .27), (.09, .095, .10)), P.poly_chair((.035, .115, .27), (.09, .095, .10), film=True)]; q = random.Random(9)
    cols = [-6.6, -5.05, -3.5, -1.95, 1.05, 2.60, 4.15, 5.70, 7.1]
    for j in range(17):
        for i, x in enumerate(cols):
            y = .9 + j * 1.48; f = 1 if (j < 5 and i in (6, 7, 8) and q.random() < .8) or q.random() < .04 else 0; dx, dy = q.gauss(0, .014), q.gauss(0, .018); dk[f].put((x + dx, y + dy, 0), q.gauss(0, .8))
            if not (j == 0 and i in (7,)):
                ch[1 if f and q.random() < .7 else 0].put((x + dx + q.gauss(0, .025), y - .50 + q.gauss(0, .05), 0), q.gauss(0, 4))
    # not finished: stacked chairs, cartons, a trolley of desk tops, cleaning machine
    for k in range(7):
        ch[0].put((7.75, -1.15 + k * .012, k * .062), 78 + q.gauss(0, 1.0))
    for k in range(6):
        ch[0].put((7.1, -1.5 + k * .012, k * .062), 84 + q.gauss(0, 1.0))
    S.carton(.86, .60, .16, (5.6, -1.2, 0), 8, seed=1); S.carton(.86, .60, .16, (5.62, -1.18, .16), 5, seed=2); S.carton(.86, .60, .16, (5.58, -1.22, .32), 11, seed=3); S.carton(.6, .5, .4, (4.6, -1.0, 0), -20, seed=4, open_=True, inside=S.packing)
    camera((-.42, -2.75, 1.66), (.62, 9.0, 1.25), 25, roll=.5, fstop=8, focus=6)
