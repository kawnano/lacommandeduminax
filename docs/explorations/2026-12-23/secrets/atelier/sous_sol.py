"""Sous le plancher : ce qui fait tourner le site. Une cave en coupe, des engrenages, et au milieu le support d'une roue de hamster géante."""
from commun import *

random.seed(4)
L, H, SOL, AXE = 24.0, 10.5, 1.26, 5.18   # le sol à 88 %, l'axe de la roue à 532 px du haut
FOND = 3.0

scene("#2a5a78", 0.32)
cadre(L, H, 22)

CUIVRE = matiere("#e8743a", 0.24, metal=0.8, lueur=0.03)
CUIVRE2 = matiere("#c9562a", 0.3, metal=0.8)
LAITON = matiere("#f5a52c", 0.26, metal=0.7, lueur=0.04)
ACIER = matiere("#8fa3b8", 0.3, metal=0.7)
FER = matiere("#39445c", 0.4, metal=0.5)
ROUGE = matiere("#e0332a", 0.3, vernis=0.5)
CUIR = matiere("#6b3a22", 0.6)
POUTRE, POUTRE2 = bois("#a8662f", sens="y"), bois("#8f5327", sens="y")
MADRIER = bois("#9a5a2a", sens="x")
PLANCHE = [bois(c, sens="y", mat=0.55) for c in ("#c98a4a", "#b97a3e", "#d2965a")]
MONTANT = bois("#a4602c", sens="z")

# ---------------------------------------------------------------- le mur de pierre
mur_de_briques(-13.8, 13.8, SOL + 0.9, 10.6, FOND, ("#2d5262", "#27495a", "#345c69", "#213f52", "#3a6470"), 0.98, 0.5, bord=0.09, hasard=0.05)
boite((30, 0.2, 12), "#0d1c28", (0, FOND + 0.42, 5), bord=0)
for i in range(22):  # le soubassement, en gros blocs
    boite((1.28, 0.7, 0.95), matiere(random.choice(("#2f4c62", "#2a4459", "#35546a")), 0.8, grain=0.35), (-13.8 + i * 1.32, FOND + 0.1, SOL + 0.42), bord=0.12)

# ---------------------------------------------------------------- le plancher du site, vu en coupe
x = -13.0
while x < 13:
    l = random.uniform(0.85, 1.15)
    boite((l - 0.03, 6, 0.42), random.choice(PLANCHE), (x + l / 2, 1.2, H - 0.12), bord=0.05)
    x += l
for i in range(-7, 8):  # les solives, bout à la caméra
    boite((0.62, 5.2, 0.8), POUTRE if i % 2 else POUTRE2, (i * 1.72, 1.4, H - 0.72), bord=0.07)
    for c in (-1, 1):
        sphere(0.06, FER, (i * 1.72 + c * 0.17, -1.2, H - 0.72), taille=(1, 0.5, 1))
boite((30, 0.8, 0.72), MADRIER, (0, FOND - 0.5, H - 1.42), bord=0.08)  # la poutre maîtresse
for x in (-10.9, -4.55, 4.55, 10.9):  # les poteaux et leurs jambes de force
    boite((0.62, 0.62, 8), MONTANT, (x, FOND - 0.45, 5), bord=0.08)
    boite((0.86, 0.86, 0.4), FER, (x, FOND - 0.45, SOL + 0.2), bord=0.06)
    for c in (-1, 1):
        boite((0.36, 0.36, 1.7), MONTANT, (x + c * 0.72, FOND - 0.45, H - 2.3), (0, c * 45, 0), bord=0.05)

# ---------------------------------------------------------------- le sol
x = -13.0
while x < 13:
    l = random.uniform(1.0, 1.35)
    boite((l - 0.04, 5.2, 0.34), random.choice(PLANCHE), (x + l / 2, 1.0, SOL - 0.17), bord=0.06)
    x += l
