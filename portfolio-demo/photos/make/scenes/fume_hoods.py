"""Science laboratory: the first fume hood stands in its place, the next ones are still in their crates."""
from ..kit import *
from .. import mats as T, rooms as B, site as S, props as P, med as H

SIZE = (1200, 800)
SEED = 91
DEVELOP = dict(temp=.19, ev=.03, sat=1.26, contrast=1.6)


def hood(w=1.5, film=True, sash=.52, lit=True):
    """Bench fume hood: base cupboard, worktop with sink, side posts with taps, glass sash, lit inside, header, duct collar."""
    wh = T.coated((.70, .715, .72), .28); gy = T.coated((.30, .335, .36), .35); st = T.steel(.28); bl = T.coated((.05, .16, .27), .35); D = .86; top = T.plastic((.055, .058, .062), .22); inn = T.plastic((.70, .71, .70), .35)
    with Asset("hood") as A:
        box(w - .04, D - .10, .08, gy, (0, D / 2, 0), b=.003); box(w, D - .04, .74, wh, (0, D / 2, .08), b=.004)
        for k in range(3):
            x = -w / 2 + (k + .5) * w / 3; box(w / 3 - .008, .018, .70, wh, (x, .012, .10), b=.004); box(.012, .02, .14, st, (x + (w / 6 - .05) * (1 if k < 2 else -1), -.012, .60), b=.003)
        box(w + .02, D + .05, .035, top, (0, D / 2 - .02, .83), b=.006)
        for s in (-1, 1):       # side posts with service taps
            box(.10, D, 1.45, wh, (s * (w / 2 - .05), D / 2, .865), b=.005); box(.002, D - .1, 1.0, inn, (s * (w / 2 - .101), D / 2, .87), b=0)
            for k in range(3):
                z = 1.05 + k * .13; c = [(.55, .42, .02), (.02, .20, .45), (.03, .28, .10)][k]; ob(cyl_me(.015, .03, .002, 20), st, (s * (w / 2 - .05), .0, z), (90, 0, 0)); ob(cyl_me(.020, .022, .004, 10), T.plastic(c if s < 0 else c[::-1], .35), (s * (w / 2 - .05), -.028, z), (90, 0, 0))
        box(w - .2, .01, 1.12, inn, (0, D - .06, .865), b=0); box(w - .2, D - .1, .02, inn, (0, D / 2, 1.98), b=0)
        for k in range(3):
            box(w - .26, .012, .30, inn, (0, D - .11, .92 + k * .35), b=.003)
        slab(.26, .13, .02, .04, T.plastic((.02, .02, .022), .3), (-w / 2 + .30, D - .26, .866)); tube([(-w / 2 + .30, D - .15, 1.05), (-w / 2 + .30, D - .26, 1.05), (-w / 2 + .30, D - .26, 1.0)], .008, wh, bend=.02)
        for x in (-.3, .28):    # support grid inside
            rod((x, D - .16, .87), (x, D - .16, 1.55), .006, st)
        for z in (1.12, 1.38):
            rod((-w / 2 + .12, D - .16, z), (w / 2 - .12, D - .16, z), .006, st)
        # header with the control panel
        box(w, D, .48, wh, (0, D / 2, 2.00), b=.006); box(w - .1, .012, .20, gy, (0, -.004, 2.14), b=.003); box(.26, .008, .10, T.plastic((.02, .022, .026), .15), (w / 2 - .30, -.012, 2.19), b=.004); box(.12, .002, .045, T.emit((.10, .75, .45), 2.2), (w / 2 - .34, -.018, 2.22), b=0)
        for k in range(3):
            cyl(.009, .008, T.plastic([(.05, .4, .1), (.5, .05, .03), (.5, .5, .5)][k], .3), (w / 2 - .235 + k * .032, -.014, 2.24), (90, 0, 0), seg=16)
        box(w, .012, .035, bl, (0, -.004, 2.03), b=.003)
        # sash: frame and glass, half open, film still on
        z = .866 + sash; g = T.glass((.93, .965, .955), .0, .03); al = T.alu(.3)
        box(w - .2, .006, 1.02 - sash + .2, g, (0, .055, z), b=0); box(w - .2, .035, .04, al, (0, .045, z - .02), b=.005); box(w - .3, .02, .015, al, (0, .02, z - .005), b=.004)
        for s in (-1, 1):
            box(.022, .03, 1.16, al, (s * (w / 2 - .11), .055, .866), b=.002)
        if film:
            box(w - .28, .001, .36, T.film_flat(veil=.12, blue=True), (0, .050, z + .10), b=0)
        cyl(.155, .10, T.galv(), (0, D * .55, 2.48)); cyl(.172, .014, T.galv(), (0, D * .55, 2.56))
        if lit:
            box(w - .5, .10, .006, T.emit((1, .98, .94), 7), (0, D * .35, 1.972), b=0); area(w - .5, .12, 16, (0, D * .35, 1.965), (0, D * .35, .9), (1, .98, .94), 160)
    return A


