"""Hospital things: beds, manikin, curtains, bedhead units, monitors, trolleys."""
from .kit import *
from . import mats as T, site as S
from PIL import Image, ImageDraw, ImageFont, ImageFilter

WHITE, GREY = (.74, .75, .74), (.44, .46, .47)


def _section(w, h, r, n=8):
    return rrect(w, h, r, n)


def mattress(l=1.96, w=.86, h=.14, back=0, hinge=1.14, mat=None, z=0.0, grow=0.0, rough=0.0, seed=0, r=.045):
    """Mattress lying along Y (foot at -Y); the back part is raised by `back` degrees. grow/rough make the shell of its plastic bag."""
    a = rad(back); ys = [0, .004, .02, .06] + [.06 + (l - .12) * i / 46 for i in range(1, 46)] + [l - .06, l - .02, l - .004, l]; sec = _section(w + 2 * grow, h + 2 * grow, r + grow); rings = []

    def at(s):
        if s <= hinge - .10 or a == 0:
            return Vector((0, -l / 2 + s, 0)), 0.0
        if s >= hinge + .10:
            b = a; p = Vector((0, -l / 2 + hinge - .10, 0)); m = .20 / 8
            for i in range(8):
                q = a * (i + .5) / 8; p += Vector((0, math.cos(q), math.sin(q))) * m
            return p + Vector((0, math.cos(a), math.sin(a))) * (s - hinge - .10), a
        k = (s - hinge + .10) / .20; p = Vector((0, -l / 2 + hinge - .10, 0)); n = 6
        for i in range(n):
            q = a * k * (i + .5) / n; p += Vector((0, math.cos(q), math.sin(q))) * (.20 * k / n)
        return p, a * k
    for s in ys:
        e = min(s, l - s); ins = 0 if e >= .06 else (.045 * (1 - math.sqrt(max(0, 1 - (1 - e / .06) ** 2)))); p, b = at(s); ex = (grow if s > l / 2 else -grow) * (1 if e < .03 else 0); ring = []
        for x, zz in sec:
            k = Vector((x, 0, zz)); f = Vector((1 - ins / (w / 2), 1, 1 - ins / (h / 2) * .9)); k = Vector((k.x * f.x, 0, k.z * f.z))
            q = p + Vector((k.x, ex * math.cos(b) - k.z * math.sin(b), z + h / 2 + k.z * math.cos(b) + ex * math.sin(b)))
            if rough:
                n = mnoise.noise(q * 9 + Vector((seed * 3.3, 0, 0))) * .6 + abs(mnoise.noise(q * 21 + Vector((0, seed, 0)))) * .5; d = Vector((x / w, 0, zz / h)).normalized(); q += Vector((d.x, -d.z * math.sin(b), d.z * math.cos(b))) * n * rough
            ring.append(q)
        rings.append(ring)
    return loft(rings, mat)


