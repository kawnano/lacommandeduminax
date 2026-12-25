"""L'image d'accueil de la galerie : un soir de vernissage, les figurines devant les tableaux.
   /tmp/b3d/bin/python affiche.py [large|haut] [fini]   (atelier : docs/design/affiches-jeux/atelier/)"""
import os, sys
ICI_ = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, os.path.join(ICI_, "../../../design/affiches-jeux/atelier"))
from studio import *

haut = "haut" in sys.argv
scene("#2a2060", 0.35)
if haut:
    camera((0.6, -13.5, 2.3), (0.6, 0, 1.75), 62, flou=((0, -0.6, 1.4), 4))
else:
    camera((-1.3, -14.5, 2.1), (-1.3, 0, 2.35), 60, flou=((0, -0.6, 1.4), 4))

# La salle : un mur prune, une plinthe, un parquet ciré.
boite((40, 0.4, 14), matiere("#4b2f8f", 0.75, grain=0.12), (0, 3.2, 7), bord=0)
boite((40, 0.18, 0.55), matiere("#fff1d0", 0.4), (0, 2.95, 0.27), bord=0.05)
import random
random.seed(3)
for r in range(34):
    for c in range(9):
        boite((3.9, 0.56, 0.12), matiere(random.choice(["#b8703a", "#a9632f", "#c27c43", "#b06a35"]), 0.22, vernis=0.35), (-18 + c * 4 + (r % 3) * 1.33, 2.7 - r * 0.58, -0.06), bord=0.012)

A = os.path.join(RACINE, "public/jeux/affiches")
def tableau(x, z, large, haut_, img, cadre="#e8b84a", penche=0):
    y = 2.93
    boite((large + 0.44, 0.2, haut_ + 0.44), matiere(cadre, 0.22, metal=0.85), (x, y, z), (0, penche, 0), bord=0.09)
    boite((large + 0.16, 0.12, haut_ + 0.16), matiere("#5a3410", 0.5), (x, y - 0.09, z), (0, penche, 0), bord=0.02)
    panneau(large, haut_, image(img, 0.45, 0.25), (x, y - 0.16, z), (90, penche, 0))
    tube([(x - 0.0, y - 0.05, z + haut_ / 2 + 0.2), (x, y - 0.35, z + haut_ / 2 + 0.55)], 0.03, matiere("#e8b84a", 0.2, metal=0.9))
    cylindre(0.09, large * 0.5, matiere("#e8b84a", 0.2, metal=0.9), (x, y - 0.38, z + haut_ / 2 + 0.55), (0, 90, 0))
    zone((x, y - 0.55, z + haut_ / 2 + 0.5), (x, y, z - 0.3), 26 * large, "#ffe2ae", 0.5)

IMGS = os.environ.get("TABLEAUX", "").split(",") if os.environ.get("TABLEAUX") else [f"{A}/{n}-2x.webp" for n in ("neuf", "bal", "course", "poids")]
def paysage(i, x, z, l, p=0):  # une image 3:2 (les aperçus) ou 3:4 (les affiches du site)
    f = IMGS[i % len(IMGS)]
    h_ = l / 1.5 if "TABLEAUX" in os.environ else l * 4 / 3
    tableau(x, z, l, h_, f, penche=p)
if "TABLEAUX" in os.environ:
    paysage(0, -6.6, 3.55, 2.9); paysage(1, -2.7, 4.35, 2.9); paysage(2, 1.2, 4.35, 2.9, 2.5); paysage(3, 5.0, 3.9, 2.9)
else:
    paysage(0, -1.9, 3.3, 1.9); paysage(1, 1.0, 3.6, 2.0); paysage(2, 3.9, 3.3, 1.9, 3)

# Un ruban de velours sur ses poteaux dorés.
laiton = matiere("#f0bf4c", 0.15, metal=0.95)
P = [(-1.9, -1.9), (0.5, -2.35), (2.9, -1.9)] if not haut else [(-1.4, -2.1), (0.6, -2.4), (2.6, -2.1)]
for x, y in P:
    tour([(0, 0), (0.3, 0), (0.32, 0.05), (0.1, 0.11), (0.05, 0.16), (0.05, 0.92), (0.09, 0.96), (0.09, 1.0), (0.0, 1.0)], laiton, (x, y, 0))
    sphere(0.1, laiton, (x, y, 1.07))
for (a, b), (c, d) in zip(P, P[1:]):
    n = 16
    tube([(a + (c - a) * i / n, b + (d - b) * i / n, 0.86 - 0.36 * (1 - (2 * i / n - 1) ** 2)) for i in range(n + 1)], 0.075, matiere("#c3212b", 0.8))

# Les visiteurs.
figurine("gobelin", "victoire", (0.35, 0.0, 0), (0, 0, 6), 1.0, regard=(-0.2, 0.1))
figurine("ours", "rire", (2.35, 0.35, 0), (0, 0, -16), 1.0, regard=(-0.5, 0.1))
figurine("chat", "neutre", (-1.55, 0.35, 0), (0, 0, 20), 1.0, regard=(0.4, 0.3))
if not haut:
    figurine("randonneur", "neutre", (4.35, 0.7, 0), (0, 0, -24), 1.0, regard=(-0.6, 0.2))
    figurine("nain", "rire", (-3.3, 0.1, 0), (0, 0, 24), 1.0, regard=(0.5, 0.1))

zone((-5, -8, 7), (0, 0, 1.4), 1250, "#fff0d6", 3)
zone((-9, -6, 6), (-6, 3, 3), 500, "#b89cff", 4)
zone((6, -5, 4), (1, 0, 1.2), 420, "#c9a8ff", 3)
zone((0, 2.2, 7.5), (0, -0.5, 1.4), 700, "#ffd9a0", 3)

s = bpy.context.scene
c = s.camera.data
if haut:
    c.sensor_fit = "VERTICAL"; taille = (900, 1000)
else:
    c.sensor_fit = "VERTICAL"; c.sensor_height = 27; taille = (1800, 800)
import builtins
_r = bpy.ops.render.render
class _:  # la taille voulue remplace le 3:4 des affiches
    pass
def cadrer(scene_, *a):
    k = 1 if FINI else 0.45
    s.render.resolution_x, s.render.resolution_y = int(taille[0] * k), int(taille[1] * k)
s.render.resolution_percentage = 100
r, y = s.render, s.cycles
cadrer(s)
y.samples = 72 if FINI else 20
y.use_denoising, y.denoiser = True, "OPENIMAGEDENOISE"
y.max_bounces, y.diffuse_bounces, y.glossy_bounces = 6, 3, 3
r.filepath = f"/tmp/affiches/vernissage-{'haut' if haut else 'large'}.png"
r.image_settings.file_format = "PNG"
t = time.time()
bpy.ops.render.render(write_still=True)
print(r.filepath, round(time.time() - t), "s")
if FINI:
    from PIL import Image
    Image.open(r.filepath).convert("RGB").save(os.path.join(ICI_, "une-haut.webp" if haut else "une.webp"), quality=84, method=6)
