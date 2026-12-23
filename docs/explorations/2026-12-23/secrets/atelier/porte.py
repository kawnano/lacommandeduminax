"""La porte secrète, derrière le Bazar : une ruelle, une lampe, un battant épais et son judas. Trois couches au même cadrage : mur, porte, volet."""
from commun import *

random.seed(11)
L, H = 10.0, 15.0
BX0, BX1, BZ0, BZ1 = -3.2, 3.2, 1.6, 12.05       # la baie, sur le plan y = 0
JX, JZ, JL, JH = 0.0, 9.1, 4.46, 1.5              # le judas
YP = 0.75                                          # le battant, au fond de l'embrasure
D = 26

scene("#3b3f9a", 0.4)
cadre(L, H, D, 7.6)

LAITON = matiere("#f5a52c", 0.26, metal=0.7, lueur=0.03)
FER = matiere("#4a5270", 0.42, metal=0.6)
FERF = matiere("#2f3550", 0.45, metal=0.55)
PIERRE = [matiere(c, 0.75, grain=0.3) for c in ("#8a86b8", "#7d79ad", "#9691c2")]
BRIQUES = ("#4d3f86", "#433878", "#584894", "#3b3270", "#61498f")
FLECHE = 0.75  # l'arc de la porte


def arc(dx=0.0, n=24):
    """Le haut de la baie : un arc surbaissé, élargi de `dx`."""
    a = (BX1 - BX0) / 2
    R = (a * a + FLECHE * FLECHE) / (2 * FLECHE)
    c = BZ1 - R
    t = math.asin(a / R)
    return [((R + dx) * math.sin(t - 2 * t * i / n), c + (R + dx) * math.cos(t - 2 * t * i / n)) for i in range(n + 1)]


ZN = arc()[0][1]  # la naissance de l'arc
RA = ((BX1 - BX0) ** 2 / 4 + FLECHE ** 2) / (2 * FLECHE)
CA = BZ1 - RA


# ---------------------------------------------------------------- le mur
def dans_baie(x, z, l):
    if z < 0.6:
        return False
    m = 0.62  # sous l'encadrement
    if x + l < BX0 - m + 0.3 or x - l > BX1 + m - 0.3:
        return False
    return z < ZN or math.hypot(x, z - CA) < RA + m