def bed(back=0, wrapped=True, rails=("up", "up"), cover=(.035, .10, .20), seed=0, accent=(.16, .33, .40), sheet=False, live=False):
    """Electric ward bed, head at +Y. Mattress top at about 0.66 m."""
    wh, gr, dk_ = T.plastic(WHITE, .30), T.plastic(GREY, .38), T.plastic((.05, .055, .06), .45); met = T.coated((.62, .64, .65), .3); acc = T.plastic(accent, .35); st = T.steel(.3)
    with Asset("bed", live) as A:
        for x in (-.36, .36):
            for y in (-.86, .86):
                S.castor((x, y, 0), .072, h=.19, rot=rr(0, 360), body=gr)
            box(.05, 1.86, .055, met, (x * .92, 0, .185), b=.006)
        for y in (-.86, 0.0, .86):
            box(.72, .06, .05, met, (0, y, .188), b=.006)
        slab(.60, 1.30, .06, .05, wh, (0, 0, .205), b=.02); slab(.34, .26, .09, .04, gr, (0, .1, .26), b=.015)
        for y in (-.52, .52):
            slab(.20, .15, .16, .035, wh, (0, y, .25), b=.012); slab(.16, .11, .30, .028, gr, (0, y, .26), b=.006)
        box(.50, .05, .04, st, (0, -.94, .22), b=.01); bar((-.30, -.98, .15), (.30, -.98, .15), .012, .05, T.plastic((.55, .10, .06)), .004)
        for x in (-.40, .40):
            box(.035, 1.98, .06, met, (x, 0, .455), b=.006)
        for y in (-.98, -.3, .3, .98):
            box(.80, .035, .05, met, (0, y, .458), b=.005)
        # the four panels under the mattress
        def panel(l, y0, z0=.515, ang=0):
            with Group((0, y0, z0), 0, (ang, 0)):
                slab(.84, l - .012, .022, .03, gr, (0, l / 2, 0), b=.006)
                for x in (-.425, .425):
                    slab(.018, l * .5, .05, .006, wh, (x, l / 2, .0), b=.004)
        panel(.55, -.98); panel(.32, -.43); panel(.26, -.11); panel(.82, .155, ang=back)
        for x in (-.30, .30):
            if back > 4:
                bar((x, .50, .47), (x, .155 + .5 * math.cos(rad(back)), .515 + .5 * math.sin(rad(back))), .02, .03, st)
        if wrapped:
            mattress(back=back, mat=T.wrapped(cover, 1.0, 1.0, .17), z=.54, grow=.004, rough=.013, seed=seed + 1)
            # the loose end of the bag, folded over and taped at the foot
            surf(lambda u, v: ((u - .5) * (.80 - .1 * v), -.997 - .022 * math.sin(v * 3) - .016 * mnoise.noise(Vector((u * 6 + seed, v * 3, 1))), .655 - .15 * v - .02 * mnoise.noise(Vector((u * 9, v * 4, seed)))), 40, 14, T.wrapped(cover, 1.1, 1.2, .30))
            for x in (-.22, .20):
                box(.05, .003, .10, T.tape(), (x, -1.032, .56), (4, 0, rr(-6, 6)), b=0)
        else:
            mattress(back=back, mat=T.fabric(cover, scale=.8, sheen=.1, rough=.55) if not sheet else T.fabric((.70, .72, .73), scale=.8), z=.54)
        if sheet:
            slab(.62, .36, .10, .07, T.fabric((.76, .77, .77), scale=.8), (0, .66 if not back else .60, .67 + (.36 * math.sin(rad(back)))), (back, 0, 0), b=.045)
        # head and foot boards: thick rounded frame, coloured panel, grip opening
        for y, z0, h in ((1.055, .50, .52), (-1.055, .46, .40)):
            w = .90; P = [(x, y, z0 + h / 2 + z) for x, z in rrect(w, h, .11, 8)]; ob(tube_me(P, .021, 12, closed=True), wh); gh = .10
            o = prism(rrect(w - .02, h - gh, .09, 8), .016, acc, (0, y + .008, z0 + (h - gh) / 2 + .0), (90, 0, 0), b=.003); bar((-w / 2 + .02, y, z0 + h - gh + .015), (w / 2 - .02, y, z0 + h - gh + .015), .022, .03, wh, .008)
            for x in (-.13, .13):
                bar((x, y, z0 + h - gh), (x, y, z0 + h - .01), .03, .022, wh, .008)
            for x in (-w / 2 + .02, w / 2 - .02):
                lathe([(0, 0), (.045, .004), (.05, .016), (.05, .028), (.045, .04), (0, .044)], gr, (x, y * 1.02, z0 + .02), seg=28); bar((x * .86, y * .985, z0 - .05), (x * .86, y * .985, z0 + .14), .035, .025, met)
        slab(.26, .012, .10, .005, dk_, (.0, -1.070, .60), b=.004)
        for i in range(5):
            cyl(.007, .003, T.plastic([(.1, .45, .2), (.5, .5, .48), (.5, .5, .48), (.55, .3, .02), (.5, .5, .48)][i], .4), (-.085 + i * .042, -1.078, .655), (90, 0, 0), b=.0005, seg=14)
        # side rails, two on each side
        for sx, state in zip((-1, 1), rails):
            for y0, l, tilt in ((.50, .82, back if back < 40 else 40), (-.42, .74, 0)):
                dz = {"up": .0, "down": -.36}[state]
                with Group((sx * .475, y0, .60 + dz + (.10 if tilt and y0 > 0 else 0)), 0, (tilt * .8 if y0 > 0 else 0, 0)):
                    hh = .37; P = [(0, y, hh / 2 + z) for y, z in rrect(l, hh, .10, 8)]; ob(tube_me(P, .0165, 12, closed=True, flat=1.0), wh)
                    for z in (.13, .25):
                        bar((0, -l / 2 + .01, z), (0, l / 2 - .01, z), .018, .024, wh, .007, up=(0, 0, 1))
                    slab(l * .46, .02, .09, .012, acc if y0 > 0 else gr, (0, 0, .035), (0, 0, 90), b=.007)
                for y in (y0 - .2, y0 + .2):
                    bar((sx * .425, y, .48), (sx * .468, y + .02, .66 + dz), .012, .04, st, .003, up=(0, 1, 0))
        # hand control on its curly lead
        slab(.055, .022, .15, .02, dk_, (.50, .20, .60), (0, 4, 90), b=.008); cable([(.50, .20, .60), (.52, .18, .44), (.44, .1, .33), (.30, .0, .30)], .0035, dk_)
        if True:
            for y in (-.9, .9):
                cyl(.012, .05, st, (.40, y, .50)); cyl(.012, .05, st, (-.40, y, .50))
    return A