def crate(w, d, h, seed=0, open_=False):
    """Slatted wooden crate on runners; through the slats one sees the wrapped appliance."""
    q = random.Random(seed); wd = T.wood((.60, .45, .29), (.47, .33, .19), .75, .9, "X"); wz = T.wood((.60, .45, .29), (.47, .33, .19), .75, .9, "Z"); fl = T.sheeting(.5)
    with Asset("crate") as A:
        for x in (-w / 2 + .1, 0, w / 2 - .1):
            box(.09, d + .1, .09, wd, (x, 0, 0), b=.004)
        box(w, d, .022, T.ply(), (0, 0, .09), b=.002); slab(w - .16, d - .16, h - .28, .03, fl, (0, 0, .115), b=.02); box(w - .22, d - .22, h - .34, T.coated((.62, .64, .64), .4), (0, 0, .13), b=.01)
        for y in (-d / 2, d / 2):
            if open_ and y < 0:
                continue
            for x in (-w / 2 + .045, 0, w / 2 - .045):
                box(.09, .02, h - .10, wz, (x, y * 1.0 + (.012 if y > 0 else -.012), .10), b=.003)
            n = int((h - .2) / .235)
            for k in range(n + 1):
                box(w + .02, .02, .095, wd, (0, y + (.032 if y > 0 else -.032), .12 + k * (h - .24) / n), rot=(0, q.uniform(-.25, .25), 0), b=.003)
            bar((-w / 2 + .06, y * 1.0 + (.052 if y > 0 else -.052), .16), (w / 2 - .06, y + (.052 if y > 0 else -.052), h - .14), .02, .09, wz, .003)
        for x in (-w / 2, w / 2):
            for y in (-d / 2 + .05, d / 2 - .05):
                box(.02, .09, h - .10, wz, (x + (.012 if x > 0 else -.012), y, .10), b=.003)
            n = int((h - .2) / .235)
            for k in range(n + 1):
                box(.02, d, .095, wd, (x + (.032 if x > 0 else -.032), 0, .12 + k * (h - .24) / n), b=.003)
        for k in range(5):
            box(w + .04, .10, .02, wd, (0, -d / 2 + .06 + k * (d - .12) / 4, h - .02), b=.003)
        plane(.17, .17, S.pic("up", lambda: S.icon_image("up")), (w * .24, -d / 2 - .044, h * .60), (90, 0, 0)) if False else None
        plane(.21, .14, S.pic("ship3", lambda: S.label_image(3)), (-w * .20, -d / 2 - .0435, .165 + (h - .24) / n * 2), (90, 0, 0))
    return A


