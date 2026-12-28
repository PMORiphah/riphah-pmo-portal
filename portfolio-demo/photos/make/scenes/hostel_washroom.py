"""Hostel washroom being finished: a row of new basins, the tiling halfway along the wall, tile boxes, a warm work lamp."""
from ..kit import *
from .. import mats as T, rooms as B, site as S, props as P

SIZE = (1200, 800)
SEED = 21
DEVELOP = dict(temp=.12)


def build():
    """The basin wall is the right wall (x = 1.75), the room runs away from the camera (Y from -1.6 to 6.2)."""
    X0, X1, Y0, Y1 = -1.65, 1.75, -1.8, 6.2; raw = T.plaster_raw((.47, .45, .41), .55); H_ = 2.95
    box(4, 9, .1, T.floor_tile((.36, .37, .375), .60, .003, .22, .07, .75, (.47, .46, .43), dust_c=(.62, .60, .56)), (0, 2.2, -.1), b=0)
    B.wall("x", X1, Y0, Y1, H_, raw, out=1); B.wall("x", X0, Y0, Y1, H_, raw, out=-1); B.wall("y", Y1, X0, X1, H_, raw, [(-.55, .75, 1.55, 2.5)], .2, out=1); B.wall("y", Y0, X0, X1, H_, raw, out=-1); box(4, 9, .1, T.paint((.70, .70, .67), .8, 0, patches=.6), (0, 2.2, H_), b=0)
    # window at the end, frosted, lets the day in
    B.window(1.3, .95, panes=2).put((.10, Y1, 1.55), 0); B.backdrop(B.outside("sky"), 5, 3, 7, (.1, Y1 + 1.2, 2.0)); B.daylight("y", Y1 - .08, .10, 2.02, 1.15, .8, 95, -1, (.80, .90, 1))
    # tiles: the far part is done up to 2.1 m, the near part stops in steps on the combed adhesive
    white, blue = T.tile_face((.79, .80, .79), .08), T.tile_face((.10, .26, .33), .10); W, Hh = .30, .60
    edge = [6, 7, 9, 10]                       # first tiled column of each row, counted from the camera

    def miss(i, j):
        return i < edge[j] if j < 4 else True
    P.tiles_wall(Y0, Y1, .0, 2.10, W, Hh, X1, white, missing=lambda i, j: miss(i, j), axis="x"); gr = T.plaster_raw((.27, .265, .25), 0)
    for j, e in enumerate(edge):
        box(.004, Y1 - (Y0 + e * W) - .002, Hh if j < 3 else .3, gr, (X1 - .002, (Y1 + Y0 + e * W) / 2, j * Hh), b=0)
    box(X1 - X0, .004, 2.1, gr, (.05, Y1 - .002, 0), b=0) if False else None
    for i in range(27):
        if i >= 10:
            for k in range(2):
                box(.008, W / 2 - .002, .072, blue, (X1 - .004, Y0 + (i + .25 + k * .5) * W, 2.103), b=.001)
    y0 = Y0 + 7 * W; ad = P.adhesive_mat()
    for j, e in enumerate(edge):
        ya = Y0 + (e - (4 if j < 2 else 3)) * W; box(.0035, Y0 + e * W - ya + .1, Hh * (1 if j < 3 else .5), ad, (X1 - .0017, (ya + Y0 + e * W + .1) / 2, j * Hh), b=0)
    for j in range(4):
        for i in range(edge[j], 27):
            if i < edge[j] + 4:
                for dz in (.0,):
                    y, z = Y0 + i * W, (j + 1) * Hh
                    if z < 2.0:
                        box(.012, .018, .0022, T.plastic((.80, .30, .03), .4), (X1 - .012, y, z), b=0); box(.012, .0022, .018, T.plastic((.80, .30, .03), .4), (X1 - .012, y, z - .009), b=0)
    P.tiles_wall(X0, X1, 0, 2.1, W, Hh, Y1, white, missing=lambda i, j: (X0 + i * W < .75 and X0 + (i + 1) * W > -.55 and (j + 1) * Hh > 1.55 and j < 3) or (j == 3 and X0 + i * W < .75 and X0 + (i + 1) * W > -.55), axis="y"); 
    # basins on the tiled part, one still to come (its two bolts and the pipes)
    ys = [.72, 1.56, 2.40, 3.24, 4.08, 4.92]
    for i, y in enumerate(ys):
        if i == 0:
            continue
        P.basin((X1 - .009, y, .85), -90, tap=True, film=i in (2, 4))
    for i, y in enumerate(ys):
        for s in (-1, 1):
            if i == 0:
                ob(cyl_me(.005, .07, .0005), T.steel(.35), (X1, y + s * .14, .80), (0, -90, 0)); ob(cyl_me(.0085, .05, .001), T.plastic([(.03, .1, .4), (.55, .05, .03)][s > 0], .4), (X1, y + s * .13, .525), (0, -90, 0))
        if i == 0:
            ob(cyl_me(.020, .06, .001), T.plastic((.55, .55, .54), .4), (X1, y, .585), (0, -90, 0)); ob(cyl_me(.024, .012, .001), T.plastic((.60, .20, .03), .4), (X1 - .058, y, .585), (0, -90, 0))
    # mirrors: the frames are up, two glasses in
    for i, y in enumerate(ys[1:], 1):
        fr = T.steel(.25); w, h = .62, .85; x = X1 - .010
        box(.018, w, h, fr, (x - .009, y, 1.15), b=.003); box(.003, w - .03, h - .03, T.chrome(.012), (x - .0195, y, 1.165), b=0)
        if i in (4, 5):
            box(.002, w - .03, h - .03, T.wrapped((.4, .45, .5), .8, .8, .75, .10, True, True), (x - .022, y, 1.165), b=0)
    # cable outlets for the lamps, pipe chase open in the raw part
    for y in (.35, 1.15):
        cable([(X1 - .002, y, 2.25), (X1 - .05, y + .01, 2.22), (X1 - .06, y - .02, 2.08), (X1 - .03, y - .03, 1.98)], .0045, T.rubber((.6, .6, .58)))
    for k, (z, c) in enumerate(((.52, (.03, .1, .4)), (.60, (.55, .05, .03)))):
        rod((X1 - .012, Y0, z), (X1 - .012, .25, z), .011, T.plastic(T.mixc(c, (.7, .7, .7), .25), .4))
    # cubicles at the far left, in blue film
    for i in range(2):
        P.cubicle((X0 + 1.08, 3.95 + i * 1.02, 0), 90, 1.0, 2.0, 1.05, film=True, open_=(0, 38)[i])
    # ceiling: battens and one bare lamp
    for y in (1.0, 3.6):
        box(.07, 1.2, .05, T.coated((.72, .72, .71), .3), (.1, y, H_ - .05), b=.004); ob(cyl_me(.013, 1.16, .001), T.emit((1, .97, .90), 9 if y > 2 else .4), (.1, y + .58, H_ - .066), (90, 0, 0))
    area(.05, 1.1, 34, (.1, 3.6, H_ - .09), (.1, 3.6, 0), (1, .97, .91))
    # site things
    S.work_light((-.62, 3.35, 0), 52, 1.5, True, tilt=2, watt=95, col=(1, .78, .54))
    for k in range(5):
        P.tile_box((1.30 + rr(-.01, .01), .18 + rr(-.012, .012), k * .102), 88 + rr(-2, 2), seed=k)
    for k in range(3):
        P.tile_box((-1.18 + rr(-.01, .01), 1.55, k * .102), 71 + rr(-3, 3), seed=k + 6)
    for k in range(4):
        box(.60, .30, .009, white, (1.32 + rr(-.006, .006), .18, .510 + k * .0095), 86 + rr(-1.5, 1.5), b=.0012)
    S.bucket((.42, .92, 0), 30, (.03, .03, .035), full=T.filler((.50, .49, .46)), handle="down", spill=T.filler((.50, .49, .46))); P.trowel((.50, .86, .305), 25, (18, 8)); S.bucket((.10, 1.35, 0), 70, (.62, .60, .55), r=.14, h=.28); S.bag((-1.12, 2.35, 0), 74, seed=2); S.bag((-1.10, 2.40, .10), 66, seed=5)
    S.spirit_level((X1 - .055, .78, .002), 0, 1.2, tilt=(0, -87)); S.floor_paper(-.50, .40, 3.6, 6.1); S.bits(70, .2, 1.6, -.6, 3.0, T.tile_face((.79, .80, .79), .08), (.006, .03)); S.dust_heap((1.22, 1.05, 0), .16, .035, seed=3); S.bits(24, .3, 1.5, .2, 2.4, T.plastic((.80, .30, .03), .4), (.012, .02)); S.broom((-1.38, .92, 0), (-1.60, 1.05, 1.34))
    cable([(-1.2, -1.2, .008), (-.7, .1, .008), (-.35, 1.0, .008), (.12, 2.0, .008), (-.05, 2.8, .008), (-.40, 3.2, .008), (-.62, 3.6, .008)], .0055, T.rubber((.60, .26, .02)), 14)
    camera((-.72, -.92, 1.50), (.92, 2.35, .93), 24, roll=-.9, fstop=7, focus=3.0)
