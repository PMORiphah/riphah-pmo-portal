"""Materials, all worked out by nodes (no outside textures). Colours are linear RGB; hexa() turns a web colour into linear."""
import functools, math
import numpy as np
from . import kit
import bpy

CACHE = {}


def once(fn):
    @functools.wraps(fn)
    def g(*a, **k):
        key = (fn.__name__, repr(a), repr(sorted(k.items())))
        if key not in CACHE:
            CACHE[key] = fn(*a, **k)
        return CACHE[key]
    return g


def hexa(s):
    s = s.lstrip("#"); c = [int(s[i:i + 2], 16) / 255 for i in (0, 2, 4)]
    return tuple(x / 12.92 if x <= 0.04045 else ((x + 0.055) / 1.055) ** 2.4 for x in c)


def dk(c, k):
    return tuple(x * k for x in c)


def mixc(a, b, t):
    return tuple(x + (y - x) * t for x, y in zip(a, b))


class M:
    """Small helper to write node trees as formulas."""

    def __init__(s, name="m"):
        s.m = bpy.data.materials.new(name); s.m.use_nodes = True; s.t = s.m.node_tree; s.n = s.t.nodes
        s.b = s.n.get("Principled BSDF"); s.out = s.n.get("Material Output"); s._tc = s._geo = s._oi = None

    def node(s, kind, inp=None, **props):
        n = s.n.new("ShaderNode" + kind)
        for k, v in props.items():
            setattr(n, k, v)
        for k, v in (inp or {}).items():
            s.set(n.inputs[k], v)
        return n

    def set(s, sock, v):
        if v is None:
            return
        if isinstance(v, bpy.types.NodeSocket):
            s.t.links.new(v, sock)
        elif isinstance(v, (tuple, list)) and len(v) == 3 and sock.type == "RGBA":
            sock.default_value = (*v, 1)
        else:
            sock.default_value = v

    # coordinates
    def obj(s):
        s._tc = s._tc or s.node("TexCoord"); return s._tc.outputs["Object"]

    def uv(s):
        s._tc = s._tc or s.node("TexCoord"); return s._tc.outputs["UV"]

    def pos(s):
        s._geo = s._geo or s.node("NewGeometry"); return s._geo.outputs["Position"]

    def nor(s):
        s._geo = s._geo or s.node("NewGeometry"); return s._geo.outputs["Normal"]

    def back(s):
        s._geo = s._geo or s.node("NewGeometry"); return s._geo.outputs["Backfacing"]

    def rnd(s):
        s._oi = s._oi or s.node("ObjectInfo"); return s._oi.outputs["Random"]

    def shift(s, vec, amount=37.0):
        """Another place in the pattern for every object."""
        c = s.node("CombineXYZ"); r = s.rnd(); s.set(c.inputs[0], s.mul(r, amount)); s.set(c.inputs[1], s.mul(r, amount * 1.7)); s.set(c.inputs[2], s.mul(r, amount * .6))
        return s.vadd(vec, c.outputs[0])

    def map(s, vec, scale=(1, 1, 1), rot=(0, 0, 0), loc=(0, 0, 0)):
        n = s.node("Mapping", {"Vector": vec, "Scale": scale if isinstance(scale, tuple) else (scale,) * 3, "Rotation": tuple(math.radians(a) for a in rot), "Location": loc})
        return n.outputs[0]

    def xyz(s, vec):
        n = s.node("SeparateXYZ", {0: vec}); return n.outputs[0], n.outputs[1], n.outputs[2]

    def comb(s, x=0, y=0, z=0):
        return s.node("CombineXYZ", {0: x, 1: y, 2: z}).outputs[0]

    # maths
    def math(s, op, a, b=None, c=None, clamp=False):
        n = s.node("Math", {0: a, **({1: b} if b is not None else {}), **({2: c} if c is not None else {})}, operation=op, use_clamp=clamp)
        return n.outputs[0]

    def add(s, a, b): return s.math("ADD", a, b)
    def sub(s, a, b): return s.math("SUBTRACT", a, b)
    def mul(s, a, b): return s.math("MULTIPLY", a, b)
    def mx(s, a, b): return s.math("MAXIMUM", a, b)
    def mn(s, a, b): return s.math("MINIMUM", a, b)
    def inv(s, a): return s.math("SUBTRACT", 1.0, a)
    def vadd(s, a, b): return s.node("VectorMath", {0: a, 1: b}, operation="ADD").outputs[0]

    def rng(s, v, a, b, c=0.0, d=1.0, smooth=False):
        n = s.node("MapRange", {"Value": v, "From Min": a, "From Max": b, "To Min": c, "To Max": d}, clamp=True, interpolation_type="SMOOTHSTEP" if smooth else "LINEAR")
        return n.outputs[0]

    # patterns
    def noise(s, scale, detail=4.0, rough=0.5, dist=0.0, vec=None, col=False, lac=2.0):
        n = s.node("TexNoise", {"Vector": s.obj() if vec is None else vec, "Scale": scale, "Detail": detail, "Roughness": rough, "Distortion": dist, "Lacunarity": lac})
        return n.outputs[1 if col else 0]

    def voro(s, scale, feature="F1", out="Distance", vec=None, rnd=1.0, metric="EUCLIDEAN", smooth=None):
        p = {"feature": feature}
        if feature not in ("DISTANCE_TO_EDGE", "N_SPHERE_RADIUS"):
            p["distance"] = metric
        n = s.node("TexVoronoi", {"Vector": s.obj() if vec is None else vec, "Scale": scale, "Randomness": rnd}, **p)
        return n.outputs[out]

    def wave(s, scale, dist=0.0, detail=2.0, vec=None, dirn="X", kind="BANDS", prof="SIN", dscale=1.0):
        n = s.node("TexWave", {"Vector": s.obj() if vec is None else vec, "Scale": scale, "Distortion": dist, "Detail": detail, "Detail Scale": dscale}, wave_type=kind, wave_profile=prof)
        if kind == "BANDS":
            n.bands_direction = dirn
        return n.outputs[1]

    def brick(s, w, h, gap, vec, off=0.5, c1=(0, 0, 0), c2=(1, 1, 1), smooth=0.1, freq=2):
        n = s.node("TexBrick", {"Vector": vec, "Color1": c1, "Color2": c2, "Mortar": (0, 0, 0), "Scale": 1.0, "Mortar Size": gap, "Mortar Smooth": smooth, "Bias": 0.0, "Brick Width": w, "Row Height": h}, offset=off, offset_frequency=freq)
        return n.outputs[0], n.outputs[1]   # colour per brick, 1 on the joint

    def ramp(s, f, stops, interp="LINEAR"):
        n = s.node("ValToRGB", {0: f}); e = n.color_ramp.elements; n.color_ramp.interpolation = interp
        while len(e) < len(stops):
            e.new(0.5)
        for el, (p, c) in zip(e, stops):
            el.position = p; el.color = (*c, 1) if isinstance(c, tuple) else (c, c, c, 1)
        return n.outputs[0]

    def mix(s, f, a, b, mode="MIX"):
        n = s.node("Mix", data_type="RGBA", blend_type=mode, clamp_result=False); s.set(n.inputs[0], f); s.set(n.inputs[6], a); s.set(n.inputs[7], b)
        return n.outputs[2]

    def scale_c(s, col, v):
        return s.mix(1.0, col, s.node("CombineColor", {0: v, 1: v, 2: v}).outputs[0], "MULTIPLY")

    def hsv(s, col, h=0.5, sat=1.0, v=1.0):
        return s.node("HueSaturation", {"Color": col, "Hue": h, "Saturation": sat, "Value": v}).outputs[0]

    def bump(s, height, strength=0.5, dist=0.002, normal=None):
        return s.node("Bump", {"Height": height, "Strength": strength, "Distance": dist, **({"Normal": normal} if normal is not None else {})}).outputs[0]

    def image(s, img, vec=None, interp="Linear", ext="EXTEND"):
        n = s.node("TexImage", interpolation=interp, extension=ext); n.image = img; s.set(n.inputs[0], s.uv() if vec is None else vec)
        return n.outputs[0], n.outputs[1]

    def fres(s, ior=1.45, normal=None):
        return s.node("Fresnel", {"IOR": ior, **({"Normal": normal} if normal is not None else {})}).outputs[0]

    def surface(s, sh):
        s.t.links.new(sh, s.out.inputs["Surface"]); return s.m

    def mixsh(s, f, a, b):
        n = s.node("MixShader"); s.set(n.inputs[0], f); s.t.links.new(a, n.inputs[1]); s.t.links.new(b, n.inputs[2]); return n.outputs[0]

    def set_b(s, **k):
        names = {"color": "Base Color", "rough": "Roughness", "metal": "Metallic", "normal": "Normal", "spec": "Specular IOR Level", "coat": "Coat Weight", "coat_rough": "Coat Roughness", "sheen": "Sheen Weight", "sheen_rough": "Sheen Roughness",
                 "trans": "Transmission Weight", "ior": "IOR", "alpha": "Alpha", "emit": "Emission Color", "power": "Emission Strength", "sss": "Subsurface Weight", "sss_scale": "Subsurface Scale", "aniso": "Anisotropic", "sheen_tint": "Sheen Tint", "coat_normal": "Coat Normal"}
        for a, v in k.items():
            s.set(s.b.inputs[names[a]], v)
        return s.m


