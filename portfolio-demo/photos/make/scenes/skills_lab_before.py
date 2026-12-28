"""The same room before the works: tired paint, old floor, a few things left behind."""
from ..kit import *
from .. import mats as T, rooms as B, site as S, props as P

SIZE = (1200, 800)
SEED = 77
DEVELOP = dict(temp=.10, ev=.02, sat=1.22, contrast=1.55)


def old_paint():
    """Two-tone oil paint: dull green dado, cream above, a pencil-thin brown line, scuffs and pale ghosts of what hung there."""
    m = T.M("oldpaint"); p = m.pos(); x, y, z = m.xyz(p); big = m.noise(.8, 6, .6, vec=p); mid = m.noise(4, 7, .7, vec=p); top = m.mix(m.rng(big, .3, .7), (.56, .52, .41), (.64, .60, .49)); low = m.mix(m.rng(big, .3, .7), (.20, .29, .25), (.25, .345, .30)); col = m.mix(m.math("GREATER_THAN", z, 1.24), low, top); ln = m.math("LESS_THAN", m.math("ABSOLUTE", m.sub(z, 1.24)), .012); col = m.mix(ln, col, (.12, .075, .045))
    sc = m.mul(m.rng(m.noise(1, 8, .78, vec=m.map(p, (2.4, 2.4, 14))), .60, .72), m.rng(z, .2, 1.4, 1, .15)); col = m.mix(m.mul(sc, .55), col, (.16, .14, .11)); damp = m.mul(m.rng(m.noise(.55, 6, .6, vec=m.vadd(p, (2, 9, 4))), .56, .66), m.rng(z, 1.7, 2.7)); col = m.mix(m.mul(damp, .55), col, (.36, .29, .17)); peel = m.rng(m.noise(1.5, 9, .72, dist=.3, vec=m.vadd(p, (5, 1, 7))), .655, .665); col = m.mix(peel, col, (.60, .585, .54))
    m.set_b(color=col, rough=m.rng(mid, .3, .7, .30, .52), normal=m.bump(m.sub(m.add(m.mul(m.noise(5, 3, vec=p), 4), m.mul(mid, .5)), m.mul(peel, 1.5)), .16, .002)); return m.m


def old_floor():
    """Thirty-centimetre vinyl tiles in two greys-browns, worn through on the walking line, some gone."""
    m = T.M("oldfloor"); p = m.pos(); x, y, z = m.xyz(p); u, v = m.math("DIVIDE", x, .305), m.math("DIVIDE", y, .305); cell = m.comb(m.math("FLOOR", u), m.math("FLOOR", v), 0); wn = m.node("TexWhiteNoise"); m.t.links.new(cell, wn.inputs[0]); r = wn.outputs[0]; ck = m.math("MODULO", m.add(m.add(m.math("FLOOR", u), m.math("FLOOR", v)), 400), 2)
    col = m.mix(ck, (.40, .355, .285), (.225, .20, .17)); col = m.mix(m.mul(r, .35), col, (.30, .27, .22)); fl = m.rng(m.noise(26, 6, .7, vec=p), .42, .62); col = m.mix(m.mul(fl, .30), col, (.50, .46, .38)); gone = m.math("GREATER_THAN", m.add(r, m.mul(m.sub(m.noise(.5, 3, vec=p), .5), 1.5)), 1.16); f = lambda q: m.math("PINGPONG", q, .5); gp = m.mx(m.rng(f(u), 0, .010, 1, 0), m.rng(f(v), 0, .010, 1, 0)); col = m.mix(m.mul(gp, .8), col, (.06, .052, .045)); glue = m.mix(m.rng(m.noise(9, 7, .75, vec=p), .35, .6), (.30, .275, .23), (.13, .095, .055)); col = m.mix(gone, col, glue)
    dirt = m.rng(m.noise(1.1, 9, .72, vec=m.vadd(p, (4, 2, 0))), .42, .72); col = m.mix(m.mul(dirt, .5), col, (.40, .37, .31)); m.set_b(color=col, rough=m.add(m.mul(dirt, .3), m.mix(gone, .30, .85) if False else m.add(.32, m.mul(gone, .3))), normal=m.bump(m.sub(m.mul(fl, .05), m.add(m.mul(gp, .4), m.mul(gone, 1.0))), .4, .003)); return m.m


