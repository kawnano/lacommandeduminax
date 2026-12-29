"""Les volumes du ciel : soleil, nuage, goutte, éclair. Servent au studio de la météo (meteo.py) et aux cinq objets des bulletins (temps.py)."""
from commun import *

SOLEIL, BLANC, GRIS, NUIT, EAU = "#ffd21f", "#fff8f2", "#b7bfdc", "#5a5278", "#3a6bff"


def soleil(r, ou, coul=SOLEIL, rayons=9):
    """Une boule brillante et ses rayons ronds, face à la caméra."""
    x, y, z = ou
    m, o = matiere(coul, 0.3, vernis=0.5, lueur=0.12), matiere("#ff9f1a", 0.3, vernis=0.5)
    sphere(r, m, ou, taille=(1, 0.72, 1))
    for i in range(rayons):
        a = 2 * math.pi * i / rayons + 0.2
        c, s_ = math.cos(a), math.sin(a)
        tube([(x + c * r * 1.32, y, z + s_ * r * 1.32), (x + c * r * 1.62, y, z + s_ * r * 1.62)], r * 0.15, o)
        for k in (1.32, 1.62):
            sphere(r * 0.15, o, (x + c * r * k, y, z + s_ * r * k))


def nuage(l, ou, coul=BLANC):
    """Un nuage de pâte à modeler, large de `l` : des boules fondues sur un ventre plat."""
    x, y, z = ou
    m = matiere(coul, 0.5, vernis=0.15)
    for dx, dz, r in ((-0.3, 0.02, 0.19), (-0.1, 0.15, 0.25), (0.16, 0.11, 0.21), (0.34, 0.0, 0.16)):
        sphere(r * l, m, (x + dx * l, y, z + dz * l), taille=(1, 0.8, 1))
    boite((0.86 * l, 0.27 * l, 0.25 * l), m, (x + 0.01 * l, y, z - 0.05 * l), bord=0.12 * l)


def goutte(h, ou, penche=14):
    r = h * 0.34
    p = [(r * math.cos(a), r * math.sin(a)) for a in (math.radians(-90 + 130 * i / 14) for i in range(15))]
    tour([(max(0, a), b) for a, b in p] + [(r * 0.3, h * 0.45), (0.0, h * 0.66)], matiere(EAU, 0.15, vernis=0.7), ou, (0, penche, 0))


def eclair(h, ou, tourne=0):
    p = [(0.1, 0.5), (-0.3, -0.06), (-0.04, -0.06), (-0.16, -0.5), (0.3, 0.1), (0.04, 0.1), (0.26, 0.5)]
    forme(adoucir([(a * h, b * h) for a, b in p], 0.12), h * 0.14, matiere(SOLEIL, 0.28, vernis=0.5, lueur=0.35), ou, (90, tourne, 0), bord=h * 0.035)


def ciel(nom, t, ou=(0, 0, 0)):
    """Un bulletin entier, large d'environ `t`."""
    x, y, z = ou
    p = lambda dx, dy, dz: (x + dx * t, y + dy * t, z + dz * t)
    if nom == "soleil":
        soleil(0.27 * t, p(0, 0, 0))
    elif nom == "eclaircies":
        soleil(0.2 * t, p(-0.17, 0.12, 0.17))
        nuage(0.74 * t, p(0.08, -0.12, -0.12))
    elif nom == "nuages":
        nuage(0.62 * t, p(0.17, 0.16, 0.16), GRIS)
        nuage(0.78 * t, p(-0.07, -0.1, -0.09))
    elif nom == "averses":
        nuage(0.86 * t, p(0, 0, 0.12), GRIS)
        for i, dz in enumerate((-0.2, -0.29, -0.2)):
            goutte(0.24 * t, p(-0.25 + i * 0.25, -0.05, dz))
    elif nom == "orage":
        nuage(0.88 * t, p(0, 0, 0.13), NUIT)
        eclair(0.56 * t, p(0.03, -0.2, -0.2))
