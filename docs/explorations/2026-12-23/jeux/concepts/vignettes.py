"""Une petite image 3D par idée de jeu : une figurine, un ou deux objets, une couleur. Rien de définitif : juste de quoi imaginer.

    flock /tmp/blender.lock /tmp/b3d/bin/python vignettes.py avion      # → images/avion.webp
    for i in $(/tmp/b3d/bin/python vignettes.py); do …; done            # sans nom : la liste
"""
import math, os, random, sys

DOSSIER = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, os.path.abspath(os.path.join(DOSSIER, "../../../../design/affiches-jeux/atelier")))
from studio import *

random.seed(3)
brillant = lambda c, l=0.0: matiere(c, 0.22, vernis=0.6, lueur=l)
TETE = lambda y: (lambda P: P[:, 2] > y)


def avion():
    figurine("randonneur", "crie", (0, 0.3, -0.15), (0, 0, 8), 1.1)
    boite((3.2, 0.9, 0.95), matiere("#3a4f7a", 0.5), (0, -0.7, 0.2), bord=0.16)
    boite((1.0, 0.1, 0.62), matiere("#0b2a2a", 0.3), (0, -1.16, 0.32), bord=0.05)
    for r in (0.09, 0.17, 0.25):
        tore(r, 0.009, matiere("#3dffa0", lueur=5), (0, -1.225, 0.32), (90, 0, 0))
    sphere(0.035, matiere("#ff4a3d", lueur=8), (0.13, -1.24, 0.42))
    for i, c in enumerate(("#ffc531", "#ff5b4a", "#4fe3d2")):
        for s in (-1, 1):
            sphere(0.075, brillant(c, 0.6), (s * (0.68 + i * 0.24), -1.14, 0.42))
    for s in (-1, 1):
        tube([(s * 0.6, -0.9, 0.7), (s * 0.55, -0.75, 1.05)], 0.05, "#1b2438")
        sphere(0.1, brillant("#ff5b4a"), (s * 0.55, -0.75, 1.08))
    tube([(-1.8, 3, 2.9), (-1.35, 3, 2.3), (-1.6, 3, 2.2), (-1.1, 3, 1.5)], 0.05, matiere("#fff2a0", lueur=9))


def cordee():
    roche = matiere("#8c93c9", 0.8)
    for x, y, z, r in ((-1.5, 0.6, -0.5, 1.2), (1.7, 0.9, 0.35, 1.2), (0.1, 1.9, -0.8, 1.5)):
        sphere(r, roche, (x, y, z), taille=(1, 1, 0.8))
        sphere(r * 0.75, matiere("#f6f9ff", 0.7), (x, y, z + r * 0.42), taille=(1, 1, 0.55))
    figurine("ours", "effort", (1.15, 0.0, 1.1), (0, 8, -20), 0.72)
    figurine("nain", "peur", (-0.85, -0.3, -0.05), (0, -14, 20), 0.82, regard=(0.5, 0.6))
    tube([(1.05, -0.35, 1.5), (0.6, -0.55, 1.2), (0.0, -0.6, 0.62), (-0.75, -0.65, 0.55)], 0.045, "#ff5b4a", lisse=True)


def gobelets():
    boite((3.4, 1.5, 0.25), matiere("#3b1d5e", 0.4, vernis=0.4), (0, -0.7, 0.35), bord=0.08)
    figurine("durag", "malicieux", (0, 0.45, -0.05), (0, 0, 4), 1.05)
    for i, x in enumerate((-0.72, 0, 0.72)):
        z = 0.48 + (0.32 if i == 2 else 0)
        tour([(0.25, 0), (0.27, 0.03), (0.2, 0.5), (0.0, 0.5)], brillant("#ff4f9a"), (x, -0.95, z), (0, 18 if i == 2 else 0, 0))
        tore(0.25, 0.03, brillant("#ffd54a"), (x, -0.95, z + 0.04), (0, 18 if i == 2 else 0, 0))
    sphere(0.12, brillant("#fff3d8", 0.4), (0.72, -1.1, 0.6))


