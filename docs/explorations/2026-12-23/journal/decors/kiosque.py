"""Le kiosque à journaux, la nuit tombante, éclairé de l'intérieur : six emplacements vides où la page pose de vraies unes.

    python kiosque.py [tel] [fini]      # `tel` : en hauteur, trois rangées de deux
La caméra regarde droit devant, sans plongée : les emplacements sont de vrais rectangles à l'écran.
"""
from commun import *
from commun import _maille, _objet, _poser, _taille

TEL = "tel" in sys.argv[1:]
random.seed(31)
COLS, RANGS = (2, 3) if TEL else (3, 2)
LU, JEU = (1.22, 0.15) if TEL else (1.1, 0.15)  # largeur d'une une, jour entre deux
HU = LU * 7 / 5
CHAMP = 7.45 if TEL else 5.45
BAS = 0.56 if TEL else 0.5                      # le bas de la première rangée
LI, HI = COLS * LU + (COLS - 1) * JEU, RANGS * HU + (RANGS - 1) * JEU
HAUT = BAS + HI
OEIL = CHAMP / 2 - (0.42 if TEL else 0.34)
scene("#5a4a8c", 0.6)
camera((0, -11, OEIL), (0, 0, OEIL), 36 * 11 / CHAMP, flou=((0, 0, OEIL), 1.6))
VERT, VERT2 = "#14705a", "#0f5a49"
vert, vert2 = matiere(VERT, 0.3, vernis=0.45), matiere(VERT2, 0.32, vernis=0.4)
OR = matiere("#ffb92e", 0.22, metal=0.85)
rose, bleu, creme = matiere("#ff9db0", 0.42, vernis=0.2), matiere(BLEU, 0.4, vernis=0.25), matiere("#fff3e2", 0.45)

# ---------------------------------------------------------------- le ciel du soir, la rue floue
degrade(120, 60, [(0.44, "#ffb27a"), (0.5, "#ff7fa0"), (0.6, "#7a55c8"), (0.8, "#2a2a86")], (0, 40, 5), 0.9)
g = random.Random(5)
x = -13
while x < 13:
    l, h = g.uniform(2.0, 3.0), g.uniform(3.6, 5.6) + (1.6 if TEL else 0)
    c = g.choice(["#7a5cc4", "#9166c9", "#6a53b8", "#a374cf"])
    boite((l, 2, h), matiere(c, 0.6), (x + l / 2, 13, h / 2), bord=0.1)
    forme([(-l / 2, 0), (l / 2, 0), (l / 2 - 0.4, 1.2), (-l / 2 + 0.4, 1.2)], 1.9, matiere("#3b2f80", 0.4, vernis=0.2), (x + l / 2, 13, h), bord=0.1)
    for i in range(int(l / 0.8)):
        for j in range(int(h / 1.1) - 1):
            on = g.random() < 0.6
            boite((0.4, 0.1, 0.62), matiere("#ffd27a", lueur=2.2) if on else matiere("#3a2f78", 0.2), (x + 0.55 + i * 0.8, 11.95, 1.5 + j * 1.1), bord=0.04)
    x += l + 0.06
# Des arbres en boule et des réverbères.
for x, y, r in ((-3.55, 4.2, 1.0), (3.75, 4.6, 1.05), (-6.2, 6.5, 1.1), (6.4, 6.2, 1.0)):
    cylindre(0.12, 2.4, matiere("#6b3a3a", 0.5), (x, y, 1.2))
    for dx, dz, k in ((0, 0, 1), (-0.55, -0.25, 0.7), (0.55, -0.2, 0.72), (0.1, 0.5, 0.72)):
        sphere(r * k, matiere("#3f9a7a", 0.7), (x + dx * r, y, 3.1 + dz * r))
for c in (-1, 1):
    x, y = c * (2.45 if TEL else 2.95), 1.7
    tour([(0, 0), (0.2, 0), (0.18, 0.12), (0.09, 0.22), (0.06, 0.4), (0.05, 3.1), (0.09, 3.14), (0.05, 3.2), (0.14, 3.3), (0, 3.32)], matiere("#2b2460", 0.3, vernis=0.4), (x, y, 0))
    sphere(0.24, matiere("#ffe2a0", lueur=7), (x, y, 3.52))
    tour([(0.2, 0), (0.12, 0.1), (0.03, 0.14), (0, 0.24)], matiere("#2b2460", 0.3, vernis=0.4), (x, y, 3.7))
    halo(0.95, "#ffcf87", (x, y - 0.3, 3.52), 0.8, 3)

