"""Les six objets du tableau de bord, en 3D, chacun sur sa plaque de couleur.

    flock /tmp/blender.lock /tmp/b3d/bin/python objets.py klaxon      # → images/klaxon.webp
"""
import math, os, sys

DOSSIER = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, os.path.abspath(os.path.join(DOSSIER, "../../../../design/affiches-jeux/atelier")))
from studio import *

brillant = lambda c, l=0.0: matiere(c, 0.2, vernis=0.7, lueur=l)
LAITON = lambda: matiere("#f2b134", 0.22, metal=0.7)
ACIER = lambda: matiere("#c9d3e2", 0.25, metal=0.8)


def klaxon():
    sphere(0.5, brillant("#e3283a"), (-0.72, 0, 0.42), taille=(1.1, 0.95, 0.95))
    tube([(-0.25, 0, 0.6), (0.15, 0, 0.72), (0.35, 0, 1.15), (0.0, 0, 1.42), (-0.25, 0, 1.1), (0.1, 0, 0.8), (0.55, 0, 0.95)], 0.085, LAITON(), lisse=True)
    tour([(0.09, 0), (0.12, 0.25), (0.24, 0.5), (0.52, 0.72), (0.56, 0.74), (0.5, 0.7), (0.2, 0.45), (0.0, 0.3)], LAITON(), (0.5, 0, 0.92), (0, 68, 0))


def cacahuetes():
    boite((1.05, 0.55, 0.95), matiere("#fff4e0", 0.7), (0, 0.05, 0.5), (0, -5, 0), bord=0.08)
    for i in range(4):
        boite((0.13, 0.57, 0.96), matiere("#e3283a", 0.6), (-0.4 + i * 0.27, 0.05, 0.5), (0, -5, 0), bord=0.03)
    c = matiere("#c07a2c", 0.65, grain=0.2)
    for x, y, z, a in ((-0.36, -0.05, 1.12, 35), (0.02, -0.15, 1.12, -30), (0.38, 0.0, 1.08, 50), (0.0, 0.1, 1.42, 75), (0.72, -0.5, 0.17, 80), (-0.72, -0.5, 0.17, 112)):
        d = math.radians(a)
        for s in (-1, 1):
            sphere(0.17, c, (x + s * math.sin(d) * 0.17, y, z + s * math.cos(d) * 0.17), taille=(1, 0.95, 1))
        sphere(0.13, c, (x, y, z))


def oreiller():
    for i, k in enumerate((0, 1)):
        c = matiere(("#7fc4ff", "#fff6ea")[i], 0.85)
        o = boite((1.65 - i * 0.12, 0.62, 1.05), c, (0.04 * i, 0.15 - i * 0.35, 0.55 + i * 0.12), (18, 6 - i * 16, 0), bord=0.3)
    for x in (-0.45, -0.1, 0.25, 0.6):
        tube([(x - 0.17, -0.56, 0.26), (x, -0.62, 0.68), (x + 0.12, -0.42, 1.12)], 0.035, matiere("#ff8fa8", 0.8), lisse=True)


def levier():
    boite((1.25, 0.75, 0.34), brillant("#1d2550"), (0, 0, 0.18), bord=0.1)
    boite((0.75, 0.16, 0.1), matiere("#05070f", 0.5), (0, -0.05, 0.34), bord=0.04)
    tube([(-0.1, -0.05, 0.3), (0.35, -0.12, 1.12)], 0.1, matiere("#fff4e0", 0.3))
    sphere(0.33, brillant("#ffd21f"), (0.41, -0.13, 1.25))
    for x in (-0.46, 0.46):
        sphere(0.06, LAITON(), (x, -0.28, 0.3))


def ventilo():
    cylindre(0.42, 0.12, brillant("#1d2550"), (0, 0, 0.07), bord=0.05)
    tube([(0, 0.05, 0.1), (0, 0.05, 0.7)], 0.07, brillant("#1d2550"))
    for i in range(4):
        a = math.radians(i * 90 + 25)
        sphere(0.26, brillant("#2f6bff"), (math.cos(a) * 0.27, -0.06, 0.92 + math.sin(a) * 0.27), (0, -math.degrees(a), 18), taille=(1.15, 0.16, 0.75))
    sphere(0.13, brillant("#e3283a"), (0, -0.14, 0.92))
    for r in (0.6, 0.42):
        tore(r, 0.04, matiere("#ffffff", 0.3), (0, -0.2 if r < 0.5 else -0.12, 0.92), (90, 0, 0))
    for i in range(10):
        a = i / 10 * 6.283
        tube([(math.cos(a) * 0.1, -0.24, 0.92 + math.sin(a) * 0.1), (math.cos(a) * 0.6, -0.12, 0.92 + math.sin(a) * 0.6)], 0.02, matiere("#ffffff", 0.3))


def cle():
    """Une clé plate : un manche et deux mâchoires ouvertes."""
    c = matiere("#f4f6ff", 0.25, metal=0.15, vernis=0.6)
    d = math.radians(42)
    ux, uz = math.sin(d), math.cos(d)
    tube([(-0.42 * ux, 0, 0.75 - 0.42 * uz), (0.42 * ux, 0, 0.75 + 0.42 * uz)], 0.13, c)
    for s, r in ((1, 0.27), (-1, 0.22)):
        cx, cz = s * 0.72 * ux, 0.75 + s * 0.72 * uz
        ouvert = math.atan2(s * uz, s * ux) - 0.25
        tube([(cx + math.cos(ouvert + a) * r, 0, cz + math.sin(ouvert + a) * r) for a in (0.75 + k * (6.283 - 1.5) / 12 for k in range(13))], 0.13, c, lisse=True)


FONDS = {"klaxon": (klaxon, "#1f9bd1"), "cacahuetes": (cacahuetes, "#2fae72"), "oreiller": (oreiller, "#4a4fc9"), "levier": (levier, "#f0467e"), "ventilo": (ventilo, "#ffb31f"), "cle": (cle, "#6a4bd6")}
if len(sys.argv) < 2:
    print(" ".join(FONDS))
    sys.exit()
nom = sys.argv[1]
faire, fond = FONDS[nom]
scene(fond, 0.9)
camera((0, -6.4, 2.1), (0, 0, 0.72), 60 if nom == "klaxon" else 78)
panneau(40, 30, matiere(fond, 0.9, lueur=0.5), (0, 6, 5))
boite((20, 14, 0.2), matiere(fond, 0.55, vernis=0.2), (0, 0, -0.11), bord=0)
faire()
zone((-3.2, -4.5, 5), (0, 0, 0.8), 620, "#fff2de", 2.4)
zone((3.6, -3.2, 2.2), (0.3, 0, 0.8), 220, "#cfd8ff", 2.0)
zone((0.8, 3.6, 4.6), (0, 0, 1), 480, "#ffffff", 2.2)
rendre(f"objet-{nom}", large=320, grains=48)
from PIL import Image

os.makedirs(os.path.join(DOSSIER, "images"), exist_ok=True)
i = Image.open(f"/tmp/affiches/objet-{nom}.png").convert("RGB")
l, h = i.size
i.crop((20, (h - l) // 2 + 20, l - 20, (h + l) // 2 - 20)).resize((240, 240), Image.LANCZOS).save(os.path.join(DOSSIER, f"images/{nom}.webp"), quality=86, method=6)