def banquise():
    glace = matiere("#c9f1ff", 0.15, vernis=0.6)
    cylindre(1.75, 0.4, glace, (0, 0.2, -0.2), bord=0.12, cotes=9)
    cylindre(0.7, 0.35, glace, (1.75, -1.0, -0.35), (0, 8, 20), bord=0.1, cotes=7)
    figurine("ours", "defi", (-0.55, 0.25, 0), (0, -10, 38), 0.98, jambes=(20, -20))
    figurine("coureur", "choque", (0.85, -0.05, 0.12), (0, 24, -30), 0.8)
    for a in range(5):
        tube([(-0.05 + a * 0.02, -0.4 - a * 0.13, 0.012), (0.25 - (a % 2) * 0.3, -0.55 - a * 0.18, 0.012)], 0.02, "#4aa3d8")


def ronfleurs():
    for i, (id, x, c) in enumerate((("gorille", -0.98, "#ff8b2e"), ("chat", 0.0, "#7a6bea"), ("ours", 0.98, "#2fb8a6"))):
        figurine(id, "dort" if i != 2 else "ko", (x, 0.2, 0.05), (-18, 0, 0), 0.72)
        boite((0.86, 1.3, 0.55), matiere(c, 0.75), (x, -0.45, 0.22), (12, 0, 0), bord=0.2)
        boite((0.9, 0.2, 0.5), matiere("#fff6ea", 0.8), (x, 0.65, 1.0), bord=0.1)
        z = 1.75 + 0.18 * (i % 2)
        sphere(0.1, brillant("#ffe08a", 0.5), (x + 0.1, -0.3, z), taille=(1.25, 0.8, 0.9))
        tube([(x + 0.21, -0.3, z), (x + 0.21, -0.3, z + 0.42), (x + 0.4, -0.3, z + 0.32)], 0.032, brillant("#ffe08a", 0.5))


def patate():
    figurine("gobelin", "peur", (-0.7, 0.2, 0), (0, 0, 26), 0.95, regard=(0.7, 0.4))
    figurine("coureur", "fourire", (0.85, 0.35, 0), (0, 0, -24), 0.88)
    sphere(0.36, matiere("#d9702f", 0.6, lueur=0.5), (0.02, -0.75, 1.62), (0, 25, 0), taille=(1.3, 1, 0.95))
    for x, z in ((-0.15, 1.75), (0.2, 1.6), (0.02, 1.45)):
        sphere(0.045, "#7a3212", (x, -1.08, z))
    for i in range(3):
        tube([(-0.15 + i * 0.18, -0.7, 2.05), (-0.22 + i * 0.18, -0.7, 2.2), (-0.1 + i * 0.18, -0.7, 2.36), (-0.18 + i * 0.18, -0.7, 2.5)], 0.028, matiere("#fff2dc", lueur=1), lisse=True)


def photo():
    boite((3.1, 0.12, 2.35), matiere("#fffaf0", 0.6), (0, 0.9, 1.15), bord=0.04)
    boite((2.8, 0.1, 1.85), matiere("#7cc4ee", 0.7), (0, 0.85, 1.28), bord=0.02)
    for i, id in enumerate(("nain", "gorille", "chat")):
        figurine(id, "sourire", (-0.88 + i * 0.88, 0.25, 0.25), (0, 0, 0), 0.72)
    figurine("gobelin", "suspicieux", (0.05, -1.0, -0.75), (0, 0, 0), 0.74, regard=(0.8, 0.2))
    tore(0.36, 0.05, brillant("#ffc531"), (0.88, -0.55, 1.0), (90, 0, 0))
    tube([(1.12, -0.55, 0.74), (1.42, -0.55, 0.36)], 0.06, brillant("#7a3b1a"))


