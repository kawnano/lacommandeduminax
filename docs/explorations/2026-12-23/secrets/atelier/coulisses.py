"""Derrière le rideau de The Jungles : le mur des coulisses (2200 x 1300), un pan de rideau (1100 x 1300, l'autre est son miroir) et sa frise (2200 x 300)."""
from commun import *

random.seed(12)
VELOURS, OR = "#24439c", "#f5c25a"


def drape(x0, x1, z0, z1, y, m, plis=1.05, creux=0.3, phase=0.0, bas=None):
    """Un pan de tissu ; `bas(u)` : la hauteur de son bord, de gauche à droite."""
    nx, nz = 220, 50
    v = []
    for j in range(nz + 1):
        for i in range(nx + 1):
            u = i / nx
            b = bas(u) if bas else z0
            a = (x0 + (x1 - x0) * u) / plis * math.tau + phase
            v.append((x0 + (x1 - x0) * u, y + creux * (math.sin(a) + 0.28 * math.sin(2.3 * a + 1)) * (1 - 0.25 * j / nz), b + (z1 - b) * j / nz))
    f = [(j * (nx + 1) + i, j * (nx + 1) + i + 1, (j + 1) * (nx + 1) + i + 1, (j + 1) * (nx + 1) + i) for j in range(nz) for i in range(nx)]
    me = bpy.data.meshes.new("drape")
    me.from_pydata(v, [], f)
    return maille(me, m, (0, 0, 0), (0, 0, 0), 1)


def mur():
    L, H, SOL = 22.0, 13.0, 3.0
    scene("#4a3f7a", 0.45)
    cadre(L, H, 26, 6.2)
    LAITON, NOYER = matiere("#f5a52c", 0.26, metal=0.7, lueur=0.03), bois("#9a5a30", 0.74, 0.45, 0.2, "x")
    mur_de_briques(-13, 13, SOL - 0.4, H + 1.5, 2.6, ("#6b3f63", "#7a4870", "#5d3758", "#83507a"), l=1.15, h=0.52)
    boite((30, 0.2, 16), "#1c1226", (0, 3.15, 6), bord=0)
    for i in range(-14, 15):  # le plancher, vers nous
        boite((0.96, 26, 0.3), bois(("#b0703c", "#a4642f", "#bd7d48")[i % 3], 0.8, 0.45, 0.2, "y"), (i, -10.3, SOL - 0.15), bord=0.03)
    boite((30, 0.2, 0.55), NOYER, (0, 2.3, SOL + 0.27), bord=0.06)

    def miroir():
        boite((4.6, 0.35, 3.5), NOYER, bord=0.2)
        boite((3.7, 0.1, 2.6), matiere("#9cc3e2", 0.32, metal=0.7), (0, -0.18, 0), bord=0.03)
        for i in range(7):
            for z in (-1.52, 1.52):
                sphere(0.17, matiere("#ffe0a0", lueur=5), (-1.95 + i * 0.65, -0.26, z)).visible_shadow = False
        for z in (-0.85, -0.2, 0.45, 1.05):
            for x in (-2.08, 2.08):
                sphere(0.17, matiere("#ffe0a0", lueur=5), (x, -0.26, z)).visible_shadow = False
    groupe(miroir, (0, 2.2, 9.3))
    ampoule((0, 0.6, 9.3), 260, "#ffd9a0", 1.2).visible_glossy = False  # pas de boule dans le miroir

    def portant():
        for x in (-1.9, 1.9):
            tube([(x, 0, 0.15), (x, 0, 4.7)], 0.08, LAITON)
            tube([(x, -0.6, 0.15), (x, 0.6, 0.15)], 0.08, LAITON)
        tube([(-2.05, 0, 4.7), (2.05, 0, 4.7)], 0.09, LAITON)
        for i, c in enumerate(("#d8392b", "#f2bf3d", "#2f9a57", "#7a4fd0", "#f07ab0", "#2f8fd0", "#e8803a")):
            x = -1.5 + i * 0.5
            o = tour([(0.1, 4.45), (0.3, 4.2), (0.36, 3.6), (0.42, 2.5), (0.55, 1.2), (0.5, 1.15), (0, 1.2)], matiere(c, 0.75, grain=0.2), (x, 0, 0))
            o.scale = (0.62, 1.15, 1)
            tore(0.12, 0.025, LAITON, (x, 0, 4.62), (0, 90, 0))
    groupe(portant, (6.6, 0.9, SOL), (0, 0, -8))

    def malle(l, h, c):
        boite((l, 1.5, h), matiere(c, 0.55, grain=0.15), (0, 0, h / 2), bord=0.12)
        for x in (-l * 0.32, l * 0.32):
            boite((0.2, 1.58, h + 0.05), NOYER, (x, 0, h / 2), bord=0.04)
        boite((0.4, 0.14, 0.42), LAITON, (0, -0.78, h * 0.62), bord=0.05)
    groupe(lambda: malle(3.4, 1.7, "#c0392f"), (-6.9, 0.8, SOL), (0, 0, 7))
    groupe(lambda: malle(2.4, 1.3, "#2b8c86"), (-7.1, 0.9, SOL + 1.72), (0, 0, -6))
    for x, z in ((-3.7, 8.4), (3.8, 7.6), (-9.9, 7.2), (9.9, 8.2)):  # les sacs de sable
        tube([(x, 0.9, z), (x, 0.9, H + 2)], 0.05, matiere("#e0c08a", 0.9))
        o = tour([(0.12, 0.35), (0.5, 0.1), (0.62, -0.5), (0.5, -1.05), (0, -1.15)], matiere("#c9a062", 0.95, grain=0.5), (x, 0.9, z))
        tore(0.15, 0.06, matiere("#8d5a2c", 0.9), (x, 0.9, z + 0.33))
    zone((0, -13, 14), (0, 0, 5), 1500, "#ffe2bd", 6)
    projecteur((-5, -6, 12.8), (-1, 0, SOL), 1700, "#ffd79c", 50, 0.6, 0.6)
    projecteur((5, -6, 12.8), (1, 0, SOL), 1700, "#ffd79c", 50, 0.6, 0.6)
    zone((-13, -6, 7), (-3, 0, 5), 420, "#7f8cff", 3)
    zone((13, -6, 7), (3, 0, 5), 380, "#ff8fb8", 3)
    calculer("coulisses", 2200, 1300, grains=34, brouillon=0.42)
    repere(f"le sol : z {SOL}, soit y {round((H - SOL) * 100)} au mur du fond ; milieu du plancher y = 1120")


