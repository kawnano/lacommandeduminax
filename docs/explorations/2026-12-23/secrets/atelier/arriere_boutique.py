"""L'arrière-boutique du Dealer : une lampe verte, un rideau, des étagères qui attendent leurs objets, un comptoir. `large` : la version ordinateur."""
from commun import *

random.seed(8)
LARGE = "large" in sys.argv[1:]
if LARGE:
    L, H, PLANCHES, COMPTOIR = 22.0, 13.0, (9.7, 7.25, 4.8), 3.3
    MEUBLES = [(-9.9, -3.5), (3.5, 9.9)]
    HAUT_MEUBLE, RIDEAU, LAMPE = 12.0, (3.3, 10.9), 10.6
else:
    L, H, PLANCHES, COMPTOIR = 10.0, 18.0, (14.1, 11.65, 9.2), 3.7
    MEUBLES = [(-4.45, 4.45)]
    HAUT_MEUBLE, RIDEAU, LAMPE = 16.5, (4.9, 8.9), 16.55
D = 24
OEIL = PLANCHES[1] + 0.6 if not LARGE else 7.0
scene("#5a3a6e", 0.4)
cadre(L, H, D, OEIL)

LAITON = matiere("#f5a52c", 0.26, metal=0.7, lueur=0.03)
FER = matiere("#4a5270", 0.4, metal=0.6)
NOYER, NOYER_Z = bois("#a85c2a", 0.74, 0.4, 0.3, "x"), bois("#a85c2a", 0.74, 0.4, 0.3, "z")
MIEL = bois("#d08a44", 0.78, 0.42, 0.3, "x")
CAISSE, CAISSE_Z = bois("#cf9650", 0.78, 0.55, 0.1, "x"), bois("#b87f3e", 0.78, 0.55, 0.1, "z")
DOS = [bois(c, 0.8, 0.6, 0.05, "z") for c in ("#5e3055", "#552b4e", "#68365d")]
YM = 1.9  # le mur

# ---------------------------------------------------------------- le mur de planches
x = -L / 2 - 1.5
while x < L / 2 + 1.5:
    l = random.uniform(0.9, 1.1)
    boite((l - 0.03, 0.2, H + 4), random.choice(DOS), (x + l / 2, YM + 0.1, H / 2), bord=0.05)
    x += l
boite((L + 6, 0.2, H + 4), "#1a0e1e", (0, YM + 0.25, H / 2), bord=0)
boite((L + 4, 0.7, 0.5), NOYER, (0, YM - 0.2, H - 0.1), bord=0.1)


# ---------------------------------------------------------------- les étagères
def drape(x0, x1, z0, z1, y, m, plis=1.05, creux=0.3, serre=None, phase=0.0):
    """Un pan de velours ; `serre` = (x, z) : tiré vers là par une embrasse."""
    nx, nz = 170, 60
    v = []
    for j in range(nz + 1):
        z = z0 + (z1 - z0) * j / nz
        for i in range(nx + 1):
            u = i / nx
            x = x0 + (x1 - x0) * u
            k = 1.0
            if serre:
                sx, sz = serre
                k = 1 - 0.72 * math.exp(-((z - sz) / ((z1 - z0) * (0.3 if z > sz else 0.16))) ** 2)
                x = sx + (x - sx) * k
            a = (x0 + (x1 - x0) * u) / plis * math.tau + phase
            p = creux * (math.sin(a) + 0.28 * math.sin(2.3 * a + 1)) * (0.75 + 0.25 * j / nz) * (0.6 + 0.4 * k)
            v.append((x, y + p - (1 - k) * 0.12, z))
    f = [(j * (nx + 1) + i, j * (nx + 1) + i + 1, (j + 1) * (nx + 1) + i + 1, (j + 1) * (nx + 1) + i) for j in range(nz) for i in range(nx)]
    me = bpy.data.meshes.new("drape")
    me.from_pydata(v, [], f)
    return maille(me, m, (0, 0, 0), (0, 0, 0), 1)


