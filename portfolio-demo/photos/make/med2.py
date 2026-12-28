"""Bigger medical equipment: surgical lights, operating table, ceiling pendants, ventilator, dental units."""
from .kit import *
from . import mats as T, site as S, med as H


def cushion(path, widths, thick, mat, bolster=.0, at=(0, 0, 0), rot=0, n=12, edge=.5, sub=3):
    """Upholstered body along a spine of (y, z) points: widths and thickness per point; bolster lifts the sides."""
    P = spl([(0, y, z) for y, z in path], sub); m = len(P); W = _interp(widths, m); Th = _interp(thick, m); rings = []
    for i, p in enumerate(P):
        t = (P[min(i + 1, m - 1)] - P[max(i - 1, 0)]).normalized(); nr = Vector((0, -t.z, t.y)); e = min(i, m - 1 - i) / max(1, m - 1); k = min(1, e / .10) if e < .10 else 1; k = (1 - (1 - k) ** 2) ** .5; w, h = W[i] * (.86 + .14 * k), Th[i] * (.35 + .65 * k); ring = []
        for j in range(4 * n):
            a = TAU * j / (4 * n); c_, s_ = math.cos(a), math.sin(a); x = math.copysign(abs(c_) ** edge, c_) * w / 2; z = math.copysign(abs(s_) ** edge, s_) * h / 2; z += bolster * (abs(x) / (w / 2)) ** 2.6 * (1 if s_ > 0 else .6); ring.append(p + Vector((x, 0, 0)) + nr * z)
        rings.append(ring)
    return loft(rings, mat, at, rot)


def _interp(v, m):
    if not isinstance(v, (list, tuple)):
        return [v] * m
    out = []
    for i in range(m):
        k = i / (m - 1) * (len(v) - 1); a = min(int(k), len(v) - 2); f = k - a; f = f * f * (3 - 2 * f); out.append(v[a] + (v[a + 1] - v[a]) * f)
    return out


def light_head(r=.33, on=True, power=26, col=(1, .97, .90), petals=4):
    """Head of a surgical light, looking down (−Z), its middle at the origin."""
    wh = T.plastic((.76, .77, .77), .22); gr = T.plastic((.36, .38, .40), .35); gl = T.plastic((.52, .55, .57), .10); em = T.emit(col, power) if on else T.plastic((.62, .64, .62), .12); rim = T.plastic((.10, .20, .24), .35)
    with Asset("head") as A:
        for k in range(petals):
            a0 = TAU * k / petals; sp = TAU / petals * .90; ro, ri = r, r * .30; poly = []
            for i in range(17):
                a = a0 - sp / 2 + sp * i / 16; q = 1 - .07 * abs(2 * i / 16 - 1) ** 6; poly.append((ro * q * math.cos(a), ro * q * math.sin(a)))
            for i in range(9):
                a = a0 + sp / 2 * .8 - sp * .8 * i / 8; poly.append((ri * math.cos(a), ri * math.sin(a)))
            prism(poly, .052, wh, (0, 0, -.004), b=.012, seg=3); c = Vector((sum(p[0] for p in poly) / len(poly), sum(p[1] for p in poly) / len(poly), 0)); in_ = [((x - c.x) * .90 + c.x, (y - c.y) * .90 + c.y) for x, y in poly]; prism(in_, .006, gl, (0, 0, -.0085), b=.002, seg=1)
            for ring, cnt in ((.44, 2), (.60, 4), (.76, 5), (.905, 6)):
                for i in range(cnt):
                    a = a0 + (i - (cnt - 1) / 2) * sp / (cnt + .35) * (.88 if ring < .5 else .95); x, y = r * ring * math.cos(a), r * ring * math.sin(a); lathe([(0, 0), (.0195, 0), (.0210, .003), (.0195, .005), (0, .005)], T.chrome(.12), (x, y, -.0125), seg=20); lathe([(0, 0), (.0165, .0005), (.0165, .004), (0, .004)], em, (x, y, -.0145), seg=18)
        lathe([(0, -.02), (.058, -.018), (.066, .0), (.066, .04), (.045, .062), (0, .066)], wh, seg=44); lathe([(0, -.155), (.012, -.153), (.017, -.14), (.0145, -.09), (.018, -.045), (.028, -.028), (.03, -.016), (0, -.016)], T.plastic((.58, .60, .60), .3), seg=30)
        for k in range(petals):
            a = TAU * (k + .5) / petals; bar((.05 * math.cos(a), .05 * math.sin(a), .022), (r * .95 * math.cos(a), r * .95 * math.sin(a), .022), .018, .022, gr, .005)
        tube([(r * .985 * math.cos(TAU * i / 72), r * .985 * math.sin(TAU * i / 72), .022) for i in range(72)], .012, gr, 10, closed=True)
    return A


