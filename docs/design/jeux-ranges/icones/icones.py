"""Les objets de la page Jeux (les huit rangements, la clé du code d'une partie), en 3D, dans la famille des icônes du menu (public/menu/).

    /tmp/b3d/bin/python icones.py                 # brouillons rapides de tous les objets, dans /tmp/icones
    /tmp/b3d/bin/python icones.py fini etoile     # un objet, à la taille du site

Les volumes, matières et lampes viennent de l'atelier des affiches (docs/design/affiches-jeux/atelier/studio.py).
"""
import math, os, sys

ICI = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, os.path.join(ICI, "../../affiches-jeux/atelier"))
import bpy
from studio import *  # noqa: F403

SORTIE = "/tmp/icones"
os.makedirs(SORTIE, exist_ok=True)


def etoile_plate(R, r, n=5, a0=90):
    return [((R if i % 2 == 0 else r) * math.cos(math.radians(a0 + i * 180 / n)), (R if i % 2 == 0 else r) * math.sin(math.radians(a0 + i * 180 / n))) for i in range(2 * n)]


def arrondir(points, r, pas=7):
    """Les coins d'un contour, adoucis : une courbe sur `r` de part et d'autre de chaque pointe."""
    P, fin = [Vector((*p, 0)) for p in points], []
    for i, p in enumerate(P):
        a, b = P[i - 1] - p, P[(i + 1) % len(P)] - p
        a, b = p + a.normalized() * min(r, a.length * 0.48), p + b.normalized() * min(r, b.length * 0.48)
        fin += [tuple(((1 - t) ** 2 * a + 2 * t * (1 - t) * p + t * t * b)[:2]) for t in (k / pas for k in range(pas + 1))]
    return fin


def tous():
    """Trois affiches en éventail."""
    for x, y, a, c, d in ((-0.62, 0.22, 17, "#2f7ff0", "#bcd8ff"), (0.62, 0.12, -17, "#13a37f", "#c4f2df"), (0, -0.12, 0, "#ef4136", "#ffe0a3")):
        boite((1.28, 0.16, 1.78), c, (x, y, 0.02 - abs(x) * 0.22), (0, -a, 0), bord=0.12)
        boite((0.98, 0.1, 0.92), d, (x - math.sin(math.radians(a)) * 0.2, y - 0.07, 0.24 - abs(x) * 0.22), (0, -a, 0), bord=0.05)
        boite((0.7, 0.1, 0.16), "#fff6e2", (x + math.sin(math.radians(a)) * 0.55, y - 0.07, -0.55 - abs(x) * 0.22), (0, -a, 0), bord=0.05)


def etoile():
    forme(arrondir(etoile_plate(1.08, 0.58), 0.3), 0.56, matiere("#ffb91c", 0.28, vernis=0.6), (0, 0, -0.06), (90, 0, 0), bord=0.2)


def reveil():
    """Un réveil à deux cloches, vu presque de face."""
    rouge, or_ = matiere("#1f8fd6", 0.3, vernis=0.5), matiere("#f4b52a", 0.25, 0.5)
    cylindre(0.98, 0.62, rouge, (0, 0, -0.08), (90, 0, 0), bord=0.16)
    cylindre(0.78, 0.1, "#fff7e6", (0, -0.3, -0.08), (90, 0, 0), bord=0.03)
    for i in range(12):
        a = math.radians(i * 30)
        cylindre(0.055 if i % 3 else 0.085, 0.05, "#2a2f3a", (0.63 * math.sin(a), -0.37, -0.08 + 0.63 * math.cos(a)), (90, 0, 0), bord=0.015)
    boite((0.13, 0.07, 0.52), "#2a2f3a", (0.0, -0.4, 0.14), (0, 0, 0), bord=0.03)
    boite((0.13, 0.07, 0.4), "#ef4136", (0.17, -0.43, -0.0), (0, 65, 0), bord=0.03)
    cylindre(0.1, 0.1, "#2a2f3a", (0, -0.42, -0.08), (90, 0, 0), bord=0.03)
    for s in (-1, 1):
        sphere(0.36, or_, (s * 0.6, 0, 0.93), (0, s * 32, 0), (1, 1, 0.72))
        cylindre(0.13, 0.5, or_, (s * 0.62, 0, -1.0), (0, -s * 28, 0), bord=0.06)
    tore(0.3, 0.07, or_, (0, 0, 1.02), (90, 0, 0), arc=180)


