"""Test scene: the materials on simple bodies in an ordinary room."""
from ..kit import *
from .. import mats as T

SIZE = (1200, 800)


def build():
    box(9, 9, .1, T.vinyl((.42, .47, .46)), (0, 3, -.1)); box(9, .1, 3, T.paint((.72, .73, .70)), (0, 5.6, 0)); box(.1, 9, 3, T.paint((.72, .73, .70)), (-3.6, 3, 0)); box(9, 9, .1, T.paint((.8, .8, .79)), (0, 3, 2.9))
    for x in (-1.8, .6, 3.0):
        box(.6, 1.2, .02, T.led_panel(), (x, 2.6, 2.875), b=0)
    ms = [T.plastic((.78, .78, .75)), T.coated((.05, .12, .30)), T.steel(), T.chrome(), T.alu(), T.galv(), T.copper(), T.card(), T.leather((.03, .16, .17)), T.felt((.08, .16, .13)), T.fabric((.25, .42, .40)), T.wood(), T.ply(), T.concrete(world=False), T.rubber(), T.foam(), T.skin_plastic(), T.tile_face(), T.gypsum(), T.black_steel()]
    for i, m in enumerate(ms):
        x, y = -2.5 + (i % 7) * .85, 1.1 + (i // 7) * 1.25
        slab(.5, .5, .5, .05, m, (x, y, 0), rot=18, b=.012); lathe([(0, 0), (.12, .02), (.17, .1), (.17, .2), (.12, .28), (0, .3)], m, (x, y, .5), mode="smooth")
    b = slab(.5, .5, .5, .05, T.card(), (3.5, 1.1, 0), rot=18); slab(.52, .52, .52, .05, T.film(), (3.5, 1.1, 0), rot=18)
    area(1.6, 1.4, 120, (4.4, 2.5, 1.7), (0, 3, .6), (.85, .92, 1))
    camera((.4, -1.9, 1.6), (.35, 2.6, .55), 26, roll=.6)