def surgical_light(hub, elbow, wrist, head, aim, r=.33, on=True, watt=120, col=(1, .96, .88), film=False, size=26):
    """Light on its ceiling arms: hub (on the ceiling), elbow, wrist, middle of the head, and the point it is aimed at."""
    wh = T.coated((.74, .75, .755), .25); gr = T.plastic((.40, .42, .44), .35); Hb, E, W, C = (Vector(p) for p in (hub, elbow, wrist, head)); d = (Vector(aim) - C).normalized()
    a, b = Vector((Hb.x, Hb.y, E.z)), E; arm = bar(a, b, .075, .085, wh, .02); arm2 = bar(E - Vector((0, 0, .06)), W, .062, .078, wh, .02)
    for p, h, rr_ in ((a, .15, .058), (E, .19, .055), (W, .12, .042)):
        lathe([(0, -h / 2), (rr_ * .9, -h / 2), (rr_, -h / 2 + .006), (rr_, h / 2 - .006), (rr_ * .9, h / 2), (0, h / 2)], wh, p - Vector((0, 0, .03 if p is E else 0)), seg=36); lathe([(rr_ * 1.01, -.002), (rr_ * 1.02, 0), (rr_ * 1.01, .002)], gr, p, seg=36)
    q = (-d).to_track_quat("Z", "Y"); side = (W - C); side = (side - d * side.dot(d)); side = side.normalized() if side.length > .02 else q @ Vector((1, 0, 0)); up = -d; top = C + up * .20 + side * .0; R0 = r + .055
    arc = [C + up * .018 + side * R0 * math.cos(t) + up * (R0 * .78) * math.sin(t) for t in (math.pi * .5 * i / 10 for i in range(11))]; ob(tube_me(arc, .017, 14), wh); ob(tube_me(fillet([arc[-1], arc[-1] + up * .03, W - Vector((0, 0, .02)), W], .05), .020, 14), wh); rod(C + side * (r - .02) + up * .018, C + side * (R0 + .012) + up * .018, .015, gr)
    h = light_head(r, on); e = h.put(tuple(C), 0); e.rotation_euler = q.to_euler()
    if on:
        spot(watt, tuple(C + d * .03), aim, col, size, .55, r * .55); area(r * 1.3, r * 1.3, watt * .05, tuple(C + d * .03), aim, col, 120)


def hub_cover(at, r=.17):
    lathe([(0, -.11), (r * .55, -.11), (r * .92, -.07), (r, -.02), (r, 0), (0, 0)], T.coated((.74, .75, .755), .25), at, seg=48)


