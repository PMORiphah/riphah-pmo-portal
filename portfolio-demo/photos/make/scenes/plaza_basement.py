"""Basement of the new plaza: columns and slab are cast, props still stand in the far bays, a string of lamps gives the light."""
from ..kit import *
from .. import mats as T, rooms as B, site as S, props as P

SIZE = (1200, 800)
SEED = 71
DEVELOP = dict(temp=.10, ev=-.42, sat=1.22, contrast=1.75, shadows=.25)
BOUNCES = 4


def formed(c=(.37, .36, .335)):
    """Concrete as the shuttering left it: panel joints, tie holes, rust runs, water marks."""
    m = T.M("formed"); p = m.pos(); x, y, z = m.xyz(p); big = m.noise(.6, 7, .6, vec=p); mid = m.noise(5, 8, .7, vec=p); f = lambda v, s: m.math("PINGPONG", v, s / 2); col = m.mix(m.rng(big, .3, .7), T.dk(c, .78), T.dk(c, 1.12)); col = m.mix(m.rng(mid, .4, .75, 0, .4), col, T.dk(c, .72))
    j = m.mx(m.rng(f(m.add(x, y), 1.22), 0, .006, 1, 0), m.rng(f(z, 1.22), 0, .006, 1, 0)); col = m.mix(m.mul(j, .55), col, T.dk(c, .5)); run = m.mul(m.rng(m.noise(1, 7, .7, vec=m.map(p, (5, 5, .22))), .58, .74), m.rng(z, .2, 3.2, .2, 1)); col = m.mix(m.mul(run, .5), col, (.22, .19, .15)); wet = m.mul(m.rng(z, .05, .6, 1, 0), m.rng(m.noise(1.1, 5, .6, vec=p), .3, .6)); col = m.mix(m.mul(wet, .5), col, T.dk(c, .45)); po = m.math("LESS_THAN", m.voro(26, vec=p), .11)
    col = m.mix(m.mul(po, .5), col, T.dk(c, .4)); m.set_b(color=col, rough=.82, normal=m.bump(m.sub(m.mul(mid, .5), m.add(m.mul(po, .5), m.mul(j, -.8))), .4, .004)); return m.m


def slab_mat():
    """Power-floated floor with curing marks, puddles near the walls, dust and tyre tracks."""
    m = T.M("bfloor"); p = m.pos(); x, y, z = m.xyz(p); c = (.34, .335, .315); a = m.noise(.5, 8, .62, vec=p); b_ = m.noise(8, 7, .7, vec=p); col = m.mix(m.rng(a, .3, .7), T.dk(c, .72), T.dk(c, 1.12)); wet = m.rng(m.noise(.36, 3, .5, dist=.4, vec=m.vadd(p, (6, 2, 0))), .575, .60); damp = m.rng(m.noise(.36, 3, .5, dist=.4, vec=m.vadd(p, (6, 2, 0))), .52, .59); col = m.mix(m.mul(damp, .62), col, T.dk(c, .36)); du = m.mul(m.rng(m.noise(1.3, 9, .72, vec=p), .42, .7), m.inv(damp)); col = m.mix(m.mul(du, .5), col, (.50, .48, .43)); jt = m.mx(m.rng(m.math("PINGPONG", m.add(x, 1.5), 3.0), 0, .006, 1, 0), m.rng(m.math("PINGPONG", y, 3.0), 0, .006, 1, 0)); col = m.mix(m.mul(jt, .7), col, (.09, .085, .08))
    r = m.sub(m.add(.55, m.mul(du, .35)), m.mul(damp, .28)); r = m.mx(.03, m.sub(r, m.mul(wet, .6))); m.set_b(color=col, rough=r, normal=m.bump(m.mul(m.mul(b_, m.inv(wet)), .6), .35, .003)); return m.m


def prop(h=3.2, seed=0):
    """Steel prop with its inner tube, collar, pin and plates."""
    q = random.Random(seed); g = T.coated((.42, .10, .03) if q.random() < .5 else (.46, .30, .04), .5, .6); st = T.galv()
    with Asset("prop") as A:
        box(.13, .13, .008, st, (0, 0, 0), b=.001); cyl(.030, h * .56, g, (0, 0, .005)); cyl(.038, .10, st, (0, 0, h * .54)); rod((-.09, 0, h * .57), (.09, 0, h * .57), .007, st); cyl(.024, h * .44 - .01, st, (0, 0, h * .56)); box(.13, .13, .008, st, (0, 0, h - .008), b=.001); rod((-.10, .0, h * .62), (.05, 0, h * .62), .006, st)
    return A


