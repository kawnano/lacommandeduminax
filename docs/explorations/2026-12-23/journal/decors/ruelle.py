"""La ruelle, la nuit, après la pluie : le rond de lumière du lampadaire, une coupe à la poubelle, une couronne de néon à moitié grillée."""
from commun import *
from commun import _maille, _objet, _poser

random.seed(5)
scene("#1d4468", 0.8)
cadre(flou=1.6)

# Le bitume, un peu luisant, et ses flaques : de vrais miroirs aux bords ronds.
boite((40, 40, 0.2), matiere("#5c7a92", 0.36, grain=0.12), (0, 8, -0.1), bord=0)
eau = matiere("#86a9cc", 0.03, metal=1)


def flaque(x, y, l, p, graine):
    g = random.Random(graine)
    ph = [g.uniform(0, 6.28) for _ in range(3)]
    pts = []
    for k in range(72):
        a = 2 * math.pi * k / 72
        r = 1 + 0.16 * math.sin(2 * a + ph[0]) + 0.13 * math.sin(3 * a + ph[1]) + 0.05 * math.sin(5 * a + ph[2])
        pts.append((l * r * math.cos(a), p * r * math.sin(a)))
    forme(pts, 0.03, eau, (x, y, 0.004), (0, 0, 0), bord=0.012)


for f in ((2.3, -1.45, 1.0, 0.5, 1), (-2.35, -1.35, 0.95, 0.42, 6), (-0.55, 3.1, 0.85, 0.7, 3), (1.05, 6.2, 0.7, 1.0, 4), (-0.1, -2.35, 0.75, 0.22, 7), (3.7, 1.3, 0.5, 0.5, 2), (1.02, -1.15, 0.2, 0.1, 9), (-1.05, -1.75, 0.16, 0.08, 8)):
    flaque(*f)

# ---------------------------------------------------------------- les deux murs de briques, qui s'enfoncent dans la ruelle
brique = [fondre([boite((0.62, 0.2, 0.27), matiere(c, 0.55, vernis=0.15), bord=0.06)]) for c in ("#2f6a7c", "#28596d", "#3a7a88", "#234f63")]


def mur(c):
    """c : -1 à gauche, 1 à droite. Le mur part du bord de l'image et file vers le fond."""
    a = math.radians(81 * c)
    o, d = Vector((c * 3.55, -1.2, 0)), Vector((-c * math.cos(abs(a)), math.sin(abs(a)), 0))
    ang = math.degrees(math.atan2(d.y, d.x))
    joint = boite((12, 0.1, 9), matiere("#143242", 0.8), o + d * 5.4 + Vector((c * 0.06, 0, 4.4)), (0, 0, ang), bord=0)
    for j in range(24):
        for i in range(19):
            p = o + d * ((i + 0.5 * (j % 2)) * 0.655)
            copie(random.choice(brique), (p.x + random.uniform(-0.012, 0.012), p.y, 0.16 + j * 0.3), (0, 0, ang))
    return o, d, ang


G, D = mur(-1), mur(1)


def surmur(m, t, z, sort=0.12):
    """Un point du mur `m`, à `t` de son début, qui sort de `sort`."""
    o, d, ang = m
    s = Vector((d.y, -d.x, 0)) * (1 if o.x < 0 else -1)
    p = o + d * t + s * sort
    return (p.x, p.y, z), (0, 0, ang if o.x > 0 else ang)


# Les fenêtres : une seule est encore allumée.
def fenetre(m, t, z, allumee):
    p, r = surmur(m, t, z, 0.1)
    boite((0.95, 0.16, 1.2), matiere("#f6c6cc", 0.45), p, r, bord=0.06)
    p, r = surmur(m, t, z, 0.17)
    boite((0.74, 0.1, 0.98), matiere("#ffc75a", 0.4, lueur=3.0) if allumee else matiere("#0f2234", 0.12, vernis=0.5), p, r, bord=0.02)
    p, r = surmur(m, t, z, 0.22)
    boite((0.06, 0.05, 1.0), matiere("#f6c6cc", 0.45), p, r, bord=0.02)
    boite((0.76, 0.05, 0.06), matiere("#f6c6cc", 0.45), p, r, bord=0.02)
    p, r = surmur(m, t, z - 0.66, 0.2)
    boite((1.1, 0.3, 0.12), matiere("#f6c6cc", 0.45), p, r, bord=0.05)