def manikin(at=(0, 0, 0), rot=0, back=0, c=(.56, .37, .27), blanket=None, seed=2, wires=True, turn=9):
    """Training manikin on its back, head at +Y; at = on the mattress top, under the hips. With `blanket` a cover falls over its legs."""
    sk = T.skin_plastic(c); seam = T.plastic(dk3(c, .42), .5); a = rad(back); objs = []

    def P(x, y, z):
        if y <= .16:
            return Vector((x, y, z))
        d = y - .16; return Vector((x, .16 + d * math.cos(a) - z * math.sin(a), z * math.cos(a) + d * math.sin(a)))
    E = lambda x, y, z, rx, ry, rz, t=0: (*P(x, y, z), rx, ry, rz, (back if y > .16 else 0, 0, t))
    trunk = [E(0, -.03, .105, .165, .125, .100), E(0, .10, .105, .142, .13, .092), E(0, .22, .110, .140, .13, .098), E(0, .35, .118, .150, .13, .112), E(0, .44, .112, .140, .08, .092), E(-.072, .385, .165, .078, .080, .050), E(.072, .385, .165, .078, .080, .050), (P(-.10, .475, .110), P(-.175, .455, .100), .062, .060), (P(.10, .475, .110), P(.175, .455, .100), .062, .060), (P(0, .47, .115), P(0, .60, .118), .058, .054), E(-.05, .50, .115, .08, .05, .05), E(.05, .50, .115, .08, .05, .05)]
    legs = [((-.09, -.06, .098), (-.105, -.50, .080), .082, .055), ((.09, -.06, .098), (.105, -.50, .080), .082, .055), ((-.105, -.50, .080), (-.11, -.90, .064), .053, .036), ((.105, -.50, .080), (.11, -.90, .064), .053, .036), (-.12, -.95, .10, .040, .045, .095), (.12, -.95, .10, .040, .045, .095)]
    objs.append(melt(trunk + legs, sk, voxel=.011, smooth=9))
    for s in (-1, 1):
        sh, el, wr, hd = P(s * .205, .440, .090), P(s * .268, .175, .062), Vector((s * .262, -.075, .056)), Vector((s * .258, -.135, .050))
        arm = [(sh, el, .046, .038), (el, wr, .038, .0265), (*hd, .037, .050, .018)]
        for k in range(4):
            x0 = s * (.232 + k * .0175); arm += [((x0, -.170, .052), (x0, -.205 - .010 * (1.5 - abs(k - 1.5)), .046), .0090, .0082), ((x0, -.205 - .010 * (1.5 - abs(k - 1.5)), .046), (x0, -.232 - .014 * (1.5 - abs(k - 1.5)), .030), .0082, .0072)]
        arm.append(((s * .228, -.110, .052), (s * .205, -.165, .044), .0115, .0092)); objs.append(melt(arm, sk, voxel=.0055, smooth=5))
        for p, q, r_ in ((sh, el, .049), (el, wr, .0395), (wr, hd, .0275)):   # joints, as on every training manikin
            d = (q - p).normalized(); o = ob(lathe_me([(r_, -.0022), (r_ * 1.012, 0), (r_, .0022)], 32, "smooth"), seam, p + d * (.055 if r_ > .045 else .012)); o.rotation_euler = d.to_track_quat("Z", "Y").to_euler(); objs.append(o)
    nk = P(0, .565, .119); o = ob(lathe_me([(.0565, -.0022), (.0575, 0), (.0565, .0022)], 32, "smooth"), seam, nk, (90 + back, 0, 0)); objs.append(o)
    # head: skull, jaw, brow, nose, lips, chin, ears; local axes: y towards the crown, z out of the face
    hd = [(0, .028, -.012, .074, .082, .088), (0, -.020, .018, .064, .072, .070), (0, -.066, .036, .042, .034, .040), (0, -.088, .056, .021, .015, .017), (0, .024, .068, .052, .020, .012), (-.028, .001, .070, .015, .010, .010), (.028, .001, .070, .015, .010, .010), ((0, .012, .078), (0, -.024, .100), .0065, .0095), (-.010, -.027, .090, .0075, .0065, .0085), (.010, -.027, .090, .0075, .0065, .0085), (0, -.0475, .082, .021, .0058, .0085), (0, -.0575, .080, .019, .0066, .0085), (-.042, -.022, .054, .018, .022, .018), (.042, -.022, .054, .018, .022, .018), (-.076, -.004, .002, .007, .025, .018, (0, 0, 8)), (.076, -.004, .002, .007, .025, .018, (0, 0, -8))]
    hc = P(0, .725, .122); hr = (a, 0, rad(turn)); h = melt(hd, sk, voxel=.0036, smooth=3); h.location = hc; h.rotation_euler = hr; objs.append(h); rm = Euler(hr).to_matrix()
    lid = T.skin_plastic(dk3(c, .62))
    for s in (-1, 1):
        o = tube([(s * .028 + .013 * math.cos(math.pi * k / 8), .0015 - .0045 * math.sin(math.pi * k / 8), .0775 + .003 * math.sin(math.pi * k / 8)) for k in range(9)], .0012, T.plastic((.05, .03, .025), .5), 6); o.location = hc; o.rotation_euler = hr; objs.append(o)
    o = tube([(-.019 + .038 * k / 8, -.0525 + .0012 * math.sin(math.pi * k / 8), .086 + .0035 * math.sin(math.pi * k / 8)) for k in range(9)], .0011, T.plastic((.16, .05, .04), .5), 6); o.location = hc; o.rotation_euler = hr; objs.append(o)
    hair = melt([(0, .036, -.020, .0775, .080, .086), (0, .066, .012, .066, .048, .062), (-.060, .018, .006, .020, .040, .034), (.060, .018, .006, .020, .040, .034)], T.plastic((.045, .030, .022), .6, tex=.5), voxel=.006, smooth=3); hair.location = hc; hair.rotation_euler = hr; objs.append(hair)
    if wires:
        bl, rd = T.rubber((.03, .03, .035)), T.rubber((.5, .03, .02)); up = Matrix.Rotation(a, 3, "X") @ Vector((0, 0, 1))
        for i, (x, y, m) in enumerate(((-.095, .435, bl), (.105, .425, rd), (.115, .215, bl), (-.115, .215, rd))):
            z = .200 if y > .3 else .185; p = P(x, y, z) - up * .002; objs.append(cyl(.019, .003, T.plastic((.80, .80, .78)), p, (back, 0, 0), seg=20)); objs.append(cyl(.006, .006, T.steel(.3), p + up * .003, (back, 0, 0), seg=12))
            objs.append(cable([p + up * .008, p + up * .022 + Vector((.05, -.02, 0)), P(.22, .30 - i * .03, .135), P(.36, .32 - i * .03, .03), P(.50, .40, -.02)], .0021, m))
    if blanket:
        base = box(.86, 1.9, .03, T.rubber(), (0, 0, -.03), b=.01); cv = drape(1.10, 1.02, (0, -.52, .36), blanket, [objs[0], base], res=.024, frames=48, stiff=.5, mass=.3, seed=seed, crumple=.016, gap=.006); bpy.data.objects.remove(base); so = cv.modifiers.new("t", "SOLIDIFY"); so.thickness = .007; so.offset = 1; objs.append(cv)
    e = bpy.data.objects.new("manikin", None); link(e); e.location = at; e.rotation_euler = (0, 0, rad(rot))
    for o in objs:
        o.parent = e
    return e


