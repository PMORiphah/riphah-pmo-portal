"""Admissions office: the service counters are half built, the finished one still under its blue film."""
from ..kit import *
from .. import mats as T, rooms as B, site as S, props as P

SIZE = (1200, 800)
SEED = 37
DEVELOP = dict(temp=.12, ev=.02, sat=1.28, contrast=1.58)
W, D = 1.62, .78


def counter(state=2):
    """One service place, visitors in front (-Y). 0 = timber frame, 1 = boarded, 2 = finished with film on top and front."""
    ply = T.ply(); st = T.wood((.62, .47, .30), (.50, .36, .21), .75, .9, "Z"); sx = T.wood((.62, .47, .30), (.50, .36, .21), .75, .9, "X"); wd = T.wood((.50, .35, .22), (.37, .25, .15), .42, .7, "X", vary=.05); al = T.alu(.3)
    with Asset("counter") as A:
        for s in (-1, 1):
            box(.022, D, 1.04, ply, (s * (W / 2 - .02), D / 2, 0), b=.001)
        if state == 0:
            for z in (0, .34, .70, 1.0):
                box(W - .06, .045, .045, sx, (0, .04, z), b=.002); box(W - .06, .045, .045, sx, (0, D - .05, z), b=.002) if z < .72 else None
            for k in range(4):
                box(.045, .045, 1.0, st, (-W / 2 + .10 + k * (W - .20) / 3, .04, .0), b=.002)
            for k in range(3):
                box(.045, D - .1, .045, st, (-W / 2 + .14 + k * (W - .28) / 2, D / 2, .70), b=.002)
        else:
            box(W - .06, .018, .98, ply, (0, .02, .02), b=.001); box(W - .06, D - .22, .022, ply, (0, D / 2 + .10, .72), b=.001); box(W, .34, .022, ply, (0, .12, 1.04), b=.001)
            for k in range(9):
                for z in (.05, .5, .95):
                    ob(cyl_me(.004, .001, 0, 8), T.steel(.4), (-W / 2 + .12 + k * .17, .0105, z), (90, 0, 0))
        if state == 2:
            n = 26     # vertical timber slats, then the top and the shelf for the visitor
            sl = T.wood((.50, .35, .22), (.37, .25, .15), .42, .7, "Z", vary=.12); box(W, .012, 1.0, T.felt((.03, .032, .034)), (0, .004, .04), b=0)
            for k in range(n):
                box(.036, .024, .98, sl, (-W / 2 + .032 + k * (W - .064) / (n - 1), -.012, .05), b=.003)
            tp = T.plastic((.66, .665, .65), .18); slab(W + .004, .46, .034, .008, tp, (0, .12, 1.062), b=.004); box(W - .1, .43, .0012, T.film_flat(veil=.16, blue=True), (0, .12, 1.0965), b=0); box(.24, .001, .18, T.film_flat(veil=.16, blue=True), (W / 2 - .30, -.111, .93), b=0)
            box(W, .012, .055, T.emit((1, .86, .66), 5), (0, -.09, 1.02), b=0) if False else None; box(W - .08, D - .24, .028, tp, (0, D / 2 + .10, .742), b=.003)
            box(W, .06, .08, T.steel(.3), (0, .02, 0), b=.003)
    return A


def screen_(w=1.5, h=.86, film=True):
    """Glass screen with a speaking slot in two clamps."""
    al = T.steel(.28); g = T.glass((.93, .965, .955), .0, .02)
    with Asset("gscr") as A:
        box(w, .010, h - .16, g, (0, 0, .16), b=.001)
        for s in (-1, 1):
            box(.05, .045, .20, al, (s * (w / 2 - .14), 0, 0), b=.004)
        if film:
            box(w - .02, .0012, h - .18, T.film_flat(veil=.045, blue=True), (0, -.006, .17), b=0)
            for s in (-1, 1):
                box(.018, .0016, h - .18, T.plastic((.05, .22, .42), .3), (s * (w / 2 - .02), -.0068, .17), b=0)
    return A


