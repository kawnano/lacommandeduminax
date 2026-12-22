"""L'affiche : le grand soir. La cloche se lève, la lumière sort, tout le monde regarde.
python affiche.py <sortie.png> <debout|couche|courte|passee> [largeur] [passes]
« courte » : la même scène vue de plus loin, pour l'accueil d'un téléphone court (iPhone dans Safari)."""
import sys
from base import *


def trophee(lieu, k=1.):
    x, y, z = lieu
    o = dore()
    tourner([(0, 0), (.2, .0), (.2, .03), (.09, .08), (.06, .2), (.09, .27), (.24, .36), (.34, .56), (.37, .82), (.35, .84), (.31, .8), (0, .5)], o, lieu, ech=k)
    for s in (-1, 1):
        tube([(x + s * .33 * k, y, z + .76 * k), (x + s * .55 * k, y, z + .76 * k), (x + s * .52 * k, y, z + .5 * k), (x + s * .27 * k, y, z + .42 * k)], .035 * k, o)
    cylindre(.27 * k, .14 * k, mat("#4a1d12", .3, vernis=.6), (x, y, z - .14 * k))
    plaque(etoile(.15 * k), .05 * k, mat("#fff0b8", .25, metal=.6), (x, y - .35 * k, z + .6 * k), (-.18, 0, 0), .012 * k)


def cloche(lieu, k=1., penche=(0, 0, 0)):
    e = mat("#dfe5ea", .13, metal=1.)
    p = [(1.0, 0), (1.03, .02), (1.03, .06), (.97, .08)] + [(.97 * math.cos(a), .08 + .86 * math.sin(a)) for a in [i * math.pi / 2 / 24 for i in range(1, 25)]]
    v = bpy.data.objects.new("cloche", None)
    bpy.context.scene.collection.objects.link(v)
    for o in (tourner(p, e, ech=k), anneau(1.02 * k, .035 * k, dore(), (0, 0, .03 * k)), cylindre(.07 * k, .1 * k, dore(), (0, 0, .93 * k)), boule(.12 * k, mat("#d2281a", .2, vernis=1.), (0, 0, 1.1 * k))):
        o.parent = v
    v.location, v.rotation_euler = lieu, penche


def scene(debout):
    vider()
    ciel("#2a2350", .4)
    velours, clair = mat("#eeb21e", .7, velours=.5), mat("#f7c62f", .65, velours=.5)
    nuit = mat("#232a78", .75, velours=.5)
    # Le fond : un rideau bordeaux, puis les rayons dorés d'une grande roue
    rideau(-9, 9, 9, -.2, 5.2, nuit, 34, .16, graine=3)
    cz = 2.35
    for i in range(24):
        a = 2 * math.pi * i / 24
        r0, r1 = 1.5, 3.1 if i % 2 else 3.6
        for t in range(6):
            r = r0 + (r1 - r0) * t / 5
            ampoule((r * math.cos(a), 4.5, cz + r * math.sin(a)), .045 + .012 * t, 10 if i % 2 else 5, "#ffc65c")
    anneau(3.75, .09, dore(), (0, 4.55, cz), (math.pi / 2, 0, 0))
    anneau(1.35, .07, dore(), (0, 4.5, cz), (math.pi / 2, 0, 0))
    # La scène : un parquet verni, un tapis rond, deux marches éclairées
    for i in range(-16, 17):
        boite(.58, 14, .2, mat(["#7a3420", "#843a23", "#6f2e1c"][i % 3], .34, vernis=.35), (i * .6, 0, -.2), arrondi=.015)
    for r, h, z in ((3.05, .22, 0), (1.45, .5, .22)):
        cylindre(r, h, mat("#7c1a14", .5, vernis=.2), (0, 1.1, z), arrondi=.05, cotes=96)
        anneau(r, .045, dore(), (0, 1.1, z + h - .03))
        n = int(r * 12)
        for i in range(n):
            a = 2 * math.pi * i / n
            if math.sin(a) < .35:
                ampoule((r * 1.005 * math.cos(a), 1.1 + r * 1.005 * math.sin(a), z + h * .45), .05, 16)
    cylindre(1.2, .06, mat("#f6f1e4", .2, vernis=1.), (0, 1.1, .72), arrondi=.03, r2=1.28, cotes=96)
    trophee((0, 1.1, .92), 1.05)
    cloche((.12, 1.15, 2.5), 1.08, (-.2, .3, 0))
    # Les rideaux d'or, de chaque côté, et la frise du haut
    e = 5.0 if debout else 6.9
    for s in (-1, 1):
        rideau(s * e * 1.25, s * e * .28, 8.4, -.1, -.9, velours, 11, .15, serre=(2.6, s * e * 1.12), graine=5 + s)
        anneau(.34, .1, dore(), (s * e * 1.08, -1.0, 2.6), (.3, 0, 0))
    haut, larg = (7.35, 2.5) if debout else (6.5, 2.7)
    for i in range(-3, 4):
        feston(i * larg, -1.35 - .12 * (i % 2), haut, larg * 1.12, 1.15, clair, 5, dore())
    for i in range(-3, 3):
        boule(.17, dore(), ((i + .5) * larg, -1.65, haut - .12))
    rideau(-9, 9, haut + 3, haut - .25, -1.15, velours, 30, .1, graine=9)
    # Tout le monde
    # Deux gradins au fond, pour que personne ne soit caché
    for s in (-1, 1):
        boite(3.4, 1.3, 1.15, mat("#7c1a14", .5, vernis=.2), (s * 3.3, 2.75, 0), (0, 0, -s * .16), .06)
        boite(3.4, .1, .07, dore(), (s * 3.3 - s * .1, 2.1, 1.1), (0, 0, -s * .16), .02)
    G = [("gobelin", -1.55, -1.15, .3, 1.14), ("nain", .72, -1.5, -.12, 1.12), ("chat", -2.75, -.35, .4, 1.02), ("ours", 2.75, -.45, -.4, 1.08), ("durag", 1.62, -.35, -.3, 1.02),
         ("coureur", -3.35, 2.7, .4, 1.05), ("parrain", -2.05, 2.55, .3, 1.12), ("randonneur", 2.3, 2.6, -.3, 1.08), ("gorille", 3.6, 2.8, -.4, 1.1)]
    if not debout:
        G = [("gobelin", -2.0, -1.0, .4, 1.2), ("nain", .95, -1.5, -.15, 1.15), ("chat", -3.3, -.5, .45, 1.06), ("ours", 3.15, -.6, -.45, 1.12), ("durag", 1.95, -.5, -.35, 1.04),
             ("coureur", -3.6, 2.65, .4, 1.08), ("parrain", -2.2, 2.5, .3, 1.14), ("randonneur", 2.55, 2.6, -.3, 1.1), ("gorille", 4.0, 2.8, -.4, 1.14)]
    for i, x, y, t, k in G:
        sur = 1.17 if y > 2 else .22 if math.hypot(x, y - 1.1) < 2.95 else 0
        corps(i, (x, y, sur), t, k * .82)
    for i in range(70):  # confettis
        rnd = random.Random(i)
        x, y, z = rnd.uniform(-5, 5), rnd.uniform(-1.5, 3), rnd.uniform(1.6, 6)
        boite(.09, .012, .055, mat(["#f7cf5a", "#e8402c", "#fff1c9", "#3fa58b", "#7d6be0"][i % 5], .4), (x, y, z), (rnd.random() * 3, rnd.random() * 3, rnd.random() * 3), 0)
    # La lumière : elle sort de sous la cloche, et deux projecteurs l'accompagnent
    lumiere("POINT", (0, .75, 1.95), (0, 0, 0), 420, .35, "#ffdc94")
    lumiere("AREA", (-4, -7, 6.5), (0, 1, 1.2), 760, 3.5, "#fff3e0")
    lumiere("AREA", (5, -6, 3.5), (0, 1, 1.2), 300, 3, "#ffdccb")
    lumiere("SPOT", (0, 1.5, 9), (0, 1.1, 0), 900, .5, "#fff0cc", 1.)
    lumiere("AREA", (0, 3.6, 7), (0, 5.2, 1), 420, 4, "#8f9bff")


