"""Original Meadow props for spec 366. Run Blender from the repository root.
Imports the starter builder without rebuilding any existing asset.
"""
import importlib.util
import math
from pathlib import Path

spec = importlib.util.spec_from_file_location("props", Path(__file__).with_name("build-objects.py"))
p = importlib.util.module_from_spec(spec)
spec.loader.exec_module(p)
b, c, r, ball, torus = p.box, p.cyl, p.rod, p.ball, p.torus


def anvil():
    b((0, 0, .15), (.7, .5, .3), "wood_dark")
    b((0, 0, .4), (.35, .3, .3), "iron")
    b((0, 0, .6), (.8, .4, .15), "iron_light")
    c((.5, 0, .6), .18, .35, "iron", r2=.02, rot=(0, math.pi/2, 0))


def hammer():
    r((0, 0, .03), (0, 0, .6), .045, "wood")
    b((0, 0, .6), (.4, .15, .15), "iron_light")


def tongs():
    for sign in [-1, 1]:
        r((sign*.13, 0, .03), (-sign*.06, 0, .5), .025, "iron")
        r((-sign*.06, 0, .5), (sign*.09, 0, .65), .025, "iron")
    ball((0, 0, .4), (.06, .045, .06), "iron_light")


def leaves(z=.1):
    for i in range(7):
        a = i*math.tau/7
        x, y = math.cos(a)*.13, math.sin(a)*.13
        r((0, 0, z), (x, y, z+.35), .012, "grass")
        ball((x, y, z+.3), (.055, .035, .13), "grass", seg=8, rings=6)


def herbs():
    leaves(.03)
    torus((0, 0, .13), .065, .012, "rope")


def basket():
    c((0, 0, .14), .25, .28, "rope_dark", r2=.31)
    for z in [.06, .13, .2, .28]:
        torus((0, 0, z), .25+z*.2, .018, "rope")
    torus((0, 0, .36), .27, .025, "rope", rot=(math.pi/2, 0, 0))


def plant():
    c((0, 0, .13), .16, .26, "crust", r2=.22)
    torus((0, 0, .26), .22, .025, "bread")
    c((0, 0, .26), .19, .02, "dirt")
    leaves(.27)


def sack():
    ball((0, 0, .23), (.25, .2, .26), "cream")
    c((0, 0, .49), .065, .12, "cream", r2=.12)
    torus((0, 0, .46), .07, .015, "rope_dark")


def hoe():
    r((0, 0, .05), (.18, 0, .95), .025, "wood")
    b((.18, -.12, .95), (.2, .3, .04), "iron_light")


def cart():
    b((0, 0, .45), (1.05, 1.1, .08), "wood")
    for x in [-.5, .5]:
        b((x, 0, .65), (.06, 1.1, .4), "wood_light")
        torus((x*1.2, 0, .3), .27, .055, "wood_dark", rot=(0, math.pi/2, 0))
        for a in [0, math.pi/3, 2*math.pi/3]:
            r((x*1.2, math.cos(a)*.25, .3+math.sin(a)*.25),
              (x*1.2, -math.cos(a)*.25, .3-math.sin(a)*.25), .022, "wood_light")
        r((x*.8, -.4, .4), (x*.8, -1.3, .6), .035, "wood")
    for y in [-.5, .5]:
        b((0, y, .65), (1, .06, .4), "wood_light")


def goods():
    b((0, 0, .16), (.5, .4, .32), "wood")
    for x in [-.2, .2]:
        b((x, -.21, .17), (.035, .025, .32), "wood_light")
    for x, y in [(-.13, -.1), (.1, -.1), (0, .1)]:
        ball((x, y, .36), (.1, .1, .09), "red", seg=8, rings=6)


def boat():
    p.prism([(-.25, -.15), (.25, -.15), (.38, 0), (.25, .15), (-.25, .15)], .02, .14, "wood")
    r((0, 0, .14), (0, 0, .65), .015, "wood_dark")
    p.prism([(0, 0), (.3, 0), (0, .35)], -.012, .012, "cream")
    # Sail rotates from its construction plane into the mast's vertical plane.
    sail = p.PARTS['body'][-1]
    sail.rotation_euler.x = math.pi/2
    sail.location.z = .28


def sword():
    b((0, 0, .45), (.09, .035, .65), "wood_light")
    b((0, 0, .18), (.3, .06, .06), "wood_dark")
    r((0, 0, .02), (0, 0, .18), .035, "wood")


def draught():
    c((0, 0, .15), .12, .3, "blue", r2=.1)
    c((0, 0, .34), .055, .1, "blue")
    c((0, 0, .4), .05, .04, "wood")
    b((0, -.12, .16), (.13, .015, .12), "paper")


def purse():
    ball((0, 0, .14), (.18, .14, .15), "wood_dark")
    c((0, 0, .3), .05, .07, "wood")
    torus((0, 0, .29), .055, .014, "rope")
    for x in [-.13, .08]:
        c((x, -.14, .025), .06, .025, "gold")


def pot():
    c((0, 0, .13), .19, .26, "crust", r2=.25)
    c((0, 0, .265), .22, .01, "wood_dark")
    torus((0, 0, .27), .25, .025, "brass")
    for x in [-.28, .28]:
        torus((x, 0, .2), .075, .02, "brass", rot=(math.pi/2, 0, 0))


models = dict(anvil=anvil, hammer=hammer, tongs=tongs, herbs=herbs,
              **{'herb-basket': basket, 'plant-pot': plant, 'seed-sack': sack, 'hoe': hoe,
                 'cart': cart, 'market-goods': goods, 'toy-boat': boat, 'wooden-sword': sword,
                 'sleeping-draught': draught, 'coin-purse': purse, 'copper-pot': pot})
for key, builder in models.items():
    p.MODELS[key] = builder
    p.DISPLAY_SCALE[key] = 1 if key in ['anvil', 'cart'] else 1.4
    p.build(key)
