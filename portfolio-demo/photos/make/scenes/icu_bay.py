"""Intensive care bay: bed, ceiling pendants and bedside monitors; one monitor is still in its box."""
from ..kit import *
from .. import mats as T, rooms as B, site as S, med as H, med2 as K

SIZE = (1200, 800)
SEED = 13
DEVELOP = dict(temp=.20, ev=.0)


def build():
    X0, X1, Y0, Y1, Z = -4.2, 4.6, -3.2, 3.5, 2.85
    wl = T.paint((.66, .69, .67), .5, .1); box(10, 8, .1, T.vinyl((.45, .47, .44), (.34, .36, .33), .16, .22, 1.0, 2.0), (0, 0, -.1), b=0); B.wall("y", Y1, X0, X1, 3.2, wl, [(-3.3, -1.5, .85, 2.35), (1.9, 3.7, .85, 2.35)], .22, out=1); B.wall("x", X1, Y0, Y1, 3.2, wl, out=1); B.wall("x", X0, Y0, Y1, 3.2, wl, out=-1); B.wall("y", Y0 - .6, X0, X1, 3.2, wl, out=-1)
    for a, b, d in ((-3.3, -1.5, .55), (1.9, 3.7, .30)):
        B.window(b - a, 1.5).put(((a + b) / 2, Y1, .85), 0); B.roller_blind(b - a - .02, d, T.fabric((.62, .64, .62), scale=.5, sheen=.05, trans=.45)).put(((a + b) / 2, Y1 - .05, 2.39)); B.daylight("y", Y1 - .12, (a + b) / 2, .85 + (1.5 - d) / 2, b - a - .1, 1.45 - d, 120 * (1.5 - d), -1)
    B.backdrop(B.outside("campus", 1600, 500, 8), 24, 7.5, 9, (0, Y1 + 6, 2.4)); L = [(i, j) for i in (2, 7, 12) for j in (1, 5, 9)]; cs = B.grid_ceiling(X0, X1, Y0 - .6, Y1, Z, L, vents=[(5, 7), (10, 7)], power=9); B.lamps_light(cs, Z, 13)
    B.skirting("y", Y1, X0, X1, T.vinyl((.26, .30, .30), dust=.1), .1, .012, -1)
    # bedhead wall: coloured panel between the windows
    box(2.9, .02, 1.75, T.wood((.52, .38, .25), (.40, .27, .165), .4, .7, "X", vary=.04), (.2, Y1 - .012, .55), b=.002); box(2.9, .035, .18, T.coated((.60, .62, .60), .35), (.2, Y1 - .035, .62), b=.008); H.trunking(2.4, [(-1.0, "power2"), (-.80, "power2"), (-.5, "data"), (.5, "data"), (.8, "power2"), (1.0, "power2")]).put((.2, Y1 - .025, 1.52))
    # bed, pendants
    H.bed(28, False, ("up", "down"), (.05, .11, .20), 1, (.07, .27, .25), sheet=True).put((.2, 1.95, 0), 1.5); bl = T.fabric((.16, .36, .42), (.60, .68, .70), .9, .3); K.pendant((-1.18, 2.35, .55), Z, 22, 1.45, (.26, .72), screens=2, pumps=3, seed=1); K.pendant((1.62, 2.45, .55), Z, -24, 1.45, (.26, .72), screens=0, pumps=1, seed=4)
    # folded blanket on the foot end
    for k in range(3):
        slab(.62 - k * .01, .34, .035, .03, bl, (.18, 1.28, .685 + k * .034), 3 + k, b=.016, seg=4)
    # the second monitor: box on the overbed table, foam and the monitor half out
    H.overbed_table((1.52, .72, 0), 8, .86); 

    def half(w, d, h):
        S.packing(w, d, h * .9); H.monitor((0, .02, h + .10), 4, .44, .30, on=False, film=False, tilt=-3)
        for s in (-1, 1):
            slab(.07, d * .8, .20, .015, T.foam(), (s * .20, 0, h - .05), b=.01)
    S.carton(.56, .36, .34, (1.55, .72, .882), 14, open_=True, inside=half, seed=4, flaps=(128, 118, 122, 134)); S.carton(.62, .46, .46, (2.72, .35, 0), -14, seed=1); S.carton(.56, .42, .36, (2.70, .37, .46), 6, seed=2); S.carton(.50, .40, .34, (2.20, -.42, 0), 32, seed=8, open_=True, inside=S.packing)
    S.crumpled(.15, (1.55, -.35, 0), T.sheeting(.5), 3, .5); K.ventilator((-1.95, 1.15, 0), 38, film=True, on=False); H.iv_pole((1.02, 2.72, 0), 2.0); H.locker((-3.35, 2.9, 0), 4, film=True); H.trolley((-3.1, .85, 0), 84, .72, .48, .86); H.stool((-.55, .10, 0), 0, .5, (.03, .10, .10))
    # neighbouring bay behind a glass wall on the left, curtain track around the bay
    fr = T.alu(.3); g = T.glass(dirt=.03)
    for y in (-1.6, .1, 1.8, 3.45):
        box(.05, .05, 2.4, fr, (-2.62 - .02, y, 0), b=.003) if False else None
    H.track([(-2.3, Y1 - .1), (-2.3, -.35), (2.7, -.35), (2.7, Y1 - .1)], 2.42, [(-2.3, 1.6), (-1.0, -.35), (1.4, -.35), (2.7, 1.6)], Z); cm = T.fabric((.44, .53, .42), (.34, .44, .36), .9, .25, .9, .3, .25); H.curtain([(-2.3, 3.2), (-2.3, 2.5)], 2.40, .32, cm, .075, .055, .45, seed=2); H.curtain([(2.7, 3.2), (2.7, 2.45)], 2.40, .32, cm, .075, .055, .45, seed=3)
    slab(.5, .7, .008, .01, T.card(), (.35, -.72, 0), 24); S.bits(36, .4, 2.6, -.9, .7, T.foam(), (.004, .013))
    camera((1.55, -2.15, 1.56), (.02, 1.9, 1.10), 24, roll=.6, fstop=7, focus=3.4)
