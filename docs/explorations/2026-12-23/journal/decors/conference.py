"""Conférence de presse : un record est battu. Mur de sponsors en relief, rideau, spots ; devant, la table et son bouquet de micros."""
from commun import *
from commun import _maille, _objet, _poser

random.seed(3)
scene("#2a2140", 0.5)
cadre(flou=1.1)

# L'estrade, sa moquette.
SANS_DEVANT.append(boite((30, 14, 0.4), matiere("#b3283f", 0.85, grain=0.6), (0, 0, -0.2), bord=0.02))

# Le mur de sponsors : des carreaux matelassés, un sur deux porte un emblème.
Y, C = 2.3, 0.86
bleus = [matiere(BLEU, 0.5), matiere("#1a2fb8", 0.5)]
carreaux = [boite((C - 0.015, 0.14, C - 0.015), b, (0, 200, 0), bord=0.05) for b in bleus]
rose, jaune, blanc = matiere(ROSE, 0.3, vernis=0.4), matiere("#ffd928", 0.28, vernis=0.5), matiere("#fff6ee", 0.3, vernis=0.4)
for j in range(5):
    for i in range(-5, 6):
        x, z = i * C, 0.5 + j * C
        copie(carreaux[(i + j) % 2], (x, Y, z))
        if (i + j) % 2 == 0:
            k, ou = (i + 2 * j) % 3, (x, Y - 0.12, z)
            if k == 0:
                sonnette(0.21, jaune, (x, Y - 0.12, z - 0.02), bouton=blanc)
            elif k == 1:
                etoile(0.27, rose, ou)
            else:
                couronne(0.22, blanc, (x, Y - 0.12, z - 0.02), perles=jaune)
or_ = matiere("#f0b53a", 0.22, metal=1)
for z in (0.02, 0.5 + 4.5 * C):
    boite((C * 11 + 0.3, 0.3, 0.16), or_, (0, Y - 0.02, z), bord=0.06)

# Les rideaux, de chaque côté, retenus par un gros cordon.
velours = matiere("#8e1737", 0.7)
for c in (-1, 1):
    rideau(2.6, 6, velours, (c * 4.15, 1.5, 0), plis=6, creux=0.17, seme=c + 5)
    tube([(c * 4.15 + i * 0.35, 1.22 - 0.1 * math.cos(i), 1.35 - 0.05 * (4 - abs(i))) for i in range(-4, 5)], 0.07, or_, lisse=True)

# La rampe de spots.
for z in (4.02, 4.3):
    tube([(-6, 0.9, z), (6, 0.9, z)], 0.045, matiere("#c9c4dd", 0.25, metal=0.9))
for x, c, vx in ((-2.5, "#fff1c9", -1.4), (-0.95, "#ffd3e0", -0.3), (0.95, "#ffd3e0", 0.3), (2.5, "#fff1c9", 1.4)):
    s = tour([(0.0, 0.26), (0.13, 0.25), (0.2, 0.12), (0.22, -0.2), (0.25, -0.26), (0.2, -0.27), (0.18, -0.2)], matiere("#1d1730", 0.3, vernis=0.4), (x, 0.8, 3.92), (28, (x - vx) * 8, 0))
    sphere(0.17, matiere(c, lueur=9), s.matrix_basis @ Vector((0, 0, -0.17)), taille=(1, 1, 0.5))
    faisceau((x, 0.95, 3.8), (vx * 1.3, 2.0, 0.3), 1.0, c, 0.12)

