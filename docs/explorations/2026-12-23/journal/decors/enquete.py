"""Le bureau du détective, la nuit : le tableau de liège, sa ficelle rouge, la lumière d'un store ; devant, le bord du bureau."""
from commun import *
from commun import _maille, _objet, _poser

random.seed(12)
scene("#3a3626", 0.6)
cadre(flou=1.5)
BOIS, BOIS2 = "#6b3a1f", "#4a2614"

# Le parquet et son tapis rond.
SANS_DEVANT.append(boite((40, 30, 0.2), matiere("#2a150b", 0.6), (0, 5, -0.14), bord=0))
for i in range(-16, 17):
    for j in range(-1, 3):
        SANS_DEVANT.append(boite((0.385, 3.2, 0.06), matiere(random.choice([BOIS, "#74412a", "#5f331b"]), 0.28, vernis=0.4), (i * 0.4, j * 3.22 + (1.4 if i % 2 else 0) - 2, -0.03), bord=0.02))
for r, c in ((1.95, "#8f1f33"), (1.78, "#f6c6cc"), (1.68, "#8f1f33")):
    SANS_DEVANT.append(cylindre(r, 0.04, matiere(c, 0.95, grain=0.5), (0, 0.35, 0.012 + (1.95 - r) * 0.04), bord=0.015, cotes=120))

# Le mur : papier peint vert sombre à bandes, soubassement de bois.
Y = 2.7
for i in range(-14, 15):
    boite((0.5, 0.1, 7), matiere("#42603a" if i % 2 else "#4c6c42", 0.7), (i * 0.5, Y + 0.1, 3.4), bord=0.012)
for i in range(-9, 10):
    boite((0.84, 0.14, 0.86), matiere(BOIS, 0.35, vernis=0.3), (i * 0.88, Y, 0.55), bord=0.045)
    boite((0.56, 0.1, 0.56), matiere("#7d4526", 0.35, vernis=0.3), (i * 0.88, Y - 0.06, 0.55), bord=0.045)
boite((18, 0.3, 0.14), matiere("#7d4526", 0.3, vernis=0.4), (0, Y - 0.04, 1.04), bord=0.05)
boite((18, 0.3, 0.16), matiere("#7d4526", 0.3, vernis=0.4), (0, Y - 0.04, 0.08), bord=0.05)

# ---------------------------------------------------------------- le tableau de liège
TL, TH, TZ = 5.0, 2.75, 2.78
boite((TL, 0.1, TH), matiere("#d09a5c", 0.95, grain=1.0), (0, Y - 0.1, TZ), bord=0.02)
for z in (-1, 1):
    boite((TL + 0.3, 0.24, 0.2), matiere("#8a4a24", 0.28, vernis=0.5), (0, Y - 0.12, TZ + z * TH / 2), bord=0.07)
for x in (-1, 1):
    boite((0.2, 0.24, TH + 0.3), matiere("#8a4a24", 0.28, vernis=0.5), (x * TL / 2, Y - 0.12, TZ), bord=0.07)
F = Y - 0.17


def coller(x, z, a, *pieces):
    """Une fiche : ses pièces, puis sa punaise en haut. Rend le point où s'attache la ficelle."""
    M = Matrix.LocRotScale(Vector((x, F, z)), Euler((math.radians(-3), math.radians(a), 0)), None)
    for (l, e, h), m, (px, py, pz) in pieces:
        boite((l, e, h), m, M @ Vector((px, py, pz)), (-3, a, 0), bord=0.012)
    return M


blanc, rose, jaune, encre, gris = matiere("#fff8ea", 0.6), matiere(ROSE, 0.6), matiere(JAUNE, 0.6), matiere(ENCRE, 0.5), matiere("#b9ad98", 0.6)
ronds = [matiere(c, 0.45) for c in ("#2f6bff", "#17a673", "#ff8a2b", "#8b5cf0", "#ff5a7e", "#17b3c4")]
noeuds = []


def punaise(p, coul):
    o = sphere(0.052, matiere(coul, 0.2, vernis=0.6), p)
    cylindre(0.03, 0.06, matiere(coul, 0.2), p + Vector((0, 0.05, 0)), (90, 0, 0), bord=0.005)