def dk3(c, k):
    return tuple(x * k for x in c)


# ── curtains ──────────────────────────────────────────────────────────────────────────────────────────────────

def net_mat(c=(.62, .66, .64)):
    if "net" in T.CACHE:
        return T.CACHE["net"]
    m = T.M("net"); x, y, z = m.xyz(m.uv()); t = m.node("BsdfTransparent"); d = m.node("BsdfDiffuse", {"Color": c}); tl = m.node("BsdfTranslucent", {"Color": c}); T.CACHE["net"] = m.surface(m.mixsh(.42, t.outputs[0], m.mixsh(.4, d.outputs[0], tl.outputs[0]))); return m.m


def curtain(pts, z1, z0, mat, pleat=.10, amp=.035, net=.42, seed=0, loose=1.0, wrapped=False):
    """Curtain hanging along a path of floor points from z1 down to z0. pleat = length of path per fold."""
    P = spl([(x, y, 0) for x, y in pts], 24) if len(pts) > 2 else [Vector((*pts[0], 0)).lerp(Vector((*pts[1], 0)), i / 40) for i in range(41)]; L = [0]
    for a, b in zip(P, P[1:]):
        L.append(L[-1] + (b - a).length)
    tot = L[-1]; nf = max(2, round(tot / pleat)); nu = nf * 10

    def at(s):
        i = min(len(L) - 2, max(0, next((k for k in range(len(L) - 1) if L[k + 1] >= s), len(L) - 2))); t = (s - L[i]) / max(1e-6, L[i + 1] - L[i]); d = (P[i + 1] - P[i]).normalized(); return P[i].lerp(P[i + 1], t), Vector((-d.y, d.x, 0)), d

    def f(u, v, za, zb):
        s = u * tot; p, n, d = at(s); z = za + (zb - za) * v; low = (z1 - z) / (z1 - z0); ph = TAU * nf * u + 1.3 * mnoise.noise(Vector((u * nf * .35, seed, low * .5))); k = amp * (.55 + .55 * low * loose) * (1 + .5 * mnoise.noise(Vector((u * nf * .5, seed + 5, low * .8)))); w = math.sin(ph) + .22 * math.sin(2 * ph + .7)
        q = p + n * (w * k) + d * (.35 * k * math.sin(ph * .5 + low)) + n * (.03 * low * mnoise.noise(Vector((u * 3, seed, low)))); return (q.x, q.y, z)
    zm = z1 - net
    if net:
        surf(lambda u, v: f(u, v, z1, zm), nu, 8, net_mat(), uv=True)
    surf(lambda u, v: f(u, v, zm + .012, z0), nu, 34, mat); hem = dk3((1, 1, 1), 1)
    surf(lambda u, v: tuple(Vector(f(u, 0, zm + .016 - v * .05, 0)) + Vector((0, 0, 0))), nu, 2, mat)
    if wrapped:
        surf(lambda u, v: tuple(Vector(f(u, v, z1 - .5, z0 + .15)) + at(u * tot)[1] * .02 * math.sin(u * 40)), nu, 20, T.film(1.2, .8, .05))