def passee():
    """L'édition finie : le rideau est retombé, la coupe reste seule sous le projecteur."""
    vider()
    ciel("#6a5f90", .6)
    rideau(-7, 7, 9, 0, 1.9, mat("#232a78", .75, velours=.5), 24, .2, graine=4)
    for i in range(-16, 17):
        boite(.58, 14, .2, mat(["#7a3420", "#843a23", "#6f2e1c"][i % 3], .34, vernis=.35), (i * .6, 0, -.2), arrondi=.015)
    for i in range(-3, 4):
        feston(i * 2.1, .9 - .12 * (i % 2), 6.6, 2.36, 1.0, mat("#f7c62f", .65, velours=.5), 5, dore())
    cylindre(1.25, .4, mat("#7c1a14", .5, vernis=.2), (0, 0, 0), arrondi=.05, cotes=96)
    anneau(1.25, .045, dore(), (0, 0, .37))
    for i in range(20):
        a = 2 * math.pi * i / 20
        if math.sin(a) < .35:
            ampoule((1.255 * math.cos(a), 1.255 * math.sin(a), .19), .05, 14)
    trophee((0, 0, .68), 2.1)
    lumiere("SPOT", (0, -2.5, 9), (0, 0, .8), 1500, .4, "#fff0cc", .42)
    lumiere("AREA", (-4, -7, 5), (0, 0, 1.2), 1100, 4.5, "#fff3e0")
    lumiere("AREA", (4.5, -7, 3), (0, 0, 1.2), 700, 4, "#ffdca8")
    lumiere("AREA", (0, -1, 8), (0, 2, 2), 500, 4, "#8f9bff")


if __name__ == "__main__":
    sortie, forme = sys.argv[1], sys.argv[2]
    l, p = int(sys.argv[3]) if len(sys.argv) > 3 else 300, int(sys.argv[4]) if len(sys.argv) > 4 else 16
    if forme == "passee":
        passee()
        camera((0, -13.5, 2.9), (0, 0, 2.75), 52)
        rendre(sortie, l, round(l * 1.6), p)
        sys.exit()
    debout = forme == "debout"
    scene(debout)
    if debout:
        camera((0, -13.5, 3.3), (0, 1, 2.95), 45)
        rendre(sortie, l, round(l * 4 / 3), p)
    elif forme == "courte":
        camera((0, -13.5, 3.0), (0, 1, 2.75), 38)
        rendre(sortie, l, round(l * .7), p)
    else:
        camera((0, -13.5, 3.0), (0, 1, 2.75), 48)
        rendre(sortie, l, round(l * .86), p)