def tube_lamp(at, on=True, w=1.25, hang=0):
    x, y, z = at; wh = T.coated((.62, .61, .55), .4)
    with Group(at, 0, (0, hang, 0)):
        box(.20, w, .055, wh, (0, 0, -.055), b=.006)
        for s in (-1, 1):
            ob(cyl_me(.013, w - .06, .003, 18), T.emit((.93, 1, .93), 9) if on else T.plastic((.62, .62, .58), .2), (s * .055, w / 2 - .03, -.078), (90, 0, 0))
            for e in (-1, 1):
                box(.03, .025, .045, wh, (s * .055, e * (w / 2 - .02), -.095), b=.003)
    if on:
        area(.2, w, 34, (x, y, z - .11), (x, y, 0), (.93, 1, .95), 165)


def build():
    X0, X1, Y0, Y1 = -3.6, 3.6, -3.0, 10.2; wl = old_paint(); wins = [(-1.2, .9), (2.0, 4.1), (5.2, 7.3), (8.2, 9.6)]
    box(7.6, 13.6, .1, old_floor(), (0, 3.6, -.1), b=0); B.wall("x", X0, Y0, Y1, 3.2, wl, [(a, b, .95, 2.45) for a, b in wins], .22, out=-1); B.wall("x", X1, Y0, Y1, 3.2, wl, out=1); B.wall("y", Y0, X0, X1, 3.2, wl, out=-1); B.wall("y", Y1, X0, X1, 3.2, wl, [(-1.55, .15, 0, 2.15)], out=1)
    B.backdrop(B.outside("campus", 1600, 600, 5, pale=.62), 26, 9, 9, (X0 - 6, 4.0, 2.4), (90, 0, 90)); sun(4.6, 30, 286, (1, .90, .74), .7); fr = T.coated((.40, .37, .31), .5, .4)
    for i, (a, b) in enumerate(wins):
        B.window(b - a, 1.5, fr, panes=2, dirt=.55, handles=True).put((X0, (a + b) / 2, .95), 90); B.daylight("x", X0 + .1, (a + b) / 2, 1.7, b - a - .1, 1.4, 105)
    # slatted blinds, one of them hanging crooked
    sl = T.coated((.60, .57, .48), .45)
    for (a, b), n, tl in ((wins[1], 24, 0), (wins[2], 12, 7)):
        with Group((X0 + .06, (a + b) / 2, 2.44), 90, (0, tl, 0)):
            box(b - a - .06, .04, .035, sl, (0, 0, 0), b=.003)
            for k in range(n):
                box(b - a - .10, .026, .0009, sl, (rr(-.003, .003), 0, -.025 - k * .036 if n > 20 else -.02 - k * .012), (32 + rr(-4, 4), 0, rr(-.3, .3)), b=0)
            for s in (-.7, .7):
                rod((s, -.013, 0), (s, -.013, -n * (.036 if n > 20 else .012)), .0009, sl, 5)
    # suspended ceiling with stains, gaps and one tile hanging down
    m = T.M("oldtile"); p = m.pos(); g = m.obj(); pit = m.math("LESS_THAN", m.voro(95, vec=g), .17); wt = m.rng(m.noise(.62, 6, .55, vec=m.vadd(p, (1, 4, 0))), .58, .68); ring = m.mul(wt, m.rng(m.noise(.62, 6, .55, vec=m.vadd(p, (1, 4, 0))), .62, .72, 1, .35)); m.set_b(color=m.mix(ring, m.mix(m.mul(pit, .6), (.60, .575, .50), (.28, .26, .22)), (.34, .235, .12)), rough=.9, normal=m.bump(m.inv(pit), .3, .003)); Z = 2.8
    miss = [(3, 7), (4, 7), (4, 8), (8, 12), (2, 14), (7, 5)]; B.grid_ceiling(X0, X1, Y0, Y1, Z, missing=miss, tile=m.m, bar=T.coated((.55, .53, .46), .5, .3)); box(7.2, 13.2, .1, T.concrete((.16, .155, .145)), (0, 3.6, 3.35), b=0)
    ob(box_me(.588, .588, .014, .002, 1), m.m, (-1.18, 1.66, 2.58), (0, 47, 6)); [cable([(x, y + .3, 3.2), (x, y, 2.95), (x + .02, y, 2.7), (x + .05, y - .03, 2.8 - d)], .0045, T.rubber((.6, .6, .56)), 8) for x, y, d in ((-1.05, 1.55, .45), (-.85, 1.75, .7), (1.45, 4.5, .4))]
    for x, y, on, h_ in ((1.8, .9, True, 0), (-1.8, 4.5, True, 0), (1.8, 4.5, False, 9), (1.8, 7.9, True, 0), (-1.8, 7.9, False, 0)):
        tube_lamp((x, y, Z if not h_ else Z - .06), on, hang=h_)
    # double door, one leaf open into a dark corridor
    dr = T.wood((.30, .19, .11), (.21, .125, .07), .45, .8, "Z"); B.door(.82, 2.1, dr, wood=True, swing=0).put((-1.12, Y1, 0)); B.door(.82, 2.1, dr, wood=True, swing=62, hinge=-1).put((-.28, Y1, 0)); box(4, .1, 3, T.paint((.24, .23, .2)), (-.7, Y1 + 2.4, 0), b=0); box(4, 2.4, .1, T.concrete((.2, .19, .17)), (-.7, Y1 + 1.3, -.1), b=0)
    # right wall: chalk-grey board, ghosts of cupboards, old sockets, a sink that will go
    gh = T.paint((.66, .63, .53), .5, .05); gl = T.paint((.29, .39, .34), .5, .05)
    for y, w_, z0, h_ in ((6.9, 1.1, 1.36, .75), (8.4, 1.1, 1.36, .75)):
        box(.0012, w_, h_, gh, (X1 - .0006, y, z0), b=0)
    box(.0012, 1.7, .88, gl, (X1 - .0006, 7.6, .1), b=0); al = T.alu(.4); box(.02, 2.4, 1.15, T.plastic((.60, .61, .58), .28), (X1 - .012, 3.5, 1.02), b=.002)
    for z in (1.0, 2.16):
        box(.035, 2.44, .03, al, (X1 - .018, 3.5, z), b=.003)
    for y in (2.28, 4.72):
        box(.035, .03, 1.19, al, (X1 - .018, y, 1.0), b=.003)
    box(.07, 2.2, .012, al, (X1 - .05, 3.5, .99), b=.003)
    for k, y in enumerate((.9, 1.25, 5.4, 6.0, 9.3)):
        B.socket((X1 - .001, y, .38 if k % 2 else 1.42), -90, 1 + k % 2, T.plastic((.55, .50, .38), .35)); B.conduit([(X1 - .012, y, .42 if k % 2 else 1.47), (X1 - .012, y, 2.8)], T.plastic((.55, .52, .43), .45), .010)
    B.skirting("x", X1, Y0, Y1, T.vinyl((.10, .09, .085), dust=.4), .1, .01, -1); B.skirting("x", X0, Y0, Y1, T.vinyl((.10, .09, .085), dust=.4), .1, .01, 1); B.skirting("y", Y1, X0, X1, T.vinyl((.10, .09, .085), dust=.4), .1, .01, -1, skip=[(-1.6, .2)])
    # radiators under the windows
    ra = T.coated((.56, .53, .45), .4, .3)
    for a, b in wins[:3]:
        for k in range(15):
            box(.09, .075, .58, ra, (X0 + .10, (a + b) / 2 - .62 + k * .086, .14), b=.018)
        tube([(X0 + .08, b - .28, 0), (X0 + .08, b - .28, .2), (X0 + .08, b - .36, .2)], .011, ra, bend=.02)
    P.basin((X1 - .004, 6.35, .86), -90, tap=True); box(.004, 1.0, .62, T.tile_face((.60, .60, .54), .15), (X1 - .003, 6.35, .92), b=0)
    # left behind: two chairs, a table on its side, papers, a carton, old cabinet
    P.poly_chair((.33, .13, .035)).put((.55, 3.1, 0), 205); P.poly_chair((.33, .13, .035)).put((2.35, 7.3, 0), 100); P.exam_desk((.42, .28, .16), (.13, .13, .125)).put((-1.3, 5.9, 0), 24); P.poly_chair((.05, .06, .065)).put((-1.55, 6.9, .0), 40)
    with Group((2.95, 1.75, 0), -84):
        c = T.coated((.29, .32, .29), .45, .8); box(.46, .60, 1.30, c, (0, 0, 0), b=.004)
        for k in range(4):
            box(.44, .018, .305, c, (0, -.306 - (.10 if k == 2 else 0), .015 + k * .32), b=.004); box(.12, .02, .022, T.steel(.4), (0, -.322 - (.10 if k == 2 else 0), .20 + k * .32), b=.004)
    S.carton(.5, .38, .3, (1.75, 2.35, 0), 14, seed=5, open_=True, inside=None); pp = T.plastic((.66, .65, .60), .7)
    for k in range(17):
        plane(.21, .297, pp, (rr(-1.6, 2.2), rr(.7, 5.4), .002 + k * .0003), (0, 0, rr(0, 180)))
    S.bits(190, -2.8, 2.8, .2, 6.5, T.filler((.60, .57, .50)), (.004, .022)); S.dust_heap((-3.05, 1.75, 0), .17, .045, T.filler((.44, .41, .35)), 4); S.broom((-3.28, 1.55, 0), (-3.50, 1.62, 1.35))
    camera((-1.05, -1.75, 1.54), (.62, 4.4, 1.12), 24, roll=.7, fstop=8, focus=4.6)