def build():
    X0, X1, Y0, Y1, Z = -3.9, 4.1, -3.2, 9.0, 3.0; wl = T.paint((.70, .705, .68), .5, .2, patches=.05); wins = [(-1.4, .8), (1.9, 4.1), (5.2, 7.4)]
    box(8.4, 12.6, .1, T.vinyl((.36, .40, .42), (.26, .30, .32), .17, .5, 1.0, 2.0), (.1, 2.9, -.1), b=0); B.wall("x", X0, Y0, Y1, 3.5, wl, [(a, b, 1.05, 2.6) for a, b in wins], .22, out=-1); B.wall("x", X1, Y0, Y1, 3.5, wl, out=1); B.wall("y", Y1, X0, X1, 3.5, wl, [(1.9, 3.5, 0, 2.15)], out=1); B.wall("y", Y0, X0, X1, 3.5, wl, out=-1)
    B.backdrop(B.outside("campus", 1600, 600, 9, pale=.66), 24, 9, 9, (X0 - 6, 3.4, 2.5), (90, 0, 90)); sun(4.4, 33, 292, (1, .91, .77), .7)
    for a, b in wins:
        B.window(b - a, 1.55, panes=3).put((X0, (a + b) / 2, 1.05), 90); B.daylight("x", X0 + .1, (a + b) / 2, 1.82, b - a - .1, 1.45, 118)
    L = [(i, j) for i in (2, 6, 10) for j in (3, 8, 13, 18)]; miss = [(9, 5), (10, 5), (11, 5), (11, 6), (10, 6), (9, 9), (10, 9), (10, 10), (11, 10), (8, 6)]; cs = B.grid_ceiling(X0, X1, Y0, Y1, Z, L, vents=[(5, 6), (5, 14)], missing=miss, power=7); B.lamps_light(cs, Z, 12); box(8, 12.2, .1, T.concrete((.24, .235, .22)), (.1, 2.9, 3.6), b=0)
    B.door(1.6, 2.15, T.coated((.18, .27, .33), .4), glass=True).put((2.7, Y1, 0)); B.skirting("x", X1, Y0, Y1, T.vinyl((.16, .19, .21), dust=.2), .1, .01, -1); B.skirting("y", Y1, X0, X1, T.vinyl((.16, .19, .21), dust=.2), .1, .01, -1, skip=[(1.8, 3.6)])
    # right wall: the first hood with its duct, the place of the next one marked and piped
    hd = hood(); ga = T.galv(); hd.put((X1 - .92, 3.05, 0), -90); r = .15
    ob(tube_me(fillet([(X1 - .92 + .47, 3.05, 2.55), (X1 - .92 + .47, 3.05, 3.28), (X1 - .45, 8.8, 3.28)], .28), r, 32), ga)
    for y in (3.9, 5.1, 6.3, 7.5):
        ob(tube_me([(X1 - .45, y, 3.28), (X1 - .45, y + .03, 3.28)], r + .008, 32), ga)
    ob(tube_me(fillet([(X1 - .45, 5.35, 3.28), (X1 - .45, 5.35, 2.62)], .02), r, 32), ga); cyl(r + .012, .012, ga, (X1 - .45, 5.35, 2.62)); lathe([(0, 0), (r, 0), (r, .004), (0, .004)], T.film_flat(veil=.35), (X1 - .45, 5.35, 2.615))
    tp = T.plastic((.05, .20, .42), .5)
    for y in (4.60, 6.10):
        box(.9, .04, .0006, tp, (X1 - .45, y, 0), b=0)
    box(.04, 1.5, .0006, tp, (X1 - .90, 5.35, 0), b=0)
    for k, (c, z) in enumerate((((.62, .44, .03), .55), ((.03, .14, .45), .63), ((.04, .30, .10), .71))):
        tube([(X1 - .03, 8.8, z), (X1 - .03, 5.0 + k * .10, z), (X1 - .11, 5.0 + k * .10, z)], .011, T.copper(.3), bend=.03); cyl(.0125, .03, T.plastic(c), (X1 - .125, 5.0 + k * .10, z), (0, 90, 0)); [cyl(.0118, .06, T.plastic(c), (X1 - .03, 6.4 + n * 1.1, z), (90, 0, 0)) for n in range(2)]
    B.socket((X1 - .002, 5.65, .62), -90, 2); B.socket((X1 - .002, 5.85, .62), -90, 2)
    # crates in the middle, one opened, its front leaning; benches along the windows with cupboards
    c1 = crate(1.70, 1.02, 1.72, 1); c1.put((-.55, 4.7, 0), -9); c1.put((-.65, 6.6, 0), 4); crate(1.1, .82, .92, 3).put((1.0, 6.3, 0), 12)
    wh = T.coated((.70, .715, .72), .3); tp2 = T.plastic((.055, .058, .062), .22)
    for k in range(8):
        y = -.9 + k * 1.0; box(.62, .985, .80, wh, (X0 + .33, y, .08), b=.004); box(.02, .015, .76, T.plastic((.2, .2, .2)), (X0 + .635, y, .10), b=0)
        for s in (-1, 1):
            box(.018, .012, .13, T.steel(.3), (X0 + .655, y + s * .05, .62), b=.003)
    box(.70, 8.1, .035, tp2, (X0 + .36, 2.6, .88), b=.006); box(.56, 8.0, .08, T.coated((.30, .33, .36)), (X0 + .32, 2.6, 0), b=.002)
    for y in (.5, 3.2, 5.8):
        ob(tube_me(fillet([(X0 + .16, y, .91), (X0 + .16, y, 1.24), (X0 + .36, y, 1.24), (X0 + .36, y, 1.16)], .05), .010, 14), wh); slab(.38, .30, .004, .05, T.plastic((.015, .015, .017), .3), (X0 + .40, y, .914))
    box(.60, 4.2, .001, T.film_flat(veil=.10), (X0 + .36, 4.0, .917), b=0)
    for k in range(3):
        H.stool((X0 + 1.25 + rr(-.1, .1), 1.6 + k * 1.3, 0), 40 * k, .58)
    # opened crate boards, crowbar, film, tools, pallet truck
    wd = T.wood((.60, .45, .29), (.47, .33, .19), .75, .9, "X")
    for k in range(7):
        box(1.7, .095, .02, wd, (.55 + rr(-.08, .08), 1.35 + (k % 4) * .112 + rr(-.01, .01), .0 + (k // 4) * .021), rot=-16 + rr(-3, 3), b=.003)
    base = box(.5, .4, .20, T.card(), (-1.05, 2.0, 0), b=.08); fl = box(8, 8, .02, T.card(), (0, 0, -.02), b=0); drape(1.7, 1.5, (-1.05, 2.0, .45), T.sheeting(.42), [base, fl], res=.035, frames=40, stiff=.35, mass=.12, crumple=.09, seed=9, rot=17, gap=.006); bpy.data.objects.remove(base); bpy.data.objects.remove(fl)
    S.tool_bag((1.75, 1.55, 0), -30); S.drill((1.35, .95, 0), 140); S.spirit_level((X1 - 1.02, 3.05, .866), 90, .8, tilt=(0, 0)); S.ladder((2.45, 4.75, 0), 100, 2.0, 7); S.carton(.6, .45, .42, (-2.25, 2.35, 0), 12, seed=7); S.carton(.46, .36, .30, (-2.2, 2.35, .42), -8, seed=2, open_=True, inside=S.packing); S.bits(90, -1.6, 2.6, .4, 4.2, T.wood(), (.004, .03)); S.bits(50, -1.6, 2.4, .4, 4.2, T.foam(), (.005, .014))
    camera((-.85, -1.90, 1.55), (.72, 3.6, 1.14), 23, roll=-.6, fstop=8, focus=4.6)