def portrait(x, z, a, k, taille=1.0):
    """La photo d'un suspect : une silhouette ronde, sans visage."""
    t = taille
    M = coller(x, z, a, ((0.56 * t, 0.025, 0.7 * t), blanc, (0, 0, 0)), ((0.47 * t, 0.02, 0.5 * t), matiere(["#ffd9a0", "#bfe3ff", "#ffc4d4", "#cdeec0"][k % 4], 0.5), (0, -0.012, 0.055 * t)))
    m = ronds[k % 6]
    sphere(0.115 * t, m, M @ Vector((0, -0.03, 0.115 * t)), (0, a, 0), (1, 0.35, 1.05))
    d = [(0.19 * t * math.cos(q), 0.17 * t * math.sin(q)) for q in (math.pi * i / 20 for i in range(21))]
    forme(d, 0.05, m, M @ Vector((0, -0.028, -0.19 * t)), (90 - 3, a, 0), bord=0.015)
    p = M @ Vector((0, -0.06, 0.33 * t))
    punaise(p, "#ff3b4e")
    noeuds.append(p)


def fiche(x, z, a, m, l=0.62, h=0.42, n=3, trait=None):
    M = coller(x, z, a, ((l, 0.025, h), m, (0, 0, 0)), *[((l * (0.76 if i < n - 1 else 0.45), 0.012, 0.028), trait or encre, (-l * (0 if i < n - 1 else 0.155), -0.016, h * 0.17 - i * 0.085)) for i in range(n)])
    p = M @ Vector((0, -0.06, h / 2 - 0.05))
    punaise(p, random.choice(["#ffd21f", "#2f6bff", "#ff3b4e"]))
    noeuds.append(p)


portrait(-1.98, 3.45, 5, 0, 1.05)       # 0
fiche(-1.22, 3.68, -6, rose)            # 1
portrait(-1.5, 2.72, -4, 1)             # 2
fiche(-2.05, 2.25, 7, blanc, trait=matiere(BLEU, 0.5))  # 3
portrait(1.98, 3.42, -5, 2, 1.05)       # 4
fiche(1.22, 3.7, 6, blanc)              # 5
portrait(1.52, 2.68, 6, 3)              # 6
fiche(2.05, 2.2, -8, rose, trait=matiere(BLEU, 0.5))    # 7
portrait(0.0, 3.5, 2, 4, 1.2)           # 8 : le suspect principal, entouré de jaune
fiche(-0.72, 2.55, 5, jaune, 0.46, 0.46, 3)  # 9
fiche(0.74, 2.5, -5, blanc, 0.5, 0.5, 3)     # 10
M = Matrix.LocRotScale(Vector((0.02, F - 0.06, 3.5)), Euler((math.radians(90), 0, 0)), None)
tube([M @ Vector((0.5 * math.cos(a) * (1 + 0.004 * k), 0.56 * math.sin(a), 0)) for k, a in enumerate(math.radians(70 + 9.2 * i) for i in range(42))], 0.024, matiere("#ff3247", 0.35), lisse=True)
ficelle = matiere("#e8112d", 0.55)
for a, b in ((0, 1), (1, 8), (0, 2), (2, 9), (3, 2), (9, 8), (8, 5), (5, 4), (8, 10), (10, 6), (6, 4), (6, 7), (2, 8)):
    p, q = noeuds[a], noeuds[b]
    m = (p + q) / 2 + Vector((0, -0.05, -0.035 * (p - q).length))
    tube([p + Vector((0, -0.01, 0)), m, q + Vector((0, -0.01, 0))], 0.014, ficelle, lisse=True)

# ---------------------------------------------------------------- le classeur, la lampe, le portemanteau
def tiroirs(x, y, coul, n=2):
    boite((1.05, 0.9, 0.62 * n + 0.1), matiere(coul, 0.35, vernis=0.3), (x, y, 0.31 * n + 0.05), bord=0.07)
    for i in range(n):
        boite((0.9, 0.08, 0.52), matiere(coul, 0.3, vernis=0.4), (x, y - 0.45, 0.36 + i * 0.62), bord=0.04)
        tube([(x - 0.14, y - 0.5, 0.42 + i * 0.62), (x - 0.12, y - 0.57, 0.42 + i * 0.62), (x + 0.12, y - 0.57, 0.42 + i * 0.62), (x + 0.14, y - 0.5, 0.42 + i * 0.62)], 0.025, matiere("#f0b53a", 0.22, metal=1))
        boite((0.26, 0.03, 0.12), blanc, (x, y - 0.5, 0.54 + i * 0.62), bord=0.012)


