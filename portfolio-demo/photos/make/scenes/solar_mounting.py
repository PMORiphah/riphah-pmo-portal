"""The roof three weeks earlier: aluminium frames are going up, the first panels lie on them, rails and tools about."""
from ..kit import *
from .. import mats as T, rooms as B, site as S, outdoor as O
from .solar_panels import roof, campus

SIZE = (1200, 800)
SEED = 12
DEVELOP = dict(temp=.17, ev=.05, sat=1.30, contrast=1.62, grain=.005, shadows=.3)
BOUNCES = 2


def build():
    O.sky(31, 236, clouds=.95, sun_w=5.2, strength=.115, cover=.50, seed=12.3, sun_c=(1, .90, .74)); roof(); campus(seed=5); al = T.alu(.34); ga = T.galv(); pv = O.pv_panel()
    full = O.rack(8, 2, 15, pv=pv, panels=lambda i, r: (r == 0 and i > 2) or (r == 1 and i > 4)); bare = O.rack(8, 2, 15, pv=pv, panels=lambda i, r: False); some = O.rack(8, 2, 15, pv=pv, panels=lambda i, r: i < 3)
    full.put((1.0, 1.6, 0)); bare.put((9.7, 1.6, 0)); bare.put((-7.7, 1.6, 0))
    for j in range(1, 4):
        for i in range(-1, 3):
            (some if (i, j) == (2, 1) else bare).put((1.0 + i * 8.7, 1.6 + j * 5.2, 0))
    # panels waiting on a pallet, stood on edge with corner pieces and straps; two leaning on the frame
    S.pallet((-3.45, -.35, 0), 30, 2.05, 1.05)
    with Group((-3.45, -.35, .147), 30):
        for k in range(12):
            box(1.96, .034, 1.0, al, (0, -.42 + k * .048, 0), b=.002); box(1.92, .002, .96, T.plastic((.70, .71, .72), .5), (0, -.42 + k * .048 - .0175, .02), b=0)
        plane(.982, 1.942, O.pv_mat(), (0, -.4385, .5), (90, 90, 0)); plane(.982, 1.942, O.pv_mat(), (0, .13, .5), (90, 90, 180))
        for x in (-.62, .62):
            tube([(x, -.442, -.02), (x, -.442, 1.004), (x, .131, 1.004), (x, .131, -.02)], .008, T.plastic((.02, .02, .022)), flat=.16)
        for x in (-.95, .95):
            for y in (-.41, .10):
                box(.09, .09, .10, T.card(), (x, y, .915), b=.004)
    # rails in a bundle, short pieces, clamps in an open box, drill, cutter, reel, cones along the edge
    for k in range(9):
        box(4.1, .038, .038, al, (2.0 + rr(-.10, .10), -.55 + (k % 5) * .044 + rr(-.003, .003), .10 + (k // 5) * .040), rr(-.35, .35) + 4, b=.002)
    for x in (.7, 3.2):
        box(.10, .5, .09, T.wood((.52, .38, .22), (.38, .26, .14), .8), (x, -.5, 0), 6, b=.004)
    for k in range(7):
        box(rr(.15, .5), .038, .038, al, (rr(-1.0, .5), rr(-1.2, -.1), 0), rr(0, 180), b=.002)
    S.carton(.42, .30, .22, (-1.15, -.55, 0), -18, seed=4, open_=True); q = random.Random(4)
    for k in range(60):
        box(.05, .035, .012, al, (-1.15 + q.uniform(-.13, .13), -.55 + q.uniform(-.09, .09), .15 + q.uniform(0, .035)), (q.uniform(-50, 50), q.uniform(-50, 50), q.uniform(0, 180)), b=.002)
    S.drill((-.42, -.92, 0), 118); S.tool_bag((.10, -.28, 0), 28); S.cable_reel((-1.75, .55, 0), 62, (.55, .13, .02)); cable([(-1.7, .45, .02), (-1.2, .1, .008), (-.7, -.4, .008), (-.55, -.85, .02)], .005, T.rubber((.55, .13, .02)), 12); S.spirit_level((.9, 1.28, .31), 0, 1.0); S.helmet((-3.30, -.28, 1.152), 40, (.70, .46, .03)); S.bottle((-.75, .25, 0))
    for k in range(5):
        S.cone((-14 + k * 4.4, 25.4, 0), .7) if k != 2 else None
    # loose panel leads and the first tray
    for i in range(5):
        cable([(.2 + i * 1.02, 3.0, .85), (.5 + i * 1.02, 2.95, .62), (.8 + i * 1.02, 3.0, .72), (1.2 + i * 1.02, 3.05, .86)], .0035, T.rubber((.02, .02, .022)))
    box(12, .15, .06, ga, (3, 6.15, .10), b=.004); S.bits(70, -2.5, 3, -1.4, .9, al, (.004, .018)); S.bits(40, -4, 3, -1.4, .9, T.card(), (.01, .05))
    box(5.2, 4.2, 3.0, T.paint((.56, .535, .48), .85, .4, 1, .6), (-12.4, 22.2, 0), b=.02); box(5.6, 4.6, .16, T.concrete((.48, .47, .44)), (-12.4, 22.2, 3.0), b=.02); O.water_tank((14.6, 24.4, .5), .95, 1.6); O.water_tank((17.1, 24.2, .5), .95, 1.6); box(5.6, 2.6, .5, T.concrete((.42, .41, .38)), (15.8, 24.3, 0), b=.02)
    O.haze(620, (.72, .77, .86), .82)
    camera((-2.35, -3.75, 1.72), (1.3, 3.6, .62), 24, roll=-.8, fstop=10, focus=5)