def meuble(x0, x1):
    p, y = 2.0, 0.9  # profondeur, milieu
    bas = 0.0 if LARGE else PLANCHES[-1] - 0.35
    boite((x1 - x0 - 0.3, 0.1, HAUT_MEUBLE - bas), matiere("#3a1830", 0.75), ((x0 + x1) / 2, y + p / 2 - 0.05, (HAUT_MEUBLE + bas) / 2), bord=0)
    n = round((x1 - x0) / 1.05)
    for i in range(n):
        l = (x1 - x0 - 0.4) / n
        boite((l - 0.04, 0.1, HAUT_MEUBLE - bas - 0.2), matiere(("#6b3352", "#612e4b", "#753a5a")[i % 3], 0.65, grain=0.1), (x0 + 0.2 + (i + 0.5) * l, y + p / 2 - 0.12, (HAUT_MEUBLE + bas) / 2), bord=0.03)
    for x in (x0 + 0.17, x1 - 0.17):
        boite((0.36, p, HAUT_MEUBLE - bas), NOYER_Z, (x, y, (HAUT_MEUBLE + bas) / 2), bord=0.07)
        boite((0.44, 0.1, HAUT_MEUBLE - bas), NOYER_Z, (x, y - p / 2, (HAUT_MEUBLE + bas) / 2), bord=0.045)
    for z in PLANCHES:
        boite((x1 - x0 - 0.3, p + 0.02, 0.26), MIEL, ((x0 + x1) / 2, y - 0.02, z - 0.13), bord=0.07)
        for c, x in ((1, x0 + 0.36), (-1, x1 - 0.36)) if LARGE or z != PLANCHES[-1] else ():
            forme([(0, 0), (c * 0.5, 0), (c * 0.42, -0.1), (c * 0.14, -0.2), (c * 0.08, -0.5), (0, -0.55)], 0.14, NOYER, (x, y - p / 2 + 0.2, z - 0.26), bord=0.03)
    boite((x1 - x0 + 0.35, p + 0.35, 0.3), NOYER, ((x0 + x1) / 2, y - 0.02, HAUT_MEUBLE), bord=0.1)
    boite((x1 - x0 + 0.1, p + 0.15, 0.24), MIEL, ((x0 + x1) / 2, y - 0.02, HAUT_MEUBLE - 0.25), bord=0.08)


for a, b in MEUBLES:
    meuble(a, b)

# ---------------------------------------------------------------- le rideau derrière le Dealer
VELOURS = matiere("#b3203f", 0.62)
rl, rz = RIDEAU
if LARGE:
    drape(-rl, 0.12, -0.5, rz, 1.35, VELOURS)
    drape(-0.12, rl, -0.5, rz, 1.28, VELOURS, phase=1.2)
    tube([(-rl - 0.1, 1.15, rz + 0.02), (rl + 0.1, 1.15, rz + 0.02)], 0.1, LAITON)
    for i in range(13):
        tore(0.17, 0.045, LAITON, (-rl + 0.25 + i * (2 * rl - 0.5) / 12, 1.15, rz), (0, 90, 0))
    boite((2 * rl + 0.5, 0.9, 0.5), NOYER, (0, 1.35, rz + 0.75), bord=0.1)
else:
    drape(-rl, 0.12, -0.5, rz - 0.35, 1.25, VELOURS)
    drape(-0.12, rl, -0.5, rz - 0.35, 1.18, VELOURS, phase=1.2)
    tube([(-rl - 0.3, 0.95, rz - 0.42), (rl + 0.3, 0.95, rz - 0.42)], 0.09, LAITON)
    for i in range(17):
        tore(0.16, 0.04, LAITON, (-rl + 0.3 + i * (2 * rl - 0.6) / 16, 0.95, rz - 0.45), (0, 90, 0))


# ---------------------------------------------------------------- caisses et coffre
def caisse(l, h, p=1.0, ouverte=False):
    boite((l - 0.14, p - 0.14, h - 0.1), matiere("#5a2f1c", 0.8), bord=0.03)
    n = max(2, round(h / 0.42))
    for i in range(n):
        boite((l, p, h / n - 0.05), CAISSE, (0, 0, -h / 2 + (i + 0.5) * h / n), bord=0.045)
    for c in (-1, 1):
        boite((0.2, p + 0.12, h + 0.03), CAISSE_Z, (c * (l / 2 - 0.13), 0, 0), bord=0.045)
        for z in (-1, 1):
            sphere(0.045, FER, (c * (l / 2 - 0.13), -p / 2 - 0.06, z * (h / 2 - 0.2)), taille=(1, 0.5, 1))


