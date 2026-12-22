"""Dernier étage : les portes dorées s'ouvrent sur la cabine, l'équipe est serrée dedans, l'aiguille touche presque le 15."""
import math
from studio import *

scene("#5a3a3a", 0.5)
camera((0, -7.6, 1.75), (0, 0, 1.33), 46, flou=((0, 0.3, 1.4), 4))

LAITON = matiere("#e8b04a", 0.24, metal=1)
LAITON_DOUX = matiere("#d9a043", 0.36, metal=1)
OR_PALE = matiere("#f3cf83", 0.3, metal=1)
LAQUE = matiere("#6d1024", 0.6)
LAQUE_SOMBRE = matiere("#3d0a16", 0.35, vernis=0.4)
VELOURS = matiere("#9a1f33", 0.85)
W, H, M = 1.82, 2.72, 0.17  # la baie : demi-largeur, hauteur, marche des angles


def baie(d=0.0, bas=0.0):
    """Le contour de la porte, aux angles en escalier ; `d` l'agrandit."""
    w, h = W + d, H + d
    g = [(-w, bas), (-w, h - 2 * M), (-w + M, h - 2 * M), (-w + M, h - M), (-w + 2 * M, h - M), (-w + 2 * M, h)]
    return g + [(-x, y) for x, y in g[::-1]]


# ------------------------------------------------ la façade
forme([(-6, 0), (-6, 7), (6, 7), (6, 0), *baie()[::-1]], 0.3, LAQUE, (0, 0.15, 0), bord=0.01)


def arche(d0, d1, epais, m, y):
    a, b = baie(d0), baie(d1)
    forme([*b, *a[::-1]], epais, m, (0, y, 0), bord=0.018)


arche(-0.02, 0.1, 0.34, LAITON, -0.02)
arche(0.1, 0.17, 0.2, LAQUE_SOMBRE, 0.0)
arche(0.17, 0.23, 0.28, OR_PALE, -0.02)

# Les pilastres : quinze lampes de chaque côté, une par étage.
for c in (-1, 1):
    boite((0.3, 0.12, 2.36), LAQUE_SOMBRE, (c * 2.27, -0.03, 1.2), bord=0.03)
    for i in range(15):
        z = 0.2 + i * 0.145
        cylindre(0.062, 0.05, LAITON, (c * 2.2, -0.1, z), (90, 0, 0), bord=0.015)
        sphere(0.044, matiere("#ffcf7a", lueur=5) if i < 14 else matiere("#6b2a22", 0.2), (c * 2.2, -0.125, z))
    # Au-dessus, un éventail de rayons de laque, ton sur ton, qui part de l'angle.
    for k in range(7):
        a = math.radians(90 - c * (6 + k * 13))
        r0, r1 = 0.2, 1.9 - 0.13 * k
        x, z = c * 1.45, 2.84
        tube([(x + math.cos(a) * r0, -0.02, z + math.sin(a) * r0), (x + math.cos(a) * r1, -0.02, z + math.sin(a) * r1)], 0.035, LAQUE_SOMBRE)

# ------------------------------------------------ le cadran des étages
Z = 2.98
R = 0.58


def demi(r, n=48, bas=0.0):
    return [(r * math.cos(math.pi * i / n), r * math.sin(math.pi * i / n)) for i in range(n + 1)] + ([(-r, -bas), (r, -bas)] if bas else [])


# Une couronne de rayons en relief, puis le boîtier, le cadran ivoire éclairé du dedans.
for i in range(15):
    a = math.radians(6 + i * 12)
    l = 0.28 if i % 2 else 0.18
    p = Vector((math.cos(a), 0, math.sin(a)))
    boite((l, 0.1, 0.085), LAITON if i % 2 else OR_PALE, Vector((0, -0.05, Z)) + p * (R + 0.08 + l / 2), (0, -math.degrees(a), 0), bord=0.03)
forme(demi(R + 0.13, bas=0.13), 0.3, LAITON, (0, -0.08, Z), bord=0.04)
forme(demi(R + 0.02, bas=0.04), 0.06, LAQUE_SOMBRE, (0, -0.23, Z), bord=0.01)
forme(demi(R - 0.03), 0.06, matiere("#ffe9bd", 0.5, lueur=0.85), (0, -0.25, Z), bord=0.01)
encre = matiere("#4a0d1a", 0.4)
for i in range(15):
    a = math.radians(172 - i * 164 / 14)
    gros = i in (4, 9, 14)
    p = Vector((math.cos(a), 0, math.sin(a)))
    boite((0.13 if gros else 0.08, 0.02, 0.034 if gros else 0.02), encre, Vector((0, -0.29, Z)) + p * (R - (0.13 if gros else 0.105)), (0, -math.degrees(a), 0), bord=0.004)
a = math.radians(172 - 13.0 * 164 / 14)
p = Vector((math.cos(a), 0, math.sin(a)))
rouge = matiere("#c8203a", 0.25, vernis=0.6)
forme([(-0.12, -0.035), (0.38, -0.018), (0.46, 0), (0.38, 0.018), (-0.12, 0.035)], 0.03, rouge, Vector((0, -0.33, Z + 0.03)), (90, -math.degrees(a), 0), bord=0.006)
sphere(0.1, LAITON, (0, -0.32, Z + 0.03), taille=(1, 0.6, 1))

# ------------------------------------------------ les portes, à moitié rentrées dans le mur
OUVRE = 1.46
for c in (-1, 1):
    x = c * OUVRE
    boite((1.6, 0.09, H), LAITON_DOUX, (x + c * 0.8, 0.3, H / 2), bord=0.02)
    boite((0.07, 0.15, H), OR_PALE, (x + c * 0.035, 0.28, H / 2), bord=0.025)
    for k in range(1, 9):  # les ondes du soleil levant
        r = 0.16 * k
        tube([(x + c * r * math.cos(t), 0.245, 1.35 + r * math.sin(t)) for t in (math.radians(-90 + 180 * i / 24) for i in range(25))], 0.02, OR_PALE)