def _wrap(m, col, strength=1.0, scale=1.0, veil=.14, rough=.13, flat=False, veil_c=(.74, .78, .80), blue=False):
    """Clear film tight over a body: its own gloss with its own creases, and a milky veil over the colour below. Changes material m; col = the colour below."""
    p = m.map(m.shift(m.obj()), (4.2 * scale,) * 3)
    if flat:
        w = m.noise(1.0, 3, .5, dist=.6, vec=m.map(p, (1.2, 1.2, .26))); b = m.mul(m.rng(m.voro(1.7, vec=p), .05, .16, 1, 0), m.rng(m.noise(.45, 2, vec=p), .56, .62)); k = m.mul(m.rng(m.math("ABSOLUTE", m.sub(m.noise(1.0, 3, .5, dist=1.2, vec=m.map(p, (.62, .62, .17))), .5)), 0, .006, 1, 0), m.rng(m.noise(.22, 2, vec=p), .52, .6)); h = m.add(m.mul(w, 1.1), m.add(m.mul(b, .22), m.mul(k, .25))); nrm = m.bump(h, .5 * strength, .012); crease = m.mul(m.mx(b, k), .5)
    else:
        warp = m.vadd(p, m.node("VectorMath", {0: m.noise(.9, 4, .6, col=True, vec=p), 1: (2.2, 2.2, 2.2)}, operation="MULTIPLY").outputs[0]); a = m.voro(1.0, "DISTANCE_TO_EDGE", vec=warp); st = m.math("ABSOLUTE", m.sub(m.noise(1.0, 3, .55, vec=m.map(warp, (.45, 2.1, 1))), .5)); fine = m.noise(5.5, 3, .55, dist=.8, vec=p)
        h = m.add(m.mul(m.math("POWER", m.rng(a, 0, .22), .5), .8), m.add(m.mul(st, 2.0), m.mul(fine, .28))); nrm = m.bump(h, .55 * strength, .03 / scale); crease = m.mx(m.rng(a, 0, .06, 1, 0), m.rng(st, 0, .035, .8, 0))
    v = m.mn(m.add(m.mul(veil, m.rng(m.noise(1.7, 5, .6, vec=p), .3, .7, .5, 1.5)), m.mul(crease, veil * 1.6)), .92)
    m.set_b(color=m.mix(v, col, (.09, .28, .60) if blue else veil_c), coat=1.0, coat_rough=rough, coat_normal=nrm); m.set(m.b.inputs["Coat IOR"], 1.5); return m.m


