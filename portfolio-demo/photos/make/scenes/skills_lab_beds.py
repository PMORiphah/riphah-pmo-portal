"""Clinical skills lab nearly ready: four ward beds with their mattresses still in plastic, a manikin, boxes on the floor."""
from ..kit import *
from .. import mats as T, rooms as B, site as S, med as H

SIZE = (1200, 800)
SEED = 11
DEVELOP = dict(ev=.05, temp=.24)
WALL, SAGE = (.70, .705, .67), (.40, .47, .42)
CEIL = 2.80


def shell(curtains=True):
    """The room of the three skills-lab pictures: X from -3.6 to 3.6, Y from -3 to 10.2, windows on the left."""
    X0, X1, Y0, Y1 = -3.6, 3.6, -3.0, 10.2
    box(X1 - X0 + .4, Y1 - Y0 + .4, .1, T.vinyl((.40, .455, .47), (.29, .34, .36), .20, .30, 1.0, 2.0), (0, (Y0 + Y1) / 2, -.1), b=0)
    wm = T.paint(WALL, .5, .18); wins = [(-1.2, .9), (2.0, 4.1), (5.2, 7.3), (8.2, 9.6)]
    B.wall("x", X0, Y0, Y1, 3.2, wm, [(a, b, .95, 2.45) for a, b in wins], .22, out=-1); B.wall("x", X1, Y0, Y1, 3.2, wm, out=1); B.wall("y", Y0, X0, X1, 3.2, wm, out=-1)
    B.wall("y", Y1, X0, X1, 3.2, wm, [(-1.55, .15, 0, 2.15)], out=1)
    return X0, X1, Y0, Y1, wins


def above(X0, X1, Y0, Y1):
    """What the open ceiling shows: slab, a duct, pipes, cable tray, loose ends hanging down."""
    box(X1 - X0, Y1 - Y0, .1, T.concrete((.22, .215, .2)), (0, (Y0 + Y1) / 2, 3.35), b=0); box(.5, Y1 - Y0, .3, T.galv(), (-1.2, (Y0 + Y1) / 2, 3.03), b=.004)
    for x, r, m in ((-.65, .028, T.coated((.45, .05, .04))), (-.5, .02, T.copper()), (-.42, .02, T.copper())):
        rod((x, Y0, 3.12), (x, Y1, 3.12), r, m)
    for k, (x, y, d) in enumerate(((-1.62, 3.5, .34), (-1.35, 3.72, .22), (-.95, 3.45, .42))):
        cable([(x - .1, y + .3, 3.1), (x, y + .05, 3.0), (x + .02, y, 2.8), (x + .05 * (-1) ** k, y - .02, 2.8 - d)], .004, T.rubber([(.6, .6, .58), (.03, .12, .3), (.6, .6, .58)][k], .4))


def windows(X0, wins, out="campus", drops=(.35, .75, .3, .9), power=9):
    for (a, b), d in zip(wins, drops):
        B.window(b - a, 1.5).put((X0, (a + b) / 2, .95), 90); B.roller_blind(b - a - .02, d, T.fabric((.60, .60, .55), scale=.5, sheen=.05, trans=.4)).put((X0 + .05, (a + b) / 2, 2.49), 90)
        B.daylight("x", X0 + .10, (a + b) / 2, .95 + (1.5 - d) / 2, b - a - .1, 1.45 - d, 75 * (1.5 - d))
    B.backdrop(B.outside(out, 1400, 500, 5), 26, 7.5, power, (X0 - 6, 4, 2.2), (90, 0, 90))