tiroirs(-2.72, 1.75, "#2f5fc4")
for i, (c, a) in enumerate((("#ffb02e", 4), (ROSE, -6), ("#ff5a4a", 3), ("#fff3df", -2))):
    boite((0.74, 0.5, 0.09), matiere(c, 0.5), (-2.78, 1.7, 1.4 + i * 0.095), (0, 0, a), bord=0.025)
# Le portemanteau : l'imperméable et le chapeau.
px, py = 2.72, 1.6
tour([(0, 0), (0.36, 0), (0.34, 0.07), (0.08, 0.12), (0.05, 0.2), (0.045, 2.55), (0.08, 2.6), (0, 2.68)], matiere("#8a4a24", 0.28, vernis=0.5), (px, py, 0))
for a in (200, 340, 90):
    r = math.radians(a)
    tube([(px, py, 2.25), (px + 0.2 * math.cos(r), py + 0.2 * math.sin(r), 2.22), (px + 0.3 * math.cos(r), py + 0.3 * math.sin(r), 2.42)], 0.032, matiere("#8a4a24", 0.28, vernis=0.5), lisse=True)
beige = matiere("#d8a868", 0.65)
o = tour([(0.05, 2.2), (0.16, 2.17), (0.27, 2.02), (0.3, 1.6), (0.3, 1.35), (0.4, 0.72), (0.42, 0.62), (0.38, 0.62), (0.3, 0.9)], beige, (px, py - 0.12, 0), taille=(1.1, 0.72, 1))
tore(0.315, 0.04, matiere("#8a5a2c", 0.5), (px, py - 0.12, 1.4), taille=(1.1, 0.74, 1))
for c in (-1, 1):
    tube([(px + c * 0.25, py - 0.18, 2.02), (px + c * 0.41, py - 0.24, 1.6), (px + c * 0.4, py - 0.3, 1.12)], 0.1, beige, lisse=True)
    forme(adoucir([(0, 0), (c * 0.2, 0.12), (c * 0.22, -0.14), (c * 0.04, -0.34)], 0.2), 0.05, matiere("#e6bb80", 0.6), (px, py - 0.36, 2.0), (90 - 16, 0, 0), bord=0.02)
for i in range(3):
    sphere(0.032, matiere("#5a3315", 0.3), (px + 0.09, py - 0.4 - i * 0.012, 1.55 - i * 0.28))
tour([(0.0, 0.3), (0.13, 0.31), (0.2, 0.27), (0.235, 0.05), (0.25, 0.0), (0.42, -0.02), (0.46, 0.02), (0.42, 0.035), (0.25, 0.03)], matiere("#7a4d2a", 0.6), (px - 0.02, py - 0.05, 2.62), (-6, 9, 0))
tour([(0.243, 0.03), (0.247, 0.05), (0.238, 0.13), (0.23, 0.13)], matiere("#2a1608", 0.5), (px - 0.02, py - 0.05, 2.62), (-6, 9, 0))