def track(pts, z, drops=(), ceil=2.9, mat=None, hooks=True, r=.013):
    """Curtain track on hangers; pts = corner points on the plan, rounded."""
    a = mat or T.coated((.74, .75, .75), .3); P = fillet([(x, y, z) for x, y in pts], .30, 10)
    for q, w in ((P, r),):
        ob(tube_me(q, w, 8), a)
    ob(tube_me([p - Vector((0, 0, .014)) for p in P], .006, 6), T.plastic((.3, .3, .3)))
    for x, y in drops:
        rod((x, y, z), (x, y, ceil), .006, a); lathe([(0, 0), (.028, 0), (.028, -.008), (0, -.010)], a, (x, y, ceil))


# ── bedhead unit ──────────────────────────────────────────────────────────────────────────────────────────────

GAS = {"o2": (.05, .30, .12), "air": (.62, .44, .03), "vac": (.72, .72, .70), "blue": (.03, .12, .38)}


def gas_outlet(at, kind="o2", cap=True, plate=True):
    """Wall outlet for medical gas: plate, coloured ring, metal collar."""
    x, y, z = at; wh = T.plastic((.76, .77, .76), .28); col = T.plastic(GAS[kind], .32)
    with Group(at):
        if plate:
            slab(.082, .104, .010, .010, wh, (0, 0, 0), (90, 0, 0), b=.004)
        ob(lathe_me([(.033, 0), (.033, .010), (.030, .014), (.0225, .014), (.0215, .006), (.0215, 0)], 36), col, (0, -.010, .010), (90, 0, 0)); ob(lathe_me([(.021, 0), (.021, .018), (.018, .021), (.0125, .021), (.0118, .004), (0, .004)], 32), T.chrome(.1), (0, -.010, .010), (90, 0, 0))
        plane(.050, .016, S.pic("gas-" + kind, lambda: _tag(GAS[kind]), rough=.4), (0, -.0106, -.037)); 
        for s in (-1, 1):
            cyl(.003, .0015, T.steel(.3), (s * .034, -.0104, .043), (90, 0, 0), b=.0004, seg=10); cyl(.003, .0015, T.steel(.3), (s * .034, -.0104, -.043), (90, 0, 0), b=.0004, seg=10)


def _tag(c):
    im = Image.new("RGB", (150, 48), (236, 236, 232)); d = ImageDraw.Draw(im); q = [int(255 * (12.92 * v if v < .0031 else 1.055 * v ** (1 / 2.4) - .055)) for v in c]; d.rectangle([0, 0, 26, 48], fill=tuple(q)); d.rectangle([38, 12, 118, 22], fill=(70, 70, 74)); d.rectangle([38, 30, 96, 36], fill=(120, 120, 124)); return im