def op_table(at, rot=0, h=.86, c=(.018, .020, .024), film=True, arms=True, drape=None):
    """Operating table, head at +Y."""
    st = T.steel(.22); pad = T.leather(c, .42); gr = T.plastic((.20, .21, .22), .4)
    with Group(at, rot):
        slab(.52, 1.05, .10, .07, T.wrapped((.50, .52, .53), .8, 1.0, .18) if film else st, (0, .08, .015), b=.03); slab(.36, .52, .06, .05, st, (0, .12, .11), b=.02)
        for x in (-.18, .18):
            for y in (-.36, .52):
                S.castor((x, y, 0), .045, h=.03, rot=rr(0, 360), w=.03, lock=False)
        for i, (w, z0, z1) in enumerate(((.34, .14, .36), (.31, .30, .52), (.28, .48, h - .16))):
            slab(w, w * 1.18, z1 - z0, .035, st, (0, .12, z0), b=.004)
        slab(.40, .62, .06, .02, gr, (0, .10, h - .17), b=.01)
        zt = h - .10
        for y0, l, n in ((-1.02, .58, 0), (-.43, .52, 1), (.10, .60, 1), (.72, .30, 2)):
            w = .52 if n < 2 else .30; box(w - .04, l - .015, .022, st, (0, y0 + l / 2, zt - .022), b=.003); slab(w, l - .010, .072, .035, pad, (0, y0 + l / 2, zt), b=.022, seg=4)
            if n < 2:
                for x in (-w / 2 - .022, w / 2 + .022):
                    box(.010, l - .06, .028, st, (x, y0 + l / 2, zt - .022), b=.002)
                    for y in (y0 + .08, y0 + l - .08):
                        box(.03, .02, .02, st, (x * .94, y, zt - .018), b=.002)
        if arms:
            for s in (-1, 1):
                with Group((s * .27, .52, zt - .01), rot=s * (-74)):
                    box(.10, .60, .014, st, (0, .30, 0), b=.003); slab(.135, .60, .05, .03, pad, (0, .32, .014), b=.018, seg=4)
                bar((s * .285, .50, zt - .04), (s * .285, .50, zt + .02), .03, .04, st)


def rail_shelf(w=.52, d=.42, mat=None):
    pass