# ---------------------------------------------------------------- devant : le bord du bureau
with devant():
    yb, zb = -2.5, 0.38
    boite((9, 1.5, 0.16), matiere("#8a4a24", 0.24, vernis=0.5), (0, yb, zb - 0.08), bord=0.07)
    boite((9, 1.3, 1.6), matiere(BOIS, 0.35, vernis=0.3), (0, yb - 0.02, zb - 0.95), bord=0.05)
    boite((1.75, 0.95, 0.025), matiere("#2f5b3f", 0.6), (0.06, yb - 0.08, zb + 0.012), bord=0.01)
    or_ = matiere("#f0b53a", 0.25, metal=0.9)
    # La lampe de banquier, verte, allumée.
    lx = -1.32
    tour([(0, 0), (0.2, 0), (0.2, 0.04), (0.08, 0.08), (0.03, 0.12), (0.026, 0.62), (0, 0.63)], or_, (lx, yb + 0.12, zb))
    bm = bmesh.new()  # l'abat-jour : une demi-gélule de verre vert
    bmesh.ops.create_uvsphere(bm, u_segments=64, v_segments=32, radius=0.19)
    for v in bm.verts:
        v.co.x += 0.26 if v.co.x > 1e-4 else -0.26 if v.co.x < -1e-4 else 0
        v.co.z = max(v.co.z, 0) * 1.05
    _objet(bm, matiere("#12a35c", 0.16, vernis=0.8, lueur=0.18), (lx + 0.02, yb + 0.02, zb + 0.56), (14, 0, 8), 1.0)
    boite((0.9, 0.4, 0.03), or_, (lx + 0.02, yb + 0.02, zb + 0.56), (14, 0, 8), bord=0.012)
    tube([(lx - 0.22, yb - 0.06, zb + 0.535), (lx + 0.26, yb + 0.0, zb + 0.535)], 0.035, matiere("#fff0c4", lueur=9))
    tube([(lx + 0.1, yb - 0.02, zb + 0.56), (lx + 0.1, yb - 0.02, zb + 0.36)], 0.008, or_)
    sphere(0.025, or_, (lx + 0.1, yb - 0.02, zb + 0.35))
    ampoule((lx + 0.02, yb + 0.04, zb + 0.42), 16, "#ffd48a", 0.12)
    # La loupe, posée sur un dossier rose.
    boite((0.62, 0.46, 0.035), matiere(ROSE, 0.6), (0.42, yb + 0.0, zb + 0.045), (0, 0, -12), bord=0.012)
    boite((0.52, 0.4, 0.02), blanc, (0.45, yb + 0.02, zb + 0.07), (0, 0, -7), bord=0.008)
    t = (24, 0, 28)
    M = Matrix.LocRotScale(Vector((0.42, yb + 0.05, zb + 0.24)), Euler([math.radians(a) for a in t]), None)
    tore(0.21, 0.035, or_, M.translation, t)
    cylindre(0.2, 0.02, matiere("#cfeeff", 0.03, alpha=0.16, vernis=1.0), M.translation, t, bord=0.008)
    tube([M @ Vector((0, -0.23, 0)), M @ Vector((0, -0.3, 0))], 0.03, or_)
    tube([M @ Vector((0, -0.3, 0)), M @ Vector((0, -0.58, 0))], 0.046, matiere("#ff4d4d", 0.25, vernis=0.6))
    # La tasse, son café, sa buée.
    cx, cy = 1.22, yb + 0.1
    tour([(0, 0.0), (0.12, 0.0), (0.155, 0.03), (0.17, 0.27), (0.175, 0.3), (0.16, 0.305), (0.148, 0.27), (0.14, 0.22), (0, 0.22)], matiere("#fff4ea", 0.25, vernis=0.6), (cx, cy, zb))
    cylindre(0.146, 0.01, matiere("#3a1a0c", 0.1, vernis=0.6), (cx, cy, zb + 0.245), bord=0.002)
    tore(0.085, 0.026, matiere("#fff4ea", 0.25, vernis=0.6), (cx + 0.19, cy - 0.02, zb + 0.15), (90, 0, 0))
    etoile(0.075, matiere(BLEU, 0.4), (cx - 0.02, cy - 0.17, zb + 0.15), (85, 0, 0), 0.03, 0.01)
    # Un crayon, des punaises renversées.
    tube([(-0.55, yb - 0.2, zb + 0.05), (-0.15, yb - 0.02, zb + 0.05)], 0.028, matiere("#ffd21f", 0.35, vernis=0.3))
    cylindre(0.028, 0.07, matiere("#f3cfa4", 0.5), (-0.125, yb - 0.009, zb + 0.05), (0, 90, 24), r2=0.004, bord=0.0)
    for x, y, c in ((-0.75, 0.05, "#ff3b4e"), (-0.66, -0.1, "#2f6bff"), (-0.55, 0.1, "#ff3b4e")):
        sphere(0.034, matiere(c, 0.2, vernis=0.6), (x, yb + y, zb + 0.035))

# ---------------------------------------------------------------- la lumière du store : une lampe derrière des lames, hors champ
S, V = Vector((-6.2, -4.6, 5.6)), Vector((0.3, Y, 2.5))
projecteur(S, V, 6500, "#ffc56b", 34, 0.25, 0.018)
d = (V - S).normalized()
for i in range(-9, 10):
    o = boite((3.2, 0.012, 0.062), matiere("#111111", 0.9), S + d * 2.4 + Vector((0, 0, i * 0.118)), bord=0)
    o.rotation_euler = Euler((0, 0, math.atan2(d.y, d.x) + math.radians(90)))
    o.visible_camera = o.visible_glossy = False
    SANS_DEVANT.append(o)
L = (-2.2, -6.5, 4.6)
zone(L, (0, 0, 1.2), 210, "#ffe3bd", 1.6)
zone((5, -2, 4), (1.5, 2, 1.8), 170, "#6f9bff", 2.5)
zone((0, 1.9, 4.6), (0, -0.5, 0.6), 160, "#ffce8a", 2.0)
tirer("enquete", places=[(0, 0, 0), (-1.1, 0, 0), (1.1, 0, 0)], lampe=L)