@once
def wrapped(c, strength=1.0, scale=1.0, veil=.16, rough=.14, flat=False, blue=False):
    """Anything still in its clear plastic wrapping."""
    m = M("wrapped"); n = m.noise(7, 3); m.set_b(rough=.6, normal=m.bump(n, .1, .002)); return _wrap(m, m.mix(m.rng(n, .3, .7), dk(c, .9), c), strength, scale, veil, rough, flat, blue=blue)


@once
def filmed_wood(c1, c2, axis="Z", grain=.75, veil=.05, blue=False):
    """Timber-look board with its protective film still on."""
    sq = {"X": (.7, 9, 9), "Y": (9, .7, 9), "Z": (9, 9, .7)}[axis]; m = M("filmwood"); p = m.map(m.shift(m.obj(), 11), sq); w = m.noise(1.1, 3, .5, dist=1.6, vec=p); f = m.noise(9, 7, .7, vec=m.map(p, tuple(1.0 if x < 5 else 2.4 for x in sq))); t = m.add(m.mul(m.math("PINGPONG", m.mul(w, 5.5), .5), 1.1), m.rng(f, .35, .7, -.18, .30))
    m.set_b(rough=.5); return _wrap(m, m.mix(m.math("MULTIPLY", t, grain, clamp=True), c1, c2), 1.0, 1.0, veil, .06, True, blue=blue)


# ── plain things ──────────────────────────────────────────────────────────────────────────────────────────────

@once
def plastic(c, rough=0.35, spec=0.5, tex=0.06, vary=0.0, sss=0.0):
    """Moulded plastic with a faint skin and uneven gloss."""
    m = M("plastic"); n = m.noise(900, 2); big = m.noise(7, 3)
    col = m.mix(m.rng(big, .3, .7), dk(c, .93), c)
    if vary:
        col = m.hsv(col, v=m.rng(m.rnd(), 0, 1, 1 - vary, 1 + vary))
    m.set_b(color=col, rough=m.rng(big, .25, .75, rough * .85, min(1, rough * 1.2)), normal=m.bump(n, tex, .0004), spec=spec)
    if sss:
        m.set_b(sss=sss, sss_scale=.01)
    return m.m


@once
def coated(c, rough=0.32, wear=0.0):
    """Powder-coated or painted steel: a little orange peel, some dust in the gloss."""
    m = M("coated"); n = m.noise(420, 2, .5); big = m.noise(5, 4)
    col = m.mix(m.rng(big, .35, .7), dk(c, .92), c)
    if wear:
        sc = m.rng(m.noise(38, 8, .72), .60, .66); col = m.mix(m.mul(sc, wear), col, (.33, .32, .3))
    m.set_b(color=col, rough=m.rng(big, .3, .7, rough * .8, rough * 1.3), normal=m.bump(n, .07, .0006))
    return m.m


@once
def steel(rough=0.26, c=(.60, .60, .59), brush=1.0, axis="X"):
    """Brushed stainless steel."""
    sc = {"X": (6, 420, 420), "Y": (420, 6, 420), "Z": (420, 420, 6)}[axis]
    m = M("steel"); st = m.noise(1, 5, .65, vec=m.map(m.shift(m.obj()), sc)); sm = m.noise(9, 5, .6)
    m.set_b(color=m.mix(m.rng(st, .2, .8), dk(c, .86), c), metal=1.0, rough=m.add(m.rng(st, .2, .8, rough * .75, rough * 1.2), m.rng(sm, .45, .8, 0, .05)), normal=m.bump(st, .06 * brush, .0003))
    return m.m


@once
def chrome(rough=0.06):
    m = M("chrome"); sm = m.noise(14, 6, .65)
    m.set_b(color=(.68, .69, .70), metal=1.0, rough=m.rng(sm, .4, .8, rough * .6, rough + .10)); return m.m


@once
def alu(rough=0.34, c=(.66, .665, .67), axis="Z"):
    """Mill-finish aluminium profile."""
    return steel(rough, c, .8, axis)


@once
def galv(c=(.52, .54, .55), rough=0.42):
    """Galvanised sheet with its flaky crystals."""
    m = M("galv"); v = m.voro(55, out="Color", vec=m.shift(m.obj())); g = m.xyz(v)[0]; big = m.noise(6, 5)
    m.set_b(color=m.mix(g, dk(c, .78), dk(c, 1.12)), metal=.92, rough=m.add(m.mul(g, .16), m.rng(big, .3, .7, rough * .75, rough * 1.1))); return m.m


@once
def black_steel():
    m = M("blacksteel"); b = m.noise(8, 5); m.set_b(color=m.mix(b, (.018, .018, .02), (.05, .05, .055)), rough=m.rng(b, .3, .7, .32, .55), normal=m.bump(m.noise(500, 2), .08, .0005)); return m.m


@once
def rubber(c=(.022, .022, .024), rough=0.62):
    m = M("rubber"); b = m.noise(24, 5); m.set_b(color=m.mix(m.rng(b, .4, .8), c, mixc(c, (.2, .19, .17), .25)), rough=rough, normal=m.bump(m.noise(300, 2), .1, .0006)); return m.m


@once
def copper(old=0.3):
    m = M("copper"); n = m.noise(7, 7, .65, vec=m.shift(m.obj())); c = m.mix(m.rng(n, .42, .68, 0, old), (.80, .40, .25), (.34, .16, .10))
    m.set_b(color=c, metal=1.0, rough=m.rng(n, .3, .7, .2, .42)); return m.m