boite((30, 4.6, 0.3), matiere("#5a3520", 0.7), (0, 1.0, SOL - 0.5), bord=0.04)
boite((30, 4, 1.2), matiere("#142633", 0.9, grain=0.5), (0, 1.0, SOL - 1.25), bord=0.05)
for i in range(-8, 9):
    boite((0.5, 0.5, 0.32), POUTRE2, (i * 1.6, -1.35, SOL - 0.52), bord=0.05)


# ---------------------------------------------------------------- le support de la roue
def support():
    y = 1.35
    for c in (-1, 1):  # deux grandes jambes en A
        a, b = Vector((c * 2.35, y, SOL + 0.35)), Vector((c * 0.22, y, AXE + 0.1))
        d = b - a
        boite((0.62, 0.5, d.length + 0.3), MONTANT, tuple((a + b) / 2), (0, math.degrees(math.atan2(d.x, d.z)), 0), bord=0.09)
        boite((1.15, 2.4, 0.36), MADRIER, (c * 2.45, 0.55, SOL + 0.18), bord=0.09)
        cylindre(0.13, 0.1, LAITON, (c * 2.17, y - 0.28, SOL + 0.75), (90, 0, 0), bord=0.03)
    boite((3.6, 0.4, 0.46), MADRIER, (0, y + 0.02, SOL + 1.35), bord=0.08)
    for c in (-1, 1):
        cylindre(0.12, 0.1, LAITON, (c * 1.68, y - 0.22, SOL + 1.35), (90, 0, 0), bord=0.03)
    cylindre(0.86, 0.5, FER, (0, y - 0.1, AXE), (90, 0, 0), bord=0.09)  # le palier
    tore(0.7, 0.09, LAITON, (0, y - 0.36, AXE), (90, 0, 0))
    for i in range(8):
        a = math.tau * (i + 0.5) / 8
        sphere(0.07, LAITON, (0.5 * math.cos(a), y - 0.36, AXE + 0.5 * math.sin(a)), taille=(1, 0.6, 1))
    cylindre(0.26, 2.2, ACIER, (0, 0.35, AXE), (90, 0, 0), bord=0.06)  # l'axe
    cylindre(0.16, 0.2, LAITON, (0, -0.78, AXE), (90, 0, 0), bord=0.06)


support()


# ---------------------------------------------------------------- les courroies : du moyeu vers les deux machines
def poulie(r, ou, m=LAITON):
    tour([(0, -0.2), (r * 1.08, -0.2), (r * 1.08, -0.13), (r * 0.94, -0.1), (r * 0.94, 0.1), (r * 1.08, 0.13), (r * 1.08, 0.2), (0, 0.2)], m, ou, (90, 0, 0), bord=0.02)
    cylindre(r * 0.4, 0.6, FER, ou, (90, 0, 0), bord=0.05)
    for i in range(5):
        a = math.tau * i / 5
        cylindre(r * 0.15, 0.1, FER, (ou[0] + r * 0.65 * math.cos(a), ou[1] - 0.2, ou[2] + r * 0.65 * math.sin(a)), (90, 0, 0), bord=0.03)


def courroie(a, ra, b, rb, y, large=0.24):
    """Une bande de cuir tendue entre deux poulies."""
    A, B = Vector((a[0], a[1])), Vector((b[0], b[1]))
    d = B - A
    th, be = math.atan2(d.y, d.x), math.acos((ra - rb) / d.length)
    pts = [(A.x + ra * math.cos(t), A.y + ra * math.sin(t)) for t in np.linspace(th + be, th + math.tau - be, 40)]
    pts += [(B.x + rb * math.cos(t), B.y + rb * math.sin(t)) for t in np.linspace(th - be, th + be, 40)]
    n = len(pts)
    v, f = [], []
    for s, e in ((-1, 0.0), (1, 0.0), (1, 0.07), (-1, 0.07)):
        for i, p in enumerate(pts):
            q, o = Vector(pts[(i + 1) % n]), Vector(pts[i - 1])
            t = (q - o).normalized()
            v.append((p[0] + t.y * e, y + s * large / 2, p[1] - t.x * e))
    for k in range(4):
        for i in range(n):
            f.append((k * n + i, k * n + (i + 1) % n, ((k + 1) % 4) * n + (i + 1) % n, ((k + 1) % 4) * n + i))
    me = bpy.data.meshes.new("courroie")
    me.from_pydata(v, [], f)
    maille(me, CUIR, (0, 0, 0), (0, 0, 0), 1, True, 0.02)