def build():
    X0, X1, Y0, Y1, H = -12.0, 15.0, -4.0, 31.0, 3.5; fm = formed(); box(X1 - X0, Y1 - Y0, .2, slab_mat(), ((X0 + X1) / 2, (Y0 + Y1) / 2, -.2), b=0)
    B.wall("x", X0, Y0, Y1, H, fm, [(4, 7.2, 1.9, 3.1)], .3, out=-1); B.wall("y", Y1, X0, X1, H, fm, [(3.2, 9.2, 0, 3.0)], .3, out=1); B.wall("x", X1, Y0, Y1, H, fm, out=1); B.wall("y", Y0, X0, X1, H, fm, out=-1); box(X1 - X0, Y1 - Y0, .2, fm, ((X0 + X1) / 2, (Y0 + Y1) / 2, H), b=0)
    # daylight: the ramp at the far end and a light well on the left
    B.backdrop(B.outside("sky", 900, 500), 16, 9, 11, (6.2, Y1 + 9, 3.2)); B.daylight("y", Y1 - .2, 6.2, 1.5, 5.8, 2.9, 900, -1); surf(lambda u, v: (3.2 + u * 6, Y1 + v * 9, v * 2.0), 1, 1, T.concrete((.40, .39, .37), .9, 1, .6, .3)); B.daylight("x", X0 + .1, 5.6, 2.5, 3.1, 1.15, 420); B.backdrop(B.outside("sky", 600, 300), 6, 4, 11, (X0 - 1.6, 5.6, 2.6), (90, 0, 90)); sun(5, 34, 12, (1, .91, .78), .8)
    # beams, columns with chamfers, drop heads; yellow-black guards and level marks
    cx, cy = [-9.0, -3.2, 2.6, 8.4, 14.2], [1.4, 7.4, 13.4, 19.4, 25.4]; tp = T.plastic((.05, .055, .06), .5); co = prism_me([(-.23, -.26), (.23, -.26), (.26, -.23), (.26, .23), (.23, .26), (-.23, .26), (-.26, .23), (-.26, -.23)], H - .02, .004, 1)
    for x in cx:
        for y in cy:
            ob(co, fm, (x, y, 0)); box(.53, .53, .002, T.plastic((.05, .16, .45), .6), (x, y, 1.0), b=0); box(1.6, 1.6, .16, fm, (x, y, H - .16), b=.012)
        box(.42, Y1 - Y0, .40, fm, (x, (Y0 + Y1) / 2, H - .40), b=.012)
    for y in cy:
        box(X1 - X0, .36, .34, fm, ((X0 + X1) / 2, y, H - .34), b=.012)
    # props under the last bays with timber beams across
    pr = [prop(H - .42, s) for s in range(4)]; yb = T.wood((.62, .42, .12), (.50, .33, .09), .6, .8, "X"); k = 0
    for i in range(9):
        for j in range(5):
            x, y = -11 + i * 1.45, 15.0 + j * 1.5
            if any(abs(x - a) < .5 and abs(y - b) < .5 for a in cx for b in cy) or (i, j) in ((8, 0), (7, 0), (3, 0)):
                continue
            pr[k % 4].put((x + rr(-.04, .04), y + rr(-.04, .04), 0), rr(0, 90), tilt=(rr(-.5, .5), rr(-.5, .5))); k += 1
    for j in range(5):
        box(12.4, .08, .20, yb, (-5.2, 15.0 + j * 1.5, H - .42), b=.004)
    # string of lamps along the walkway: guards, sagging cable
    ys = [-1.5 + i * 3.4 for i in range(9)]; bk = T.rubber((.55, .30, .02))
    for (a, b) in zip(ys, ys[1:]):
        ob(tube_me(hang((-.55, a, 3.02), (-.55, b, 3.02), .22, 14), .006, 7), bk)
    for i, y in enumerate(ys):
        rod((-.55, y, 3.02), (-.55, y, 3.10), .003, T.steel(.4)); cyl(.022, .07, T.plastic((.02, .02, .02)), (-.55, y, 2.94)); ob(lathe_me([(0, -.10), (.024, -.092), (.034, -.065), (.030, -.035), (.016, -.005), (.014, 0)], 20, "smooth"), T.emit((1, .80, .52), 42), (-.55, y, 2.94))
        for a in range(6):
            t = TAU * a / 6; tube([(-.55 + .024 * math.cos(t), y + .024 * math.sin(t), 2.945), (-.55 + .058 * math.cos(t), y + .058 * math.sin(t), 2.89), (-.55 + .05 * math.cos(t), y + .05 * math.sin(t), 2.81), (-.55, y, 2.785)], .0016, T.steel(.35), 5, bend=.012)
        point(95 if i < 6 else 70, (-.55, y, 2.87), (1, .80, .54), .035)
    # material: formwork panels, timber, bars with caps, sacks on a pallet, pump and hose, barrow, barrier
    pn = T.ply((.42, .25, .11)); rs = T.black_steel()
    for i in range(12):
        box(1.22, 2.44, .021, pn, (4.6 + rr(-.03, .03), 4.8 + rr(-.03, .03), .11 + i * .0215), rr(-1.2, 1.2) + 4, b=.002)
    for y in (4.0, 5.6):
        box(1.3, .09, .09, yb, (4.6, y, 0), 4, b=.004); 
    for i in range(16):
        bar((-5.4 + (i % 8) * .10, 2.0, .045 + (i // 8) * .10), (-5.3 + (i % 8) * .10, 5.8 + rr(-.2, .2), .045 + (i // 8) * .10), .092, .09, T.wood((.58, .44, .28), (.45, .31, .18), .8, .9, "Y"), .003)
    rb = T.coated((.20, .095, .045), .75, .5)
    for i in range(26):
        rod((1.3 + rr(-.12, .12), 8.4 + rr(-.2, .2), .02 + rr(0, .07)), (1.55 + rr(-.10, .10), 13.2 + rr(-.3, .3), .02 + rr(0, .07)), .008, rb, 6)
    S.pallet((2.55, 3.35, 0), 12)
    for i in range(9):
        S.bag((2.32 + (i % 2) * .44, 3.20 + ((i // 2) % 2) * .34 if False else 3.35 + rr(-.03, .03), .147 + (i // 2) * .11), 12 + rr(-5, 5), seed=i)
    ho = T.rubber((.05, .16, .30), .4); cyl(.16, .34, T.coated((.50, .30, .03), .4), (-2.35, 3.0, 0), b=.02); tube([(-2.42, 3.0, .34), (-2.42, 3.0, .44), (-2.28, 3.0, .44), (-2.28, 3.0, .34)], .008, rs, bend=.03); cable([(-2.2, 3.0, .24), (-1.9, 2.6, .10), (-1.6, 2.9, .035), (-1.9, 4.2, .035), (-1.3, 6.0, .035), (-1.9, 8.6, .035), (-1.4, 12, .035)], .032, ho, 14, 12)
    S.cable_reel((-1.55, 1.55, 0), 40); S.bucket((-1.05, 1.95, 0), 10, (.03, .03, .035)); S.ladder((3.55, 7.25, 0), 60, 2.4, 8); S.broom((2.33, 1.22, 0), (2.30, 1.10, 1.42)); S.work_light((-3.9, 9.0, 0), 200, 1.8, True, tilt=-6, watt=170, col=(1, .86, .66))
    for x, y in ((6.0, 9.4), (8.6, 9.6), (11.4, 9.3)):
        rod((x, y, 0), (x, y, 1.05), .02, T.coated((.66, .66, .64))); cyl(.14, .06, T.rubber(), (x, y, 0))
    S.barrier_tape([(6.0, 9.4, .98), (8.6, 9.6, .98), (11.4, 9.3, .98)]); S.bits(180, -5, 5, .2, 10, T.concrete((.42, .41, .38), .95, 6, 0, 0, 0, world=False), (.006, .035), flat=False); S.bits(60, -4, 4, .5, 8, T.wood(), (.01, .07)); S.dust_heap((-3.6, 4.6, 0), .55, .22, T.concrete((.42, .39, .33), .95, 6, 0, 0, 0, world=False), 5)
    camera((.55, -2.45, 1.58), (-.35, 7.5, 1.42), 24, roll=-.8, fstop=8, focus=6)