def pions():
    """Deux pions de jeu de société, côte à côte."""
    profil = [(0, -0.95), (0.6, -0.95), (0.64, -0.88), (0.62, -0.72), (0.5, -0.6), (0.36, -0.42), (0.27, -0.1), (0.25, 0.12), (0.36, 0.2), (0.36, 0.28), (0.2, 0.34), (0, 0.36)]
    for x, y, c, t in ((-0.5, 0.35, "#1f8fd6", 1.0), (0.48, -0.25, "#ef4136", 1.0)):
        m = matiere(c, 0.28, vernis=0.6)
        tour(profil, m, (x, y, -0.05), taille=t)
        sphere(0.44, m, (x, y, 0.62))


def eclair():
    p = [(0.28, 1.12), (-0.72, -0.12), (-0.08, -0.12), (-0.34, -1.12), (0.74, 0.26), (0.08, 0.26), (0.62, 1.12)]
    forme(arrondir(p, 0.17), 0.56, matiere("#ff6a1f", 0.3, vernis=0.6), (0, 0, 0), (90, 0, 0), bord=0.13)


def ampoule_quiz():
    boule = [(0.8 * math.sin(math.radians(a)), 0.34 + 0.8 * math.cos(math.radians(a))) for a in range(0, 122, 4)]
    col = [(0.34 + 0.35 * (1 - t) ** 2, -0.08 - 0.46 * t) for t in (k / 10 for k in range(1, 11))]
    tour([(0, -0.54), *(boule + col)[::-1]], matiere("#ffd84a", 0.18, lueur=0.25, vernis=0.8))
    for i, z in enumerate((-0.6, -0.76, -0.92)):
        tore(0.33 - i * 0.02, 0.09, matiere("#aeb8c2", 0.3, 0.6), (0, 0, z))
    cylindre(0.3, 0.42, matiere("#aeb8c2", 0.3, 0.6), (0, 0, -0.76))
    sphere(0.2, "#39424e", (0, 0, -1.03), taille=(1, 1, 0.7))


def masque():
    """Un loup de bal, violet, bordé d'or."""
    haut = [(x / 20, 0.52 + 0.16 * math.cos(x / 20 * 2.9) - 0.32 * math.exp(-((x / 20) ** 2) / 0.05) + 0.34 * max(0, abs(x / 20) - 0.7) ** 1.1) for x in range(-24, 25)]
    bas = [(x / 20, -0.5 * math.cos(x / 20 * 1.25) ** 0.6 + 0.42 * math.exp(-((x / 20) ** 2) / 0.05) + 0.16) for x in range(24, -25, -1)]
    contour = haut + bas

    def oeil(s):
        return [(s * 0.55 + 0.3 * math.cos(a) * 1.05, 0.12 + 0.19 * math.sin(a) + s * 0.1 * math.cos(a)) for a in (2 * math.pi * i / 40 for i in range(40))]

    t = 1.0
    forme(contour, 0.3, matiere("#7a3bd6", 0.32, vernis=0.6), (0, 0, -0.15), (90, 0, 0), bord=0.08, trous=(oeil(-1), oeil(1)), taille=t)
    or_ = matiere("#f6b92c", 0.25, 0.5)
    tube([(x, y, 0) for x, y in contour], 0.075, or_, (0, -0.1, -0.15), (90, 0, 0), ferme=True)
    for s in (-1, 1):
        tube([(x, y, 0) for x, y in oeil(s)], 0.05, or_, (0, -0.18, -0.15), (90, 0, 0), ferme=True)
    sphere(0.15, matiere("#ef4136", 0.15, vernis=1), (0, -0.2, 0.34))
    for a, c, l in ((-26, "#ff8fc4", 0.62), (0, "#ffd84a", 0.78), (26, "#35c6b0", 0.62)):
        r = math.radians(a)
        sphere(0.5, matiere(c, 0.5), (math.sin(r) * 0.52, 0.12, 0.36 + math.cos(r) * 0.5), (0, a, 0), (0.36, 0.2, l * 1.15))