def trunking(l=1.9, items=(), open_=(), lamp=True, body=None, stripe=(.18, .36, .42), h=.25, dp=.085):
    """Bedhead unit running along X, facing -Y, its back on y = 0, its middle at z = 0. items: [(x, kind)] kinds: o2 air vac power2 data call; open_ = [(x0, x1)] where the lower cover is missing."""
    bd = body or T.coated((.74, .75, .75), .28); al = T.alu(.32, axis="X"); sp = T.plastic(stripe, .35); dkm = T.plastic((.10, .10, .105), .5)
    with Asset("trunking") as A:
        prof = [(0, -h / 2), (-dp * .86, -h / 2), (-dp, -h / 2 + .014), (-dp, h / 2 - .035), (-dp * .74, h / 2), (0, h / 2)]; me = prism_me([(y, z) for y, z in prof], l, .002, 2, False)
        ob(box_me(l, .012, h * .98, .002), bd, (0, -.006, 0))
        for z0, z1, m in ((.045, h / 2 - .004, bd), (-.040, .040, bd), (-h / 2 + .004, -.045, bd)):
            segs = [(-l / 2, l / 2)]
            if z0 < -.09 or (z0 == -.040):
                for a, b in open_:
                    segs = [s for p, q in segs for s in (((p, a), (b, q)) if p < a and b < q else ((p, q),))]
            for p, q in segs:
                box(q - p - .001, dp - .012, z1 - z0, m, ((p + q) / 2, -.012 - (dp - .012) / 2, z0), b=.005)
        for z in (-.0425, .0425):
            box(l, .010, .006, al, (0, -dp + .001, z - .003), b=.001)
        box(l - .02, .003, .010, sp, (0, -dp - .0012, h / 2 - .045), b=.001)
        for x in (-l / 2, l / 2):
            box(.010, dp + .006, h + .008, T.plastic((.60, .61, .61), .35), (x, -dp / 2 - .001, -h / 2 - .004), b=.006)
        if lamp:
            box(l * .62, .038, .008, T.emit((1, .95, .86), 5), (0, -dp * .52, h / 2 + .002), b=0)
        for a, b in open_:   # inside: rails, pipes, cables
            for z in (-.09, .0):
                box(b - a, .012, .06, T.galv(), ((a + b) / 2, -.018, z - .03), b=.001)
            for k, z in enumerate((-.100, -.080, -.062)):
                rod((a - .05, -.045, z), (b + .05, -.045, z), .0055, T.copper(.15))
            for k in range(6):
                c = [(.03, .10, .35), (.55, .45, .03), (.03, .28, .08), (.5, .04, .03), (.6, .6, .58), (.03, .03, .03)][k]; P = [(a - .04, -.035, .02 - k * .006), (a + (b - a) * .3, -.05 - .012 * math.sin(k * 2.1), -.005 - k * .007 - rr(0, .02)), (a + (b - a) * .7, -.055 - .012 * math.cos(k * 1.7), .012 - k * .008 - rr(0, .025)), (b + .04, -.035, .018 - k * .006)]; cable(P, .0028, T.rubber(c, .4))
        for x, k in items:
            if k in GAS:
                gas_outlet((x, -dp - .001, .0), k)
            elif k == "power2":
                S_socket((x, -dp - .001, -.082), 2)
            elif k == "power1":
                S_socket((x, -dp - .001, -.082), 1)
            elif k == "data":
                box(.075, .006, .06, T.plastic((.70, .71, .70), .3), (x, -dp - .003, -.112), b=.002)
                for s in (-1, 1):
                    box(.016, .002, .013, dkm, (x + s * .017, -dp - .0065, -.088), b=0)
            elif k == "call":
                slab(.05, .012, .075, .005, T.plastic((.70, .71, .70), .3), (x, -dp - .006, -.120), b=.003); cyl(.011, .004, T.plastic((.62, .05, .03), .3), (x, -dp - .012, -.070), (90, 0, 0), seg=20)
            elif k == "rail":
                pass
    return A


def S_socket(at, n):
    from .rooms import socket
    socket(at, 0, n)


# ── screens and small equipment ───────────────────────────────────────────────────────────────────────────────