def funambule():
    tube([(-3, 0, 0.42), (0, 0, 0.3), (3, 0, 0.42)], 0.04, "#fff3d8")
    figurine("chat", "concentre", (0, 0, 0.3), (0, 9, 6), 1.0, jambes=(14, -14))
    tube([(-1.45, -0.32, 0.72), (0, -0.42, 0.98), (1.45, -0.32, 1.24)], 0.035, brillant("#ffc531"))
    for x, z in ((-1.45, 0.72), (1.45, 1.24)):
        sphere(0.1, brillant("#ff4f6a"), (x, -0.32, z))
    for i in range(7):
        forme([(-3 + i * 0.9, 0), (-2.55 + i * 0.9, 0), (-2.78 + i * 0.9, -0.5)], 0.03, matiere(("#ff5b4a", "#ffd54a", "#4fb0ff")[i % 3], 0.6), (0, 1.8, 2.7))


def pizza():
    for i, (id, x) in enumerate((("durag", -0.98), ("gorille", 0.0), ("parrain", 0.98))):
        figurine(id, ("defi", "crie", "suspicieux")[i], (x, 0.7, 0.02), (0, 0, (24, 0, -24)[i]), 0.86, regard=((0.5, 0, -0.5)[i], -0.6))
    cylindre(1.2, 0.12, matiere("#fff6ea", 0.3, vernis=0.5), (0, -0.7, 0.4), bord=0.05)
    forme([(0, -0.62), (0.42, 0.42), (-0.42, 0.42)], 0.1, matiere("#ffc64a", 0.45, vernis=0.3), (0, -0.7, 0.5), (0, 0, 0), bord=0.03)
    tube([(-0.44, -0.27, 0.53), (0, -0.2, 0.53), (0.44, -0.27, 0.53)], 0.1, matiere("#c9803a", 0.6))
    for x, y in ((-0.12, -0.5), (0.15, -0.62), (0, -0.92)):
        cylindre(0.09, 0.04, brillant("#d8322f"), (x, y, 0.57), bord=0.015)


def proces():
    boite((2.6, 0.5, 0.95), matiere("#8a4a26", 0.4, vernis=0.4), (0, -0.55, 0.35), bord=0.08)
    boite((2.8, 0.7, 0.12), matiere("#a85f33", 0.35, vernis=0.5), (0, -0.55, 0.86), bord=0.05)
    figurine("parrain", "rage", (0, 0.35, 0.12), (0, 0, 0), 1.05)
    boite((0.5, 0.26, 0.26), brillant("#c9803a"), (0.92, -0.85, 1.42), (0, 28, 0), bord=0.06)
    tube([(0.92, -0.85, 1.42), (1.28, -0.85, 0.98)], 0.045, brillant("#7a3b1a"))
    cylindre(0.2, 0.08, brillant("#7a3b1a"), (0.72, -0.85, 0.96), bord=0.03)


def sousmarin():
    fer = matiere("#ffb52e", 0.35, vernis=0.4)
    figurine("gorille", "crie", (0, 0.9, -0.35), (0, 0, 0), 1.22, regard=(0, -0.3))
    tore(1.2, 0.2, fer, (0, -0.35, 1.12), (90, 0, 0))
    for i in range(12):
        a = i / 12 * 6.283
        sphere(0.07, matiere("#fff0c0", 0.3), (math.cos(a) * 1.2, -0.56, 1.12 + math.sin(a) * 1.2))
    boite((2.2, 0.3, 0.75), matiere("#4fc3f0", 0.1, vernis=0.8, alpha=0.7), (0, 0.0, 0.3), bord=0.1)
    for x, z, r in ((-0.6, 0.9, 0.08), (0.5, 1.0, 0.06), (0.75, 0.8, 0.1), (-1.5, 1.8, 0.11), (1.6, 2.2, 0.08)):
        sphere(r, matiere("#d9f6ff", 0.1, vernis=0.8), (x, -0.75, z))


def vestiaire():
    tube([(-1.5, 0.9, 0), (-1.5, 0.9, 2.1), (1.5, 0.9, 2.1), (1.5, 0.9, 0)], 0.05, brillant("#ffd54a"))
    for i, c in enumerate(("#ff5b4a", "#4fb0ff", "#ffc531", "#7a6bea", "#2fb8a6", "#ff8fb1")):
        x = -1.2 + i * 0.48
        tore(0.09, 0.02, "#fff3d8", (x, 0.9, 2.1), (90, 0, 90))
        forme([(-0.24, 0), (0.24, 0), (0.3, -0.85), (-0.3, -0.85)], 0.16, matiere(c, 0.75), (x, 0.9, 1.95), (90, 0, 68), bord=0.05)
    figurine("coureur", "surpris", (0, -0.35, 0), (0, 0, 0), 0.98)