@once
def emit(c=(1, 1, 1), power=5.0):
    m = M("emit"); e = m.node("Emission", {"Color": c, "Strength": power}); return m.surface(e.outputs[0])


@once
def led_panel(c=(1, .97, .92), power=11.0, frame=False):
    """Ceiling light: opal cover, brighter in the middle, seen as a lamp."""
    m = M("led"); e = m.node("Emission", {"Color": c, "Strength": power}); return m.surface(e.outputs[0])


@once
def glass(tint=(.92, .97, .95), rough=0.0, dirt=0.05):
    """Flat window or door glass: lets light through without a bend, mirrors at a slant, a bit dusty."""
    m = M("glass"); t = m.node("BsdfTransparent", {"Color": tint}); g = m.node("BsdfGlossy", {"Color": (1, 1, 1), "Roughness": max(rough, .001)})
    sh = m.mixsh(m.mul(m.fres(1.5), .9), t.outputs[0], g.outputs[0])
    if dirt:
        d = m.node("BsdfDiffuse", {"Color": (.6, .58, .54)}); sh = m.mixsh(m.rng(m.noise(5, 9, .7), .45, .85, 0, dirt), sh, d.outputs[0])
    return m.surface(sh)


@once
def film(strength=1.0, scale=1.0, milky=0.10, c=(.90, .93, .95), rough=0.16, gloss=1.0):
    """Clear polythene wrapping: broad flat areas, some sharp creases, a milky veil and soft highlights over whatever is below."""
    m = M("film"); p = m.map(m.shift(m.obj()), (4.2 * scale,) * 3)
    warp = m.vadd(p, m.node("VectorMath", {0: m.noise(.9, 4, .6, col=True, vec=p), 1: (2.2, 2.2, 2.2)}, operation="MULTIPLY").outputs[0])
    a = m.voro(1.0, "DISTANCE_TO_EDGE", vec=warp); fold = m.math("POWER", m.rng(a, 0, .22), .5); st = m.math("ABSOLUTE", m.sub(m.noise(1.0, 3, .55, vec=m.map(warp, (.45, 2.1, 1))), .5)); fine = m.noise(5.5, 3, .55, dist=.8, vec=p)
    h = m.add(m.mul(fold, .8), m.add(m.mul(st, 2.0), m.mul(fine, .28))); nrm = m.bump(h, .55 * strength, .03 / scale)
    t = m.node("BsdfTransparent", {"Color": c}); g = m.node("BsdfGlossy", {"Color": (1, 1, 1), "Roughness": rough, "Normal": nrm}); d = m.node("BsdfDiffuse", {"Color": (.80, .83, .85), "Normal": nrm})
    crease = m.mx(m.rng(a, 0, .06, 1, 0), m.rng(st, 0, .035, .8, 0)); veil = m.mn(m.add(m.mul(milky, m.rng(m.noise(1.7, 5, .6, vec=p), .3, .7, .5, 1.5)), m.mul(crease, milky * 1.8)), .9)
    sh = m.mixsh(veil, t.outputs[0], d.outputs[0])
    return m.surface(m.mixsh(m.mn(m.mul(m.fres(1.5, nrm), .85 * gloss), .55), sh, g.outputs[0]))


@once
def film_flat(c=(.93, .96, .98), veil=.05, blue=False, rough=.07):
    """Protective film still sticking on a flat panel: gloss, long shallow waves, a few bubbles, seldom a crease."""
    m = M("filmflat"); p = m.map(m.pos(), (1, 1, 1)); w = m.noise(1.0, 3, .5, dist=.6, vec=m.map(p, (5, 5, 1.1))); b = m.rng(m.voro(7, vec=p), .05, .16, 1, 0); b = m.mul(b, m.rng(m.noise(1.8, 2, vec=p), .56, .62)); k = m.mul(m.rng(m.math("ABSOLUTE", m.sub(m.noise(1.0, 3, .5, dist=1.2, vec=m.map(p, (2.6, 2.6, .7))), .5)), 0, .006, 1, 0), m.rng(m.noise(.9, 2, vec=p), .52, .6))
    nrm = m.bump(m.add(m.mul(w, 1.1), m.add(m.mul(b, .22), m.mul(k, .25))), .5, .012); t = m.node("BsdfTransparent", {"Color": c}); g = m.node("BsdfGlossy", {"Color": (1, 1, 1), "Roughness": rough, "Normal": nrm}); d = m.node("BsdfDiffuse", {"Color": (.10, .30, .62) if blue else (.82, .85, .87)})
    return m.surface(m.mixsh(m.mn(m.mul(m.fres(1.5, nrm), 1.0), .6), m.mixsh(m.add(veil, m.mul(m.mx(b, k), .10)), t.outputs[0], d.outputs[0]), g.outputs[0]))


@once
def sheeting(milky=0.45, rough=0.30, c=(.80, .83, .84), tint=(.9, .92, .93)):
    """Loose polythene sheet (its folds are modelled): half see-through, soft gloss."""
    m = M("sheeting"); n = m.noise(24, 4, .6, dist=.6); nrm = m.bump(n, .16, .006)
    t = m.node("BsdfTransparent", {"Color": tint}); d = m.node("BsdfDiffuse", {"Color": c}); tl = m.node("BsdfTranslucent", {"Color": c}); g = m.node("BsdfGlossy", {"Color": (1, 1, 1), "Roughness": rough, "Normal": nrm})
    body = m.mixsh(.5, d.outputs[0], tl.outputs[0])
    return m.surface(m.mixsh(m.mn(m.mul(m.fres(1.45, nrm), .8), .5), m.mixsh(milky, t.outputs[0], body), g.outputs[0]))