fenetre(G, 2.6, 2.9, True)
fenetre(G, 5.4, 2.9, False)
fenetre(D, 5.2, 3.0, False)
# Une gouttière.
for m, t in ((G, 4.0),):
    p, _ = surmur(m, t, 0, 0.2)
    tube([(p[0], p[1], 7), (p[0], p[1], 0.35), (p[0] + 0.18, p[1] - 0.18, 0.12)], 0.085, matiere("#e08a6a", 0.35, vernis=0.3))
    for z in (0.7, 2.2, 3.8):
        tore(0.1, 0.03, matiere("#b8644a", 0.4), (p[0], p[1], z))

# Le bout de la ruelle : des maisons dans la brume, un croissant de lune.
degrade(60, 30, [(0.36, "#3a7f98"), (0.5, "#1f4a73"), (0.72, "#0e1f45")], (0, 26, 6), 0.8)
for x, h, l, c in ((-2.6, 4.2, 2.6, "#1e4a66"), (-0.5, 5.6, 2.0, "#1a3f5e"), (1.5, 4.7, 2.2, "#204e6a"), (3.4, 6.2, 2.2, "#183a58")):
    boite((l, 2, h), matiere(c, 0.7), (x, 15, h / 2 - 0.2), bord=0.12)
    forme([(-l * 0.6, 0), (l * 0.6, 0), (0, l * 0.5)], 2.0, matiere("#142f4b", 0.7), (x, 15, h - 0.25), bord=0.1)
    for i in range(2):
        for j in range(int(h) - 1):
            if random.random() < 0.55:
                boite((0.34, 0.1, 0.46), matiere("#ffce6e", lueur=2.0), (x - l * 0.22 + i * l * 0.44, 13.96, 1.2 + j * 1.05), bord=0.04)
lune = [(math.cos(a), math.sin(a)) for a in (math.radians(50 + k * 6.5) for k in range(41))]
lune += [(0.5 + 0.779 * math.cos(a), 0.779 * math.sin(a)) for a in (math.radians(280.6 - k * 5.03) for k in range(1, 40))]
forme([(x * 0.62, y * 0.62) for x, y in lune], 0.2, matiere("#fff1c4", 0.5, lueur=1.6), (1.0, 20, 7.0), (90, -24, 0), bord=0.05)

# ---------------------------------------------------------------- le lampadaire
fonte = matiere("#1d2a4a", 0.25, vernis=0.5)
lx, ly = -1.75, 1.0
tour([(0.0, 0), (0.3, 0), (0.3, 0.1), (0.2, 0.18), (0.16, 0.42), (0.1, 0.5), (0.07, 0.62), (0.06, 3.3), (0.085, 3.34), (0.06, 3.4), (0.05, 3.9)], fonte, (lx, ly, 0))
tube([(lx, ly, 3.75), (lx + 0.05, ly, 4.05), (lx + 0.55, ly - 0.1, 4.2), (lx + 1.0, ly - 0.2, 3.98)], 0.05, fonte, lisse=True)
hx, hy, hz = lx + 1.02, ly - 0.2, 3.78
tour([(0.06, 0.2), (0.12, 0.17), (0.3, 0.05), (0.44, -0.1), (0.46, -0.14), (0.42, -0.13), (0.28, 0.0)], matiere("#ff5d6c", 0.3, vernis=0.5), (hx, hy, hz))
sphere(0.2, matiere("#ffe6a8", lueur=14), (hx, hy, hz - 0.1))
halo(1.5, "#ffcf87", (hx, hy - 0.05, hz - 0.12), 1.0, 3.0)
faisceau((hx, hy, hz - 0.15), (0.0, 0, 0), 1.75, "#ffdf9c", 0.2, 0.3, 0.02)
projecteur((hx, hy, hz - 0.36), (0.0, 0, 0), 2600, "#ffd793", 54, 0.16, 0.05)