def vitals_image(w=720, h=460, seed=1, dim=False):
    """Patient monitor: curves and figures, drawn."""
    im = Image.new("RGB", (w, h), (4, 6, 9)); d = ImageDraw.Draw(im); q = random.Random(seed); f = lambda s: ImageFont.truetype("/usr/share/fonts/opentype/inter/Inter-SemiBold.otf", s); cw = int(w * .70)
    rows = [((60, 235, 90), "ecg", "72"), ((60, 235, 90), "ecg2", ""), ((240, 70, 60), "abp", "118"), ((70, 200, 245), "ple", "98"), ((245, 215, 70), "res", "16")]; rh = h / 5.2
    for r, (c, k, val) in enumerate(rows):
        y0 = 30 + rh * (r + .5); pts = []
        for x in range(6, cw, 1):
            t = (x / cw * 6.2 + (.12 if k == "ecg2" else 0)) % 1
            if k[:3] == "ecg":
                v = .10 * math.exp(-((t - .18) / .035) ** 2) - .14 * math.exp(-((t - .30) / .010) ** 2) + 1.0 * math.exp(-((t - .33) / .012) ** 2) - .26 * math.exp(-((t - .365) / .012) ** 2) + .20 * math.exp(-((t - .56) / .05) ** 2)
            elif k == "abp":
                v = .75 * math.exp(-((t - .35) / .10) ** 2) + .38 * math.exp(-((t - .58) / .13) ** 2) - .1
            elif k == "ple":
                v = .7 * math.exp(-((t - .4) / .13) ** 2) + .26 * math.exp(-((t - .68) / .12) ** 2) - .1
            else:
                v = .5 * math.sin(x / cw * TAU * 2.2)
            pts.append((x, y0 - v * rh * (.55 if k != "res" else .4) + (rh * .22 if k != "res" else 0)))
        d.line(pts, fill=c, width=3, joint="curve")
        if val:
            d.text((cw + 22, y0 - rh * .46), val, font=f(int(rh * .82)), fill=c)
    d.rectangle([0, 0, w, 22], fill=(24, 40, 62)); d.rectangle([8, 7, 130, 15], fill=(150, 165, 185)); d.rectangle([w - 90, 7, w - 10, 15], fill=(150, 165, 185)); d.line([cw + 8, 26, cw + 8, h], fill=(40, 50, 62), width=2); return im


def monitor(at, rot=0, w=.40, h=.27, seed=1, on=True, tilt=0, film=False, handle=True, power=1.5):
    """Bedside monitor (its middle at `at`, the screen facing -Y)."""
    bd = T.plastic((.70, .71, .71), .33); fr = T.plastic((.13, .14, .15), .35)
    with Group(at, rot, (tilt, 0)):
        slab(w, h, .055, .022, bd, (0, .06, 0), (90, 0, 0), b=.010); slab(w * .97, h * .96, .014, .016, fr, (0, .008, 0), (90, 0, 0), b=.004); slab(w * .6, h * .6, .06, .03, bd, (0, .11, 0), (90, 0, 0), b=.015)
        m = S_pic_screen(("vit", seed), lambda: vitals_image(seed=seed), power) if on else T.dark_screen(); plane(w * .90, h * .80, m, (0, -.0068, .014)); cyl(.007, .004, T.plastic((.2, .5, .25)), (w * .42, -.006, -h * .43), (90, 0, 0), seg=14)
        for i in range(5):
            box(.018, .004, .009, bd, (-w * .30 + i * .032, -.008, -h * .45), b=.001)
        slab(.05, .03, .02, .012, T.plastic((.62, .06, .03), .3), (0, .03, h / 2 - .002), b=.006)
        if handle:
            tube([(-.09, .05, h / 2 - .01), (-.09, .05, h / 2 + .035), (.09, .05, h / 2 + .035), (.09, .05, h / 2 - .01)], .009, bd, bend=.025)
        for i, c in enumerate(((.03, .3, .08), (.03, .2, .5), (.6, .5, .04), (.5, .04, .03))):
            ob(cyl_me(.009, .012, .001, 16), T.plastic(c, .3), (-w / 2 - .008, .045, -h * .3 + i * .032), (0, 90, 0))
        if film:
            slab(w * .99, h * .98, .018, .016, T.film(.5, 1.4, .03), (0, .010, 0), (90, 0, 0), b=.004)


def S_pic_screen(key, fn, power):
    if key not in T.CACHE:
        T.CACHE[key] = T.screen(fn(), power)
    return T.CACHE[key]


def arm(points, r=.022, mat=None, joints=True):
    """Jointed carrying arm through the points."""
    m = mat or T.coated((.72, .73, .73), .28)
    for a, b in zip(points, points[1:]):
        bar(a, b, r * 2.1, r * 1.7, m, r * .55)
    if joints:
        for p in points:
            lathe([(0, -r * 1.5), (r * 1.35, -r * 1.5), (r * 1.55, -r * 1.2), (r * 1.55, r * 1.2), (r * 1.35, r * 1.5), (0, r * 1.5)], m, p, seg=28)


def iv_pole(at, h=1.9, pump=False, hooks=4):
    st = T.steel(.22); x, y, z = at
    with Group(at, rr(0, 72)):
        for k in range(5):
            a = TAU * k / 5; bar((0, 0, .10), (.28 * math.cos(a), .28 * math.sin(a), .085), .028, .02, T.coated((.45, .47, .48)), .005); castor_small((.28 * math.cos(a), .28 * math.sin(a), 0))
        lathe([(0, .07), (.05, .07), (.05, .12), (.02, .15), (0, .15)], T.coated((.45, .47, .48))); cyl(.0135, h * .55, st, (0, 0, .1)); cyl(.0095, h - h * .5, st, (0, 0, h * .5)); lathe([(0, 0), (.024, .004), (.026, .03), (.018, .05), (0, .05)], T.plastic((.06, .06, .07)), (0, 0, h * .62))
        for k in range(hooks):
            a = TAU * k / hooks; c, s = math.cos(a), math.sin(a); tube([(0, 0, h - .02), (.07 * c, .07 * s, h + .01), (.11 * c, .11 * s, h - .01), (.12 * c, .12 * s, h + .025)], .0035, st, bend=.02)