def mur():
    mur_de_briques(-6.3, 6.3, 0.4, 16.6, 0.0, BRIQUES, 0.98, 0.46, trou=dans_baie, hasard=0.05, bord=0.08)
    pts = [(-7, -1), (-7, 18), (7, 18), (7, -1)]
    baie = [(BX1 + 0.35, 0.2)] + [(x * 1.1, z + 0.35) for x, z in arc()] + [(BX0 - 0.35, 0.2)]
    forme(pts, 0.3, matiere("#1d1740", 0.9), (0, 0.45, 0), bord=0, trous=[baie])
    # l'encadrement de pierre
    z, i = BZ0, 0
    while z < ZN - 0.1:
        h = min(1.02, ZN - z)
        for c in (-1, 1):
            l = 0.95 if (i + (c > 0)) % 2 else 0.72
            boite((l, 1.15, h - 0.04), random.choice(PIERRE), (c * (BX1 + l / 2), 0.3, z + h / 2), bord=0.09)
        z += h
        i += 1
    n = 9
    t = math.asin((BX1) / RA) * 1.09
    for i in range(n):
        a = -t + 2 * t * (i + 0.5) / n
        cle = i == n // 2
        h = 1.35 if cle else 0.95
        w = 2 * t * RA / n * 1.03
        k = w / 2 / RA * (RA + h)
        forme([(-w / 2 + 0.02, 0), (w / 2 - 0.02, 0), (k - 0.02, h), (-k + 0.02, h)], 1.4 if cle else 1.15, PIERRE[2] if cle else random.choice(PIERRE), (RA * math.sin(a), 0.2 if cle else 0.3, CA + RA * math.cos(a)), (90, math.degrees(a), 0), 0.07)
    # le seuil
    boite((8.0, 2.4, 0.5), PIERRE[0], (0, -0.1, BZ0 - 0.25), bord=0.1)
    for c in (-1, 1):  # derrière les joints, du noir
        boite((0.6, 0.6, ZN - BZ0 + 1), matiere("#1d1740", 0.9), (c * (BX1 + 0.42), 0.35, (ZN + BZ0) / 2), bord=0)

    # les pavés
    for j in range(9):
        y = -5.6 + j * 0.78
        for i in range(-10, 11):
            boite((0.92, 0.72, 0.4), matiere(random.choice(("#4c4a86", "#413f78", "#575493", "#45448a")), 0.5, vernis=0.15), (i * 0.98 + (0.49 if j % 2 else 0), y, 0.93 + random.uniform(-0.04, 0.04)), (random.uniform(-2, 2), random.uniform(-2, 2), 0), bord=0.14)
    boite((14, 8, 0.2), matiere("#1a1738", 0.9), (0, -2.6, 0.9), bord=0)

    # la gouttière
    x = -4.45
    tube([(x, -0.45, 17), (x, -0.45, 1.85), (x, -0.62, 1.5), (x + 0.1, -1.05, 1.35)], 0.24, matiere("#2f8f8a", 0.35, metal=0.4, vernis=0.4))
    for z in (4.4, 8.4, 12.6):
        cylindre(0.33, 0.24, LAITON, (x, -0.45, z), bord=0.05)
        boite((0.8, 0.16, 0.16), FER, (x, -0.2, z), bord=0.03)

    # la poubelle
    def poubelle():
        m = matiere("#8d97b8", 0.32, metal=0.6)
        tour([(0, 0), (0.62, 0), (0.66, 0.06), (0.76, 1.7), (0.82, 1.74), (0.82, 1.84), (0, 1.84)], m, bord=0.02)
        for i in range(18):
            a = math.tau * i / 18
            boite((0.07, 0.05, 1.35), m, (0.715 * math.cos(a), 0.715 * math.sin(a), 0.88), (0, 0, math.degrees(a) + 90), bord=0.02)
        tour([(0.9, 0), (0.92, 0.08), (0.8, 0.2), (0.45, 0.36), (0, 0.42)], m, (0.05, 0, 1.84), (0, 6, 0), bord=0.02)
        tube([(-0.22, 0, 2.2), (-0.2, 0, 2.42), (0.24, 0, 2.38), (0.26, 0, 2.18)], 0.055, m, lisse=True)
    groupe(poubelle, (4.35, -1.1, 1.12), (0, 0, 20), 0.95)

    # la lampe en col de cygne
    def lampe():
        z = 14.05
        cylindre(0.3, 0.16, LAITON, (0, -0.1, z + 0.15), (90, 0, 0), bord=0.05)
        tube([(0, -0.1, z + 0.15), (0, -0.9, z + 0.4), (0, -1.75, z + 0.3), (0, -1.95, z - 0.1)], 0.075, LAITON, lisse=True)
        v = matiere("#138a63", 0.2, vernis=0.8)
        o = tour([(1.0, -0.72), (0.9, -0.5), (0.55, -0.22), (0.26, -0.1), (0.2, 0.08), (0, 0.12)], v, (0, -1.95, z - 0.15), bord=0)
        s = o.modifiers.new("e", "SOLIDIFY")
        s.thickness = 0.05
        tore(1.0, 0.05, LAITON, (0, -1.95, z - 0.87))
        sphere(0.36, matiere("#ffc066", lueur=6), (0, -1.95, z - 0.78)).visible_shadow = False
    lampe()