def lumiere_rideau(l, h):
    zone((-l * 0.6, -9, h * 0.8), (0, 0, h * 0.4), 1100, "#dfe6ff", 5)
    zone((l * 0.6, -9, h * 0.4), (0, 0, h * 0.4), 420, "#8f9dff", 4)


def pan():
    scene("#6a78c8", 0.5)
    cadre(11, 13, 40)
    drape(-5.7, 5.35, 0.25, 14, 0, matiere(VELOURS, 0.6, grain=0.1), 1.25, 0.34)
    drape(-5.7, 5.35, 0.12, 0.55, -0.05, matiere(OR, 0.45, metal=0.4), 1.25, 0.34)
    lumiere_rideau(11, 13)
    calculer("rideau-pan", 1100, 1300, True, grains=30, maxi=70, brouillon=0.42)


def frise():
    scene("#8a7ab0", 0.6)
    cadre(22, 3, 40)
    n = 6
    creme, or_ = matiere("#f3d79a", 0.6), matiere(OR, 0.3, metal=0.7, lueur=0.05)
    for i in range(n):
        x0 = -11.4 + i * 3.8
        for k in range(5):  # les plis tombent en arc
            pts = [(x0 + 3.8 * t / 24, -0.25 - 0.1 * k, 2.7 - k * 0.12 - (0.35 + 0.42 * k) * math.sin(math.pi * t / 24)) for t in range(25)]
            tube(pts, 0.26, creme, lisse=True)
        pts = [(x0 + 3.8 * t / 24, -0.72, 2.15 - 1.78 * math.sin(math.pi * t / 24)) for t in range(25)]
        tube(pts, 0.09, or_, lisse=True)
        for t in range(1, 24, 2):
            x, y, z = pts[t]
            sphere(0.09, or_, (x, y, z - 0.18), taille=(0.8, 0.8, 1.6))
        sphere(0.26, or_, (x0, -0.8, 2.35))
    boite((24, 0.6, 0.7), or_, (0, -0.4, 3.0), bord=0.1)
    for x in (-8, 0, 8):
        zone((x, -9, 7), (x * 0.8, 0, 1.5), 420, "#fff0d6", 5)
    calculer("rideau-frise", 2200, 300, True, grains=30, maxi=60, brouillon=0.42)


for f in (mur, pan, frise):
    if not {"mur", "pan", "frise"} & set(sys.argv) or f.__name__ in sys.argv:
        f()