# ------------------------------------------------ la cabine
P, L, C = 2.6, 1.78, 3.15  # profondeur, demi-largeur, plafond
boite((2 * L + 0.4, 0.2, C), LAQUE, (0, P + 0.1, C / 2), bord=0)
boite((2 * L + 0.4, P, 0.1), matiere("#7c1628", 0.9, grain=0.3), (0, P / 2 + 0.2, -0.05), bord=0)
boite((2 * L + 0.4, P, 0.1), matiere("#e9c98f", 0.6), (0, P / 2 + 0.3, C), bord=0)
for c in (-1, 1):
    boite((0.2, P, C), LAQUE, (c * (L + 0.1), P / 2 + 0.4, C / 2), bord=0)
    n = 9
    for i in range(n):
        cylindre(0.13, 1.5, VELOURS, (c * (L + 0.02), 0.6 + i * 0.235, 1.5), bord=0.05, taille=(0.7, 0.9, 1), cotes=24)
n = 14
for i in range(n):  # le velours en gros boudins
    x = (i - (n - 1) / 2) * 2 * L / n
    cylindre(0.135, 0.9, VELOURS, (x, P, 1.26), bord=0.06, taille=(0.95, 0.7, 1), cotes=24)
boite((2 * L, 0.1, 0.72), matiere("#5a2a18", 0.35, vernis=0.5), (0, P - 0.02, 0.42), bord=0.02)
for z, h in ((0.8, 0.07), (1.74, 0.08), (1.85, 0.04)):
    boite((2 * L, 0.2, h), LAITON, (0, P - 0.04, z), bord=0.02)
tube([(-L + 0.1, P - 0.22, 1.0), (L - 0.1, P - 0.22, 1.0)], 0.035, LAITON)
# Au-dessus du velours, un panneau de verre ambré, éclairé par derrière, et son soleil de laiton.
boite((2 * L, 0.04, 1.3), matiere("#ffb45a", 0.5, lueur=0.9), (0, P - 0.02, 2.5), bord=0)
for i in range(13):
    a = math.radians(6 + i * 14)
    q = Vector((math.cos(a), 0, math.sin(a)))
    tube([Vector((0, P - 0.03, 1.88)) + q * 0.12, Vector((0, P - 0.03, 1.88)) + q * (2.0 if i % 2 else 1.4)], 0.028, OR_PALE)

# La suspension : trois coupes de verre laiteux.
verre = matiere("#ffdf9e", 0.4, lueur=5)
for r, z in ((0.42, 2.62), (0.3, 2.5), (0.18, 2.38)):
    cylindre(r, 0.1, verre, (0, 2.12, z), bord=0.04)
    cylindre(r + 0.03, 0.03, LAITON, (0, 2.12, z + 0.065), bord=0.01)
cylindre(0.03, 0.6, LAITON, (0, 2.12, 2.95))

# ------------------------------------------------ le hall : marbre poli et filets de laiton
boite((14, 10, 0.2), matiere("#2c0710", 0.2), (0, -4.99, -0.1), bord=0)
for i in range(-7, 7, 2):  # une dalle sur deux plus claire, en rayons depuis la porte
    t0, t1 = (math.radians(-90 + (i + k) * 13) for k in (0, 1))
    forme([(math.cos(t) * q, math.sin(t) * q) for t, q in ((t0, 0.9), (t0, 9), (t1, 9), (t1, 0.9))], 0.02, matiere("#8a1c30", 0.2), (0, -0.3, -0.008), (0, 0, 0), bord=0.001)
boite((2 * W + 0.3, 0.42, 0.05), LAITON, (0, 0.05, 0.0), bord=0.015)
for i in range(-6, 7):
    a = math.radians(-90 + i * 13)
    tube([(math.cos(a) * 0.9, -0.3 + math.sin(a) * 0.9, -0.012), (math.cos(a) * 8, -0.3 + math.sin(a) * 8, -0.012)], 0.022, LAITON)
for r in (0.9, 2.1, 2.25):
    tube([(r * math.cos(t), -0.3 + r * math.sin(t), -0.012) for t in (math.radians(-180 + 180 * i / 60) for i in range(61))], 0.022, LAITON)

# ------------------------------------------------ l'équipe
with sans_salle():
    figurine("parrain", "concentre", (-0.62, 0.95, 0), (0, 0, 32), 1.17, regard=(0.1, 0.1), tete=(0, 0, -18))
    figurine("ours", "peur", (0.43, 1.3, 0), (0, 0, -4), 1.21, eclat=0.6)
    figurine("fee", "surpris", (0.95, 0.35, 0), (0, 0, -14), 1.08)
    figurine("nain", "victoire", (-0.08, -0.35, 0), (0, 0, 4), 1.1)

# ------------------------------------------------ la lumière
ampoule((0, 2.1, 2.2), 70, "#ffd9a0", 0.3)
zone((0, 1.0, 3.0), (0, 0.8, 0.8), 60, "#ffe6c4", 1.6)
zone((-3.2, -5.2, 2.9), (0, 0.5, 1.3), 640, "#fff4e8", 2.0)
zone((3.6, -4, 1.8), (0.4, 0.5, 1.3), 170, "#ffb09a", 2.0)
zone((0, -2.0, 6), (0, 0, 2.6), 170, "#ffe6c4", 1.5)
rendre("etage", salle=True)