def pendant(at, ceil, rot=0, h=1.35, shelves=(.30, .75), drop=None, screens=1, pumps=2, film=False, seed=0, w=.30, gases=True):
    """Ceiling pendant: arm, column with gas outlets and sockets, shelves with equipment. at = foot point of the column (x, y, lower end z)."""
    wh = T.coated((.74, .75, .755), .26); al = T.alu(.3); gr = T.plastic((.45, .47, .48), .35); x, y, z = at
    with Group(at, rot):
        slab(w, .24, h, .035, wh, (0, 0, 0), b=.008); lathe([(0, 0), (.10, 0), (.10, ceil - z - h), (0, ceil - z - h)], wh, (0, 0, h), seg=36); lathe([(0, 0), (.19, 0), (.19, -.03), (.12, -.10), (0, -.10)], wh, (0, 0, ceil - z), seg=44)
        for sx in (-1, 1):
            box(.014, .20, h - .1, al, (sx * (w / 2 + .003), 0, .05), b=.002)
        if gases:
            for i, k in enumerate(("o2", "air", "vac", "o2")):
                H.gas_outlet(((-.068 if i % 2 else .068), -.121, h - .16 - .125 * (i // 2)), k)
        for i in range(3):
            H.S_socket((0, -.121, h - .44 - i * .10), 2)
        for zz in shelves:
            slab(.54, .44, .022, .04, wh, (0, -.30, zz), b=.006); bar((-.27, -.52, zz + .02), (.27, -.52, zz + .02), .012, .03, T.steel(.25), .003)
            for s in (-1, 1):
                bar((s * .27, -.10, zz + .012), (s * .27, -.52, zz + .012), .010, .028, T.steel(.25), .003)
            box(.40, .30, .035, gr, (0, -.28, zz - .035), b=.006)
        rod((.23, .02, .10), (.23, .02, h + .30), .0155, T.steel(.2)) ; bar((w / 2, .02, h * .55), (.23, .02, h * .55), .04, .04, gr)
        for k in range(pumps):
            infusion_pump((.23, -.055, h * .58 + k * .165), seed=seed + k)
        for k in range(screens):
            H.arm([(-w / 2, 0, h - .22 - k * .4), (-w / 2 - .16, -.10, h - .22 - k * .4), (-w / 2 - .16, -.20, h - .22 - k * .4)], .018); H.monitor((-w / 2 - .16, -.30, h - .20 - k * .4), 6, .44, .30, seed=seed + k, tilt=-5, film=film)


def infusion_pump(at, seed=0, on=True):
    b = T.plastic((.68, .70, .71), .3); f = T.plastic((.10, .22, .30), .3)
    with Group(at):
        slab(.17, .15, .135, .015, b, (0, 0, 0), b=.010); plane(.075, .045, H.S_pic_screen(("pump", seed % 3), lambda: _pump_img(seed % 3), 1.4) if on else T.dark_screen(), (-.028, -.0755, .092)); slab(.05, .012, .10, .006, f, (.052, -.075, .018), b=.003)
        for i in range(6):
            box(.016, .004, .010, T.plastic([(.55, .56, .56), (.08, .35, .12), (.55, .25, .03)][i % 3], .35), (-.055 + (i % 3) * .024, -.0765, .022 + (i // 3) * .018), b=.002)


def _pump_img(k):
    im = S.Image.new("RGB", (150, 90), (6, 26, 40)); d = S.ImageDraw.Draw(im); f = S.ImageFont.truetype("/usr/share/fonts/opentype/inter/Inter-SemiBold.otf", 44); d.text((12, 22), ["12.5", "4.0", "80"][k], font=f, fill=(150, 225, 245)); d.rectangle([12, 76, 100, 81], fill=(60, 130, 160)); return im


def ventilator(at, rot=0, film=False, on=False, seed=0):
    """Ventilator or anaesthesia trolley with screen, drawers and corrugated hoses, facing -Y."""
    b, g = T.plastic((.70, .715, .72), .3), T.plastic((.22, .28, .33), .35)
    with Group(at, rot):
        slab(.56, .60, .10, .06, g, (0, 0, .08), b=.03)
        for x in (-.23, .23):
            for y in (-.25, .25):
                S.castor((x, y, 0), .05, h=.10, rot=rr(0, 360), w=.03)
        slab(.44, .44, .62, .04, b, (0, .04, .17), b=.015)
        for i in range(3):
            box(.39, .012, .165, T.plastic((.62, .64, .65), .3), (0, -.185, .20 + i * .185), b=.004); bar((-.09, -.202, .325 + i * .185), (.09, -.202, .325 + i * .185), .012, .014, g, .004)
        slab(.52, .48, .035, .04, b, (0, 0, .80), b=.012); slab(.40, .30, .26, .035, b, (0, .06, .835), b=.02); H.monitor((0, -.09, 1.27), 0, .42, .30, seed=seed + 5, on=on, tilt=-10, handle=False); bar((0, .06, 1.09), (0, 0, 1.24), .07, .04, g, .01)
        for k, x in enumerate((-.12, .12)):
            lathe([(0, 0), (.024, 0), (.024, .03), (.018, .035), (0, .035)], T.plastic((.62, .64, .65)), (x, -.095, .93), (90, 0, 0), seg=24); P = spl([(x, -.13, .93), (x * 1.6, -.24, .90), (x * 2.2 + .05, -.30, .62), (.20 + k * .05, -.26, .44), (.34 + k * .05, -.10, .66), (.36 + k * .04, .06, .98)], 16); rs = [.0145 + (.0022 if i % 2 else 0) for i in range(len(P) * 3)]; PP = [P[min(len(P) - 1, i // 3)].lerp(P[min(len(P) - 1, i // 3 + 1)], (i % 3) / 3) for i in range(len(P) * 3 - 2)]; ob(tube_me(PP, rs[:len(PP)], 12), T.plastic([(.55, .68, .75), (.70, .72, .72)][k], .3))
        for k, c in enumerate(((.55, .10, .03), (.04, .16, .42))):
            slab(.095, .13, .17, .02, T.plastic(c, .35), (-.10 + k * .12, .02, 1.10), b=.012); lathe([(0, 0), (.034, 0), (.034, .035), (.028, .042), (0, .042)], T.plastic((.75, .75, .74), .3), (-.10 + k * .12, .02, 1.27), seg=30)
        if film:
            slab(.60, .56, 1.10, .08, T.film(.9, .6, .10), (0, 0, .14), b=.05)


# ── dental ────────────────────────────────────────────────────────────────────────────────────────────────────

def dental_unit(c=(.02, .12, .14), wrapped=True, seed=0, back=24, lamp_on=False, body=(.72, .73, .73)):
    """Dental chair with its delivery arm, lamp, spittoon and tray; the patient's head at +Y, foot at -Y."""
    b = T.plastic(body, .24); g = T.plastic((.36, .38, .40), .32); st = T.steel(.25); up = T.leather(c, .30) if not wrapped else T.wrapped(c, 1.0, 1.1, .20, .12); ch = T.chrome(.08)
    with Asset("dental") as A:
        slab(.60, .92, .045, .12, b, (0, .05, 0), b=.02); slab(.34, .40, .16, .07, b, (0, .16, .04), b=.04); prism([(-.13, -.17), (.13, -.17), (.13, .17), (-.13, .17)], .36, b, (0, .10, .14), b=.03, seg=3); slab(.44, .62, .09, .07, b, (0, .06, .42), b=.035)
        a = rad(back); path = [(-.98, .455), (-.84, .495), (-.66, .515), (-.46, .520), (-.26, .515), (-.05, .505), (.10, .520), (.22, .565)] + [(.24 + t * math.cos(a), .575 + t * math.sin(a)) for t in (.12, .26, .42, .58, .68)]
        cushion(path, [.34, .42, .46, .50, .54, .56, .55, .52, .52, .53, .52, .47, .36], [.055, .07, .075, .08, .09, .095, .095, .09, .085, .08, .075, .07, .055], up, .030, (0, 0, .045))
        cushion([(y, z - .035) for y, z in path], [.28, .36, .40, .44, .48, .50, .49, .46, .46, .47, .46, .41, .30], .05, b, 0, (0, 0, .015)); e = Vector((0, .24 + .68 * math.cos(a), .575 + .68 * math.sin(a) + .045)); d = Vector((0, math.cos(a), math.sin(a))); n = Vector((0, -math.sin(a), math.cos(a)))
        bar(e - d * .08 - n * .03, e + d * .12 - n * .02, .05, .012, st); hd = e + d * .15; cushion([(hd.y - .11 * math.cos(a), hd.z - .11 * math.sin(a)), (hd.y, hd.z + .01), (hd.y + .11 * math.cos(a), hd.z + .11 * math.sin(a))], [.22, .27, .22], [.06, .075, .06], up, .02)
        for s in (-1, 1):    # arm rests
            tube([(s * .29, .22, .50), (s * .33, .18, .66), (s * .33, -.10, .70)], .015, b, bend=.05); cushion([(-.13, .72), (.05, .725), (.20, .72)], .065, .042, up, 0, (s * .33, 0, 0))
        # side unit with bowl, cup filler, lamp post
        slab(.26, .40, .62, .09, b, (.46, .30, .10), b=.03); lathe([(0, .006), (.05, .004), (.10, .02), (.128, .055), (.132, .07), (.126, .072), (.118, .058), (.09, .026), (0, .012)], T.plastic((.80, .81, .80), .06), (.48, .20, .74), seg=44); lathe([(0, 0), (.06, 0), (.06, .03), (0, .03)], b, (.48, .20, .715), seg=30); tube([(.48, .36, .72), (.48, .36, .93), (.48, .28, .95), (.48, .25, .91)], .008, ch, bend=.03); tube([(.53, .34, .72), (.53, .34, .86), (.52, .27, .87), (.51, .26, .84)], .006, ch, bend=.02); lathe([(0, 0), (.026, 0), (.031, .075), (.029, .075), (.024, .003), (0, .003)], T.plastic((.55, .70, .78), .25), (.42, .34, .72), seg=26)
        lp = [Vector((.46, .42, .70)), Vector((.46, .42, 1.62)), Vector((.46, .42, 1.92))]; rod(lp[0], lp[2], .021, b); q1, q2, q3 = Vector((.46, .42, 1.90)), Vector((-.05, .62, 1.98)), Vector((-.18, .36, 1.72)); bar(q1, q2, .042, .05, b, .014); bar(q2, q3, .034, .042, b, .012)
        for p, r_ in ((q1, .036), (q2, .034), (q3, .026)):
            lathe([(0, -.045), (r_, -.045), (r_, .045), (0, .045)], g, p, seg=26)
        with Group(tuple(q3 + Vector((.10, -.06, -.06))), 8, (24, 0)):
            slab(.27, .13, .07, .05, b, (0, 0, -.02), b=.025); slab(.22, .085, .012, .035, T.emit((1, .95, .84), 24) if lamp_on else T.plastic((.55, .58, .58), .08), (0, 0, -.030), b=.003); tube([(-.155, -.02, 0), (-.155, -.10, -.02), (.155, -.10, -.02), (.155, -.02, 0)], .009, g, bend=.03)
        # delivery unit over the patient's chest
        j0, j1, j2 = Vector((.46, .06, .60)), Vector((.40, -.34, .86)), Vector((-.10, -.36, .96)); bar(Vector((.46, .20, .60)), j0, .06, .06, b, .02); bar(j0, j1, .05, .055, b, .016); bar(j1, j2, .046, .05, b, .016)
        for p in (j0, j1, j2):
            lathe([(0, -.05), (.038, -.05), (.038, .05), (0, .05)], g, p, seg=26)
        with Group((-.14, -.22, 1.00), 12):
            slab(.46, .30, .045, .05, b, (0, 0, 0), b=.016); slab(.40, .20, .012, .03, st, (0, .02, .047), b=.004); slab(.46, .06, .035, .02, b, (0, -.165, .010), (24, 0, 0), b=.010)
            for i in range(5):
                x = -.17 + i * .085; m_ = [ch, g, ch, st, g][i]; ob(lathe_me([(0, 0), (.0085, .002), (.0095, .03), (.0075, .08), (.0095, .115), (.006, .14), (.004, .155), (0, .157)], 20), m_, (x, -.175, .012), (28, 0, 0)); P = spl([(x, -.17, .012), (x, -.12, -.06), (x * .96, -.10, -.22), (x * .9, -.02, -.26), (x * .8, .08, -.10), (x * .7, .10, .0)], 8); ob(tube_me(P, .0048, 8), T.rubber([(.38, .40, .42), (.30, .33, .35)][i % 2], .4))
            tube([(-.24, -.02, .02), (-.28, -.10, .02), (-.28, -.20, .03)], .008, st, bend=.02)
        # foot control and its hose
        lathe([(0, 0), (.095, 0), (.10, .012), (.085, .03), (.05, .042), (0, .045)], g, (-.42, -.42, 0), seg=40); cable([(-.35, -.38, .015), (-.2, -.25, .010), (.05, -.38, .010), (.25, -.10, .012), (.36, .16, .04)], .007, g)
        if wrapped:
            slab(.46, .36, .22, .06, T.film(1.0, .7, .10), (-.14, -.235, .93), 12, b=.03); slab(.30, .20, .16, .06, T.film(1.0, .8, .10), (-.08, .30, 1.60), 8, b=.04)
    return A


def dental_stool(at, rot=0, c=(.02, .12, .14)):
    H.stool(at, rot, .50, c)
    with Group(at, rot):
        tube([(0, .16, .47), (0, .22, .47), (0, .24, .74)], .011, T.chrome(.1), bend=.05); cushion([(-.0, .0), (.0, .12), (-.0, .22)], [.24, .32, .28], [.03, .045, .03], T.leather(c), .02, (0, .235, .66))