def castor_small(at, r=.034):
    S.castor(at, r, h=.075, rot=rr(0, 360), w=.02, lock=False)


def trolley(at, rot=0, w=.75, d=.48, h=.86, film=False, levels=(.22, .80)):
    """Stainless instrument trolley."""
    st = T.steel(.24)
    with Group(at, rot):
        for x in (-w / 2, w / 2):
            for y in (-d / 2, d / 2):
                cyl(.0125, h - .08, st, (x, y, .08)); S.castor((x, y, 0), .045, h=.10, rot=rr(0, 360), w=.022)
            tube([(x, -d / 2, h - .02), (x, -d / 2, h + .06), (x, d / 2, h + .06), (x, d / 2, h - .02)], .0125, st, bend=.05) if x > 0 else None
        for z in levels:
            box(w - .02, d - .02, .003, st, (0, 0, z), b=.001)
            for y in (-d / 2 + .008, d / 2 - .008):
                box(w - .02, .003, .028, st, (0, y, z), b=.001)
            for x in (-w / 2 + .008, w / 2 - .008):
                box(.003, d - .02, .028, st, (x, 0, z), b=.001)
        if film:
            slab(w + .05, d + .05, h - .10, .05, T.film(1.1, .7, .05), (0, 0, .14), b=.02)


def locker(at, rot=0, c=(.66, .67, .66), front=(.40, .27, .16), film=False):
    """Bedside cabinet on castors, front facing -Y."""
    b = T.plastic(c, .35); w_ = T.wood(front, dk3(front, .7), .38, .7, "X"); st = T.steel(.3)
    with Group(at, rot):
        for x in (-.18, .18):
            for y in (-.17, .17):
                S.castor((x, y, 0), .03, h=.075, rot=rr(0, 360), w=.018, lock=False)
        slab(.46, .44, .70, .02, b, (0, 0, .075), b=.006); box(.41, .018, .15, w_, (0, -.223, .585), b=.003); box(.41, .018, .40, w_, (0, -.223, .115), b=.003)
        for z in (.70, .47):
            tube([(-.06, -.232, z), (-.06, -.255, z), (.06, -.255, z), (.06, -.232, z)], .005, st, bend=.012)
        slab(.50, .48, .03, .03, b, (0, 0, .775), b=.010); 
        if film:
            slab(.52, .50, .80, .03, T.film(1.1, .8, .06), (0, 0, .03), b=.02)


def overbed_table(at, rot=0, h=.92, top=(.42, .29, .18)):
    st = T.coated((.60, .62, .63), .28)
    with Group(at, rot):
        for y in (-.17, .17):
            box(.72, .05, .03, st, (0, y, .06), b=.008)
            for x in (-.33, .33):
                S.castor((x, y, 0), .024, h=.06, rot=rr(0, 360), w=.016, lock=False)
        box(.05, .39, .03, st, (-.34, 0, .06), b=.008); box(.06, .09, h - .10, st, (-.34, 0, .07), b=.010); box(.045, .07, .1, T.steel(.25), (-.34, 0, h - .06), b=.006); slab(.80, .42, .022, .05, T.wood(top, dk3(top, .72), .35, .7, "X"), (.02, 0, h), b=.006); slab(.815, .435, .014, .055, T.plastic((.22, .22, .22)), (.02, 0, h + .004), b=.004)


def stool(at, rot=0, h=.52, c=(.03, .05, .09)):
    st = T.chrome(.09)
    with Group(at, rot):
        for k in range(5):
            a = TAU * k / 5; bar((0, 0, .085), (.27 * math.cos(a), .27 * math.sin(a), .065), .03, .022, st, .006); castor_small((.27 * math.cos(a), .27 * math.sin(a), 0), .027)
        cyl(.025, h - .16, st, (0, 0, .07)); cyl(.016, .1, st, (0, 0, h - .10)); lathe([(0, 0), (.15, 0), (.185, .015), (.19, .035), (.18, .06), (.14, .072), (0, .076)], T.leather(c), (0, 0, h - .03), seg=48, mode="smooth"); lathe([(0, 0), (.09, 0), (.09, .012), (0, .012)], T.black_steel(), (0, 0, h - .045))
