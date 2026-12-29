"""Corridor with its ceiling open: trays and blue data cables going in above the doors."""
from ..kit import *
from .. import mats as T, rooms as B, site as S, props as P

SIZE = (960, 1200)
SEED = 61
DEVELOP = dict(temp=.06, ev=-.02, sat=1.28, contrast=1.6)


def build():
    X0, X1, Y0, Y1, Z = -1.25, 1.25, -2.4, 19.0, 2.62; wl = T.paint((.66, .655, .61), .5, .3); lo = T.paint((.30, .40, .46), .42, .35)
    box(2.9, Y1 - Y0 + .3, .1, T.vinyl((.42, .43, .42), (.30, .31, .31), .15, .28, 1.0, 1.25, "X"), (0, (Y0 + Y1) / 2, -.1), b=0); doors = [(1.6, 2.6), (6.0, 7.0), (10.4, 11.4), (14.6, 15.6)]; dl = [(3.4, 4.4), (8.4, 9.4), (12.8, 13.8)]
    for x, s, D in ((X0, -1, dl), (X1, 1, doors)):
        B.wall("x", x, Y0, Y1, 3.5, wl, [(a, b, 0, 2.14) for a, b in D], .16, out=s); e = Y0
        for a, b in D + [(Y1, Y1)]:   # painted dado between the doors with a wooden rail
            if a - .06 > e:
                box(.006, a - .06 - e, 1.05, lo, (x - s * .003, (a - .06 + e) / 2, .1), b=0); box(.028, a - .06 - e, .13, T.wood((.42, .28, .17), (.30, .19, .11), .4, .7, "Y"), (x - s * .014, (a - .06 + e) / 2, .92), b=.006)
            e = b + .06
        for a, b in D:
            B.door(b - a - .04, 2.1, T.wood((.45, .32, .20), (.34, .23, .14), .4, .7, "Z"), glass=True).put((x + s * .03, (a + b) / 2, 0), 90 if s < 0 else -90); box(.012, .22, .15, T.plastic((.10, .22, .34), .3), (x - s * .006, b + .25, 1.62), b=.002)
    B.skirting("x", X0, Y0, Y1, T.vinyl((.10, .12, .14), dust=.2), .1, .01, 1, skip=[(a - .05, b + .05) for a, b in dl]); B.skirting("x", X1, Y0, Y1, T.vinyl((.10, .12, .14), dust=.2), .1, .01, -1, skip=[(a - .05, b + .05) for a, b in doors])
    # bright window at the end
    B.wall("y", Y1, X0, X1, 3.5, wl, [(-.75, .75, .9, 2.4)], .2, out=1); B.window(1.5, 1.5, panes=2, transom=.4).put((0, Y1, .9)); B.backdrop(B.outside("campus", 900, 600, 4, pale=.7), 12, 7, 13, (0, Y1 + 5, 2.2)); B.daylight("y", Y1 - .1, 0, 1.65, 1.4, 1.4, 90, -1); box(2.9, .1, 3.5, wl, (0, Y0 - .1, 0), b=0)
    # slab, services, grid with its tiles out in the near half
    box(2.8, Y1 - Y0, .1, T.concrete((.33, .32, .30), .9, 1, .5, .3, .5), (0, (Y0 + Y1) / 2, 3.45), b=0)
    for y in (1.2, 6.2, 11.2, 16.2):
        box(2.6, .28, .22, T.concrete((.34, .33, .305), .9, 1, .5, .3, .5), (0, y, 3.23), b=.008)
    nx, ny = 4, int((Y1 - Y0) / .6); br = T.coated((.76, .76, .75), .4); tl = T.ceiling_tile(); q = random.Random(3)
    for i in range(nx + 1):
        box(.024, Y1 - Y0, .032, br, (X0 + .05 + i * .6, (Y0 + Y1) / 2, Z), b=.001)
    for j in range(ny + 1):
        box(2.5, .024, .031, br, (0, Y0 + j * .6, Z), b=.001)
    for j in range(ny):
        y = Y0 + (j + .5) * .6
        for i in range(nx):
            x = X0 + .35 + i * .6; near = y < 9.8
            if j % 5 == 2 and i == (1 if not near else 3):
                box(.56, .56, .01, T.led_panel((.96, .98, 1), 7), (x, y, Z + .012), b=0); area(.54, .54, 21, (x, y, Z - .01), (x, y, 0), (.95, .98, 1), 165)
            elif not near or (i == 0 and q.random() < .55) or (i == 3 and q.random() < .3):
                box(.588, .588, .014, tl, (x, y, Z + .01), b=.002)
    for k in range(int((Y1 - Y0) / 1.2)):
        for x in (X0 + .65, X0 + 1.85):
            rod((x, Y0 + .3 + k * 1.2, Z), (x, Y0 + .3 + k * 1.2, 3.45), .0016, br, 5)
    P.cable_tray((-.12, Y0, 2.86), (-.12, Y1, 2.86), .30, rods=3.45, ladder_=True); P.cable_tray((.42, Y0, 2.98), (.42, Y1, 2.98), .20, rods=3.45); bl = T.rubber(P.CABLES["blue"], .42); P.cable_bundle((-.12, Y0, 2.86), (-.12, 13, 2.86), 46, .26, .0036, seed=8, mats=[bl, bl, bl, bl, T.rubber(P.CABLES["grey"], .42)]); P.cable_bundle((.42, Y0, 2.98), (.42, Y1, 2.98), 9, .16, .006, seed=3, mats=[T.rubber((.02, .02, .022)), T.rubber((.6, .6, .57))])
    rod((-.72, Y0, 3.12), (-.72, Y1, 3.12), .034, T.coated((.45, .05, .035), .4)); rod((-.95, Y0, 3.05), (-.95, Y1, 3.05), .024, T.copper()); box(.40, Y1 - Y0, .22, T.galv(), (.95, (Y0 + Y1) / 2, 3.18), b=.004)
    for k in range(5):
        B.sprinkler((-.72, 1.6 + k * 3.4, Z)); rod((-.72, 1.6 + k * 3.4, Z), (-.72, 1.6 + k * 3.4, 3.1), .012, T.coated((.45, .05, .035), .4))
    # bundles let down: one hangs in a loop, one goes down the wall to a new outlet
    for k in range(13):
        o = q.uniform(-.03, .03); cable([(-.16 + o, 4.0 + o, 2.88), (-.20 + o, 3.75, 2.84), (-.30 + o * 1.5, 3.45, 2.55), (-.34 + o * 2, 3.25 + o, 2.02 - k * .012), (-.36 + o * 2, 3.05, 1.62 - k * .02), (-.30 + o * 2, 2.85 + o, 1.92 - k * .01), (-.22 + o, 2.65, 2.52), (-.14 + o, 2.4, 2.87)], .0036, bl)
    for k in range(6):
        y = 5.1 + k * .012; cable([(.0, y - .3, 2.88), (.35, y, 2.94), (.9, y, 2.93), (1.20, y, 2.80), (1.236, y, 2.5), (1.236, y + .004 * (-1) ** k, 1.6), (1.236, y, .62)], .0036, bl)
    box(.05, .09, 1.95, T.plastic((.74, .74, .72), .3), (1.226, 5.13, .60), b=.003) if False else None; B.socket((1.246, 5.13, .5), -90, 2)
    for z in (2.3, 1.7, 1.1):
        box(.012, .10, .014, T.plastic((.03, .03, .03)), (1.232, 5.13, z), b=.001)
    # below: ladder, drums of cable, tiles stacked against the wall, sheets on the floor
    S.ladder((.40, 4.6, 0), 74, 2.0, 7); sh = T.floor_tile
    for k, (x, y, r) in enumerate(((-.80, 1.05, 24), (-.86, 1.62, -8))):   # pull boxes, their cable coming out
        S.carton(.40, .24, .38, (x, y, 0), r, seed=k + 3); lathe([(.010, 0), (.026, 0), (.028, .006), (.012, .012)], T.plastic((.6, .28, .03)), (x + .02, y - .02, .38), seg=24); cable([(x + .02, y - .02, .37), (x + .03, y - .02, .52), (x + .16, y + .10, .60), (x + .30, y + .55, .22), (x + .42, y + 1.0, .012), (-.30, 2.9 + k * .1, .01), (-.36, 3.3, .3), (-.32 + k * .03, 3.4, 1.4), (-.22, 3.6, 2.6), (-.14, 3.9, 2.87)], .0036, bl)
    for k in range(9):
        box(.595, .015, .595, tl, (.86 - .0 * k, 1.55 + k * .018, .004), (-9, 0, -84), b=.002)
    S.tool_bag((.42, 2.05, 0), 60); S.cable_reel((-.72, 2.55, 0), 25); S.floor_paper(-.60, .55, .2, 7.5) ; S.bits(80, -.9, .9, .6, 5, bl, (.003, .010), z=.012); S.bits(110, -1.1, 1.1, .4, 6, T.filler((.7, .7, .68)), (.003, .014), z=.012); S.drill((.10, 1.55, .012), 30)
    camera((.28, -1.75, 1.50), (-.10, 4.2, 1.78), 24, roll=.8, fstop=6.3, focus=4.4)