YC = 2.05
poulie(0.62, (0, YC, AXE), CUIVRE)
G1, G2 = (-7.0, 3.55), (7.0, 3.3)
poulie(0.95, (G1[0], YC, G1[1]))
poulie(0.7, (G2[0], YC, G2[1]))
courroie((0, AXE), 0.62, G1, 0.95, YC)
courroie((0, AXE), 0.62, G2, 0.7, YC)

# ---------------------------------------------------------------- à gauche : le grand train d'engrenages
engrenage(1.55, 18, 0.34, LAITON, (G1[0], 1.45, G1[1]), 4, FER)
engrenage(2.05, 24, 0.36, CUIVRE, (-9.35, 1.75, 6.05), 3, LAITON, 6)
engrenage(0.95, 11, 0.34, ACIER, (-6.55, 1.75, 6.0), 9, LAITON, 4)
engrenage(0.8, 10, 0.34, LAITON, (-9.25, 1.45, 3.55), 0, FER, 4)
engrenage(1.0, 12, 0.3, ACIER, (-11.35, 1.5, 3.4), 6, LAITON, 5)
for x, z in ((G1[0], G1[1]), (-9.25, 3.55), (-11.35, 3.4)):
    boite((0.5, 0.5, z - SOL), FER, (x, 2.2, (z + SOL) / 2), bord=0.06)
    boite((1.3, 0.9, 0.3), FER, (x, 2.0, SOL + 0.15), bord=0.06)


# ---------------------------------------------------------------- à droite : la dynamo et la chaudière
def dynamo():
    cylindre(1.12, 2.0, matiere("#1f8f7a", 0.35, vernis=0.5), (0, 0, 0), (90, 0, 0), bord=0.16)
    for y in (-0.82, 0.0, 0.7):
        tore(1.13, 0.09, LAITON, (0, y, 0), (90, 0, 0))
    cylindre(0.85, 0.2, FER, (0, -1.02, 0), (90, 0, 0), bord=0.06)
    for i in range(10):
        a = math.tau * i / 10
        boite((0.11, 0.08, 0.42), matiere("#141a26", 0.6), (0.55 * math.cos(a), -1.12, 0.55 * math.sin(a)), (0, 90 - math.degrees(a), 0), bord=0.03)
    cylindre(0.2, 0.3, LAITON, (0, -1.15, 0), (90, 0, 0), bord=0.05)
    for c in (-1, 1):
        boite((0.5, 1.6, 1.0), FER, (c * 0.72, 0, -1.2), (0, c * -18, 0), bord=0.08)
    boite((2.5, 1.9, 0.26), FER, (0, 0, -1.72), bord=0.07)
    for c in (-1, 1):  # les bornes
        cylindre(0.13, 0.34, LAITON, (c * 0.4, -0.3, 1.2), bord=0.04)
        sphere(0.16, ROUGE if c < 0 else matiere("#2f7ff0", 0.3), (c * 0.4, -0.3, 1.45))


groupe(dynamo, (7.0, 1.0, SOL + 1.85))