def build():
    X0, X1, Y0, Y1, Z = -5.2, 5.0, -3.6, 6.4, 3.0; wl = T.paint((.71, .705, .675), .5, .15); dkw = T.paint((.055, .12, .16), .5, .06)
    fl = T.floor_tile((.47, .455, .42), .60, .003, .16, .06, .5, (.33, .32, .30)); box(10.6, 10.4, .1, fl, (-.1, 1.4, -.1), b=0); wins = [(-2.6, -.4), (.8, 3.0), (4.0, 5.8)]
    B.wall("x", X0, Y0, Y1, 3.5, wl, [(a, b, .5, 2.6) for a, b in wins], .22, out=-1); B.wall("x", X1, Y0, Y1, 3.5, wl, out=1); B.wall("y", Y1, X0, X1, 3.5, dkw, [(3.2, 4.2, 0, 2.15)], out=1); B.wall("y", Y0, X0, X1, 3.5, wl, out=-1)
    B.backdrop(B.outside("campus", 1600, 700, 8, pale=.6), 26, 10, 10, (X0 - 6, 2, 2.4), (90, 0, 90)); sun(5.0, 31, 288, (1, .90, .74), .7)
    for a, b in wins:
        B.window(b - a, 2.1, T.coated((.05, .055, .06), .35), panes=2, transom=.4, handles=False).put((X0, (a + b) / 2, .5), 90); B.daylight("x", X0 + .1, (a + b) / 2, 1.55, b - a - .1, 2.0, 150)
    cs = B.grid_ceiling(X0, X1, Y0, Y1, Z, [(i, j) for i in (3, 8, 13) for j in (3, 9, 13)], vents=[(6, 6), (11, 6)], missing=[(5, 8), (6, 8), (7, 8), (7, 9), (9, 8), (10, 8), (12, 8)], power=7); B.lamps_light(cs, Z, 14); box(10, 10, .1, T.concrete((.24, .235, .22)), (0, 1.4, 3.55), b=0)
    # counters in a row, a bulkhead above them with its row of round lamps, wires where lamps are still missing
    c0, c1, c2 = counter(0), counter(1), counter(2); gs = screen_(); y = 2.1; xs = [-3.05, -1.40, .25, 1.90]
    for x, c in zip(xs, (c2, c2, c1, c0)):
        c.put((x, y, 0), 0)
    for x in xs[:2]:
        gs.put((x, y + .20, 1.096), 0)
    gy = T.gypsum(); st = T.galv(); box(6.7, 1.0, .42, T.filler(), (-.58, y + .3, 2.58), b=.004)
    for k in range(9):
        x = -3.6 + k * .74
        if k < 6:
            lathe([(0, -.004), (.05, -.004), (.062, -.006), (.066, 0), (0, 0)], T.coated((.72, .72, .71), .3), (x, y + .1, 2.58), seg=28); ob(cyl_me(.048, .002, 0, 24), T.emit((1, .90, .74), 14), (x, y + .1, 2.571)); spot(26, (x, y + .1, 2.56), (x, y + .02, 1.0), (1, .90, .74), 74, .6)
        else:
            cyl(.046, .003, T.plastic((.02, .02, .02)), (x, y + .1, 2.5785), seg=24); [cable([(x + .01 * i, y + .1, 2.59), (x + .02 * i, y + .09, 2.50), (x + .04 * i - .02, y + .06, 2.40)], .0035, T.rubber([(.45, .05, .03), (.03, .12, .35), (.55, .50, .05)][i]), 6) for i in range(3)]
    for x in (-3.9, -1.7, .5, 2.7):
        rod((x, y + .3, 3.0), (x, y + .3, 3.5), .005, st)
    # behind: slat wall, number display, work desks and chairs still in film
    sl = T.wood((.50, .35, .22), (.37, .25, .15), .42, .7, "Z", vary=.12)
    for k in range(52):
        box(.045, .03, 2.9, sl, (-4.9 + k * .085, Y1 - .02, .1), b=.003)
    slab(1.35, .80, .05, .015, T.plastic((.02, .02, .022), .25), (1.35, Y1 - .05, 2.05), (90, 0, 0), b=.006); plane(1.30, .75, T.dark_screen(), (1.35, Y1 - .102, 2.05), (90, 0, 0)); B.door(.95, 2.12, T.wood((.45, .32, .20), (.34, .23, .14), .4, .7, "Z"), glass=True).put((3.7, Y1, 0))
    fm = T.sheeting(.5)
    for x, r in ((-3.0, 160), (-1.3, 200)):
        P.task_chair((x, y + 1.35, 0), r, (.05, .12, .15))
    for x in xs[:2]:
        slab(.52, .33, .03, .01, T.plastic((.03, .03, .032), .35), (x + .30, y + .62, 1.0), (90, 0, 0), b=.005); bar((x + .30, y + .66, .77), (x + .30, y + .66, .98), .05, .02, T.alu(.3)); slab(.22, .16, .012, .01, T.alu(.3), (x + .30, y + .64, .772), b=.002)
    # cables out of the floor for the last place, boards, clamps, sawhorses, tools
    for i in range(6):
        cable([(1.55 + i * .03, y + .50, 0), (1.56 + i * .03, y + .5, .12), (1.62 + i * .05, y + .42 - i * .02, .30), (1.75 + i * .05, y + .34, .18), (1.9 + i * .03, y + .25 - i * .04, .012)], .004, T.rubber([(.03, .16, .42), (.6, .6, .57), (.02, .02, .022)][i % 3]), 8)
    hs = T.wood((.58, .42, .25), (.44, .30, .17), .7, .9, "X")
    with Group((2.75, .25, 0), 14):      # board on two trestles
        for s in (-.62, .62):
            box(.07, .82, .07, hs, (s, 0, .70), b=.003)
            for a in (-1, 1):
                for b in (-1, 1):
                    bar((s + b * .015, a * .30, .70), (s + b * .20, a * .38, 0), .06, .03, hs, .002)
        box(1.95, .72, .034, T.plastic((.66, .665, .65), .2), (0, 0, .77), b=.003); box(1.9, .70, .001, T.film_flat(veil=.16, blue=True), (0, 0, .8045), b=0); S.drill((-.35, .05, .806), 70); S.spirit_level((.25, .22, .806), 6, .6); [cyl(.030, .055, T.plastic([(.03, .10, .30), (.55, .40, .03)][k % 2]), (.55 + k * .08, -.12, .806), seg=20) for k in range(2)]
        box(.30, .07, .06, T.plastic((.05, .05, .055)), (.05, -.15, .806), 30, b=.01)
    for k in range(7):
        box(1.22, .016, 1.9, T.ply() if k % 3 else T.plastic((.66, .665, .65), .3), (4.0, 3.05 + k * .034, .02), (-10 - k * .1, 0, -64), b=.001)
    S.carton(.62, .5, .42, (-4.35, .15, 0), 10, seed=3); S.carton(.5, .4, .32, (-4.35, .15, .42), -8, seed=6, open_=True, inside=S.packing); S.carton(1.55, .22, .95, (-4.75, 1.6, 0), 86, seed=8); S.floor_paper(-3.7, 2.4, .1, 1.98); S.tool_bag((.95, 1.15, .012), 24); S.bucket((1.60, 1.40, .012), 20, (.03, .03, .035)); S.bits(170, -.6, 3.6, -.9, 2.0, T.wood(), (.003, .02), z=.012); S.dust_heap((2.4, -.55, 0), .16, .035, T.wood((.62, .47, .30)), 3); S.cable_reel((-.35, .55, .012), 34); cable([(-.3, .5, .03), (.3, .25, .02), (1.2, .15, .012), (2.2, .35, .012), (2.4, .2, .4), (2.42, .28, .80)], .005, T.rubber((.55, .13, .02)), 12)
    for k in range(5):
        box(1.6, .036, .024, sl, (-1.7 + rr(-.1, .1), .75 + k * .05, .012), rr(-2, 2) + 5, b=.003)
    camera((-.45, -2.95, 1.56), (.12, 2.6, 1.10), 25, roll=.5, fstop=8, focus=4.8)
