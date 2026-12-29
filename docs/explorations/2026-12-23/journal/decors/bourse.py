"""La Bourse des tierlists : le grand mur rose, sa flèche géante qui s'effondre (ou qui s'envole avec `hausse`), les écrans, les ordres de vente qui volent.

    python bourse.py [hausse] [fini]
"""
from commun import *
from commun import _maille, _objet, _poser

HAUSSE = "hausse" in sys.argv[1:]
random.seed(9)
scene("#4a3a52", 0.7)
cadre(flou=1.4)
VERT, ROUGE = "#12b76a", "#f0263c"

# Le parquet de la salle : de grandes dalles laquées.
SANS_DEVANT.append(boite((40, 30, 0.2), matiere("#241a33", 0.5), (0, 6, -0.13), bord=0))
for i in range(-7, 8):
    for j in range(-4, 4):
        SANS_DEVANT.append(boite((1.18, 1.18, 0.06), matiere("#3b2a55" if (i + j) % 2 else "#4a3568", 0.2, vernis=0.5), (i * 1.2, j * 1.2, -0.03), bord=0.02))

# ---------------------------------------------------------------- le grand mur
Y = 2.9
mur, creux_ = matiere(ROSE, 0.5), matiere("#e9a5b0", 0.55)
boite((16, 0.3, 7), creux_, (0, Y + 0.2, 3.4), bord=0)
for i in range(-6, 7):
    for j in range(6):
        boite((1.0, 0.12, 0.86), mur, (i * 1.02, Y + 0.02, 0.5 + j * 0.88), bord=0.045)
# La plinthe, et tout en haut le bandeau des cours : des triangles verts et rouges qui défilent.
boite((16, 0.5, 0.3), matiere(BLEU, 0.35, vernis=0.4), (0, Y - 0.15, 0.13), bord=0.08)
boite((16, 0.5, 0.62), matiere("#1a1430", 0.25, vernis=0.5), (0, Y - 0.2, 4.42), bord=0.1)
for i in range(-9, 10):
    bon = random.random() < (0.82 if HAUSSE else 0.2)
    m = matiere("#35f08d" if bon else "#ff3d55", lueur=2.6)
    x = i * 0.66
    forme(adoucir([(-0.13, -0.1), (0.13, -0.1), (0, 0.14)], 0.2), 0.04, m, (x, Y - 0.47, 4.42), (90, 0 if bon else 180, 0), bord=0.012)
    boite((0.24, 0.03, 0.07), matiere("#ffe9b0", lueur=1.4), (x + 0.32, Y - 0.46, 4.42 + (0.05 if i % 2 else -0.05)), bord=0.012)

# Les bougies, de plus en plus basses (ou hautes).
vert, rouge = matiere(VERT, 0.28, vernis=0.5), matiere(ROUGE, 0.28, vernis=0.5)
N = 13
for i in range(N):
    t = i / (N - 1)
    x = -3.9 + 7.8 * t
    pente_ = (0.75 + 1.25 * t) if HAUSSE else (2.05 - 1.3 * t)
    z = pente_ + 0.28 * math.sin(i * 1.9)
    h = 0.5 + 0.3 * abs(math.sin(i * 2.7 + 1))
    bon = (i % 4 != 1) if HAUSSE else (i % 4 == 1)
    boite((0.34, 0.2, h), vert if bon else rouge, (x, Y - 0.12, z), bord=0.07)
    tube([(x, Y - 0.1, z - h / 2 - 0.22), (x, Y - 0.1, z + h / 2 + 0.22)], 0.03, vert if bon else rouge)