def build():
    X0, X1, Y0, Y1, wins = shell(); windows(X0, wins)
    lamps = [(i, j) for i in (2, 5, 9) for j in (2, 6, 10, 14, 18)]; dead = [(2, 6), (2, 10), (5, 14)]
    cs = B.grid_ceiling(X0, X1, Y0, Y1, CEIL, [l for l in lamps if l not in dead], vents=[(7, 9), (3, 16)], missing=[(3, 10), (4, 10), (3, 11)], off=dead, power=9); B.lamps_light([c for c in cs if not any(abs(c[0] - (X0 + (i + .5) * .6)) < .1 and abs(c[1] - (Y0 + (j + .5) * .6)) < .1 for i, j in dead)], CEIL, 11); above(X0, X1, Y0, Y1)
    sun(5.5, 31, 262, (1, .90, .76), .7)
    prot = T.coated((.60, .62, .60), .38)
    # the bed wall: timber-look panels, protective rail, bedhead units, lights
    wd = T.wood((.52, .38, .25), (.40, .27, .165), .42, .75, "Z", vary=.05); Y = [1.15, 3.55, 5.95, 8.35]
    tr = H.trunking(1.9, [(-.80, "power2"), (-.62, "power2"), (-.40, "o2"), (-.27, "air"), (-.14, "vac"), (.10, "call"), (.30, "data"), (.55, "power2"), (.75, "power1")])
    for y in Y:
        box(.022, 2.0, 1.95, wd, (X1 - .011, y, .35), b=.002); tr.put((X1 - .022, y, 1.42), -90); box(.03, 1.9, .16, prot, (X1 - .035, y, .62), b=.008)
    for a, b in zip([Y0] + [y + 1.0 for y in Y], [y - 1.0 for y in Y] + [Y1]):
        if b - a > .05:
            box(.018, b - a, .2, prot, (X1 - .009, (a + b) / 2, .75), b=.006)
    B.skirting("x", X1, Y0, Y1, T.vinyl((.30, .35, .37), dust=.1), .1, .01, -1); B.skirting("x", X0, Y0, Y1, T.vinyl((.30, .35, .37), dust=.1), .1, .01, 1); B.skirting("y", Y1, X0, X1, T.vinyl((.30, .35, .37), dust=.1), .1, .01, -1, [(-1.65, .25)])
    # end wall: double door, screen, hand basin
    for s in (-1, 1):
        B.door(.83, 2.1, T.wood((.50, .36, .23), (.38, .26, .155), .38, .7, "Z"), glass=True, hinge=s, swing=0 if s < 0 else 22).put((-.70 + s * .42, Y1 - .02, 0))
    slab(1.45, .84, .05, .012, T.black_steel(), (1.75, Y1 - .05, 1.62), (90, 0, 0), b=.004); plane(1.41, .80, T.dark_screen(), (1.75, Y1 - .102, 1.62)); 
    # beds
    beds = [H.bed(back=b, wrapped=True, rails=r, seed=i) for i, (b, r) in enumerate(((0, ("up", "down")), (34, ("down", "up")), (0, ("up", "up")), (18, ("up", "down"))))]
    for i, (b, y) in enumerate(zip(beds, Y)):
        b.put((X1 - 1.28 + (.05, 0, -.07, .02)[i], y + (.03, -.02, .04, 0)[i], 0), -90 + (1.5, -.8, 2.2, -1)[i])
    H.manikin((X1 - 1.28, Y[1] - .02, .682), -90.8, back=34, blanket=T.fabric((.16, .33, .40), (.62, .68, .68), 1.0, .3, .95, .25))
    # tracks and curtains
    cm = T.fabric((.30, .47, .46), (.24, .39, .40), .9, .25, .9, .3, .25)
    for i, y in enumerate(Y):
        xf = X1 - 2.75
        H.track([(X1 - .05, y - 1.17), (xf, y - 1.17), (xf, y + 1.17), (X1 - .05, y + 1.17)], 2.42, [(xf + .3, y - 1.17), (xf, y), (xf + .3, y + 1.17), (X1 - .9, y - 1.17)], CEIL)
        if i != 1:
            H.curtain([(X1 - .12, y + 1.17), (X1 - .62, y + 1.17)], 2.40, .32, cm, .075, .055, .45, seed=i)
        else:
            H.curtain([(xf + .1, y + 1.17), (xf + .75, y + 1.17)], 2.40, .32, cm, .08, .05, .45, seed=i)
    # equipment
    H.monitor((X1 - .36, Y[1] + .62, 1.78), -90 + 14, seed=3, tilt=-6); H.arm([(X1 - .03, Y[1] + .80, 1.70), (X1 - .20, Y[1] + .74, 1.70), (X1 - .27, Y[1] + .64, 1.70)], .02)
    H.locker((X1 - .32, Y[0] + 1.0 - .1, 0), -90, film=True); H.locker((X1 - .32, Y[2] - .98, 0), -92); H.overbed_table((.75, Y[1] + .1, 0), 84); H.iv_pole((X1 - .45, Y[2] + .82, 0)); H.iv_pole((X1 - .5, Y[0] - .75, 0), 1.75)
    H.stool((.25, 5.3, 0)); H.stool((-.2, 6.6, 0))
    # boxes and leftovers of the delivery
    S.carton(.62, .46, .42, (-1.95, 2.35, 0), 14, seed=1); S.carton(.50, .40, .34, (-1.98, 2.36, .42), -6, seed=2); S.carton(.58, .44, .40, (-1.35, 1.35, 0), -22, open_=True, inside=S.packing, seed=3); S.carton(.9, .5, .3, (-2.75, 4.4, 0), 86, seed=4); S.carton(.7, .5, .45, (-2.8, 5.6, 0), 93, seed=5); S.carton(.45, .35, .3, (-2.85, 5.55, .45), 80, seed=6)
    S.crumpled(.24, (-.62, 1.9, 0), T.sheeting(.35), 2, .5); S.crumpled(.16, (-1.95, 3.3, 0), T.sheeting(.35), 5, .5); S.paper_roll((-.95, 2.75, 0), 62, .55, .06, T.sheeting(.6, .15))
    slab(.55, .75, .008, .01, T.card(), (.35, 1.25, 0), 31); slab(.42, .5, .006, .01, T.card(), (-.35, 2.95, 0), -12)
    S.ladder((-2.5, 7.4, 0), 70, 1.9); S.helmet((-1.98, 2.38, .76), 40, (.72, .70, .66)); S.bits(60, -2.5, 1.2, .6, 4.5, T.foam(), (.004, .014))
    camera((-1.25, -1.05, 1.52), (1.02, 4.4, 1.0), 25, roll=-.7, fstop=8, focus=4.4)