# ── building ──────────────────────────────────────────────────────────────────────────────────────────────────

@once
def paint(c, rough=0.55, dirt=0.25, stipple=1.0, wave=1.0, patches=0.0, patch_c=(.62, .60, .55)):
    """Rolled wall paint on plaster: slight stipple and waves, dirtier near the floor, optional filler patches."""
    m = M("paint"); p = m.pos(); big = m.noise(.7, 5, .55, vec=p); mid = m.noise(3.4, 6, .6, vec=p)
    col = m.mix(m.rng(big, .3, .7), dk(c, .95), dk(c, 1.02)); col = m.mix(m.rng(mid, .5, .8, 0, .35), col, dk(c, .93))
    if dirt:
        z = m.xyz(p)[2]; low = m.mul(m.rng(z, .02, .55, 1, 0), m.rng(m.noise(2.6, 7, .65, vec=p), .35, .7)); col = m.mix(m.mul(low, dirt), col, dk(mixc(c, (.30, .26, .2), .5), .75))
        sc = m.rng(m.noise(1, 7, .75, vec=m.map(p, (2.2, 2.2, 11))), .66, .73); col = m.mix(m.mul(sc, dirt * .35), col, dk(c, .55))
    r = m.rng(mid, .3, .7, rough * .92, min(1, rough * 1.12))
    if patches:
        pt = m.rng(m.noise(1.15, 3, .5, dist=.5, vec=m.vadd(p, (3.3, 7.1, 1.9))), .63 - .1 * patches, .645 - .1 * patches); col = m.mix(pt, col, patch_c); r = m.mx(r, m.mul(pt, .9))
    h = m.add(m.mul(m.noise(260, 2, .5, vec=p), .55 * stipple), m.mul(m.noise(5, 3, vec=p), 5.0 * wave))
    m.set_b(color=col, rough=r, normal=m.bump(h, .12, .0016)); return m.m


@once
def concrete(c=(.36, .35, .33), rough=0.8, scale=1.0, stains=0.5, cracks=0.3, pores=0.4, polish=0.0, dust=0.0, world=True):
    """Cast or screeded concrete: clouds, stains, pores, hairline cracks; polish makes it shine in places."""
    m = M("concrete"); p = m.pos() if world else m.shift(m.obj()); p = m.map(p, (scale,) * 3)
    a = m.noise(.55, 7, .6, vec=p); b_ = m.noise(3.1, 8, .62, vec=p); f = m.noise(42, 6, .7, vec=p)
    col = m.mix(m.rng(a, .32, .7), dk(c, .72), dk(c, 1.14)); col = m.mix(m.rng(b_, .4, .7, 0, .55), col, dk(c, .82)); col = m.mix(m.rng(f, .3, .72, 0, .35), col, dk(c, 1.3))
    if stains:
        st = m.rng(m.noise(.9, 8, .68, dist=.9, vec=m.vadd(p, (9.1, 2.7, 4.4))), .55, .72); col = m.mix(m.mul(st, stains), col, dk(mixc(c, (.2, .16, .11), .4), .55))
    h = m.add(m.mul(f, .5), m.mul(b_, .9))
    if pores:
        v = m.voro(46, vec=p); po = m.mul(m.rng(v, .05, .12, 1, 0), m.rng(m.noise(5, 3, vec=p), .48, .62)); col = m.mix(m.mul(po, pores), col, dk(c, .3)); h = m.sub(h, m.mul(po, 2.2 * pores))
    if cracks:
        w = m.vadd(p, m.node("VectorMath", {0: m.noise(1.4, 5, .6, col=True, vec=p), 1: (.7, .7, .7)}, operation="MULTIPLY").outputs[0])
        k = m.mul(m.rng(m.voro(.42, "DISTANCE_TO_EDGE", vec=w), .0, .0035, 1, 0), m.rng(m.noise(.8, 2, vec=p), .45, .6)); col = m.mix(m.mul(k, cracks), col, dk(c, .22)); h = m.sub(h, m.mul(k, 1.8 * cracks))
    if dust:
        du = m.rng(m.noise(1.7, 7, .66, vec=m.vadd(p, (1.7, 8.2, 3))), .42, .68); col = m.mix(m.mul(du, dust), col, (.55, .53, .49))
    r = m.rng(b_, .3, .7, rough * .85, min(1, rough * 1.15))
    if polish:
        r = m.sub(r, m.mul(m.rng(a, .3, .62, 1, .25), polish))
    m.set_b(color=col, rough=r, normal=m.bump(h, .38, .0022)); return m.m


@once
def vinyl(c, c2=None, rough=0.24, dust=0.25, flecks=1.0, seams=0.0, seam_dir="Y", smear=1.0, dust_c=(.60, .58, .54)):
    """Sheet flooring of clinics and corridors: fine chips, welded seams, wavy gloss, site dust and wipe marks."""
    m = M("vinyl"); p = m.pos(); c2 = c2 or dk(c, .72); v = m.xyz(m.voro(330, out="Color", vec=p))[0]; v2 = m.xyz(m.voro(170, out="Color", vec=p))[1]
    col = m.mix(m.mul(m.rng(v, .72, .78), .55 * flecks), c, c2); col = m.mix(m.mul(m.rng(v2, .9, .93), .7 * flecks), col, dk(c, 1.35)); big = m.noise(.8, 6, .6, vec=p); col = m.mix(m.rng(big, .35, .7, 0, .16), col, dk(c, .75))
    r = m.add(rough, m.rng(m.noise(2.3, 8, .68, vec=p), .4, .75, 0, .20 * smear)); h = m.mul(m.noise(2.2, 2, vec=p), 1.0)
    if seams:
        x = m.xyz(p)[0 if seam_dir == "Y" else 1]; s_ = m.math("PINGPONG", m.math("ADD", x, .37), seams / 2); k = m.rng(s_, .0, .0035, 1, 0); col = m.mix(m.mul(k, .6), col, dk(c, .55)); h = m.sub(h, m.mul(k, .10))
    if dust:
        d = m.mul(m.rng(m.noise(1.3, 9, .7, dist=.4, vec=m.vadd(p, (4, 1, 0))), .40, .72), m.rng(m.noise(17, 5, .7, vec=p), .25, .7, .55, 1)); st = m.rng(m.noise(1, 8, .72, vec=m.map(p, (5, 1.3, 1), (0, 0, 24))), .52, .70)
        d = m.mn(m.add(m.mul(d, .75), m.mul(st, .5 * smear)), 1.0); col = m.mix(m.mul(d, dust), col, dust_c); r = m.add(r, m.mul(d, .55 * min(1, dust * 2)))
    m.set_b(color=col, rough=m.mn(r, .95), normal=m.bump(h, .25, .004), spec=.5); return m.m


