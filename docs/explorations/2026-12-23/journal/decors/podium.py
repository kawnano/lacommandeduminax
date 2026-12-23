"""Le numéro du dimanche : la salle de gala, l'étoile géante, les trois marches 2-1-3."""
from commun import *
from commun import _maille, _objet, _poser

random.seed(17)
scene("#2a1a5e", 0.55)
cadre(vise=1.78, champ=5.2, flou=1.6)
OR = matiere("#ffb92e", 0.2, metal=0.85)
JAUNE_OR = matiere("#ffd028", 0.25, vernis=0.5)

# Le sol : un parquet de danse laqué, en damier de losanges, et le tapis rose.
boite((40, 30, 0.2), matiere("#160e33", 0.3), (0, 6, -0.12), bord=0)
for i in range(-9, 10):
    for j in range(-9, 10):
        x, y = (i - j) * 0.72, (i + j) * 0.72 + 1.0
        if abs(x) < 6.5 and -5 < y < 4.4:
            boite((0.99, 0.99, 0.05), matiere("#2b1d66" if (i + j) % 2 else "#3a2784", 0.14, vernis=0.6), (x, y, -0.025), (0, 0, 45), bord=0.015)
rose = matiere(ROSE, 0.42, vernis=0.3)

# ---------------------------------------------------------------- le mur : des rayons en relief qui partent de l'étoile
Y, CZ = 4.2, 3.2
for k in range(36):
    a0, a1 = 2 * math.pi * k / 36, 2 * math.pi * (k + 1) / 36
    g = 0.012
    forme([(1.2 * math.cos(a0 + g), 1.2 * math.sin(a0 + g)), (11 * math.cos(a0 + g * 0.3), 11 * math.sin(a0 + g * 0.3)), (11 * math.cos(a1 - g * 0.3), 11 * math.sin(a1 - g * 0.3)), (1.2 * math.cos(a1 - g), 1.2 * math.sin(a1 - g))], 0.3 if k % 2 else 0.16, matiere("#6a3bd6" if k % 2 else "#4320a8", 0.38, vernis=0.25), (0, Y + 0.2, CZ), bord=0.04)
# L'étoile géante : trois épaisseurs, et ses ampoules tout autour.
etoile(2.35, matiere("#2a1470", 0.3, vernis=0.4), (0, Y - 0.05, CZ - 0.1), epais=0.3, bord=0.09)
etoile(2.12, OR, (0, Y - 0.22, CZ - 0.1), epais=0.3, bord=0.1)
etoile(1.72, matiere("#ff5f86", 0.3, vernis=0.5), (0, Y - 0.38, CZ - 0.1), epais=0.26, bord=0.1)
P = [Vector(p) for p in pts_etoile(1.9)]
for i in range(10):
    for t in (0.12, 0.37, 0.63, 0.88):
        q = P[i].lerp(P[(i + 1) % 10], t) * 0.99
        sphere(0.052, matiere("#fff2c8", lueur=9), (q.x, Y - 0.42, CZ - 0.1 + q.y))

# Les loges : deux tours de balcons ronds de chaque côté, garnies d'ampoules.
for c in (-1, 1):
    x, y = c * 3.75, 2.5
    cylindre(0.95, 7, matiere("#a3245f", 0.5), (x, y, 3.4), cotes=96)
    for z in (0.95, 2.55, 4.15):
        tour([(0.9, -0.1), (1.12, -0.06), (1.2, 0.05), (1.22, 0.42), (1.27, 0.46), (1.27, 0.54), (1.18, 0.56), (0.9, 0.5)], rose, (x, y, z), cotes=120)
        tore(1.245, 0.035, OR, (x, y, z + 0.5))
        tore(1.18, 0.035, OR, (x, y, z - 0.03))
        for k in range(26):
            a = 2 * math.pi * k / 26
            if math.sin(a) < 0.3:
                sphere(0.04, matiere("#fff2c8", lueur=6), (x + 1.24 * math.cos(a), y + 1.24 * math.sin(a), z + 0.13))
                etoile(0.1, JAUNE_OR, (x + 1.235 * math.cos(a + 0.12), y + 1.235 * math.sin(a + 0.12), z + 0.3), (90, 0, math.degrees(a + 0.12) + 90), 0.04, 0.012)
    rideau(1.5, 7, matiere("#d81e5b", 0.6), (c * 5.0, 1.2, 0), plis=4, creux=0.15, seme=c + 3)