# La flèche géante : un zigzag épais et rond, qui file jusqu'à trouer le sol (ou le bandeau).
def fleche(pts, l, tete, m, y, epais=0.42):
    """Un ruban épais en zigzag, terminé par une pointe."""
    P = [Vector(p) for p in pts]
    d = (P[-1] - P[-2]).normalized()
    fin, nor = P[-1], Vector((-d.y, d.x))
    P[-1] = fin - d * tete * 0.9
    g, dr = [], []
    for i, p in enumerate(P):
        a = (P[i] - P[i - 1]).normalized() if i else (P[1] - P[0]).normalized()
        b = (P[i + 1] - P[i]).normalized() if i < len(P) - 1 else a
        na, nb = Vector((-a.y, a.x)), Vector((-b.y, b.x))
        q = (na + nb).normalized()
        q = q / max(0.45, q.dot(na)) * l / 2
        g.append(p + q)
        dr.append(p - q)
    c = g[:-1] + [P[-1] + nor * l / 2, P[-1] + nor * tete * 0.78, fin, P[-1] - nor * tete * 0.78, P[-1] - nor * l / 2] + dr[:-1][::-1]
    return forme(adoucir([tuple(v) for v in c], 0.13, 6), epais, m, (0, y, 0), bord=0.09)


if HAUSSE:
    trace = [(-4.3, 0.75), (-2.55, 1.75), (-1.75, 1.15), (-0.35, 2.75), (0.45, 2.1), (2.35, 4.0)]
else:
    trace = [(-4.4, 3.95), (-2.6, 3.0), (-1.85, 3.6), (-0.45, 2.35), (0.35, 2.95), (1.95, 0.62)]
m = matiere("#0bb862" if HAUSSE else "#f5102c", 0.42, vernis=0.12)
fleche(trace, 0.5, 0.92, m, Y - 0.52)
fleche(trace, 0.74, 1.16, matiere("#fff4f1", 0.35, vernis=0.4), Y - 0.36, 0.2)
if not HAUSSE:  # l'impact : des dalles soulevées, des éclats du mur
    for k in range(9):
        a = math.radians(-20 + k * 27)
        boite((random.uniform(0.2, 0.42), 0.12, random.uniform(0.16, 0.3)), matiere(random.choice([ROSE, "#e9a5b0", BLEU]), 0.45), (1.95 + 0.75 * math.cos(a), Y - 0.75 - random.uniform(0, 0.5), 0.24 + 0.3 * abs(math.sin(a)) * random.uniform(0.3, 1.2)), [random.uniform(-50, 50) for _ in range(3)], bord=0.03)
else:  # des étincelles autour de la pointe
    for x, z, r in ((1.35, 4.05, 0.13), (2.95, 3.3, 0.15), (2.75, 2.75, 0.09), (1.05, 3.5, 0.08)):
        etoile(r * 1.3, matiere("#ffd928", 0.25, vernis=0.5, lueur=0.4), (x, Y - 1.0, z), (90, random.uniform(-20, 20), 0), 0.07, 0.02)

# ---------------------------------------------------------------- les pupitres et leurs gros écrans
def pupitre(c):
    x0, y0 = c * 2.95, 0.75
    r = (0, 0, -c * 24)
    M = Matrix.LocRotScale(Vector((x0, y0, 0)), Euler([math.radians(a) for a in r]), None)
    p = lambda x, y, z: M @ Vector((x, y, z))
    boite((1.75, 0.85, 0.85), matiere(BLEU, 0.35, vernis=0.4), p(0, 0, 0.43), r, bord=0.12)
    boite((1.95, 1.0, 0.14), matiere("#fff4ea", 0.35, vernis=0.4), p(0, -0.02, 0.9), r, bord=0.06)
    for k, (dx, coul) in enumerate(((-0.45, "#ffd928"), (0.45, "#ff8fae"))):
        dz = 0.0 if k else 0.0
        boite((0.36, 0.3, 0.12), matiere(coul, 0.35, vernis=0.4), p(dx, 0.08, 1.02), r, bord=0.04)
        boite((0.84, 0.5, 0.68), matiere(coul, 0.35, vernis=0.4), p(dx, 0.1, 1.42), r, bord=0.12)
        boite((0.68, 0.06, 0.5), matiere("#130f24", 0.12, vernis=0.6), p(dx, -0.14, 1.43), r, bord=0.028)
        g = random.Random(c * 3 + k)
        for i in range(6):
            t = i / 5
            z = 1.43 + (0.12 - 0.24 * t) * (-1 if HAUSSE else 1) + g.uniform(-0.04, 0.04)
            bon = g.random() < (0.8 if HAUSSE else 0.25)
            mm = matiere("#35f08d" if bon else "#ff3d55", lueur=3)
            h = g.uniform(0.08, 0.16)
            boite((0.062, 0.02, h), mm, p(dx - 0.25 + i * 0.1, -0.175, z), r, bord=0.009)
            boite((0.014, 0.018, h + 0.09), mm, p(dx - 0.25 + i * 0.1, -0.175, z), r, bord=0.005)
    # Un téléphone décroché, son fil en tire-bouchon.
    boite((0.3, 0.24, 0.1), matiere("#ff4d4d", 0.3, vernis=0.5), p(0.0 - c * 0.02, -0.3, 1.02), r, bord=0.045)
    fil = [p(-c * 0.02 + 0.05 * math.cos(k * 1.3) - c * k * 0.007, -0.42 - 0.03 * math.sin(k * 1.3) - 0.12, 0.98 - k * 0.0115) for k in range(46)]
    tube(fil, 0.016, matiere("#ff4d4d", 0.35), lisse=True)
    e = p(-c * 0.02 - c * 46 * 0.007, -0.56, 0.36)
    tube([e + Vector((0, 0, 0.12)), e + Vector((0.07, -0.03, 0)), e + Vector((0, 0, -0.14))], 0.05, matiere("#ff4d4d", 0.3, vernis=0.5), lisse=True)
    for d in (0.13, -0.15):
        sphere(0.075, matiere("#ff4d4d", 0.3, vernis=0.5), e + Vector((-0.03, 0, d)))


