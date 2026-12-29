"""Operating theatre: the new surgical lights are switched on over the table for the first time."""
from ..kit import *
from .. import mats as T, rooms as B, site as S, med as H, med2 as K

SIZE = (1200, 800)
SEED = 5
DEVELOP = dict(temp=.24, tint=-.35, ev=-.05, glow=.16, contrast=1.55)


def build():
    X0, X1, Y0, Y1, Z = -3.6, 3.6, -3.4, 3.6, 3.0
    pn = T.coated((.34, .47, .46), .20); pn2 = T.coated((.60, .66, .65), .20); jt = T.plastic((.20, .22, .22), .5); st = T.steel(.24)
    box(8, 8, .1, T.vinyl((.17, .28, .29), (.12, .20, .21), .13, .16, .8, 0, smear=.7), (0, 0, -.1), b=0); box(8, 8, .1, jt, (0, 0, Z + .02), b=0)
    # panelled walls with joints, stainless skirting and corner
    def panels(axis, at, a0, a1, sg, skip=()):
        n = round((a1 - a0) / 1.2); w = (a1 - a0) / n
        for i in range(n):
            c = a0 + (i + .5) * w
            for z0, z1, m in ((.12, 1.45, pn2), (1.455, Z, pn)):
                if any(p < c < q and z0 < zt for p, q, zt in skip):
                    if z0 > 1 and not any(p < c < q and zt > 2.5 for p, q, zt in skip):
                        z0 = max(z0, [zt for p, q, zt in skip if p < c < q][0])
                    else:
                        continue
                o = box(w - .006, .03, z1 - z0, m, (c, at, z0), b=.004) if axis == "y" else box(.03, w - .006, z1 - z0, m, (at, c, z0), b=.004)
        (box(a1 - a0, .02, Z, jt, ((a0 + a1) / 2, at + sg * .02, 0), b=0) if axis == "y" else box(.02, a1 - a0, Z, jt, (at + sg * .02, (a0 + a1) / 2, 0), b=0))
        (box(a1 - a0, .04, .12, st, ((a0 + a1) / 2, at - sg * .004, 0), b=.004) if axis == "y" else box(.04, a1 - a0, .12, st, (at - sg * .004, (a0 + a1) / 2, 0), b=.004))
    panels("y", Y1, X0, X1, 1); panels("x", X1, Y0, Y1, 1); panels("x", X0, Y0, Y1, -1); panels("y", Y0, X0, X1, -1)
    # sliding door with its window, right half of the end wall
    dm = T.steel(.30); box(1.45, .06, 2.2, dm, (2.15, Y1 - .05, .01), b=.004); box(.42, .066, .55, T.plastic((.02, .025, .03), .05), (2.35, Y1 - .05, 1.35), b=.02); box(1.8, .10, .16, dm, (2.0, Y1 - .07, 2.22), b=.01); bar((1.62, Y1 - .10, .75), (1.62, Y1 - .10, 1.45), .03, .03, T.steel(.2), .008)
    # wall screen, control panel, film viewer, clock-less
    slab(1.25, .74, .05, .015, T.plastic((.55, .57, .57), .3), (-.35, Y1 - .04, 1.72), (90, 0, 0), b=.006); plane(1.16, .655, T.dark_screen(), (-.35, Y1 - .092, 1.72)); slab(.62, .92, .03, .01, st, (-1.75, Y1 - .03, 1.55), (90, 0, 0), b=.004); plane(.30, .20, H.S_pic_screen("ctl", lambda: _panel(), 1.6), (-1.75, Y1 - .0625, 1.80))
    for i in range(3):
        for j in range(3):
            slab(.055, .055, .008, .008, T.plastic((.66, .68, .68), .3), (-1.87 + i * .12, Y1 - .061, 1.50 - j * .12), (90, 0, 0), b=.003)
    for x in (-3.0, -2.72):
        B.socket((x, Y1 - .035, .42), 0, 2)
    # ceiling: laminar flow field in the middle, light bands, tiles
    fl = T.fabric((.72, .74, .74), scale=.4, sheen=0); fr = T.coated((.70, .71, .71), .3)
    for i in range(3):
        for j in range(3):
            box(.86, .86, .03, fl, ((i - 1) * .9, (j - 1) * .9, Z - .06), b=.004)
    for k in range(4):
        box(2.76, .04, .10, fr, (0, -1.35 + k * .9, Z - .09), b=.004); box(.04, 2.76, .10, fr, (-1.35 + k * .9, 0, Z - .09), b=.004)
    cl = T.coated((.68, .69, .69), .35)
    for i in range(12):
        for j in range(12):
            x, y = X0 + .3 + i * .6, Y0 + .3 + j * .6
            if abs(x) < 1.5 and abs(y) < 1.5:
                continue
            if (i in (1, 10) and 1 <= j <= 10 and j % 3 != 0) or (j in (1, 10) and 3 <= i <= 8 and i % 3 != 2):
                box(.54, .54, .01, T.led_panel((.93, .98, 1), 3.2), (x, y, Z - .01), b=0); area(.5, .5, 6.5, (x, y, Z - .02), (x, y, 0), (.90, .97, 1), 165); continue
            box(.594, .594, .02, cl, (x, y, Z - .015), b=.002)
    # the lights
    hub = (.0, .12, Z - .05); K.hub_cover((0, .12, Z - .09), .20); rod((0, .12, Z - .15), (0, .12, 2.28), .045, T.coated((.74, .75, .755), .25)); aim = (0.02, .18, .90)
    K.surgical_light(hub, (-.98, .78, 2.62), (-.78, 1.02, 2.26), (-.52, .80, 1.98), aim, .36, True, 420, (1, .955, .87), size=30)
    K.surgical_light(hub, (1.02, .35, 2.42), (.98, .52, 2.12), (.70, .42, 1.88), (.05, -.05, .90), .30, True, 260, (1, .955, .87), size=30)
    # table with a green cloth hanging off, trolleys, pendant, anaesthesia trolley in film
    K.op_table((0, .05, 0), 8); gn = T.fabric((.045, .17, .15), (.035, .13, .12), .9, .3)
    base = box(.52, 1.0, .05, st, (0, -.40, .80), rot=8, b=.02); cl_ = drape(1.35, 1.05, (0.03, -.42, 1.02), gn, [base], res=.030, frames=46, stiff=.6, mass=.3, rot=5, crumple=.012, gap=.006, seed=3); bpy.data.objects.remove(base)
    H.trolley((-1.62, .55, 0), 78, .80, .50, .88); H.trolley((1.75, -.55, 0), -12, .62, .44, .84, film=True); K.pendant((-2.35, 2.05, .62), Z - .02, 28, 1.42, (.28, .74), screens=1, pumps=2, seed=2); K.ventilator((1.55, 1.85, 0), -24, film=False, on=True, seed=1)
    H.stool((-.98, -1.15, 0), 0, .55, (.02, .03, .035)); H.stool((1.05, 1.12, 0), 0, .60, (.02, .03, .035)); H.iv_pole((.78, 1.62, 0), 2.0); lathe([(0, .02), (.17, .02), (.205, .24), (.215, .245), (.215, .25), (.20, .25), (.165, .03), (0, .03)], st, (-1.0, 1.62, .30), seg=48)
    for k in range(3):
        a = TAU * k / 3; bar((-1.0 + .20 * math.cos(a), 1.62 + .20 * math.sin(a), .30), (-1.0 + .22 * math.cos(a), 1.62 + .22 * math.sin(a), .03), .02, .02, st); S.castor((-1.0 + .22 * math.cos(a), 1.62 + .22 * math.sin(a), 0), .024, h=.04, w=.016, lock=False)
    slab(.36, .24, .03, .02, st, (-1.60, .62, .885), 74, b=.004); S.carton(.52, .40, .30, (2.75, 1.05, 0), 12, seed=2); S.carton(.44, .34, .26, (2.78, 1.02, .30), -8, seed=4)
    camera((-1.95, -2.95, 1.42), (.32, .55, 1.42), 24, roll=-.5, fstop=6, focus=3.2)


def _panel():
    im = S.Image.new("RGB", (300, 200), (8, 20, 28)); d = S.ImageDraw.Draw(im); f = S.ImageFont.truetype("/usr/share/fonts/opentype/inter/Inter-SemiBold.otf", 52); d.text((22, 18), "21.0", font=f, fill=(140, 225, 240)); d.text((165, 18), "55", font=f, fill=(150, 235, 170))
    for i in range(6):
        d.rectangle([22 + i * 44, 120, 56 + i * 44, 176], outline=(80, 130, 150), width=3, fill=(20, 60, 75) if i == 1 else None)
    return im