def chaudiere():
    m = CUIVRE
    tour([(0, 0), (1.35, 0), (1.42, 0.08), (1.42, 4.3), (1.36, 4.42), (1.2, 4.85), (0.85, 5.2), (0.4, 5.36), (0, 5.4)], m, bord=0.02)
    for z in (0.3, 1.9, 4.2):
        tore(1.43, 0.09, LAITON, (0, 0, z))
        for i in range(16):
            a = math.tau * i / 16
            if math.sin(a) < 0.2:
                sphere(0.065, FER, (1.5 * math.cos(a), 1.5 * math.sin(a), z))
    cylindre(0.62, 0.3, FER, (0, -1.4, 1.1), (90, 0, 0), bord=0.08)  # le foyer
    cylindre(0.45, 0.1, matiere("#ff6400", lueur=1.1), (0, -1.53, 1.1), (90, 0, 0), bord=0.02)
    for c in (-0.2, 0, 0.2):
        tube([(c, -1.62, 0.72), (c, -1.62, 1.48)], 0.045, FER)
    tore(0.52, 0.1, LAITON, (0, -1.56, 1.1), (90, 0, 0))
    for a in (0, 120, 240):
        cylindre(0.16, 0.5, FER, (1.0 * math.cos(math.radians(a - 30)), 1.0 * math.sin(math.radians(a - 30)), -0.2), bord=0.05)


groupe(chaudiere, (10.4, 1.35, SOL + 0.45))
ampoule((10.4, -0.8, SOL + 1.4), 12, "#ff8a2a", 0.3)
cadran(0.52, (10.4, -0.2, SOL + 3.55), 60)

# ---------------------------------------------------------------- les tuyaux de cuivre
YT = FOND - 0.35
tuyau([(10.4, 1.35, SOL + 5.6), (10.4, 1.35, 8.05), (10.4, YT, 8.05), (5.4, YT, 8.05), (5.4, YT, 6.6), (3.35, YT, 6.6), (3.35, YT, 11)], 0.24, CUIVRE, 0.6, (((10.4, 1.35, 7.3), "z"), ((8.6, YT, 8.05), "x"), ((6.4, YT, 8.05), "x"), ((3.35, YT, 7.5), "z")), LAITON)
tuyau([(-13, YT, 8.35), (-3.35, YT, 8.35), (-3.35, YT, 3.3), (-5.2, YT, 3.3), (-5.2, YT, 1)], 0.24, CUIVRE, 0.6, (((-10.2, YT, 8.35), "x"), ((-6.6, YT, 8.35), "x"), ((-3.35, YT, 6.9), "z"), ((-3.35, YT, 4.2), "z")), LAITON)
tuyau([(-13, YT + 0.05, 7.72), (-5.55, YT + 0.05, 7.72), (-5.55, YT + 0.05, 11)], 0.14, ACIER, 0.4, (((-8.0, YT, 7.72), "x"),), LAITON)
tuyau([(13, YT, 6.9), (8.0, YT, 6.9), (8.0, YT, 5.6), (5.3, YT, 5.6), (5.3, YT, 1)], 0.15, ACIER, 0.4, (((6.4, YT, 5.6), "x"), ((5.3, YT, 4.4), "z")), LAITON)


def vanne(ou, r=0.42):
    cylindre(0.1, 0.5, LAITON, (ou[0], ou[1] + 0.2, ou[2]), (90, 0, 0))
    tore(r, 0.08, ROUGE, ou, (90, 0, 0))
    for i in range(3):
        a = math.pi * i / 3 + 0.3
        tube([(ou[0] - r * math.cos(a), ou[1], ou[2] - r * math.sin(a)), (ou[0] + r * math.cos(a), ou[1], ou[2] + r * math.sin(a))], 0.05, ROUGE)
    sphere(0.12, LAITON, ou)


vanne((7.4, YT - 0.5, 8.05))
vanne((-3.35, YT - 0.45, 5.6), 0.36)
cadran(0.5, (-7.15, YT - 0.2, 7.8), 125)
cadran(0.62, (-1.35, FOND - 0.25, 7.35), 70)
cadran(0.62, (1.35, FOND - 0.25, 7.35), 145)
tuyau([(-1.35, FOND - 0.1, 7.3), (-1.35, FOND - 0.1, 11)], 0.1, CUIVRE2)
tuyau([(1.35, FOND - 0.1, 7.3), (1.35, FOND - 0.1, 11)], 0.1, CUIVRE2)