# ---------------------------------------------------------------- le battant
def battant():
    VERT = [bois(c, 0.82, 0.55, 0.12, "z", 0.32) for c in ("#1a8a60", "#157852", "#1f966a")]
    e = 0.5
    n = 5
    l = (BX1 - BX0 + 0.3) / n
    fente = [(JX - JL / 2 - 0.12, JZ - JH / 2 - 0.12), (JX + JL / 2 + 0.12, JZ - JH / 2 - 0.12), (JX + JL / 2 + 0.12, JZ + JH / 2 + 0.12), (JX - JL / 2 - 0.12, JZ + JH / 2 + 0.12)]
    haut = lambda x: CA + math.sqrt((RA + 0.12) ** 2 - x * x)
    f0, f1 = fente[0][0], fente[1][0]
    for i in range(n):  # les planches, coupées là où passe le judas
        x0, x1 = BX0 - 0.15 + i * l + 0.02, BX0 - 0.15 + (i + 1) * l - 0.02
        dessus = [(x1 - (x1 - x0) * k / 6, haut(x1 - (x1 - x0) * k / 6)) for k in range(7)]
        zb, zh = fente[0][1], fente[2][1]
        m = VERT[i % 3]
        a, b = max(x0, f0), min(x1, f1)
        if b <= a:
            forme([(x0, BZ0 - 0.1), (x1, BZ0 - 0.1)] + dessus, e, m, (0, YP, 0), bord=0.07)
            continue
        forme([(x0, BZ0 - 0.1), (x1, BZ0 - 0.1), (x1, zb), (x0, zb)], e, m, (0, YP, 0), bord=0.07)
        forme([(x0, zh), (x1, zh)] + dessus, e, m, (0, YP, 0), bord=0.07)
        if a > x0:
            boite((a - x0, e, zh - zb + 0.1), m, ((a + x0) / 2, YP, JZ), bord=0.03)
        if b < x1:
            boite((x1 - b, e, zh - zb + 0.1), m, ((x1 + b) / 2, YP, JZ), bord=0.03)

    # derrière les joints, une planche sombre
    forme([(BX0 - 0.1, BZ0), (BX1 + 0.1, BZ0)] + [(x, z + 0.02) for x, z in arc()], 0.06, matiere("#06281e", 0.8), (0, YP + 0.1, 0), bord=0, trous=[fente])

    # le cadre du judas
    c = 0.26
    ext = lambda d, r: [(sx * (JL / 2 + d - r) + r * math.cos(a), sz * (JH / 2 + d - r) + r * math.sin(a)) for sx, sz, a0 in ((1, 1, 0), (-1, 1, 90), (-1, -1, 180), (1, -1, 270)) for a in (math.radians(a0 + 15 * k) for k in range(7))]
    forme(ext(c, 0.3), 0.34, LAITON, (JX, YP - e / 2 - 0.06, JZ), bord=0.08, trous=[ext(0.0, 0.12)])
    forme(ext(0.14, 0.12), e, LAITON, (JX, YP, JZ), bord=0.02, trous=[ext(0.0, 0.12)])
    for sx in (-1, 1):
        for sz in (-1, 1):
            sphere(0.075, FERF, (JX + sx * (JL / 2 + 0.1), YP - e / 2 - 0.25, JZ + sz * (JH / 2 + 0.1)), taille=(1, 0.5, 1))

    yf = YP - e / 2 - 0.05
    clou = lambda x, z, r=0.13: tour([(r, 0), (r * 0.95, r * 0.35), (r * 0.6, r * 0.75), (0, r * 0.95)], FER, (x, yf - 0.05, z), (90, 0, 0), cotes=32)
    # les pentures
    for z in (3.35, 6.45, 10.85):
        q = [(BX0 - 0.1, -0.27), (1.35, -0.2), (1.62, -0.42), (2.05, -0.3), (2.45, 0), (2.05, 0.3), (1.62, 0.42), (1.35, 0.2), (BX0 - 0.1, 0.27)]
        forme(q, 0.15, FERF, (0, yf, z), bord=0.05)
        for x in (-2.75, -1.9, -0.95, 0.0, 0.95, 1.85):
            clou(x, z)
    # les clous
    for z in (1.97, 4.6, 7.6):
        for i in range(n):
            x = BX0 - 0.15 + (i + 0.5) * l
            if not (z == 4.6 and x > 1.6):
                clou(x, z, 0.1)
    boite((BX1 - BX0 + 0.2, 0.12, 0.74), LAITON, (0, yf, BZ0 + 0.36), bord=0.04)  # la plaque du bas

    # l'anneau
    def anneau():
        cylindre(0.46, 0.16, LAITON, (0, 0, 0), (90, 0, 0), bord=0.05)
        sphere(0.24, LAITON, (0, -0.14, 0.02))
        tore(0.62, 0.115, LAITON, (0, -0.26, -0.6), (82, 0, 0))
        for k in range(4):
            sphere(0.05, FERF, (0.35 * math.cos(math.tau * (k + 0.5) / 4), -0.1, 0.35 * math.sin(math.tau * (k + 0.5) / 4)))
    groupe(anneau, (2.05, yf, 5.25), taille=1.15)
    # la serrure
    forme([(0.26 * math.cos(math.tau * k / 24), 0.36 * math.sin(math.tau * k / 24)) for k in range(24)], 0.12, LAITON, (2.05, yf, 2.62), bord=0.04)
    cylindre(0.075, 0.1, "#0a0a14", (2.05, yf - 0.06, 2.64), (90, 0, 0))
    boite((0.07, 0.1, 0.22), "#0a0a14", (2.05, yf - 0.06, 2.5), bord=0.01)