def coffre(t=1.9):
    m = matiere("#3f78a8", 0.35, metal=0.25, vernis=0.4)
    boite((t, 1.3, t), m, bord=0.16)
    boite((t * 0.8, 0.12, t * 0.8), matiere("#4d8abd", 0.35, metal=0.25, vernis=0.4), (0, -0.66, 0), bord=0.05)
    for z in (-1, 1):
        cylindre(0.09, 0.3, LAITON, (-t * 0.42, -0.7, z * t * 0.24), bord=0.03)
    cylindre(t * 0.17, 0.2, LAITON, (0.02 * t, -0.76, t * 0.1), (90, 0, 0), bord=0.05)
    cylindre(t * 0.1, 0.3, matiere("#d9c9a4", 0.5), (0.02 * t, -0.78, t * 0.1), (90, 0, 0), bord=0.04)
    for i in range(12):
        a = math.tau * i / 12
        sphere(0.02 * t, FER, (0.02 * t + t * 0.137 * math.cos(a), -0.87, t * 0.1 + t * 0.137 * math.sin(a)))
    for i in range(3):
        a = math.pi * i / 3 + 0.35
        tube([(0.02 * t - 0.17 * t * math.cos(a), -0.84, -t * 0.2 - 0.17 * t * math.sin(a)), (0.02 * t + 0.17 * t * math.cos(a), -0.84, -t * 0.2 + 0.17 * t * math.sin(a))], 0.024 * t, LAITON)
        for s in (-1, 1):
            sphere(0.036 * t, LAITON, (0.02 * t + s * 0.17 * t * math.cos(a), -0.84, -t * 0.2 + s * 0.17 * t * math.sin(a)))
    cylindre(0.05 * t, 0.25, LAITON, (0.02 * t, -0.8, -t * 0.2), (90, 0, 0), bord=0.03)


def tapis(r=0.42, long=3.2, c="#2f8f8a", c2="#ffcf6a"):
    """Un tapis roulé, debout."""
    cylindre(r, long, matiere(c, 0.85, grain=0.3), (0, 0, long / 2), bord=0.08)
    for z in (0.3, long - 0.3):
        cylindre(r + 0.012, 0.16, matiere(c2, 0.85, grain=0.3), (0, 0, z), bord=0.02)
    cylindre(r + 0.02, 0.12, matiere("#c98a4a", 0.8), (0, 0, long * 0.55), bord=0.03)


if LARGE:
    groupe(lambda: caisse(1.7, 0.72, 1.1), (-8.3, 0.7, HAUT_MEUBLE + 0.52), (0, 0, 6))
    groupe(lambda: caisse(1.3, 0.6, 1.1), (5.0, 0.7, HAUT_MEUBLE + 0.45), (0, 0, -7))
    groupe(lambda: coffre(2.0), (-2.45, 0.1, COMPTOIR + 1.35), (0, 0, 12))
    groupe(lambda: caisse(2.2, 2.6, 1.3), (-2.4, 0.2, COMPTOIR - 0.95), (0, 0, 0))
    groupe(tapis, (2.75, 0.55, 2.6), (3, -6, 0), 1.15)
    groupe(lambda: tapis(0.36, 2.8, "#5a4fc0", "#ff9f6a"), (2.15, 0.2, 2.4), (3, 5, 0), 1.1)
else:
    groupe(lambda: caisse(2.3, 1.5, 1.3), (-3.75, 0.0, COMPTOIR + 0.35), (0, 0, 0))
    groupe(lambda: caisse(1.8, 1.15, 1.2), (-3.95, 0.0, COMPTOIR + 1.7), (0, 0, 9))
    groupe(lambda: caisse(2.4, 1.2, 1.3), (3.75, 0.0, COMPTOIR + 0.0), (0, 0, 0))
    groupe(lambda: coffre(1.85), (3.8, 0.0, COMPTOIR + 1.55), (0, 0, -12))


# ---------------------------------------------------------------- la lampe verte
def lampe(z, r):
    tube([(0, 0, z), (0, 0, H + 2)], 0.05, matiere("#1a1220", 0.6))
    cylindre(0.2 * r, 0.3 * r, LAITON, (0, 0, z + 0.62 * r), bord=0.05)
    o = tour([(r, -0.12 * r), (0.93 * r, 0.1 * r), (0.62 * r, 0.36 * r), (0.25 * r, 0.5 * r), (0.18 * r, 0.56 * r), (0, 0.58 * r)], matiere("#12a06a", 0.14, lueur=0.3, vernis=0.8), (0, 0, z), bord=0)
    s = o.modifiers.new("e", "SOLIDIFY")
    s.thickness = 0.05
    tore(r, 0.055, LAITON, (0, 0, z - 0.12 * r))
    sphere(0.27 * r, matiere("#ffd48a", lueur=6), (0, 0, z - 0.06 * r)).visible_shadow = False


RL = 1.35 if LARGE else 1.25
for o in poses(lambda: lampe(LAMPE, RL)):
    o.location.y -= 1.5
ampoule((0, -1.5, LAMPE - 0.35), 380 if LARGE else 300, "#ffcd85", 0.3)
halo((0, -1.6, LAMPE - 0.3), 2.6, "#ffc872", 0.34)