def tasse():
    """Une grosse tasse qui fume."""
    m = matiere("#13a37f", 0.3, vernis=0.6)
    tour([(0, -0.8), (0.42, -0.8), (0.52, -0.74), (0.7, -0.4), (0.78, 0.0), (0.79, 0.28), (0.74, 0.32), (0.69, 0.28), (0.67, 0.12), (0, 0.12)], m, (-0.12, 0, -0.05))
    cylindre(0.68, 0.05, "#7a3f1d", (-0.12, 0, 0.12))
    tore(0.33, 0.1, m, (0.72, 0, -0.18), (90, 0, 0))
    tour([(0, -0.95), (0.7, -0.95), (1.02, -0.84), (1.06, -0.78), (1.0, -0.76), (0.6, -0.84), (0, -0.84)], matiere("#fff3dc", 0.35, vernis=0.4), (-0.06, 0, -0.02))
    for x, h, y in ((-0.42, 0.95, 0.1), (0.14, 1.12, -0.05)):
        tube([(x, y, 0.42), (x + 0.13, y, 0.42 + (h - 0.42) * 0.36), (x - 0.09, y, 0.42 + (h - 0.42) * 0.7), (x + 0.05, y, h)], 0.075, matiere("#c3d3de", 0.6), lisse=True)


def cle():
    """La clé du code d'une partie : tête rouge, tige en or, penchée."""
    a = math.radians(45)
    rouge, or_ = matiere("#ef4136", 0.3, vernis=0.5), matiere("#f4b52a", 0.25, 0.5)
    pose = lambda le_long, cote=0: (-0.52 + le_long * math.sin(a) + cote * math.cos(a), 0, 0.5 - le_long * math.cos(a) + cote * math.sin(a))  # noqa: E731
    tore(0.5, 0.21, rouge, pose(0), (90, 0, 0))
    cylindre(0.15, 1.5, or_, pose(1.32), (0, -45, 0), bord=0.05)
    cylindre(0.23, 0.2, or_, pose(0.78), (0, -45, 0), bord=0.06)
    for le_long, long in ((1.42, 0.42), (1.86, 0.54)):
        boite((long, 0.26, 0.24), or_, pose(le_long, long / 2), (0, -45, 0), bord=0.06)


OBJETS = dict(cle=(cle, -14, -6), tous=(tous, 0, -4), favoris=(etoile, -18, -4), recents=(reveil, -20, -6), plusieurs=(pions, 0, -14), action=(eclair, -20, -4), quiz=(ampoule_quiz, 0, -8), ambiance=(masque, -10, -4), tranquille=(tasse, -8, -24))


def calculer(nom):
    objet, tourne, plonge = OBJETS[nom]
    s = scene("#ffffff", 0.55)
    objet()
    pivot = bpy.data.objects.new("pivot", None)
    s.collection.objects.link(pivot)
    for o in list(s.collection.objects):
        if o is not pivot:
            o.parent = pivot
    pivot.rotation_euler = (0, 0, math.radians(tourne))
    a, d = math.radians(-plonge), 11
    c = camera((0, -d * math.cos(a), d * math.sin(a)), (0, 0, 0), 85)
    c.data.sensor_fit, c.data.sensor_width, c.data.sensor_height = "HORIZONTAL", 23.5, 23.5
    zone((-3.5, -5, 5.5), (0, 0, 0), 420, "#fff4e4", 3)
    zone((4.5, -3, 1.5), (0, 0, 0), 130, "#dfeaff", 4)
    zone((1.5, 4, 5), (0, 0, 0), 260, "#ffffff", 2.5)
    r = s.render
    r.film_transparent = True
    r.resolution_x = r.resolution_y = 288 if FINI else 200
    s.cycles.samples = 128 if FINI else 24
    s.cycles.use_denoising = True
    r.image_settings.file_format, r.image_settings.color_mode = "PNG", "RGBA"
    r.filepath = f"{SORTIE}/{nom}.png"
    bpy.ops.render.render(write_still=True)


if __name__ == "__main__":
    choix = [a for a in sys.argv[1:] if a in OBJETS] or list(OBJETS)
    for n in choix:
        calculer(n)