# ---------------------------------------------------------------- le trottoir et le caniveau
boite((40, 30, 0.2), matiere("#54468e", 0.4), (0, 8, -0.32), bord=0)
for i in range(-9, 10):
    for j in range(-1, 6):
        boite((0.97, 0.97, 0.24), matiere("#a493cf" if (i + j) % 2 else "#9785c6", 0.3, vernis=0.35), (i, j - 0.1, -0.12), bord=0.035)
boite((40, 0.28, 0.27), matiere("#cbbde6", 0.4), (0, -1.75, -0.13), bord=0.07)

# ---------------------------------------------------------------- le kiosque
CADRE = 0.27
LK = LI + 2 * CADRE
# Le fond éclairé, les montants, les traverses.
boite((LK, 0.1, HI + 0.9), matiere("#ffe6bd", 0.5, lueur=0.35), (0, 0.42, BAS + HI / 2 + 0.1), bord=0.02)
for c in (-1, 1):
    boite((CADRE, 0.62, HAUT + 0.55), vert, (c * (LI / 2 + CADRE / 2 + 0.02), 0.08, (HAUT + 0.55) / 2), bord=0.07)
    boite((CADRE - 0.12, 0.06, HI - 0.1), vert2, (c * (LI / 2 + CADRE / 2 + 0.02), -0.24, BAS + HI / 2), bord=0.025)
    for z in (BAS + 0.02, HAUT - 0.02):
        sphere(0.05, OR, (c * (LI / 2 + CADRE / 2 + 0.02), -0.27, z))
boite((LK + 0.2, 0.9, BAS - 0.12), vert, (0, 0.0, (BAS - 0.12) / 2), bord=0.07)
n = COLS * 2
for i in range(n):
    boite(((LK - 0.1) / n - 0.1, 0.06, BAS - 0.29), vert2, ((i - (n - 1) / 2) * (LK - 0.1) / n, -0.45, (BAS - 0.12) / 2), bord=0.03)
boite((LK + 0.34, 1.1, 0.08), OR, (0, -0.05, BAS - 0.09), bord=0.035)

# Les emplacements : des cadres vides et plats, face caméra ; chacun mesure exactement LU x HU, dans le plan y = 0.
places = []
fond = matiere("#fbe9e4", 0.75)
for j in range(RANGS):
    for i in range(COLS):
        x, z = (i - (COLS - 1) / 2) * (LU + JEU), HAUT - HU / 2 - j * (HU + JEU)
        boite((LU + 0.075, 0.1, HU + 0.075), creme, (x, 0.075, z), bord=0.03)
        panneau(LU, HU, fond, (x, 0.0, z))
        places.append((x, z))
# Une réglette lumineuse au-dessus, qui baigne les unes.
boite((LI, 0.1, 0.05), matiere("#fff0cc", lueur=5), (0, -0.28, HAUT + 0.12), bord=0.02)

# L'auvent rayé rose et bleu, son feston.
AH, AP, ZA = (0.62, 1.05, HAUT + 0.16) if TEL else (0.5, 1.0, HAUT + 0.14)
nb = 13
la = (LK + 0.62) / nb
ang = math.degrees(math.atan2(AH, AP))
for i in range(nb):
    x = (i - (nb - 1) / 2) * la
    m = (rose, creme, bleu, creme)[i % 4]
    boite((la, math.hypot(AH, AP), 0.07), m, (x, 0.0 - AP / 2, ZA + AH / 2), (ang, 0, 0), bord=0.02)
    d = [(-la / 2, 0.07), (-la / 2, -0.03)] + [(la / 2 * math.cos(a), -0.03 - 0.16 * math.sin(a)) for a in (math.pi + math.pi * -k / 16 for k in range(1, 16))] + [(la / 2, -0.03), (la / 2, 0.07)]
    forme(d, 0.07, m, (x, -AP - 0.02, ZA + 0.0), bord=0.018)
# Le toit : une corniche dorée, une frise d'écailles, le dôme et sa sonnette.
ZT = ZA + AH
boite((LK + 0.3, 1.2, 0.16), vert, (0, 0.55, ZT + 0.05), bord=0.06)
boite((LK + 0.4, 1.3, 0.06), OR, (0, 0.55, ZT + 0.15), bord=0.025)
if not TEL:
    prof = [(1.0, 0.0), (0.97, 0.05), (0.86, 0.17), (0.62, 0.3), (0.34, 0.38), (0.12, 0.41), (0, 0.42)]
    k, e = LK / 2 * 0.86, 0.72
    tour([(r * k, z * e) for r, z in prof], vert, (0, 0.6, ZT + 0.17), taille=(1, 0.62, 1))
    for q in range(-5, 6):
        a = math.radians(270 + q * 15)
        tube([(r * k * 1.006 * math.cos(a), 0.6 + r * k * 0.624 * math.sin(a), ZT + 0.17 + z * e * 1.01) for r, z in prof[:-1]], 0.02, OR, lisse=True)
    sonnette(0.15, matiere("#ffd21f", 0.25, vernis=0.5), (0, 0.35, ZT + 0.63), bouton=OR, epais=0.12)