@once
def tile_face(c=(.80, .81, .80), rough=0.09, vary=0.05, coat=0.0):
    """Glazed ceramic (every tile is its own object, so each mirrors a little differently)."""
    m = M("tile"); o = m.shift(m.obj()); col = m.hsv(m.mix(m.rng(m.noise(5, 5, vec=o), .3, .7), dk(c, .95), c), v=m.rng(m.rnd(), 0, 1, 1 - vary, 1 + vary * .6))
    du = m.rng(m.noise(9, 8, .7, vec=o), .5, .8); m.set_b(color=m.mix(m.mul(du, .10), col, (.55, .53, .5)), rough=m.add(rough, m.mul(du, .22)), normal=m.bump(m.noise(7, 2, vec=o), .10, .004), spec=.6); return m.m


@once
def floor_tile(c, size=0.6, gap=0.003, rough=0.2, vary=0.06, dust=0.25, grout=(.32, .31, .29), off=0.0, veins=0.0, vein_c=(.35, .33, .3), rot=0, dust_c=(.58, .56, .52)):
    """Large floor tiles laid in the world's X/Y grid; each a shade different, with joints."""
    m = M("floortile"); p = m.map(m.pos(), rot=(0, 0, rot)) if rot else m.pos(); w, h_ = (size if isinstance(size, tuple) else (size, size)); bc, j = m.brick(w, h_, gap, p, off, smooth=.0, freq=2 if off else 1)
    t = m.xyz(bc)[0]; big = m.noise(1.6, 7, .62, vec=p); col = m.hsv(m.mix(m.rng(big, .3, .72), dk(c, .9), dk(c, 1.05)), v=m.rng(t, 0, 1, 1 - vary, 1 + vary))
    if veins:
        w_ = m.vadd(m.vadd(p, m.node("VectorMath", {0: m.noise(1.7, 6, .6, col=True, vec=p), 1: (1.3, 1.3, 1.3)}, operation="MULTIPLY").outputs[0]), m.node("VectorMath", {0: bc, 1: (9, 5, 3)}, operation="MULTIPLY").outputs[0])
        col = m.mix(m.mul(m.rng(m.math("ABSOLUTE", m.sub(m.noise(1.3, 5, .55, vec=w_), .5)), 0, .055, 1, 0), veins), col, vein_c)
    r = m.add(rough, m.rng(m.noise(3, 8, .7, vec=p), .42, .75, 0, .16))
    if dust:
        d = m.rng(m.noise(1.2, 9, .7, dist=.3, vec=m.vadd(p, (2, 5, 1))), .42, .72); col = m.mix(m.mul(d, dust), col, dust_c); r = m.add(r, m.mul(d, min(.6, dust * 1.6)))
    col = m.mix(j, col, grout); r = m.mx(m.mn(r, .95), m.mul(j, .9)); tilt = m.add(m.mul(m.noise(1.1, 2, vec=p), .8), m.mul(m.inv(j), .35)); m.set_b(color=col, rough=r, normal=m.bump(tilt, .22, .0035)); return m.m


@once
def ceiling_tile(c=(.80, .80, .78)):
    """Mineral-fibre ceiling tile: pin holes and little cracks."""
    m = M("ceil"); p = m.shift(m.obj()); ho = m.rng(m.voro(120, vec=p), .10, .2, 1, 0); f = m.rng(m.noise(60, 6, .7, vec=p), .55, .75); col = m.hsv(m.mix(m.mul(m.mx(m.mul(ho, .5), m.mul(f, .5)), .5), c, dk(c, .55)), v=m.rng(m.rnd(), 0, 1, .95, 1.03))
    m.set_b(color=col, rough=.92, normal=m.bump(m.sub(0.0, m.add(ho, f)), .35, .0015)); return m.m


@once
def gypsum(c=(.55, .55, .52), dust=0.3):
    """Plasterboard paper face."""
    m = M("gyps"); o = m.shift(m.obj()); n = m.noise(3, 7, .6, vec=o); f = m.noise(260, 3, vec=o); m.set_b(color=m.mix(m.rng(n, .3, .75), dk(c, .92), dk(c, 1.06)), rough=.86, normal=m.bump(f, .1, .0005)); return m.m


@once
def filler(c=(.80, .79, .76)):
    m = M("filler"); n = m.noise(7, 8, .65, vec=m.pos()); m.set_b(color=m.mix(m.rng(n, .3, .7), dk(c, .88), c), rough=.9, normal=m.bump(n, .4, .002)); return m.m


@once
def plaster_raw(c=(.44, .42, .385), damp=0.4):
    """Bare cement plaster, still drying in places."""
    return concrete(c, .92, 1.3, damp, .15, .15)


