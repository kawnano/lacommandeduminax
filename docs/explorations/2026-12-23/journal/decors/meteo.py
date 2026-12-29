"""Le studio de la météo : la grande carte en relief, son soleil, ses nuages, ses gouttes ; devant, la caméra et son voyant."""
from ciel import *

random.seed(5)
scene("#3a3560", 0.6)
cadre(flou=1.5)

# Le plateau rond, bleu, son liseré jaune.
SANS_DEVANT.append(boite((40, 30, 0.2), matiere("#2b2350", 0.4, vernis=0.3), (0, 5, -0.28), bord=0))
for r, z, c in ((3.75, -0.12, JAUNE), (3.62, -0.09, "#fff4ea"), (3.35, -0.075, "#f3b3be")):
    SANS_DEVANT.append(cylindre(r, 0.16, matiere(c, 0.35, vernis=0.4), (0, 0.6, z), bord=0.05, cotes=160))

# ---------------------------------------------------------------- la carte : une mer, trois îles en couches
Y, CX, CZ = 2.5, 0.55, 2.3
boite((6.5, 0.3, 3.95), matiere("#fff4ea", 0.3, vernis=0.4), (CX, Y + 0.12, CZ), bord=0.14)
boite((6.1, 0.2, 3.55), matiere("#7fb6ff", 0.3, vernis=0.4), (CX, Y - 0.02, CZ), bord=0.08)
for i in range(-5, 6):  # les lignes de la grille
    boite((0.022, 0.02, 3.5), matiere("#a9cfff", 0.5), (CX + i * 0.6, Y - 0.125, CZ), bord=0)
for j in range(-2, 3):
    boite((6.05, 0.02, 0.022), matiere("#a9cfff", 0.5), (CX, Y - 0.125, CZ + j * 0.6), bord=0)


def ile(x, z, l, h, seme):
    g = random.Random(seme)
    n = 11
    k = [g.uniform(0.74, 1.12) for _ in range(n)]
    for t, c, d in ((1.0, "#ffe7a3", 0), (0.86, "#5fd08a", 0.07), (0.5, "#2fa866", 0.14)):
        p = [(l * t * k[i] * math.cos(2 * math.pi * i / n), h * t * k[i] * math.sin(2 * math.pi * i / n)) for i in range(n)]
        forme(adoucir(p, 0.5, 6), 0.09, matiere(c, 0.5, vernis=0.15), (x, Y - 0.15 - d, z), bord=0.03)


ile(CX - 0.75, CZ + 0.35, 1.25, 0.95, 4)
ile(CX + 1.75, CZ + 0.45, 0.95, 0.85, 8)
ile(CX + 0.85, CZ - 1.05, 0.95, 0.48, 2)
V = Y - 0.62
ciel("soleil", 1.25, (CX - 0.62, V, CZ + 0.72))
ciel("orage", 1.2, (CX + 1.95, V, CZ + 0.75))
ciel("averses", 1.1, (CX + 0.95, V, CZ - 0.95))
ciel("eclaircies", 0.95, (CX - 2.25, V, CZ + 1.1))
# Une flèche de vent qui serpente d'une île à l'autre.
vent = matiere(BLEU, 0.3, vernis=0.5)
pts = [(CX + 0.05 + 0.13 * i, V + 0.12, CZ + 0.25 + 0.13 * math.sin(i * 1.05)) for i in range(8)]
tube(pts, 0.055, vent, lisse=True)
forme(adoucir([(-0.05, 0.2), (0.27, 0), (-0.05, -0.2)], 0.15), 0.1, vent, (pts[-1][0] + 0.02, V + 0.12, pts[-1][2]), (90, -8, 0), bord=0.03)

# Les montants de la carte et la rampe de lampes rondes.
metal = matiere("#cfd3e2", 0.22, metal=0.9)
for c in (-1, 1):
    tube([(CX + c * 3.42, Y + 0.2, -0.1), (CX + c * 3.42, Y + 0.2, 4.5)], 0.07, metal)
for i in range(-5, 6):
    sphere(0.085, matiere("#fff0c2", lueur=6), (CX + i * 0.62, Y - 0.08, CZ + 1.99))
# Le fond du studio : de grandes lames roses.
for i in range(-9, 10):
    boite((0.86, 0.2, 7), matiere("#d9768c" if i % 2 else "#e58a9d", 0.55), (i * 0.88, 4.4, 3), bord=0.09)

# Deux projecteurs sur pied.
for c, x in ((1, 3.05), (-1, -3.05)):
    noir = matiere("#1d1730", 0.3, vernis=0.4)
    tube([(x, 0.9, 0), (x, 0.9, 2.75)], 0.04, metal)
    for a in (20, 140, 260):
        tube([(x, 0.9, 0.5), (x + 0.4 * math.cos(math.radians(a)), 0.9 + 0.4 * math.sin(math.radians(a)), 0)], 0.03, metal)
    boite((0.62, 0.34, 0.62), noir, (x, 0.9, 3.0), (-12, 0, c * 28), bord=0.09)
    boite((0.48, 0.05, 0.48), matiere("#fff1c9", lueur=5), (x - c * 0.09, 0.74, 2.97), (-12, 0, c * 28), bord=0.02)

# ---------------------------------------------------------------- devant : la caméra du plateau, dans un coin
with devant():
    noir, bleu = matiere("#221b2e", 0.3, vernis=0.5), matiere(BLEU, 0.3, vernis=0.5)
    M = (0, 0, 24)
    x, y, z = 1.72, -2.6, 0.62
    boite((0.62, 0.95, 0.56), bleu, (x, y, z), M, bord=0.12)
    boite((0.4, 0.3, 0.36), noir, (x - 0.24, y + 0.53, z), M, bord=0.08)
    boite((0.36, 0.42, 0.2), noir, (x + 0.02, y - 0.1, z + 0.4), M, bord=0.07)
    sphere(0.07, matiere("#ff2f45", 0.2, lueur=5), (x + 0.05, y - 0.5, z + 0.36))
    for k in (-1, 1):
        cylindre(0.21, 0.13, noir, (x + 0.06 + 0.19 * k * 0.9, y - 0.06 + 0.19 * k, z + 0.62), (90, 0, 114), bord=0.04)
    boite((0.5, 0.05, 0.4), matiere("#fff4ea", 0.4), (x + 0.2, y - 0.46, z), M, bord=0.05)
    tube([(x, y, z - 0.25), (x, y, -1.4)], 0.1, metal)

L = (-2.6, -7, 5)
zone(L, (0, 1, 1.4), 700, "#fff3e2", 1.6)
zone((4.5, -4, 2.8), (0, 0, 1.4), 190, "#ffd0dc", 2.5)
projecteur((0.5, -1.0, 6.6), (CX, Y, 2.2), 1100, "#fff2dc", 64, 0.9, 0.6)
zone((0, 2.0, 5), (0, 0, 0.8), 360, "#cfe0ff", 3)
tirer("meteo", places=[(-1.0, 0, 0), (-1.5, 0, 0), (1.15, 0, 0)], lampe=L)