# ---------------------------------------------------------------- devant : la table et les micros
with devant():
    nappe = matiere(ROSE, 0.6)
    yt, zt = -1.55, 0.36
    boite((9, 1.3, 0.12), nappe, (0, yt, zt), bord=0.055)
    rideau(9, zt + 1.6, nappe, (0, yt - 0.68, -1.6), plis=30, creux=0.045, seme=2)
    # Le feston bleu qui court sur le bord de la nappe.
    for i in range(-5, 6):
        d = [(0.41 * math.cos(a), -0.34 * abs(math.sin(a)) ** 0.8) for a in (math.pi * k / 20 for k in range(21))]
        forme(d, 0.05, matiere(BLEU, 0.45), (i * 0.82, yt - 0.76, zt + 0.02), bord=0.02)
        sphere(0.05, jaune, (i * 0.82 + 0.41, yt - 0.8, zt - 0.0))
    boite((9, 0.1, 0.07), matiere(BLEU, 0.45), (0, yt - 0.74, zt + 0.03), bord=0.03)

    metal, noir = matiere("#cfd3e2", 0.2, metal=1), matiere("#221b2e", 0.35, vernis=0.3)

    def micro(x, y, haut, penche, tour_, coul, bague, r=0.17, long=1.25):
        """Un micro à bonnette sur son pied souple, tourné vers celui qui parle."""
        cylindre(0.15, 0.05, noir, (x * 1.25, y, zt + 0.08), bord=0.02)
        p = Vector((x, y + 0.12, zt + haut))
        tube([(x * 1.25, y, zt + 0.08), (x * 1.22, y - 0.02, zt + haut * 0.45), tuple(p)], 0.026, metal, lisse=True)
        M = Matrix.LocRotScale(p, Euler([math.radians(a) for a in (-penche, tour_, 0)]), None)
        e = (-penche, tour_, 0)
        cylindre(0.062, 0.34, noir, M @ Vector((0, 0, 0.05)), e, r2=0.078)
        boite((0.2, 0.2, 0.17), bague, M @ Vector((0, 0, 0.2)), e, bord=0.035)
        o = sphere(r, matiere(coul, 0.95, grain=0.9), M @ Vector((0, 0, 0.27 + r * 0.8)), e, taille=(1, 1, long))
        return o

    b = lambda c: matiere(c, 0.3, vernis=0.4)
    micro(-0.05, yt - 0.2, 0.17, 24, 0, "#ffd21f", b(BLEU), 0.18)
    micro(-0.42, yt - 0.12, 0.2, 24, -14, "#ff4f3d", b("#fff6ee"), 0.17)
    micro(0.34, yt - 0.14, 0.19, 24, 12, "#2f6bff", b("#ffd21f"), 0.17)
    micro(-0.78, yt - 0.02, 0.1, 26, -26, "#17a673", b("#ff7fa6"), 0.165)
    micro(0.72, yt - 0.02, 0.12, 26, 25, "#ff7fb2", b("#fff6ee"), 0.17)
    micro(0.14, yt + 0.18, 0.4, 22, 5, "#241c33", b("#ff4f3d"), 0.16)
    micro(-0.25, yt + 0.2, 0.42, 22, -6, "#8b5cf0", b("#ffd21f"), 0.165)
    micro(0.52, yt + 0.2, 0.32, 22, 18, "#ff8a2b", b(BLEU), 0.16)
    micro(-0.6, yt + 0.2, 0.33, 22, -20, "#f7f1ea", b("#ff4f3d"), 0.16)
    # Les gobelets, des feuilles, pour les bords.
    for x, c in ((-1.72, "#ffd21f"), (1.76, "#7fd0ff")):
        tour([(0.0, 0.0), (0.12, 0.0), (0.135, 0.02), (0.165, 0.33), (0.175, 0.35), (0.16, 0.36), (0.145, 0.33), (0.13, 0.2), (0, 0.2)], b(c), (x, yt - 0.1, zt + 0.06))
        tube([(x + 0.04, yt - 0.1, zt + 0.25), (x + 0.12, yt - 0.12, zt + 0.62), (x + 0.24, yt - 0.14, zt + 0.68)], 0.022, b("#fff6ee"), lisse=True)
    for x, a in ((-2.2, 14), (2.25, -12)):
        boite((0.44, 0.6, 0.02), matiere("#fffaf2", 0.6), (x, yt - 0.12, zt + 0.075), (0, 0, a), bord=0.008)
        boite((0.44, 0.6, 0.02), matiere("#fffaf2", 0.6), (x + 0.05, yt - 0.1, zt + 0.1), (0, 0, a - 9), bord=0.008)

# ---------------------------------------------------------------- la lumière
L = (-2.6, -7, 4.8)
zone(L, (0, 1.5, 1.4), 780, "#fff3e2", 1.6)
zone((4.5, -4, 2.6), (0, 0, 1.4), 180, "#ffc7d6", 2.5)
projecteur((0, -1.2, 6.2), (0, 2.4, 1.5), 1500, "#ffeccd", 62, 0.8, 0.5)
zone((0, 1.6, 4.4), (0, -1.8, 0.6), 420, "#d6e0ff", 3)
for c in (-1, 1):
    projecteur((c * 3.2, -2, 5.8), (c * 4.2, 1.4, 1.6), 600, "#ffd7c4", 50, 0.8, 0.5)
tirer("conference", places=[(0, 0, 0), (-1.15, 0, 0), (1.15, 0, 0)], lampe=L)