@once
def brickwork(c1=(.36, .15, .09), c2=(.24, .10, .065), mortar=(.42, .40, .36), w=0.225, h=0.075, plane="XZ"):
    m = M("brick"); x, y, z = m.xyz(m.pos()); v = m.comb(x if plane == "XZ" else y, z, 0); bc, j = m.brick(w, h, .010, v, .5, smooth=.15); t = m.xyz(bc)[0]; n = m.noise(24, 7, .65, vec=m.pos())
    col = m.mix(t, c1, c2); col = m.mix(m.rng(n, .35, .75, 0, .6), col, dk(c1, .6)); col = m.mix(j, col, mortar); m.set_b(color=col, rough=.88, normal=m.bump(m.add(m.mul(m.inv(j), 1.2), m.mul(n, .5)), .5, .006)); return m.m


@once
def roofing(c=(.44, .43, .41), dirt=0.6):
    """Weathered flat-roof screed or membrane with puddle stains and joints."""
    m = M("roof"); p = m.pos(); a = m.noise(.22, 8, .62, vec=p); b_ = m.noise(1.6, 8, .65, vec=p); f = m.noise(60, 6, .72, vec=p); col = m.mix(m.rng(a, .3, .7), dk(c, .72), dk(c, 1.12)); col = m.mix(m.rng(b_, .42, .72, 0, dirt), col, dk(mixc(c, (.23, .19, .14), .4), .66)); col = m.mix(m.rng(f, .35, .75, 0, .4), col, dk(c, 1.25))
    x, y, z = m.xyz(p); j = m.mx(m.rng(m.math("PINGPONG", m.add(x, 1.3), 1.5), 0, .010, 1, 0), m.rng(m.math("PINGPONG", m.add(y, .4), 1.5), 0, .010, 1, 0)); col = m.mix(m.mul(j, .75), col, dk(c, .28)); m.set_b(color=col, rough=.9, normal=m.bump(m.sub(m.add(f, m.mul(b_, .8)), m.mul(j, 1.5)), .5, .004)); return m.m


# ── wood, card, cloth ─────────────────────────────────────────────────────────────────────────────────────────

@once
def wood(c1=(.50, .32, .18), c2=(.33, .19, .095), rough=0.4, grain=1.0, axis="X", coat=0.0, scale=1.0, vary=0.08):
    """Timber or wood-look laminate; the grain runs along the axis."""
    sq = {"X": (.7, 9, 9), "Y": (9, .7, 9), "Z": (9, 9, .7)}[axis]; m = M("wood"); p = m.map(m.shift(m.obj(), 11), tuple(x * scale for x in sq)); w = m.noise(1.1, 3, .5, dist=1.6, vec=p); f = m.noise(9, 7, .7, vec=m.map(p, tuple(1.0 if x < 5 else 2.4 for x in sq))); rings = m.math("PINGPONG", m.mul(w, 5.5), .5)
    t = m.add(m.mul(rings, 1.1), m.rng(f, .35, .7, -.18, .30)); col = m.hsv(m.mix(m.math("MULTIPLY", t, grain, clamp=True), c1, c2), v=m.rng(m.rnd(), 0, 1, 1 - vary, 1 + vary)); m.set_b(color=col, rough=m.rng(f, .3, .7, rough * .85, rough * 1.2), normal=m.bump(f, .12, .0006), coat=coat, coat_rough=.12); return m.m


@once
def planks(c1=(.48, .32, .19), c2=(.32, .20, .11), w=0.19, l=1.3, rough=0.32, axis="Y", dust=0.12, gap=0.0016, vary=0.16):
    """Wood-look floor boards laid in the world's plane."""
    m = M("planks"); x, y, z = m.xyz(m.pos()); v = m.comb(y, x, 0) if axis == "Y" else m.comb(x, y, 0); bc, j = m.brick(l, w, gap, v, .37, smooth=0, freq=3); t = m.xyz(bc)[0]; p = m.vadd(m.map(v, (.8, 11, 1)), m.node("VectorMath", {0: bc, 1: (31, 17, 9)}, operation="MULTIPLY").outputs[0])
    g = m.noise(1.0, 3, .5, dist=1.5, vec=p); f = m.noise(8, 7, .7, vec=p); k = m.add(m.mul(m.math("PINGPONG", m.mul(g, 5), .5), .9), m.rng(f, .35, .7, -.15, .3)); col = m.hsv(m.mix(m.math("MULTIPLY", k, 1.0, clamp=True), c1, c2), v=m.rng(t, 0, 1, 1 - vary, 1 + vary))
    r = m.add(rough, m.rng(m.noise(2.2, 8, .7, vec=m.pos()), .42, .75, 0, .2))
    if dust:
        d = m.rng(m.noise(1.1, 9, .7, vec=m.pos()), .42, .74); col = m.mix(m.mul(d, dust), col, (.55, .53, .49)); r = m.add(r, m.mul(d, dust * 1.5))
    col = m.mix(m.mul(j, .8), col, dk(c2, .25)); m.set_b(color=col, rough=m.mn(r, .95), normal=m.bump(m.sub(m.add(m.mul(f, .2), m.mul(m.noise(1.3, 2, vec=m.pos()), 1.0)), m.mul(j, .5)), .2, .003)); return m.m


@once
def ply(c=(.60, .43, .26)):
    m = M("ply"); p = m.map(m.shift(m.obj(), 5), (1.2, 14, 14)); n = m.noise(1.3, 6, .6, dist=.8, vec=p); m.set_b(color=m.mix(m.rng(n, .3, .7), c, dk(c, .72)), rough=.62, normal=m.bump(n, .12, .0008)); return m.m


