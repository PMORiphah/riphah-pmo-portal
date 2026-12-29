"""The same library five weeks earlier: stripped floor, metal studs, plasterboard, a scaffold tower, dust in the light."""
from ..kit import *
from .. import mats as T, rooms as B, site as S, props as P
from .library_pods import X0, X1, Y0, Y1, Z

SIZE = (1200, 800)
SEED = 32
DEVELOP = dict(temp=.12, ev=.05, haze=.05, haze_c=(1.0, .96, .88), contrast=1.55)


def floor_mat():
    """Screed after the old carpet came off: glue in stripes, patches of levelling compound, dust."""
    m = T.M("stripped"); p = m.pos(); x, y, z = m.xyz(p); a = m.noise(.6, 8, .62, vec=p); f = m.noise(38, 7, .72, vec=p); c = (.37, .35, .315); col = m.mix(m.rng(a, .3, .7), T.dk(c, .72), T.dk(c, 1.12)); gl = m.mul(m.rng(m.noise(1, 7, .7, dist=.5, vec=m.map(p, (2.2, .5, 1))), .50, .60), m.rng(m.noise(9, 7, .75, vec=p), .38, .55)); col = m.mix(m.mul(gl, .75), col, (.20, .155, .085)); gr = m.mx(m.rng(m.math("PINGPONG", x, .25), 0, .006, 1, 0), m.rng(m.math("PINGPONG", y, .25), 0, .006, 1, 0)); col = m.mix(m.mul(gr, m.rng(m.noise(1.1, 3, vec=p), .45, .6, 0, .5)), col, (.17, .14, .09)); lv = m.rng(m.noise(.42, 3, .5, dist=.5, vec=m.vadd(p, (3, 8, 0))), .57, .60); col = m.mix(lv, col, (.50, .495, .47)); du = m.rng(m.noise(1.5, 9, .72, vec=m.vadd(p, (7, 1, 0))), .42, .72); col = m.mix(m.mul(du, .55), col, (.60, .575, .53))
    m.set_b(color=col, rough=m.sub(.93, m.mul(gl, .25)), normal=m.bump(m.add(f, m.mul(gl, .8)), .45, .003)); return m.m


