"""La petite télé qui lance la bande-annonce, en 3D, dans la famille des objets de Recos.

    python3 ecran.py          # brouillon, dans /tmp/icones
    python3 ecran.py fini     # à la taille du site, écrit dans public/recos

Son écran est un vrai trou : le site glisse derrière un morceau de l'affiche (`.tele` dans recos.css, qui dépend de la place du trou, affichée à la fin).
"""
import os, sys

ICI = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, os.path.join(ICI, "../jeux-ranges/icones"))
import bpy
import icones
from icones import OBJETS, arrondir, boite, calculer, cylindre, forme, matiere, sphere, tube
from PIL import Image


def rect(x, y, l, h, r):
    return arrondir([(x - l / 2, y - h / 2), (x + l / 2, y - h / 2), (x + l / 2, y + h / 2), (x - l / 2, y + h / 2)], r)


def ecran():
    bpy.context.scene.render.resolution_percentage = 150
    or_, creme, encre, rouge = matiere("#ffb91c", 0.3, vernis=0.6), matiere("#fff6e2", 0.35, vernis=0.4), matiere("#2b3350", 0.3, vernis=0.6), matiere("#ef4136", 0.3, vernis=0.6)
    trou = rect(-0.2, -0.2, 1.42, 1.12, 0.2)
    forme(rect(0, -0.2, 2.2, 1.62, 0.34), 0.6, or_, (0, 0, 0), (90, 0, 0), bord=0.12, trous=(trou,))
    tube([(x, y, 0) for x, y in trou], 0.06, creme, (0, -0.32, 0), (90, 0, 0), ferme=True)
    forme(arrondir([(-0.19, -0.27), (0.29, 0), (-0.19, 0.27)], 0.1), 0.18, matiere("#ffc62e", 0.26, lueur=0.15, vernis=0.7), (-0.2, -0.3, -0.2), (90, 0, 0), bord=0.06)
    for z, m in ((0.12, encre), (-0.2, rouge)):
        cylindre(0.12, 0.14, m, (0.83, -0.36, z), (90, 0, 0), bord=0.04)
    for z in (-0.5, -0.62, -0.74):
        boite((0.26, 0.06, 0.055), encre, (0.83, -0.34, z), bord=0.02)
    for s in (-1, 1):
        cylindre(0.045, 0.8, encre, (s * 0.34, 0.05, 0.92), (0, s * 38, 0))
        sphere(0.1, rouge, (s * 0.6, 0.05, 1.24))
        boite((0.26, 0.3, 0.24), encre, (s * 0.68, 0.05, -1.08), bord=0.07)


OBJETS["ecran"] = (ecran, -9, -4)
calculer("ecran")
i = Image.open(f"{icones.SORTIE}/ecran.png")
i = i.crop(i.getbbox())
if icones.FINI:
    i.save(os.path.join(ICI, "../../../public/recos/ecran.webp"), quality=86, method=6)
a, (L, H) = i.getchannel("A"), i.size
ligne = [x for x in range(int(L * 0.12), int(L * 0.72)) if a.getpixel((x, int(H * 0.7))) < 20]
colonne = [y for y in range(int(H * 0.35), int(H * 0.85)) if a.getpixel((int(L * 0.27), y)) < 20]
print("taille", i.size, "trou", *(round(100 * v, 1) for v in (ligne[0] / L, colonne[0] / H, (ligne[-1] + 1) / L, (colonne[-1] + 1) / H)))