# ---------------------------------------------------------------- les poubelles rondes, et la coupe jetée dedans
def poubelle(x, y, coul, couvercle=True, tourne=0):
    m, f = matiere(coul, 0.3, vernis=0.4), matiere("#16243a", 0.4)
    tour([(0, 0.0), (0.33, 0.0), (0.36, 0.03), (0.42, 0.95), (0.46, 0.97), (0.46, 1.03), (0.42, 1.04), (0.39, 0.97), (0.34, 0.3), (0, 0.3)], m, (x, y, 0.03))
    for k in range(14):
        a = 2 * math.pi * k / 14
        tube([(x + 0.36 * math.cos(a), y + 0.36 * math.sin(a), 0.14), (x + 0.415 * math.cos(a), y + 0.415 * math.sin(a), 0.86)], 0.026, m)
    for c in (-1, 1):
        tore(0.11, 0.026, f, (x + c * 0.45, y - 0.05, 0.7), (90, 0, 90), arc=360)
    if couvercle:
        tour([(0, 0.24), (0.1, 0.235), (0.3, 0.17), (0.46, 0.05), (0.5, 0.0), (0.46, -0.02)], m, (x, y, 1.05), (tourne, tourne, 0))
        tore(0.1, 0.03, f, (x + tourne * 0.004, y, 1.28), (90, 0, 0), arc=180)


poubelle(1.72, 0.95, "#26a58c", False)
poubelle(2.6, 0.5, "#3f63e8")
poubelle(-2.75, 0.2, "#26a58c", True, 5)
# Le couvercle, tombé devant.
M = Matrix.LocRotScale(Vector((2.0, -0.28, 0.16)), Euler((math.radians(16), math.radians(14), 0)), None)
tour([(0, 0.24), (0.1, 0.235), (0.3, 0.17), (0.46, 0.05), (0.5, 0.0), (0.46, -0.02)], matiere("#26a58c", 0.3, vernis=0.4), M.translation, (16, 14, 0))
tore(0.1, 0.03, matiere("#16243a", 0.4), M @ Vector((0, 0, 0.23)), (106, 14, 0), arc=180)
# La coupe, la tête en bas.
or_ = matiere("#ffbe26", 0.3, metal=0.6, vernis=0.4)
C = Matrix.LocRotScale(Vector((1.74, 0.9, 1.32)), Euler((math.radians(12), math.radians(158), 0)), Vector((1, 1, 1)) * 0.95)
eul = (12, 158, 0)
tour([(0, -0.42), (0.17, -0.42), (0.18, -0.34), (0.06, -0.3), (0.05, -0.16), (0.12, -0.1), (0.25, 0.04), (0.3, 0.3), (0.33, 0.33), (0.3, 0.35), (0.26, 0.3), (0, 0.05)], or_, C.translation, eul, 0.95)
boite((0.42, 0.42, 0.16), matiere("#5b2a86", 0.35, vernis=0.4), C @ Vector((0, 0, -0.47)), eul, bord=0.04)
for c in (-1, 1):
    tube([C @ Vector(p) for p in ((c * 0.27, 0, 0.24), (c * 0.47, 0, 0.22), (c * 0.42, 0, 0.02), (c * 0.22, 0, 0.0))], 0.035, or_, lisse=True)