# ---------------------------------------------------------------- autour : les piles ficelées, le tourniquet, la caisse de fruits à lire
def pile(x, y, n, a, gr, l=0.66, p=0.46):
    g = random.Random(gr)
    for i in range(n):
        c = matiere([ROSE, "#fff6ea", "#ffe3e6"][i % 3], 0.65)
        boite((l, p, 0.05), c, (x + g.uniform(-0.012, 0.012), y, 0.03 + i * 0.054), (0, 0, a + g.uniform(-2.5, 2.5)), bord=0.018)
    z = 0.03 + n * 0.054
    f = matiere(BLEU, 0.5)
    boite((l + 0.03, 0.035, z + 0.01), f, (x, y, z / 2), (0, 0, a), bord=0.008)
    boite((0.035, p + 0.03, z + 0.01), f, (x, y, z / 2), (0, 0, a), bord=0.008)
    return z


bord = LK / 2
if TEL:
    pile(-1.38, -1.05, 6, 8, 1, 0.6, 0.44)
    pile(1.42, -1.0, 9, -10, 2, 0.6, 0.44)
else:
    pile(-(bord + 0.42), -0.75, 11, 9, 1)
    pile(-(bord + 0.86), -1.15, 5, -14, 3)
    # Le tourniquet de cartes postales, à droite.
    tx, ty = bord + 0.52, -0.45
    tour([(0, 0), (0.3, 0), (0.3, 0.05), (0.05, 0.09), (0.035, 0.2), (0.035, 2.25), (0.07, 2.3), (0, 2.37)], matiere("#ff5a6e", 0.3, vernis=0.5), (tx, ty, 0))
    cartes = ["#ffd21f", "#7fd0ff", "#ff8fae", "#8ee0b4", "#ffb25e", "#b9a3ff"]
    for j in range(4):
        for q in range(6):
            a = math.radians(q * 60 + 30 + j * 0)
            px, py = tx + 0.23 * math.cos(a), ty + 0.23 * math.sin(a)
            r = (-8, 0, math.degrees(a) + 90)
            z = 0.62 + j * 0.44
            M = Matrix.LocRotScale(Vector((px, py, z)), Euler([math.radians(v) for v in r]), None)
            boite((0.25, 0.02, 0.34), matiere("#fff8ee", 0.5), M.translation, r, bord=0.007)
            boite((0.2, 0.02, 0.2), matiere(cartes[(q + j * 2) % 6], 0.4, vernis=0.3), M @ Vector((0, -0.012, 0.04)), r, bord=0.006)
            sphere(0.045, matiere(cartes[(q + j * 2 + 3) % 6], 0.4), M @ Vector((0.03, -0.026, 0.05)), r, (1, 0.3, 1))
            tube([M @ Vector((-0.13, -0.03, -0.14)), M @ Vector((0.13, -0.03, -0.14))], 0.013, matiere("#ff5a6e", 0.3, vernis=0.5))

# ---------------------------------------------------------------- la lumière : le kiosque éclaire le trottoir, le soir fait le reste
zone((0, -1.5, HAUT + 0.6), (0, 0.2, BAS + HI * 0.3), 90 if TEL else 70, "#ffdca0", 2.0)
zone((0, -0.9, HAUT - 0.1), (0, -1.3, 0), 60, "#ffd08a", 2.4)
zone((-3.5, -8, 5.5), (0, 0, 2), 520 if TEL else 430, "#ffe9dc", 2.2)
zone((5, -4, 3), (0, 0, 2), 170, "#a9a2ff", 2.5)
zone((-4, 3.5, 6), (0, 0, 4), 420, "#ff9fc0", 2.5)
zone((0, 5, 9), (0, 13, 2.5), 1500, "#ff9fc0", 6)
L, H = (900, 1500) if TEL else (1600, 1200)
nom = "kiosque-tel" if TEL else "kiosque"
_taille(L, H)
E = []
for x, z in places:
    (x0, y0), (x1, y1) = voir((x - LU / 2, 0, z + HU / 2)), voir((x + LU / 2, 0, z - HU / 2))
    E.append([x0, y0, round(x1 - x0, 4), round(y1 - y0, 4)])
tirer(nom, L, H, places=[(0, -1.0, 0), (-1.2, -1.0, 0), (1.2, -1.0, 0)], lampe=(-3.5, -8, 5.5), emplacements=E, ech=0.5)