# Une guirlande de petites ampoules, le long du haut.
if LARGE:
    for x0, x1 in ((-10.6, -3.4), (3.4, 10.6)):
        pts = [(x0 + (x1 - x0) * i / 24, -0.35, HAUT_MEUBLE - 0.15 - 0.6 * abs(math.sin(math.pi * i / 8))) for i in range(25)]
        tube(pts, 0.03, "#1a1220", lisse=True)
        for i in (i for i in range(25) if i % 8 in (2, 4, 6)):
            p = pts[i]
            sphere(0.11, matiere(("#ffcf5a", "#ff6f5a", "#5fe0b0", "#6ab0ff")[i // 2 % 4], lueur=2.6), (p[0], p[1], p[2] - 0.13))


# ---------------------------------------------------------------- le comptoir : seul sur sa couche
def comptoir():
    yb = -4.2                                   # son bord avant
    k = (D + yb) / D
    zc = OEIL + (COMPTOIR - OEIL)               # le dessus, sur le plan y = 0 du personnage
    l = L + 4
    boite((l, 3.0, 0.34), NOYER, (0, yb + 1.5, zc - 0.17), bord=0.11)
    boite((l, 0.16, 0.1), LAITON, (0, yb + 0.02, zc - 0.42), bord=0.04)
    boite((l, 2.4, 6), NOYER, (0, yb + 1.65, zc - 3.3), bord=0)
    n = 4 if not LARGE else 8
    w = L * k / n
    for i in range(-1, n + 1):                  # les panneaux
        x = -L * k / 2 + (i + 0.5) * w
        boite((w - 0.42, 0.16, 2.3), MIEL, (x, yb + 0.42, zc - 1.95), bord=0.06)
        boite((w - 0.9, 0.2, 1.8), matiere("#1d6b4f", 0.6), (x, yb + 0.36, zc - 1.95), bord=0.08)
        for a in (-1, 1):
            for b in (-1, 1):
                sphere(0.06, LAITON, (x + a * (w / 2 - 0.31), yb + 0.33, zc - 1.95 + b * 1.05), taille=(1, 0.6, 1))
    boite((l, 0.3, 0.5), NOYER, (0, yb + 0.35, zc - 3.5), bord=0.08)
    # le sous-main de feutre
    f = 3.0 if not LARGE else 3.6
    boite((f * 2, 1.7, 0.05), matiere("#1f7a58", 0.85, grain=0.2), (0, yb + 1.35, zc + 0.02), bord=0.025)
    boite((f * 2 + 0.24, 1.94, 0.03), LAITON, (0, yb + 1.35, zc + 0.01), bord=0.012)


C = poses(comptoir)

# ---------------------------------------------------------------- la lumière
if LARGE:
    zone((0, -12, 15), (0, 0, 6), 1500, "#ffe0b8", 6)
    for c in (-1, 1):
        projecteur((c * 5, -5, 12.6), (c * 6.8, 1.2, 6.5), 1100, "#ffd296", 78, 0.9, 0.6)
    zone((-13, -7, 8), (-3, 0, 6), 380, "#9a7bff", 3)
    zone((13, -7, 7), (3, 0, 6), 300, "#5fd6c0", 3)
    zone((0, -9, 3), (0, 0, 7), 260, "#ffc890", 3)
else:
    zone((0, -13, 19), (0, 0, 10), 1500, "#ffe0b8", 5)
    projecteur((0, -6, 17.5), (0, 1.2, 11.0), 1300, "#ffd296", 74, 0.9, 0.6)
    zone((-9, -7, 9), (-1, 0, 8), 380, "#9a7bff", 3)
    zone((9, -7, 7), (1, 0, 7), 300, "#5fd6c0", 3)
    zone((0, -10, 4), (0, 0, 6), 420, "#ffc890", 3)
    projecteur((0, -5.5, 9.6), (0, 1.2, 6.2), 800, "#ffcf9a", 80, 0.9, 0.6)

w, h, s = round(L * 100), round(H * 100), "-large" if LARGE else ""
if "comptoir" not in sys.argv:
    calculer("arriere-boutique" + s, w, h, grains=34 if LARGE else 40, brouillon=0.42)
if "fond" not in sys.argv:
    calculer("comptoir" + s, w, h, True, grains=30, brouillon=0.42, seulement=C, maxi=110)
v = lambda z, y=0.0: round((H - (OEIL + (z - OEIL) * D / (D + y))) * 100)
repere(f"étagères, bord avant : {[v(z, -0.1) for z in PLANCHES]}, milieu de planche : {[v(z, 0.6) for z in PLANCHES]} ; comptoir, bord avant {v(COMPTOIR, -4.2)}, bord arrière {v(COMPTOIR, -1.2)} ; colonnes {[(round((L / 2 + a + 0.36) * 100), round((L / 2 + b - 0.36) * 100)) for a, b in MEUBLES]}")
