"""Le clap de la bande-annonce, en 3D, dans la famille des objets de Recos.

    python3 clap.py          # brouillon, dans /tmp/icones
    python3 clap.py fini     # à la taille du site, écrit dans public/recos
"""
import math, os, sys

ICI = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, os.path.join(ICI, "../jeux-ranges/icones"))
import bpy
import icones
from mathutils import Matrix
from icones import OBJETS, arrondir, boite, calculer, cylindre, forme, matiere
from PIL import Image


def clap():
    encre, blanc, or_ = matiere("#2b3350", 0.3, vernis=0.6), "#fff6e2", matiere("#ffb91c", 0.28, vernis=0.6)
    boite((2.1, 0.42, 1.22), encre, (0, 0, -0.42), bord=0.16)
    forme(arrondir([(-0.27, -0.33), (0.36, 0), (-0.27, 0.33)], 0.12), 0.16, or_, (0, -0.24, -0.45), (90, 0, 0), bord=0.05)
    def barre(x0, z0, a, sens):
        r = math.radians(a)
        boite((2.1, 0.42, 0.36), encre, (x0 + 1.05 * math.cos(r), 0, z0 + 1.05 * math.sin(r)), (0, -a, 0), bord=0.1)
        for k in (0.42, 0.98, 1.54):
            x, z = x0 + k * math.cos(r), z0 + k * math.sin(r)
            d = 0.13 * sens
            pts = [(-0.13 - d, -0.17), (0.13 - d, -0.17), (0.13 + d, 0.17), (-0.13 + d, 0.17)]
            forme(pts, 0.05, matiere(blanc, 0.4), (x, -0.215, z), (90, -a, 0), bord=0.012)
    barre(-1.05, 0.36, 0, 1)
    barre(-1.05, 0.72, 20, -1)
    cylindre(0.11, 0.5, or_, (-0.88, 0, 0.56), (90, 0, 0), bord=0.03)


def petit():
    """Le clap ouvert dépasse du cadre commun : on le réduit d'un bloc."""
    clap()
    bpy.context.view_layer.update()
    for o in bpy.context.scene.collection.all_objects:
        if o.type in ("MESH", "CURVE"):
            o.matrix_world = Matrix.Translation((0, 0, -0.14)) @ Matrix.Scale(0.8, 4) @ o.matrix_world


OBJETS["clap"] = (petit, -20, -8)
calculer("clap")
if icones.FINI:
    i = Image.open(f"{icones.SORTIE}/clap.png")
    i = i.crop(i.getbbox())
    i.thumbnail((224, 224), Image.LANCZOS)
    i.save(os.path.join(ICI, "../../../public/recos/clap.webp"), quality=86, method=6)