# Les fils de la dynamo montent éclairer le site.
for c, m in ((-1, ROUGE), (1, matiere("#2f7ff0", 0.35))):
    tube([(7.0 + c * 0.4, 0.7, SOL + 3.3), (7.0 + c * 0.45, 0.7, SOL + 4.0), (6.6 + c * 0.25, 1.4, SOL + 5.6), (6.75 + c * 0.2, 2.0, 7.4), (6.8 + c * 0.2, 2.0, 11)], 0.055, m, lisse=True)

# ---------------------------------------------------------------- les ampoules
for x, y, z, f in ((-5.1, 0.6, 7.35, 120), (5.0, 0.6, 7.45, 120), (-11.0, 0.3, 8.1, 90), (9.0, 0.4, 8.75, 60), (-2.75, 1.6, 8.75, 55), (2.75, 1.6, 8.75, 55)):
    lampe_nue((x, y, z), H - 0.5, f, 0.27)
    halo((x, y + 0.4, z), 1.5, opacite=0.4)

# ---------------------------------------------------------------- la vie du sous-sol, au sol
CAISSE = bois("#c78a48", sens="x")


def caisse(l, h, p=1.0):
    boite((l - 0.12, p - 0.12, h - 0.08), matiere("#6b3f1f", 0.7), bord=0.03)
    for z in (-1, 0, 1):
        boite((l, p, h / 3 - 0.05), CAISSE, (0, 0, z * h / 3), bord=0.05)
    for c in (-1, 1):
        boite((0.2, p + 0.1, h + 0.02), bois("#b0733a", sens="z"), (c * (l / 2 - 0.14), 0, 0), bord=0.04)


groupe(lambda: caisse(1.5, 1.05), (4.75, -0.3, SOL + 0.53), (0, 0, -8))


def fromage():
    pts = [(-0.55, -0.3), (0.55, -0.3), (0.55, 0.32)]
    forme(pts, 0.6, matiere("#ffc53a", 0.45, vernis=0.2), bord=0.07, tourne=(90, 0, 0))
    for x, z, r in ((0.32, -0.02, 0.11), (0.02, -0.14, 0.08), (0.42, -0.2, 0.06)):
        cylindre(r, 0.08, matiere("#d98f16", 0.6), (x, -0.31, z), (90, 0, 0), bord=0.02)


groupe(fromage, (4.75, -0.35, SOL + 1.37), (0, 0, -20), 0.95)


def burette():
    tour([(0, 0), (0.42, 0), (0.44, 0.05), (0.42, 0.3), (0.2, 0.62), (0.1, 0.72), (0.1, 0.8)], matiere("#2f7ff0", 0.25, vernis=0.6), bord=0.02)
    tube([(0, 0, 0.75), (0.1, 0, 1.0), (0.55, 0, 1.3)], 0.045, LAITON, lisse=True)
    tube([(-0.15, 0, 0.62), (-0.55, 0, 0.6), (-0.5, 0, 0.2), (-0.38, 0, 0.15)], 0.05, LAITON, lisse=True)


groupe(burette, (-4.7, -0.5, SOL), (0, 0, 15), 1.0)

# La roue n'est pas dans l'image, mais son ombre y est déjà (elle tourne : son ombre ne bouge pas).
o = tore(3.6, 0.3, "#000000", (0, 0, AXE), (90, 0, 0))
o.visible_camera = o.visible_glossy = o.visible_diffuse = False

# ---------------------------------------------------------------- la lumière
zone((-3, -9, 9.5), (0, 1.5, 4.8), 900, "#ffe0b4", 4)
zone((9, -8, 6), (7, 1.5, 4.5), 380, "#ffd9ae", 4)
zone((-11, -7, 6), (-9, 1.5, 4.5), 330, "#c4e6ff", 4)
projecteur((0, -2.0, 9.2), (0, FOND, 4.8), 900, "#ffc890", 95, 0.9, 0.6)
for c in (-1, 1):
    zone((c * 12, 1.5, 8.6), (c * 6, 1.5, 3), 70, "#59d6ff", 1.5)
calculer("sous-sol", 2400, 1050, grains=44, brouillon=0.55)