@once
def card(c=(.43, .285, .165), wear=0.3, vary=0.12):
    """Corrugated cardboard."""
    m = M("card"); o = m.shift(m.obj()); n = m.noise(9, 7, .65, vec=o); f = m.noise(420, 3, vec=o); z = m.xyz(o); fl = m.math("SINE", m.mul(z[2], 900)); col = m.hsv(m.mix(m.rng(n, .3, .75), dk(c, .88), dk(c, 1.08)), v=m.rng(m.rnd(), 0, 1, 1 - vary, 1 + vary)); col = m.mix(m.rng(f, .3, .8, 0, .25), col, dk(c, .7))
    sc = m.rng(m.noise(5, 8, .75, vec=o), .64, .72); col = m.mix(m.mul(sc, wear), col, dk(c, 1.4)); m.set_b(color=col, rough=.82, normal=m.bump(m.add(m.mul(fl, .25), m.mul(m.noise(6, 3, vec=o), 6)), .10, .001)); return m.m


@once
def tape(c=(.52, .36, .18)):
    m = M("tape"); m.set_b(color=c, rough=.22, normal=m.bump(m.noise(60, 4), .15, .001), coat=.3); return m.m


@once
def fabric(c, c2=None, scale=1.0, sheen=0.3, rough=0.9, melange=0.35, trans=0.0):
    """Woven cloth; two threads slightly different in colour; optionally lets light through (curtains)."""
    m = M("fabric"); o = m.obj(); c2 = c2 or dk(c, .78); x, y, z = m.xyz(o); k = 2100 * scale; w1 = m.math("SINE", m.mul(m.add(x, y), k)); w2 = m.math("SINE", m.mul(m.add(z, m.mul(y, .37)), k)); wv = m.mul(w1, w2); n = m.noise(190 * scale, 4, .7, vec=o); b_ = m.noise(3, 5, vec=o)
    col = m.mix(m.rng(n, .35, .68, 0, melange * 2), c, c2); col = m.mix(m.rng(b_, .35, .7, 0, .12), col, dk(c, .8)); nrm = m.bump(m.add(m.mul(wv, .5), n), .28, .0008); m.set_b(color=col, rough=rough, normal=nrm, sheen=sheen, sheen_rough=.45, spec=.25)
    if trans:
        tl = m.node("BsdfTranslucent", {"Color": col, "Normal": nrm}); return m.surface(m.mixsh(trans, m.b.outputs[0], tl.outputs[0]))
    return m.m


@once
def felt(c, vary=0.05, melange=0.5):
    """Pressed felt of acoustic panels."""
    m = M("felt"); o = m.shift(m.obj()); n = m.noise(150, 8, .82, vec=o); b_ = m.noise(2.2, 5, vec=o); col = m.hsv(m.mix(m.rng(n, .38, .66), dk(c, 1 - melange * .45), dk(c, 1 + melange * .35)), v=m.rng(m.rnd(), 0, 1, 1 - vary, 1 + vary)); col = m.mix(m.rng(b_, .4, .7, 0, .15), col, dk(c, .75)); m.set_b(color=col, rough=.97, normal=m.bump(n, .35, .0018), sheen=.45, sheen_rough=.5, spec=.15); return m.m


@once
def leather(c, rough=0.36, grain=1.0):
    """Upholstery vinyl or leather."""
    m = M("leather"); o = m.obj(); v = m.voro(260 * grain, "SMOOTH_F1", vec=o); n = m.noise(6, 5, .6, vec=o); m.set_b(color=m.mix(m.rng(n, .3, .7), dk(c, .88), dk(c, 1.05)), rough=m.rng(n, .3, .7, rough * .85, rough * 1.25), normal=m.bump(m.sub(m.mul(n, 1.2), v), .16, .0009), spec=.5); return m.m


@once
def foam(c=(.86, .86, .84)):
    """Expanded polystyrene packing."""
    m = M("foam"); v = m.voro(190, vec=m.obj()); m.set_b(color=c, rough=.8, normal=m.bump(v, .4, .002), sss=.15, sss_scale=.01); return m.m


@once
def skin_plastic(c=(.62, .40, .29)):
    """Soft vinyl of training manikins."""
    m = M("skin"); n = m.noise(8, 5); m.set_b(color=m.mix(m.rng(n, .35, .7), c, dk(mixc(c, (.7, .3, .22), .3), .95)), rough=.42, normal=m.bump(m.noise(240, 3), .12, .0008), sss=.25, sss_scale=.012); return m.m


# ── pictures drawn by code (screens, labels, drawings) ────────────────────────────────────────────────────────

def to_image(im, name="img"):
    """PIL picture → Blender image."""
    im = im.convert("RGBA"); a = (np.asarray(im, np.float32) / 255.0)[::-1]
    b = bpy.data.images.new(name, im.width, im.height, alpha=True); b.pixels.foreach_set(a.ravel()); b.pack(); return b


def picture(im, rough=0.6, spec=0.3, name="pic", curl=0.0):
    """Printed paper or label from a PIL picture (uses UV)."""
    m = M(name); c, a = m.image(to_image(im, name)); m.set_b(color=c, rough=rough, spec=spec, alpha=a); return m.m


def screen(im, power=1.6, gloss=0.08, name="screen", black=(.006, .006, .008)):
    """Lit display from a PIL picture (uses UV), with the glass in front of it."""
    m = M(name); c, _ = m.image(to_image(im, name)); m.set_b(color=black, rough=m.add(gloss, m.rng(m.noise(6, 8, .7), .5, .8, 0, .12)), emit=c, power=power, spec=.5); return m.m


@once
def dark_screen(gloss=0.06):
    m = M("off"); m.set_b(color=(.007, .007, .009), rough=m.add(gloss, m.rng(m.noise(5, 9, .7), .48, .8, 0, .16)), spec=.5); return m.m
