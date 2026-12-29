"""Dental clinic: a row of new chairs in plastic, the first one unwrapped."""
from ..kit import *
from .. import mats as T, rooms as B, site as S, med as H, med2 as K

SIZE = (1200, 800)
SEED = 17
DEVELOP = dict(temp=.20, ev=.0)


def build():
    X0, X1, Y0, Y1, Z = -3.3, 3.5, -2.6, 11.4, 2.85; C = (.018, .135, .135)
    wl = T.paint((.71, .72, .70), .5, .12); ac = T.paint((.10, .33, .33), .5, .1); wins = [(-.6, 1.6), (2.4, 4.6), (5.4, 7.6), (8.4, 10.6)]
    box(X1 - X0 + .4, Y1 - Y0 + .4, .1, T.vinyl((.52, .53, .50), (.40, .41, .39), .15, .24, 1.0, 2.0), (.1, 4.4, -.1), b=0); B.wall("x", X0, Y0, Y1, 3.2, wl, out=-1); B.wall("x", X1, Y0, Y1, 3.2, wl, [(a, b, .9, 2.45) for a, b in wins], .22, out=1); B.wall("y", Y1, X0, X1, 3.2, ac, out=1); B.wall("y", Y0, X0, X1, 3.2, wl, out=-1)
    for (a, b), d in zip(wins, (.25, .55, .25, .4)):
        B.window(b - a, 1.55, panes=3).put((X1, (a + b) / 2, .9), -90); B.roller_blind(b - a - .02, d, T.fabric((.60, .62, .60), scale=.5, sheen=.05, trans=.45)).put((X1 - .05, (a + b) / 2, 2.49), -90); B.daylight("x", X1 - .10, (a + b) / 2, .9 + (1.55 - d) / 2, b - a - .1, 1.5 - d, 95 * (1.55 - d), -1)
    B.backdrop(B.outside("campus", 1800, 500, 4, pale=.74), 30, 7.5, 7, (X1 + 6, 4.4, 2.2), (90, 0, -90)); sun(4.2, 34, 74, (1, .91, .78), .7)
    L = [(i, j) for i in (2, 8) for j in (2, 6, 10, 14, 18, 22)]; cs = B.grid_ceiling(X0, X1, Y0, Y1, Z, L, vents=[(5, 9), (5, 19)], power=9); B.lamps_light(cs, Z, 11)
    B.skirting("x", X1, Y0, Y1, T.vinyl((.30, .33, .33), dust=.1), .1, .012, -1); B.skirting("x", X0, Y0, Y1, T.vinyl((.30, .33, .33), dust=.1), .1, .012, 1); B.skirting("y", Y1, X0, X1, T.vinyl((.30, .33, .33), dust=.1), .1, .012, -1)
    # chairs along the windows, feet towards the aisle
    ys = [1.25, 3.75, 6.25, 8.75]; un = [K.dental_unit(C, i != 0, i, (24, 20, 26, 22)[i], lamp_on=(i == 0)) for i in range(4)]
    for i, y in enumerate(ys):
        un[i].put((1.72 + rr(-.04, .04), y + rr(-.04, .04), 0), -90 + 20 + rr(-1.5, 1.5)); K.dental_stool((1.95, y + 1.02, 0), 200 + rr(-30, 30), C)
    # half-height partitions with glass on top, cabinets
    pw = T.wood((.55, .43, .30), (.45, .33, .22), .4, .6, "X", vary=.05); al = T.alu(.3)
    for y in (0.0 - .12, 2.50, 5.0, 7.5, 10.0):
        box(1.9, .05, 1.15, pw, (X1 - .95, y, .03), b=.003); box(1.9, .012, .45, T.glass((.955, .97, .965), .0, .05), (X1 - .95, y, 1.20), b=.001); box(1.92, .06, .025, al, (X1 - .95, y, 1.18), b=.003); box(.04, .055, 1.65, al, (X1 - 1.90, y, 0), b=.003)
    cb = T.plastic((.74, .75, .74), .25); top = T.plastic((.30, .32, .32), .25)
    for i, y in enumerate(ys):   # cabinets with a hand basin along the left wall
        for k in range(4):
            box(.52, .59, .74, cb, (X0 + .27, y - .95 + k * .6, .10), b=.003); box(.02, .16, .012, T.steel(.3), (X0 + .545, y - .95 + k * .6, .76), b=.003)
        box(.58, 2.44, .035, top, (X0 + .29, y - .05, .84), b=.005); box(.35, 2.4, .62, cb, (X0 + .18, y - .05, 1.50), b=.004)
        for k in range(4):
            box(.003, .012, .60, T.plastic((.3, .3, .3)), (X0 + .356, y - .65 + (k - .0) * .6, 1.51), b=0)
        tube([(X0 + .16, y + .3, .875), (X0 + .16, y + .3, 1.12), (X0 + .34, y + .3, 1.14), (X0 + .34, y + .3, 1.06)], .011, T.chrome(.07), bend=.05); lathe([(0, .002), (.14, .002), (.17, .0), (.17, .004), (0, .004)], T.steel(.2), (X0 + .32, y + .3, .874), seg=40)
    # what is left of the unpacking
    sh = T.sheeting(.42); base = box(.30, .30, .16, T.card(), (-.55, .75, 0), b=.05); fl = box(6, 6, .02, T.card(), (0, 0, -.02), b=0); s_ = drape(1.5, 1.3, (-.55, .80, .42), sh, [base, fl], res=.035, frames=40, stiff=.35, mass=.12, crumple=.09, seed=5, rot=24, gap=.006); bpy.data.objects.remove(base); bpy.data.objects.remove(fl)
    S.carton(.78, .58, .52, (-2.05, 2.1, 0), 8, seed=3); S.carton(.60, .46, .40, (-2.1, 2.05, .52), -10, seed=5); S.carton(.62, .46, .40, (-1.75, .55, 0), -24, open_=True, inside=S.packing, seed=6); S.carton(.8, .6, .6, (-1.95, 4.9, 0), 3, seed=8); slab(.62, .9, .008, .01, T.card(), (.12, -.55, 0), 66); S.paper_roll((-1.0, 1.75, 0), 20, .6, .055, T.sheeting(.6, .2)); S.bits(50, -1.6, .6, -.4, 2.2, T.foam(), (.004, .013))
    camera((-.72, -1.95, 1.55), (1.12, 4.2, .90), 25, roll=-.6, fstop=7, focus=3.6)
