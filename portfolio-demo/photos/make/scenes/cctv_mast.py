"""New camera mast at the edge of the campus, seen from below against the sky; the junction box is still open."""
from ..kit import *
from .. import mats as T, rooms as B, site as S, outdoor as O

SIZE = (960, 1200)
SEED = 23
DEVELOP = dict(temp=.10, ev=.05, sat=1.28, contrast=1.6, shadows=.3)
BOUNCES = 2


def mast(h=5.6):
    """Tapered galvanised column with a door, base plate, cross arm, three cameras, a flood light and the open box."""
    ga = T.galv((.50, .515, .53), .40); st = T.steel(.3); wh = T.coated((.66, .67, .67), .35)
    lathe([(0, 0), (.098, 0), (.098, .9), (.090, .96), (.062, h), (0, h + .01)], ga, seg=48); box(.42, .42, .022, ga, (0, 0, 0), b=.003, c=False)
    for a in (45, 135, 225, 315):
        x, y = .165 * math.cos(rad(a)) * 1.2, .165 * math.sin(rad(a)) * 1.2; cyl(.012, .09, st, (x, y, 0)); cyl(.022, .018, st, (x, y, .022), seg=6)
        prism([(0, 0), (.10, 0), (0, .16)], .010, ga, (.093 * math.cos(rad(a)), .093 * math.sin(rad(a)), .022), (90, 0, a))
    for z in (4.05, 4.95):    # clamps
        cyl(.082, .06, ga, (0, 0, z)); box(.24, .02, .055, ga, (0, -.075, z)); [cyl(.009, .05, st, (sx * .10, -.085, z + .028), (90, 0, 0), seg=6) for sx in (-1, 1)]
    box(1.9, .06, .06, ga, (0, -.11, 4.95), b=.004); bar((-.62, -.11, 4.94), (-.05, -.09, 4.40), .035, .02, ga); bar((.62, -.11, 4.94), (.05, -.09, 4.40), .035, .02, ga)
    O.cctv((-.86, -.36, 4.90), 24, 16); O.cctv((.84, -.36, 4.90), -32, 12)
    with Group((0, -.12, 5.30), 0):
        O.cctv((0, -.42, -.02), 0, kind="dome")
    # flood light on its bracket, lightning rod
    with Group((.42, -.17, 4.98), -14, (-24, 0, 0)):
        box(.30, .06, .22, T.coated((.035, .037, .04), .4), (0, 0, .05), b=.012); plane(.25, .17, T.glass((.95, .96, .95), .02, .2), (0, -.032, .16), (90, 0, 0)); box(.24, .004, .16, T.steel(.2), (0, -.028, .08), b=0)
    rod((0, 0, h), (0, 0, h + .75), .007, st)
    # box with an open door and what is inside
    with Group((0, -.10, 2.45), 0):
        W, H, D = .42, .56, .20
        for a in ((W, .004, H, (0, -.002, 0)), (W, D, .004, (0, -D / 2, 0)), (W, D, .004, (0, -D / 2, H)), (.004, D, H, (-W / 2, -D / 2, 0)), (.004, D, H, (W / 2, -D / 2, 0))):
            box(*a[:3], wh, a[3], b=.001)
        box(W - .06, .003, H - .06, ga, (0, -.02, .03), b=0); box(.17, .07, .11, T.plastic((.03, .032, .036)), (-.07, -.06, .36), b=.004); box(.10, .06, .13, T.plastic((.62, .63, .62)), (.10, -.055, .35), b=.004); box(.32, .012, .035, T.steel(.3), (0, -.035, .22), b=.001)
        for i in range(7):
            box(.024, .05, .085, T.plastic((.66, .67, .66) if i % 3 else (.03, .10, .30)), (-.11 + i * .032, -.055, .195), b=.002)
        for i in range(5):
            tube([(-.12 + i * .05, -.06, .20), (-.12 + i * .05, -.085, .12), (-.10 + i * .045, -.07, .01)], .0045, T.rubber([(.02, .02, .022), (.03, .16, .42), (.6, .6, .58)][i % 3]), bend=.03)
        with Group((-W / 2, -D, 0), -118):
            box(W, .012, H, wh, (W / 2, 0, 0), b=.003); box(W - .05, .006, H - .05, wh, (W / 2, .008, .025), b=.002)
        for i in range(4):
            x = -.13 + i * .085; cyl(.016, .03, T.plastic((.03, .03, .032)), (x, -.10, -.028)); tube(spl([(x, -.10, -.02), (x * .8, -.10, -.18), (x * .3, -.03, -.42), (x * .15, -.012 + .0, -.8)], 6), .0065, T.rubber([(.02, .02, .022), (.02, .02, .022), (.03, .16, .42), (.03, .16, .42)][i]))
    # cables up the outside with ties, one coil still to be connected
    for i in range(3):
        cable([(-.03 + i * .022, -.088, 3.0), (-.03 + i * .022, -.086, 3.6), (-.03 + i * .022, -.082, 4.3), (-.03 + i * .02, -.105, 4.85), ((-.5, .5, .02)[i], -.15, 4.99), ((-.80, .78, .02)[i], -.16, 5.0)], .0055, T.rubber((.022, .022, .024)))
    for z in (3.2, 3.6, 4.0, 4.4):
        cyl(.088 - z * .003, .007, T.plastic((.03, .03, .03)), (0, 0, z), b=.001)
    ob(tube_me(coil(.13, 7, .008, (0, 0, 0)), .0045, 7), T.rubber((.03, .16, .42), .42), (.10, -.36, 2.42), (74, 0, 12)); rod((.10, -.20, 2.56), (.10, -.38, 2.56), .004, st)


def build():
    O.sky(34, 205, clouds=.95, sun_w=5.2, strength=.12, cover=.46, seed=3.1, sun_c=(1, .91, .77))
    pave = T.floor_tile((.40, .37, .32), .30, .006, .75, .10, .6, (.22, .21, .19)); box(400, 400, .1, pave, (0, 100, -.1), b=0); box(1.0, 1.0, .12, T.concrete((.46, .45, .42), .85, 1, .5, .3), (0, 0, 0), b=.02)
    with Group((0, 0, .12), 14):
        mast()
    b1 = O.building(30, 13, 4, 9, (.52, .44, .34), (.62, .58, .50), seed=4); b2 = O.building(40, 14, 3, 12, (.56, .53, .47), (.40, .25, .17), seed=2)
    b1.put((-17.5, 17, 0), 74); b2.put((26, 52, 0), -10)
    t = [O.tree(8.5, 3.6, 42000, seed=5, c=(.060, .090, .038), leaf=.17, clumps=44), O.tree(7.2, 3.2, 42000, seed=6, c=(.070, .095, .038), leaf=.16, clumps=40)]
    for i, (x, y) in enumerate(((12, 38), (17, 42), (24, 44), (6.5, 46), (30, 40))):
        t[i % 2].put((x, y, 0), i * 71, rr(.8, 1.1))
    O.haze(420, (.70, .77, .87), .82)
    camera((.66, -3.05, 1.42), (-.04, 0, 3.98), 32, roll=1.2, fstop=8, focus=3.9)