def build():
    box(X1 - X0 + .4, Y1 - Y0 + .4, .1, floor_mat(), ((X0 + X1) / 2, (Y0 + Y1) / 2, -.1), b=0); wl = T.paint((.60, .575, .51), .75, .5, patches=1.0, patch_c=(.66, .65, .61)); wins = [(-1.6, .8), (1.8, 4.2), (5.2, 7.6), (8.6, 11.0)]
    B.wall("x", X1, Y0, Y1, 3.9, wl, out=1); B.wall("x", X0, Y0, Y1, 3.9, wl, [(a, b, .55, 2.85) for a, b in wins], .3, out=-1); B.wall("y", Y1, X0, X1, 3.9, wl, [(-3.6, -2.2, 0, 2.3)], out=1); B.wall("y", Y0, X0, X1, 3.9, wl, out=-1)
    for a, b in wins:
        B.window(b - a, 2.3, T.coated((.05, .055, .06), .35), panes=2, transom=.55, handles=False, dirt=.35).put((X0, (a + b) / 2, .55), 90); B.daylight("x", X0 + .1, (a + b) / 2, 1.7, b - a - .1, 2.2, 190)
    B.backdrop(B.outside("trees", 1800, 600, 12), 34, 11, 16, (X0 - 7, 4.5, 2.9), (90, 0, 90)); sun(6.5, 32, 284, (1, .89, .72), .7)
    # bare soffit with beams, ducts, pipes, old hangers, a temporary lamp string
    sf = T.concrete((.40, .385, .355), .9, .8, .5, .3, .5); box(X1 - X0, Y1 - Y0, .1, sf, ((X0 + X1) / 2, (Y0 + Y1) / 2, 3.75), b=0)
    for y in (-.2, 3.8, 7.8, 11.8):
        box(X1 - X0, .35, .38, sf, ((X0 + X1) / 2, y, 3.38), b=.01)
    ga = T.galv(); box(.62, Y1 - Y0, .38, ga, (.9, (Y0 + Y1) / 2, 2.98), b=.006)
    for k in range(9):
        box(.68, .035, .43, ga, (.9, Y0 + 1 + k * 1.6, 2.955), b=.003)
    for x, r, c in ((2.2, .045, T.coated((.42, .04, .03), .4)), (2.42, .028, T.coated((.42, .04, .03), .4)), (-.2, .02, T.copper()), (-.32, .02, T.copper())):
        rod((x, Y0, 3.18), (x, Y1, 3.18), r, c)
    P.cable_tray((-1.4, Y0, 3.02), (-1.4, Y1, 3.02), .3, rods=3.75); P.cable_bundle((-1.4, Y0, 3.02), (-1.4, Y1, 3.02), 12, seed=2, mats=[T.rubber((.6, .6, .58)), T.rubber((.03, .16, .42)), T.rubber((.03, .03, .03))])
    for i, (x, y, l) in enumerate(((-2.3, 3.0, .9), (.2, 5.2, .7), (-3.2, 6.0, 1.1), (1.7, 2.2, .8), (-.9, 7.2, .8))):
        cable([(x, y, 3.7), (x + .02, y, 3.4), (x + .05 * (-1) ** i, y + .04, 3.7 - l * .7), (x + .03, y, 3.7 - l)], .005, T.rubber([(.6, .6, .58), (.03, .03, .03)][i % 2]))
    # stud partitions: one across, boarded on part; one along the right side
    P.stud_wall("y", 6.3, -1.0, X1, 3.35, board=[(1.1, X1, -1)], doors=[(-.35, .65)]); P.stud_wall("x", 1.10, 6.3, 11.8, 3.35, board=[(6.4, 8.8, -1)])
    P.stud_wall("x", 2.15, 1.2, 6.25, 3.35, board=[(3.65, 6.05, -1, 2.4)])
    # tower, boards, bags, tools
    S.scaffold((-2.15, 4.3, 0), 84, 1.25, 1.9, 1, 1.95); P.board_stack((-3.9, 1.4, 0), 4, 16); S.pallet((.35, 9.0, 0), 5)
    for k in range(6):
        S.bag((.75 + (k % 2) * .46, 2.55 + rr(-.03, .03), .02 + (k // 2) * .105), 2 + rr(-4, 4), seed=k)
    S.bucket((-.45, 1.75, 0), 20, (.62, .60, .55), full=T.filler()); S.bucket((-.12, 1.45, 0), 60, (.03, .03, .035)); S.tool_bag((.55, 1.55, 0), 32); S.drill((.22, 2.0, 0), 200); S.work_light((-.25, 5.35, 0), 160, 1.75, True, tilt=-8, watt=130, col=(1, .84, .62)); S.ladder((1.35, 5.1, 0), 34, 2.2, 7); S.broom((-1.05, 2.25, 0), (-1.32, 2.62, 1.30)); S.cable_reel((-.95, 1.05, 0), 38)
    cable([(-.80, 1.1, .01), (-.55, 1.6, .009), (-.95, 2.7, .009), (-.45, 4.0, .009), (-.15, 5.0, .009), (-.22, 5.4, .02)], .0055, T.rubber((.55, .13, .02)), 14)
    gs = T.gypsum(); [slab(rr(.1, .5), rr(.06, .3), .0125, .001, gs, (rr(.3, 1.9), rr(3.0, 5.6), .001 + k * .0003), rr(0, 180), b=.001) for k in range(16)]; st = T.galv(); [box(rr(.4, 1.6), .05, .035, st, (rr(-.6, 1.6), rr(3.2, 5.8), .002), rr(-30, 60), b=.001) for k in range(7)]
    S.bits(160, -2.5, 2, .5, 6, T.filler(), (.004, .02)); S.dust_heap((-1.3, 2.9, 0), .24, .05, T.filler((.62, .60, .56)), 2); S.carton(.5, .4, .3, (-3.2, 3.1, 0), 20, seed=2); S.helmet((-3.75, 1.2, .285), 30, (.72, .45, .02))
    # long studs standing against the wall
    for k in range(9):
        bar((X1 - .55 + k * .035, 1.7 + k * .06, 0), (X1 - .06, 2.05 + k * .05, 3.0), .048, .075, st, .0008)
    camera((-.62, -1.85, 1.55), (-.10, 4.4, 1.32), 24, roll=-.8, fstop=8, focus=4.8)