# Un sac, un journal rose oublié par terre, une peau de banane.
sphere(0.42, matiere("#2b3a63", 0.22, vernis=0.5), (3.25, -0.3, 0.33), taille=(1, 0.95, 0.86))
tour([(0.12, 0), (0.06, 0.1), (0.13, 0.22), (0.05, 0.2)], matiere("#2b3a63", 0.25, vernis=0.5), (3.25, -0.3, 0.65))
j = fondre([boite((0.62, 0.44, 0.05), matiere(ROSE, 0.7), (0, 0, 0.05), bord=0.02), boite((0.6, 0.42, 0.04), matiere("#ffe6e6", 0.7), (0.03, 0.02, 0.085), (0, 0, 3), bord=0.015), boite((0.24, 0.16, 0.012), matiere(BLEU, 0.6), (-0.13, 0.08, 0.11), (0, 0, 3), bord=0.004), boite((0.2, 0.03, 0.012), matiere(ENCRE, 0.6), (0.16, 0.12, 0.11), (0, 0, 3), bord=0.004), boite((0.2, 0.03, 0.012), matiere(ENCRE, 0.6), (0.16, 0.05, 0.11), (0, 0, 3), bord=0.004)], False)
j.location, j.rotation_euler = (-1.35, -0.75, 0.0), (0, 0, 0.45)
for a in (20, 140, 260):
    r = math.radians(a)
    tube([(0.98, -0.62, 0.2), (0.98 + 0.13 * math.cos(r), -0.62 + 0.13 * math.sin(r), 0.16), (0.98 + 0.3 * math.cos(r), -0.62 + 0.3 * math.sin(r), 0.04)], 0.045, matiere("#ffd83a", 0.4), lisse=True)
tube([(0.98, -0.62, 0.19), (0.99, -0.62, 0.29)], 0.03, matiere("#8a5a1c", 0.5))

# ---------------------------------------------------------------- l'enseigne : une couronne de néon rose, dont la moitié est grillée, et sa flèche bleue vers la poubelle
ex, ey, ez = 1.72, 2.3, 3.0
boite((1.5, 0.16, 1.5), matiere("#101a33", 0.35, vernis=0.4), (ex, ey, ez), (0, 0, -8), bord=0.16)
for dx in (-0.4, 0.4):
    tube([(ex + dx, ey + 0.05, ez + 0.7), (ex + dx + 0.7, ey + 0.5, ez + 1.4)], 0.035, fonte)
E = Matrix.LocRotScale(Vector((ex, ey - 0.2, ez)), Euler((0, 0, math.radians(-8))), None)
q = lambda pts: [tuple(E @ Vector((x, 0, z))) for x, z in pts]
vif, mort = matiere("#ff5fa2", lueur=9), matiere("#6b4560", 0.25, vernis=0.4)
tube(q([(0.02, 0.5), (-0.2, 0.17), (-0.5, 0.38), (-0.4, -0.12), (0.0, -0.12)]), 0.038, vif)
tube(q([(0.06, 0.46), (0.2, 0.17), (0.5, 0.38), (0.4, -0.12), (0.05, -0.12)]), 0.038, mort)
for x, z, m in ((-0.5, 0.46, vif), (0.02, 0.58, vif), (0.5, 0.46, mort)):
    sphere(0.055, m, E @ Vector((x, 0, z)))
tube(q([(-0.45, -0.38), (0.12, -0.38), (0.3, -0.42), (0.36, -0.58)]), 0.036, matiere("#46c8ff", lueur=9), lisse=True)
tube(q([(0.24, -0.47), (0.37, -0.61), (0.48, -0.45)]), 0.036, matiere("#46c8ff", lueur=9))
ampoule((ex - 0.3, ey - 0.6, ez + 0.1), 55, "#ff5fa2", 0.4)
ampoule((ex, ey - 0.6, ez - 0.5), 26, "#46c8ff", 0.3)

# ---------------------------------------------------------------- la lumière
projecteur((0.2, -3.5, 3.2), (1.74, 0.9, 1.45), 220, "#ffe2a8", 14, 0.6, 0.2)
zone((-2.5, -7, 4.6), (0, 0, 1.0), 330, "#bcd8ff", 2.0)
zone((0, 9, 6), (0, 3, 0), 420, "#6fc3e6", 5)
zone((4, -3, 5), (3, 2, 1.4), 90, "#7aa8ff", 2.5)
tirer("ruelle", places=[(0, 0, 0), (-0.95, 0, 0), (0.95, 0, 0)], lampe=(hx, hy, hz - 0.2))
