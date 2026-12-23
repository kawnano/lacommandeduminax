"""Les ampoules de la guirlande (120 x 180, quatre couleurs) et les éclats de neige sur l'écran (420 x 420) : `noel.py [fini]`."""
from commun import *

def goutte_r(u):
    """Le rayon à la hauteur u : une demi-boule en bas, puis le col."""
    if u < 0.42:
        return 0.74 * math.sqrt(max(0, 1 - ((0.42 - u) / 0.42) ** 2))
    k = (u - 0.42) / 0.58
    return 0.74 + (0.34 - 0.74) * k * k * (3 - 2 * k)


for nom, teinte, fond in [("rouge", "#e3261b", "#ff5a3c"), ("or", "#f2a413", "#ffcf4a"), ("vert", "#1f9a4d", "#49d67e"), ("bleu", "#2466d8", "#5aa2ff")]:
    scene("#c9d4f0", 0.7)
    cadre(2, 3, 16)
    zone((-3, -5, 5), (0, 0, 1.4), 260, "#fff6e8", 1.2)
    zone((3, -3, 1), (0, 0, 1.2), 60, "#a9c0ff", 2)
    zone((1, 4, 3), (0, 0, 1.4), 200, fond, 2)
    verre, vert = matiere(teinte, 0.12, vernis=0.8, lueur=0.28), matiere("#1d5b3a", 0.45, vernis=0.3)
    # Une goutte, tête en bas.
    tour([(goutte_r(u), 0.12 + 1.98 * u) for u in (0.5 - 0.5 * math.cos(math.pi * i / 60) for i in range(61))], verre, (0, 0, 0), cotes=128)
    tour([(0.0, 2.04), (0.4, 2.04), (0.42, 2.12), (0.38, 2.2), (0.42, 2.28), (0.38, 2.36), (0.42, 2.44), (0.36, 2.56), (0.2, 2.62), (0.0, 2.62)], vert, (0, 0, 0), cotes=64)
    tore(0.16, 0.05, vert, (0, 0, 2.74), (90, 0, 0))
    calculer(f"ampoule-{nom}", 120, 180, True, grains=40, maxi=14, sur=2, brouillon=1, qualite=88)

for graine in (3, 8):
    scene("#dde6ff", 1.0)
    cadre(6, 6, 20)
    zone((-5, -4, 9), (0, 0, 3), 1000, "#fffdf8", 1.5)
    zone((5, -4, -1), (0, 0, 3), 120, "#7f9dff", 3)
    random.seed(graine)
    neige = matiere("#f6f8ff", 0.8, grain=0.5)
    # Un paquet écrasé contre la vitre : des boules fondues ensemble, plus fines vers le bord.
    mb = bpy.data.metaballs.new("neige")
    mb.resolution = mb.render_resolution = 0.06
    o = bpy.data.objects.new("neige", mb)
    o.location = (0, 0, 3)
    bpy.context.scene.collection.objects.link(o)

    def goutte(x, z, r, e):
        b = mb.elements.new(type="ELLIPSOID")
        b.co, b.radius, b.size_x, b.size_y, b.size_z = (x, 0, z), 1.0, r, e, r

    for _ in range(26):
        a, d = random.uniform(0, math.tau), abs(random.gauss(0, 0.62))
        goutte(d * math.cos(a), d * math.sin(a), random.uniform(0.75, 1.15), random.uniform(0.5, 0.9))
    for i in range(15):
        a = math.tau * (i + random.uniform(-0.3, 0.3)) / 15
        l = random.uniform(1.5, 2.45)
        for k in range(5):
            goutte(math.cos(a) * (0.9 + (l - 0.9) * k / 4), math.sin(a) * (0.9 + (l - 0.9) * k / 4), 0.52 - 0.055 * k, 0.4)
        goutte(math.cos(a) * l, math.sin(a) * l, random.uniform(0.3, 0.44), 0.4)
    mb.materials.append(neige)
    calculer(f"eclat-{1 if graine == 3 else 2}", 420, 420, True, grains=40, maxi=30, sur=1, brouillon=1)