# ---------------------------------------------------------------- les trois marches
MARCHES = [(0.0, 1.18, 1.42), (-1.38, 0.84, 1.3), (1.38, 0.62, 1.3)]  # x, hauteur, largeur, dans l'ordre 1er, 2e, 3e
CORPS_ = [("#ffd21f", BLEU), (ROSE, BLEU), ("#ff9a5c", BLEU)]
for (x, h, l), (c, ch), n in zip(MARCHES, CORPS_, "123"):
    p = 1.5 if n == "1" else 1.4
    boite((l, p, h - 0.06), matiere(c, 0.3, vernis=0.5), (x, 0.05, (h - 0.06) / 2), bord=0.07)
    boite((l + 0.07, p + 0.07, 0.11), matiere("#fff6ee", 0.3, vernis=0.4), (x, 0.05, h - 0.055), bord=0.05)
    boite((l - 0.16, p - 0.16, 0.012), matiere("#d81e5b", 0.75), (x, 0.05, h), bord=0.005)
    corps_ = {"1": 1.4, "2": 1.05, "3": 0.8}[n]
    zc = (h - 0.11) / 2 + 0.01
    texte(n, matiere(ch, 0.3, vernis=0.5), corps_, 0.09, "bungee", (x, 0.05 - p / 2 - 0.03, zc), bord=0.022)
    boite((l + 0.05, p + 0.05, 0.07), OR, (x, 0.05, 0.035), bord=0.03)

# Les gerbes d'étoiles et de confettis dorés qui retombent.
for _ in range(120):
    m = matiere(random.choice(["#ffd028", "#ffe9a0", ROSE, "#ff5f86", "#7fa0ff"]), 0.25, vernis=0.3)
    boite((0.085, 0.01, 0.06), m, (random.uniform(-4, 4), random.uniform(-0.6, 3.2), random.uniform(0.9, 5)), [random.uniform(0, 360) for _ in range(3)], bord=0.004)
for _ in range(70):
    x, y = random.uniform(-3.4, 3.4), random.uniform(-2.6, 1.5)
    if abs(x) > 2.2 or y < -0.85:
        boite((0.085, 0.06, 0.01), matiere(random.choice(["#ffd028", ROSE, "#ff5f86", "#7fa0ff"]), 0.3), (x, y, 0.01), (0, 0, random.uniform(0, 360)), bord=0.004)

# Les poursuites : quatre faisceaux.
for x, vx, c, y in ((-3.1, -1.38, "#ffd0e0", 1.6), (3.1, 1.38, "#cfd8ff", 1.6), (-1.5, 0.0, "#fff0c0", 2.4), (1.5, 0.0, "#fff0c0", 2.4)):
    ou, vers = Vector((x, y, 5.4)), Vector((vx, 0.4, 0.3))
    faisceau(ou, vers, 0.85, c, 0.2, 0.14, 0.0)
for c in (-1, 1):  # les projecteurs au sol, sur les côtés
    e = tour([(0, 0.2), (0.14, 0.19), (0.2, 0.08), (0.22, -0.18), (0.25, -0.22), (0.2, -0.23), (0.18, -0.16)], matiere(BLEU, 0.3, vernis=0.5), (c * 2.75, 0.2, 0.42), (180 - 38, c * 28, 0))
    sphere(0.17, matiere("#fff2c8", lueur=9), e.matrix_basis @ Vector((0, 0, -0.14)), taille=(1, 1, 0.5))
    cylindre(0.2, 0.1, matiere(ENCRE, 0.35, vernis=0.4), (c * 2.75, 0.24, 0.06), bord=0.03)
    tube([(c * 2.75 - 0.22, 0.2, 0.42), (c * 2.75 - 0.2, 0.24, 0.12), (c * 2.75 + 0.2, 0.24, 0.12), (c * 2.75 + 0.22, 0.2, 0.42)], 0.028, matiere(ENCRE, 0.35, vernis=0.4))

# ---------------------------------------------------------------- la lumière
L = (-2.6, -7, 5.4)
zone(L, (0, 0, 1.2), 640, "#fff2e0", 1.5)
zone((4.5, -4, 3), (0, 0, 1.2), 160, "#b9c4ff", 2.5)
projecteur((0, -0.5, 8), (0, Y, 2.6), 2200, "#ffe2f0", 62, 0.9, 0.6)
projecteur((0, 1.6, 6.6), (0, 0, 0.6), 1300, "#ffe9c0", 60, 0.7, 0.4)
zone((0, -5, 1.2), (0, 0, 0.5), 90, "#fff2e0", 3)
tirer("podium", places=[(x, 0, h) for x, h, l in MARCHES], lampe=L)