# ---------------------------------------------------------------- la plaque qui ferme le judas, derrière le battant
VL, VH = JL + 0.7, JH + 0.6


def volet():
    y = YP + 0.42
    k = (D + y) / D  # plus loin, donc un peu plus grand pour couvrir pareil
    m = matiere("#7c88ab", 0.34, metal=0.65)
    boite((VL * k, 0.1, VH * k), m, (JX, y, 7.6 + (JZ - 7.6) * k), bord=0.04)
    for i in range(5):
        boite((VL * k - 0.5, 0.08, 0.09), m, (JX, y - 0.07, 7.6 + (JZ - 7.6) * k + (i - 2) * 0.27), bord=0.035)
    for c in (-1, 1):
        for d in (-1, 1):
            sphere(0.09, FERF, (JX + c * 1.85, y - 0.07, 7.6 + (JZ - 7.6) * k + d * 0.4), taille=(1, 0.6, 1))


M = poses(mur)
P = poses(battant)
V = poses(volet)

# ---------------------------------------------------------------- la lumière : la lampe chaude au-dessus, la nuit bleue sur les côtés
projecteur((0, -4.2, 14.5), (0, 0.4, 5.6), 2600, "#ffcf92", 74, 0.85, 0.5)
ampoule((0, -2.0, 13.0), 170, "#ffc27a", 0.35)
zone((-7, -11, 12), (0, 0, 7), 780, "#a9b6ff", 4)
zone((3, -14, 4), (0, 0, 6), 800, "#ffe2c4", 4)
zone((7.5, -3, 9), (3, 0, 7), 120, "#ff7ad0", 1.6)

quoi = [a for a in sys.argv[1:] if a in ("mur", "porte", "volet")] or ["mur", "porte", "volet"]
vis = lambda l, v: [setattr(o, "hide_render", not v) for o in l]
if "mur" in quoi:
    vis(P, False), vis(V, False)
    calculer("mur", 1000, 1500, True, grains=48, brouillon=0.5, seulement=M)
    vis(P, True), vis(V, True)
if "porte" in quoi:
    calculer("porte", 1000, 1500, True, grains=48, brouillon=0.5, seulement=P, maxi=110)
if "volet" in quoi:  # sans l'ombre du battant : la plaque glisse, cette ombre la suivrait
    vis(M, False), vis(P, False)
    calculer("volet", 1000, 1500, True, grains=32, brouillon=0.5, seulement=V, maxi=40)
