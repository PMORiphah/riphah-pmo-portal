"""Library: the new study pods with acoustic felt walls and screens, shelves behind."""
from ..kit import *
from .. import mats as T, rooms as B, site as S, props as P

SIZE = (1200, 800)
SEED = 31
DEVELOP = dict(temp=.16, ev=.0, sat=1.32)
X0, X1, Y0, Y1, Z = -5.2, 3.5, -3.0, 13.0, 3.30


def carpet(c1=(.085, .105, .115), c2=(.115, .135, .145), acc=(.36, .23, .06), size=.5):
    m = T.M("carpet"); p = m.pos(); bc, j = m.brick(size, size, .0008, p, 0, smooth=0, freq=1); t = m.xyz(bc)[0]; n = m.noise(260, 5, .8, vec=p); st = m.math("SINE", m.mul(m.xyz(p)[0], 700)); col = m.mix(t, c1, c2); col = m.mix(m.math("GREATER_THAN", t, .955), col, acc); col = m.mix(m.rng(n, .3, .7, 0, .55), col, T.dk(c1, .45)); col = m.mix(m.mul(m.rng(m.noise(1.4, 8, .7, vec=p), .5, .75), .22), col, (.42, .40, .36)); col = m.mix(m.mul(j, .5), col, T.dk(c1, .4)); m.set_b(color=col, rough=.97, normal=m.bump(m.add(n, m.mul(st, .2)), .5, .003), sheen=.25, spec=.15); return m.m


def hall(books_=True):
    box(X1 - X0 + .4, Y1 - Y0 + .4, .1, carpet(), ((X0 + X1) / 2, (Y0 + Y1) / 2, -.1), b=0); wl = T.paint((.71, .70, .665), .55, .08); wins = [(-1.6, .8), (1.8, 4.2), (5.2, 7.6), (8.6, 11.0)]
    B.wall("x", X1, Y0, Y1, 3.8, wl, out=1); B.wall("x", X0, Y0, Y1, 3.8, wl, [(a, b, .55, 2.85) for a, b in wins], .3, out=-1); B.wall("y", Y1, X0, X1, 3.8, T.paint((.055, .115, .10), .55, .05), out=1); B.wall("y", Y0, X0, X1, 3.8, wl, out=-1)
    for a, b in wins:
        B.window(b - a, 2.3, T.coated((.05, .055, .06), .35), panes=2, transom=.55, handles=False).put((X0, (a + b) / 2, .55), 90); B.daylight("x", X0 + .1, (a + b) / 2, 1.7, b - a - .1, 2.2, 150)
    B.backdrop(B.outside("trees", 1800, 600, 12), 34, 11, 16, (X0 - 7, 4.5, 2.9), (90, 0, 90)); sun(3.6, 30, 292, (1, .88, .70), .7)
    box(X1 - X0, Y1 - Y0, .1, T.paint((.60, .60, .58), .8, 0), ((X0 + X1) / 2, (Y0 + Y1) / 2, Z + .35), b=0)
    # hanging acoustic fins and light lines
    fn = T.felt((.10, .165, .145)); fn2 = T.felt((.30, .32, .29))
    for i in range(27):
        y = Y0 + .4 + i * .58
        if abs(y - 0) > -1:
            box(X1 - X0 - .5, .05, .26, fn if i % 3 else fn2, ((X0 + X1) / 2, y, Z), b=.006)
    for x in (-3.4, .05):
        for k in range(5):
            y = Y0 + 1.7 + k * 3.0; box(.07, 2.3, .06, T.coated((.05, .05, .055), .4), (x, y, Z - .16), b=.004); box(.055, 2.26, .006, T.emit((1, .95, .87), 11), (x, y, Z - .165), b=0); area(.06, 2.2, 26, (x, y, Z - .17), (x, y, 0), (1, .94, .85), 150)
    if books_:
        sh = [P.bookshelf(1.0, 2.3, .32, 6, k, .90, (.44, .31, .20)) for k in range(4)]
        for i in range(8):
            sh[i % 4].put((X0 + .75 + i * 1.02, Y1 - .34, 0), 0)
        for r in range(3):    # free-standing rows, seen from their ends
            for i in range(3):
                for s in (0, 1):
                    sh[(i + r + s) % 4].put((X0 + 1.25 + i * 1.02, 8.1 + r * 1.55 + (.33 if s else 0), 0), 180 if s else 0) if s == 0 or True else None


def build():
    hall(); pods = [P.pod((.055, .135, .115), k=k, on=k != 3) for k in range(3)] + [P.pod((.055, .135, .115), k=4, on=False)]
    ch = P.poly_chair((.60, .31, .055), (.045, .047, .05)); ch2 = P.poly_chair((.05, .13, .115), (.045, .047, .05))
    for i in range(7):
        y = .55 + i * 1.42; pods[[0, 1, 2, 0, 3, 1, 2][i]].put((X1 - .92, y, 0), -90); (ch if i % 3 != 1 else ch2).put((X1 - 1.32 + rr(-.10, .06), y + rr(-.08, .08), 0), -90 + 180 - 90 + 0 + rr(-22, 22) if False else -90 + rr(-20, 20))
    for i in range(4):
        P.felt_lamp((-1.55, 1.7 + i * 2.35, 2.05), Z + .3, .34, (.42, .25, .055) if i % 2 else (.055, .135, .115), watt=20)
    # a long reading table under the lamps, its chairs, some books and a plant
    tp = T.wood((.52, .38, .25), (.38, .26, .16), .34, .7, "Y", vary=.03); bk = T.coated((.045, .047, .05), .4)
    for y in (2.2, 6.0):
        slab(1.15, 3.3, .032, .03, tp, (-1.55, y + .6, .72), b=.005)
        for dy in (-1.3, 1.3):
            tube([(-2.02, y + .6 + dy, .0), (-1.98, y + .6 + dy, .70), (-1.12, y + .6 + dy, .70), (-1.08, y + .6 + dy, .0)], .019, bk, bend=.05)
        for k in range(4):
            for s in (-1, 1):
                (ch2 if (k + s) % 3 else ch).put((-1.55 + s * .86 + rr(-.05, .05), y - .62 + k * .8, 0), (90 if s < 0 else -90) * -1 + rr(-9, 9))
    q = random.Random(5)
    for x, y, r_ in ((-1.75, 2.0, 12), (-1.3, 3.4, -20), (-1.6, 6.1, 30)):
        z = .753
        for k in range(q.randint(2, 4)):
            t = q.uniform(.018, .036); slab(.165, .235, t, .004, T.plastic(q.choice(P.BOOKS), .45), (x, y, z), r_ + q.uniform(-10, 10), b=.002); z += t
    P.plant((X0 + .75, 1.3, 0), 1.9, "ficus", (.055, .057, .06), 3); P.plant((X0 + .7, 4.7, 0), 1.6, "strelitzia", (.55, .53, .49), 4); P.plant((X1 - .55, 11.3, 0), 2.0, "ficus", (.055, .057, .06), 6)
    camera((.10, -1.55, 1.55), (1.42, 4.4, 1.02), 24, roll=.5, fstop=6, focus=3.6)
