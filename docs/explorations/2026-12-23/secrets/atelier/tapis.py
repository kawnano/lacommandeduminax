"""Le tapis rouge déroulé (1600 x 220, se répète en large) et son rouleau (220 x 260) : `tapis.py [fini]`."""
from commun import *


def decor():
    scene("#ffe9d2", 0.75)
    zone((-5, -5, 9), (0, 0, 0), 900, "#fff1dc", 5)
    zone((6, -3, 5), (0, 0, 0), 260, "#ffd2b0", 4)
    return matiere("#c41422", 0.85, grain=0.5), matiere("#8d0c18", 0.9, grain=0.4), matiere("#f2b233", 0.3, metal=0.6, lueur=0.05)


def camera_plongeante(large, haut, vise):
    cadre(large, haut, 30, oeil=haut / 2)
    c = bpy.context.scene.camera
    a = math.radians(24)
    c.location, c.rotation_euler = (0, -30 * math.cos(a), vise + 30 * math.sin(a)), (math.pi / 2 - a, 0, 0)


rouge, fonce, or_ = decor()
camera_plongeante(16, 2.2, 0)
boite((40, 3.6, 0.16), rouge, (0, 0, 0), bord=0.06)
for y in (-1.5, 1.5):
    boite((40, 0.16, 0.04), or_, (0, y, 0.09), bord=0.02)
for y in (-1.28, 1.28):
    boite((40, 0.05, 0.03), or_, (0, y, 0.09), bord=0.01)
calculer("tapis", 1600, 220, True, grains=32, maxi=40, sur=1, brouillon=1)

rouge, fonce, or_ = decor()
camera_plongeante(3.4, 4.0, 0.9)
cylindre(1.0, 3.7, rouge, (0, 0, 0.95), (90, 0, 0), bord=0.08, cotes=96)
for y in (-1.5, 1.5):
    tore(1.0, 0.045, or_, (0, y, 0.95), (90, 0, 0))
# La spirale du bout.
tube([((0.95 - 0.8 * i / 160) * math.cos(i * 0.16), -1.87, 0.95 + (0.95 - 0.8 * i / 160) * math.sin(i * 0.16)) for i in range(161)], 0.035, fonce, lisse=True)
calculer("rouleau", 260, 306, True, grains=40, maxi=30, sur=1.5, brouillon=1)
