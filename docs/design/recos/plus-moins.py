"""Le plus et le moins d'un avis, en 3D, dans la famille des objets de la page Jeux.

    /tmp/b3d/bin/python plus-moins.py          # brouillons, dans /tmp/icones
    /tmp/b3d/bin/python plus-moins.py fini     # à la taille du site, écrits dans public/recos
"""
import os, sys

ICI = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, os.path.join(ICI, "../jeux-ranges/icones"))
import icones
from icones import OBJETS, arrondir, calculer, forme, matiere
from PIL import Image


def signe(couleur, debout=False, L=1.12, e=0.38):
    contour = [(-L, -e), (-e, -e), (-e, -L), (e, -L), (e, -e), (L, -e), (L, e), (e, e), (e, L), (-e, L), (-e, e), (-L, e)] if debout else [(-L, -e), (L, -e), (L, e), (-L, e)]
    forme(arrondir(contour, 0.3), 0.6, matiere(couleur, 0.28, vernis=0.6), tourne=(90, 0, 0), bord=0.18)


OBJETS.update({"les-plus": (lambda: signe("#0f9d4c", True), -24, -12), "les-moins": (lambda: signe("#e2382c"), -24, -12)})
for n in ("les-plus", "les-moins"):
    calculer(n)
    if icones.FINI:
        i = Image.open(f"{icones.SORTIE}/{n}.png").crop((20, 20, 268, 268))
        i.resize((112, 112), Image.LANCZOS).save(os.path.join(ICI, f"../../../public/recos/{n}.webp"), quality=86, method=6)