pupitre(-1)
pupitre(1)

# Les feuilles tombées au sol.
pages = [papier(), papier("#fffaf0", BLEU), papier("#fffaf0")]
for x, y, a in ((-1.35, -0.7, 20), (1.45, -0.95, -35), (0.35, -1.45, 70), (-0.7, 1.1, -10), (1.2, 0.9, 40), (-2.4, -1.1, -50), (2.7, -0.75, 15)):
    feuille(0.36, 0.48, random.choice(pages), (x, y, 0.05), (0, 0, a), 0.09)
for x, y, z, r in ((-1.75, 1.2, 3.35, (60, 20, 30)), (1.75, 1.0, 2.75, (75, -30, -20)), (-0.95, 1.6, 3.95, (50, -10, 60)), (0.85, 1.5, 3.55, (95, 25, 15)), (-2.9, 1.4, 2.6, (70, 0, -30)), (3.1, 1.2, 3.35, (60, 14, 25))):
    feuille(0.4, 0.54, random.choice(pages), (x, y, z), r, 0.22)

# ---------------------------------------------------------------- devant : des feuilles qui volent, floues sur les bords
with devant():
    for x, y, z, r, t in ((-1.3, -3.3, 2.62, (70, 24, 28), 1.0), (1.16, -3.6, 0.72, (62, -28, -24), 1.05), (-1.62, -4.0, 0.62, (80, 10, 50), 0.8), (2.0 if HAUSSE else 1.5, -2.6, 2.1 if HAUSSE else 2.75, (100, -18, 20), 0.9), (-2.55, -2.4, 1.5, (75, 30, -20), 1.0), (2.6, -2.2, 1.7, (65, -20, 40), 1.0)):
        feuille(0.42 * t, 0.56 * t, random.choice(pages), (x, y, z), r, 0.24)

# ---------------------------------------------------------------- la lumière
L = (-2.6, -7, 5)
zone(L, (0, 1, 1.4), 680, "#fff3e6", 1.5)
zone((4.5, -3.5, 3), (0, 1, 1.4), 200, "#c9b8ff", 2.5)
projecteur((0, -0.8, 7), (0, Y, 1.8), 900, "#fff0e0", 70, 0.9, 0.7)
zone((0, 2.2, 5), (0, 0, 1.0), 380, "#8fffc4" if HAUSSE else "#ff9aa6", 2.5)
tirer("bourse-hausse" if HAUSSE else "bourse", places=[(0, 0, 0), (-1.15, 0, 0), (1.15, 0, 0)], lampe=L)