def ombres():
    boite((3.3, 0.08, 2.5), matiere("#ffe9b8", 0.8, lueur=0.55), (0, 1.1, 1.25), bord=0.02)
    noir = matiere("#4a2348", 0.9)
    sphere(0.55, noir, (0.2, 1.02, 1.35), taille=(1.2, 0.05, 0.9))
    for x, h in ((-0.18, 0.75), (0.1, 0.85)):
        sphere(0.2, noir, (x, 1.02, 1.9 + h * 0.2), (0, -10, 0), taille=(0.55, 0.05, 1.7))
    sphere(0.05, matiere("#ffe9b8", 0.8, lueur=0.55), (-0.12, 0.98, 1.45), taille=(1, 0.3, 1))
    figurine("randonneur", "fier", (-0.85, -0.3, -0.1), (0, 0, 32), 0.92)
    ampoule((0.9, -1.0, 0.5), 60, "#ffd9a0", 0.12)
    sphere(0.16, matiere("#ffe3a0", lueur=9), (0.95, -0.7, 0.42))
    cylindre(0.2, 0.3, brillant("#ff5b4a"), (0.95, -0.7, 0.14), bord=0.05)


def descente():
    boite((8, 9, 0.2), matiere("#6fcf6a", 0.85), (0, 1.5, -0.1), (0, 13, 0), bord=0.02)
    boite((1.5, 0.95, 0.5), brillant("#ff4a3d"), (0, -0.1, 0.42), (0, 13, 28), bord=0.15)
    figurine("randonneur", "waouh", (0.02, -0.05, 0.36), (0, 13, 34), 0.86, tete=(-6, 0, 0))
    for x, y, z in ((-0.42, -0.72, 0.32), (0.72, -0.32, 0.06), (-0.72, 0.2, 0.42), (0.35, 0.75, 0.2)):
        cylindre(0.27, 0.15, matiere("#23263d", 0.5), (x, y, z), (90, 0, 28), bord=0.04)
        cylindre(0.11, 0.18, brillant("#ffd54a"), (x, y, z), (90, 0, 28), bord=0.02)


def dessin():
    boite((2.3, 0.12, 1.7), matiere("#fffaf0", 0.7), (0, 0.55, 1.3), bord=0.03)
    trait = brillant("#7a6bea")
    tube([(-0.7, 0.46, 1.0), (-0.3, 0.46, 1.75), (0.1, 0.46, 1.1), (0.4, 0.46, 1.85), (0.8, 0.46, 1.2)], 0.045, trait, lisse=True)
    figurine("nain", "pensif", (-0.75, -0.55, -0.1), (0, 0, 20), 0.86)
    figurine("durag", "fourire", (0.9, -0.45, -0.1), (0, 0, -22), 0.78)
    tube([(-0.05, -0.8, 0.75), (0.25, -0.1, 1.15)], 0.055, brillant("#ffc531"))


