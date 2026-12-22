"""La balance : au poste, le grand cadran sur le bureau. L'aiguille vient de tomber dans le vert ; celui qui savait crie l'indice, les deux autres découvrent."""
import math
from studio import *

scene("#dff0ea", 0.4)
camera((0, -9.8, 2.5), (0, -0.9, 1.26), 60)

BLEU, NUIT, OR, PAPIER = matiere("#2f5fb0", 0.28, vernis=0.6), matiere("#1c2f50", 0.3, vernis=0.5), matiere("#f2bd3c", 0.22, metal=0.75), matiere("#fff8e6", 0.4)


def arc(r, a0, a1, n=48):
    return [(r * math.cos(math.radians(a0 + (a1 - a0) * i / n)), r * math.sin(math.radians(a0 + (a1 - a0) * i / n))) for i in range(n + 1)]


# Le mur en deux couleurs et la toise.
boite((14, 0.3, 9), matiere("#a4dcc6", 0.75), (0, 2.2, 4.5), bord=0)
boite((14, 0.34, 3.5), matiere("#1f8570", 0.5), (0, 2.18, -0.75), bord=0)
boite((14, 0.44, 0.13), matiere("#f7f3e2", 0.4), (0, 2.12, 1.03))
for i in range(16):
    long = i % 5 == 0
    boite((3.9 if long else 3.3, 0.03, 0.06 if long else 0.03), matiere("#1f7a66" if long else "#62ae97", 0.6), (0, 2.03, 1.45 + i * 0.27), bord=0.01)
for c in (-1, 1):
    texte("175", matiere("#1f7a66", 0.6), 0.3, 0.02, "geologica-600", (c * 2.28, 2.03, 2.8), bord=0.001)

# Le bureau, uni.
BOIS, CLAIR = matiere("#d98a45", 0.8), matiere("#f0b066", 0.35, vernis=0.4)
boite((12, 3.6, 0.22), CLAIR, (0, 0, -0.11), bord=0.09)
boite((12, 3.3, 4), BOIS, (0, 0.05, -2.22), bord=0)

# Le détecteur : le cadran en demi-cercle, ses zones, son aiguille, ses deux bouts (le froid, le chaud).
R, H, Y, CIBLE = 1.38, 0.56, -0.95, 62


def plat(points, y, epais, m, bord=0.012, trous=()):
    return forme(points, epais, m, (0, Y - y, H), bord=bord, trous=trous)


plat(arc(R, 0, 180), 0, 0.42, BLEU, 0.05)
plat(arc(R - 0.13, 0, 180), 0.205, 0.03, PAPIER, 0.005)
plat(arc(R + 0.03, 0, 180) + arc(R - 0.12, 180, 0), 0.24, 0.12, BLEU, 0.04)
tube([(x, Y - 0.27, H + z) for x, z in arc(R - 0.135, 0, 180)], 0.034, OR)
for k, (large, c) in enumerate(((32, "#ffd23f"), (20, "#ff9a1f"), (8, "#17a857"))):
    plat([(0, 0)] + arc(R - 0.15, CIBLE - large, CIBLE + large, 20), 0.225 + k * 0.007, 0.012, matiere(c, 0.4), 0.002)
for i in range(1, 20):
    a = i * 9
    if abs(a - CIBLE) < 33:
        continue
    long = i % 5 == 0
    l = 0.2 if long else 0.12
    boite((l, 0.02, 0.045 if long else 0.028), NUIT, (math.cos(math.radians(a)) * (R - 0.2 - l / 2), Y - 0.228, H + math.sin(math.radians(a)) * (R - 0.2 - l / 2)), (0, -a, 0), bord=0.008)
for e, t in ((-26, "2"), (-14, "3"), (0, "4"), (14, "3"), (26, "2")):
    a = math.radians(CIBLE + e)
    texte(t, PAPIER if t == "4" else NUIT, 0.4 if t == "4" else 0.27, 0.012, "geologica-600", (math.cos(a) * 1.05, Y - 0.25, H + math.sin(a) * 1.05), tourne=(90, 0, 0), bord=0.0005)
a = math.radians(CIBLE)
rouge = matiere("#ee2b23", 0.25, vernis=0.6)
cylindre(0.085, 0.95, rouge, (math.cos(a) * 0.42, Y - 0.33, H + math.sin(a) * 0.42), (0, 90 - CIBLE, 0), r2=0.018, bord=0.008)
cylindre(0.23, 0.2, NUIT, (0, Y - 0.32, H), (90, 0, 0), bord=0.05)
sphere(0.1, OR, (0, Y - 0.42, H), taille=(1, 0.6, 1))
boite((3.06, 0.62, 0.62), BLEU, (0, Y - 0.05, 0.36), bord=0.1)
boite((3.24, 0.78, 0.12), NUIT, (0, Y - 0.05, 0.07), bord=0.05)
for c in (-1, 1):
    boite((1.3, 0.05, 0.4), PAPIER, (c * 0.74, Y - 0.365, 0.38), bord=0.05)
glace, feu = matiere("#2f9fe8", 0.3), matiere("#f0512a", 0.3)
for k in range(3):
    boite((0.32, 0.05, 0.045), glace, (-0.74, Y - 0.41, 0.38), (0, k * 60, 0), bord=0.02)
flamme = [(0, 0.2), (0.07, 0.09), (0.11, 0.12), (0.14, 0), (0.12, -0.1), (0.06, -0.16), (-0.06, -0.16), (-0.12, -0.1), (-0.13, 0), (-0.07, 0.08)]
forme(flamme, 0.05, feu, (0.74, Y - 0.41, 0.38), bord=0.02)
forme([(x * 0.5, y * 0.5 - 0.06) for x, y in flamme], 0.05, "#ffc93c", (0.74, Y - 0.43, 0.38), bord=0.015)

# Sur le bureau : le gyrophare et le café.
cylindre(0.2, 0.1, NUIT, (-1.66, -1.62, 0.05))
tour([(0.165, 0), (0.165, 0.18), (0.13, 0.27), (0.07, 0.31), (0, 0.32)], matiere("#1f6dff", 0.12, lueur=0.35, vernis=0.8), (-1.66, -1.62, 0.1))
ACIER = matiere("#c3ced9", 0.18, metal=1)
tore(0.15, 0.033, ACIER, (1.3, -1.68, 0.035))
tore(0.15, 0.033, ACIER, (1.67, -1.6, 0.035))
tube([(1.45, -1.66, 0.04), (1.52, -1.64, 0.04)], 0.03, ACIER)

with sans_salle():
    boite((1.1, 0.9, 1.5), matiere("#c0713a", 0.4), (0, 0.05, 0.75))
    figurine("nain", "malicieux", (0, 0, 1.5), (0, 0, 6), 1.15)
    figurine("ours", "choque", (-1.4, 0.25, 0.42), (0, 0, 16), 0.92, regard=(0.6, -0.5))
    figurine("coureur", "victoire", (1.38, 0.25, 0.3), (0, 0, -16), 0.92, regard=(-0.6, -0.4))

projecteur((-3.4, -6.5, 5.2), (0.2, 2, 2.4), 2300, "#fff3d6", 36, 0.5, 0.12)  # le rond de lumière de la séance d'identification
zone((-3.5, -6.5, 6.5), (0, 0, 1), 620, "#ffeccb", 1.1)
zone((5, -5, 3), (0.5, 0, 1), 130, "#cfe6ff", 3)
zone((0, 0.9, 6.8), (0, -0.3, 1.5), 300, "#ffffff", 2.5)
rendre("balance", salle=True)