def fourmis():
    noir = brillant("#5a2338")
    boite((8, 5, 0.2), matiere("#ff8f7a", 0.8), (0, 0.5, -0.1), bord=0)
    for i in range(6):
        for j in range(5):
            if (i + j) % 2:
                boite((0.9, 0.9, 0.02), matiere("#fff3e6", 0.85), (-2.25 + i * 0.9, -1.6 + j * 0.9, 0.012), bord=0)
    for k, (x, y, e, m) in enumerate(((-0.85, -0.5, 1.2, noir), (0.95, -0.1, 1.2, brillant("#1f6f8f")))):
        s = 1 if k == 0 else -1
        for q, (dx, r) in enumerate(((-0.42, 0.27), (0, 0.18), (0.36, 0.25))):
            sphere(r * e, m, (x + s * dx * e, y, 0.36 * e + q * 0.04))
        for dx in (-0.12, 0.02, 0.16):
            for c in (-1, 1):
                tube([(x + s * dx * e, y, 0.36 * e), (x + s * dx * 1.6 * e, y + c * 0.34 * e, 0.42 * e), (x + s * dx * 2.2 * e, y + c * 0.5 * e, 0.02)], 0.028, m)
        for c in (-1, 1):
            sphere(0.055 * e, matiere("#ffffff", 0.3), (x + s * 0.52 * e, y + c * 0.12 * e - 0.05, 0.52 * e))
            tube([(x + s * 0.45 * e, y + c * 0.08, 0.62 * e), (x + s * 0.62 * e, y + c * 0.16, 0.95 * e)], 0.02, m)
    figurine("gobelin", "emerveille", (0.05, 1.3, -0.35), (0, 0, 0), 1.0, regard=(0, -0.8))


def mensonge():
    figurine("chat", "gene", (0, 0.35, 0), (0, 0, 0), 1.02)
    boite((1.9, 0.7, 0.55), matiere("#39406b", 0.4, vernis=0.3), (0, -0.85, 0.28), bord=0.1)
    boite((1.45, 0.06, 0.34), matiere("#0c1a2c", 0.3), (0, -1.21, 0.3), bord=0.03)
    pts = [(-0.68, 0), (-0.4, 0.0), (-0.3, 0.11), (-0.2, -0.12), (-0.1, 0.02), (0.1, 0), (0.18, 0.13), (0.3, -0.13), (0.4, 0.04), (0.68, 0)]
    tube([(x, -1.26, 0.3 + z) for x, z in pts], 0.016, matiere("#ff5b7a", lueur=9))
    sphere(0.12, matiere("#ff3a3a", lueur=6), (0.72, -0.8, 0.66))


IDEES = {
    "avion": (avion, "#2a3f8f"), "cordee": (cordee, "#8fb6f2"), "gobelets": (gobelets, "#5a1f8f"), "banquise": (banquise, "#3a8fd9"),
    "ronfleurs": (ronfleurs, "#2d2a6e"), "patate": (patate, "#e8622f"), "photo": (photo, "#e8b23a"), "funambule": (funambule, "#a3274a"),
    "pizza": (pizza, "#2f8f5a"), "proces": (proces, "#6e3a8a"), "sousmarin": (sousmarin, "#0f6f8f"), "vestiaire": (vestiaire, "#f07fa0"),
    "ombres": (ombres, "#5a2a4a"), "descente": (descente, "#5ab8ea"), "dessin": (dessin, "#3fae8f"), "fourmis": (fourmis, "#e8a23a"), "mensonge": (mensonge, "#4a4f8a"),
}
if len(sys.argv) < 2:
    print(" ".join(IDEES))
    sys.exit()
nom = sys.argv[1]
faire, fond = IDEES[nom]
scene(fond, 0.8)
camera((0, -7.6, 2.0), (0, 0, 1.12), 56)
panneau(40, 30, matiere(fond, 0.9, lueur=0.55), (0, 6, 5))
if nom not in ("cordee", "banquise", "funambule", "descente", "fourmis", "sousmarin"):
    boite((20, 14, 0.2), matiere(fond, 0.6, vernis=0.2), (0, 0, -0.11), bord=0)
faire()
zone((-3.4, -5, 5), (0, 0, 1.1), 760, "#fff2de", 2.6)
zone((3.8, -3.6, 2.2), (0.4, 0, 1.1), 260, "#cfd8ff", 2.2)
zone((0.8, 4.0, 5.0), (0, 0, 1.3), 620, "#ffffff", 2.4)
rendre(f"idee-{nom}", large=420, grains=40)
from PIL import Image

os.makedirs(os.path.join(DOSSIER, "images"), exist_ok=True)
i = Image.open(f"/tmp/affiches/idee-{nom}.png").convert("RGB")
i.save(os.path.join(DOSSIER, f"images/{nom}.webp"), quality=84, method=6)
