"""La pesée : deux rivaux nez à nez, un micro suspendu entre eux, la foule, ses téléphones et ses flashs."""
from commun import *
from commun import _maille, _objet, _poser

random.seed(8)
scene("#3a0f3f", 0.45)
cadre(flou=1.15)
VIOLET, ROUGE = "#5a1f86", "#ff3b30"

# L'estrade : son plancher laqué, son nez arrondi, sa rampe d'ampoules.
boite((26, 5.6, 0.5), matiere("#7d1f5e", 0.22, vernis=0.5), (0, 0.55, -0.25), bord=0.1)
for i in range(-13, 14):
    boite((0.985, 5.4, 0.02), matiere("#8d2769" if i % 2 else "#7d1f5e", 0.24, vernis=0.4), (i, 0.55, 0.0), bord=0.008)
boite((26, 0.16, 0.16), matiere("#f0b53a", 0.22, metal=1), (0, -2.28, 0.0), bord=0.07)

# Les deux plateaux de la balance : le coin rouge, le coin bleu.
def plateau(x, coul):
    cylindre(0.86, 0.12, matiere("#f0b53a", 0.2, metal=1), (x, 0, 0.07), bord=0.05, cotes=96)
    cylindre(0.78, 0.1, matiere(coul, 0.3, vernis=0.5), (x, 0, 0.13), bord=0.03, cotes=96)
    for k in range(18):
        a = 2 * math.pi * k / 18
        sphere(0.032, matiere("#fff3cf", lueur=7), (x + 0.86 * math.cos(a), 0.86 * math.sin(a), 0.085))


H = 0.18
plateau(-0.98, ROUGE)
plateau(0.98, "#2f6bff")

# ---------------------------------------------------------------- la foule, floue, en gradins
HABITS = ["#ff4636", "#ffb52e", "#22c0b0", "#ff6fb0", "#8a5cf0", "#f6c6cc", "#3d86ff", "#ff8a3c"]
PEAUX = ["#f2c09c", "#c98a62", "#7a4a34", "#ffd7b8"]
modeles = []
for i in range(16):
    h, p = matiere(HABITS[i % 8], 0.6), matiere(PEAUX[(i * 3 + i // 8) % 4], 0.6)
    pose = i % 4
    o = [sphere(0.33, h, (0, 0, 0.42), taille=(1, 0.8, 1.4)), sphere(0.27, p, (0, 0, 1.1)), sphere(0.275, matiere(["#2b1a1a", "#7a4526", "#e8b64a", "#1c1a2b"][i // 4], 0.7), (0, 0.05, 1.16), taille=(1.02, 1, 0.95))]
    for c in (-1, 1):
        leve = pose < 2 or (pose == 2 and c == 1)
        x = 0.2 if pose == 0 else 0.46
        o.append(tube([(c * 0.26, 0, 0.62), (c * 0.46, -0.12, 0.92 if leve else 0.5), (c * x, -0.2, 1.42 if leve else 0.3)], 0.085, h, lisse=True))
        o.append(sphere(0.1, p, (c * x, -0.22, 1.5 if leve else 0.24)))
    if pose == 0 or pose == 2:  # un téléphone, écran vers nous
        x = 0.0 if pose == 0 else 0.46
        t = (0.5, 0.05, 0.3) if pose == 0 else (0.28, 0.05, 0.48)
        o.append(boite(t, matiere("#15101f", 0.3), (x, -0.27, 1.6 if pose == 0 else 1.66), bord=0.02))
        o.append(boite((t[0] - 0.05, 0.02, t[2] - 0.05), matiere(["#9fe0ff", "#ffe6f0"][i // 8], lueur=1.7), (x, -0.3, 1.6 if pose == 0 else 1.66), bord=0.005))
    modeles.append(fondre(o))
for r in range(7):
    for i in range(-11, 12):
        if random.random() < 0.94:
            copie(random.choice(modeles), ((i + 0.5 * (r % 2)) * 0.86 + random.uniform(-0.1, 0.1), 4.6 + r * 1.0, -1.35 + r * 0.42 + random.uniform(-0.08, 0.2)), (0, 0, random.uniform(-16, 16)), random.uniform(0.92, 1.12))
    boite((30, 0.8, 0.5), matiere("#2a0f3d", 0.7), (0, 4.8 + r, -1.6 + r * 0.42))
# Les flashs qui partent, dans la foule.
for x, r, t in ((-3.3, 1, 1.0), (-1.25, 3, 0.62), (1.55, 2, 0.75), (3.75, 2, 0.95), (0.35, 5, 0.5), (-4.6, 5, 0.6), (4.7, 5, 0.65), (2.7, 5, 0.45), (-2.3, 6, 0.4)):
    p = (x, 4.0 + r, 0.55 + r * 0.42)
    halo(t, "#dff0ff", p, 2.2, 2.2)
    sphere(t * 0.16, matiere("#ffffff", lueur=26), (p[0], p[1] + 0.05, p[2]))
    e = etoile(t * 0.95, matiere("#ffffff", lueur=5), (p[0], p[1] + 0.02, p[2]), (90, random.uniform(-12, 12), 0), 0.01, 0.003)
    e.data.splines.clear()
    s = e.data.splines.new("POLY")
    q = pts_etoile(t * 0.95, 0.09, 4)
    s.points.add(len(q) - 1)
    for b, u in zip(s.points, q):
        b.co = (*u, 0, 1)
    s.use_cyclic_u = True
    e.visible_diffuse = False
# Les barrières rembourrées.
for i in range(-5, 6):
    boite((1.42, 0.34, 0.62), matiere([ROUGE, "#ffc928", BLEU][i % 3], 0.4, vernis=0.3), (i * 1.46, 3.75, 0.0), bord=0.13)
degrade(60, 26, [(0.4, "#8a2a9a"), (0.62, "#23093f")], (0, 24, 6), 0.9)

# ---------------------------------------------------------------- la rampe, les deux faisceaux croisés
alu = matiere("#a996c9", 0.28, metal=0.85)
for z in (4.55, 4.85):
    tube([(-7, 2.6, z), (7, 2.6, z)], 0.05, alu)
for i in range(-14, 14):
    tube([(i * 0.5, 2.6, 4.55), (i * 0.5 + 0.25, 2.6, 4.85)], 0.028, alu)
for c, coul in ((-1, "#ff6a5e"), (1, "#6aa2ff")):
    ou, vers = (c * 3.0, 1.7, 4.45), (-c * 1.5, 1.3, 0.0)
    d = (Vector(ou) - Vector(vers))
    f = cylindre(0.2, 0.62, matiere("#251634", 0.3, vernis=0.4), Vector(ou) + d.normalized() * 0.25, r2=0.3)
    f.rotation_euler = (-d).to_track_quat("Z", "Y").to_euler()
    sphere(0.25, matiere(coul, lueur=12), ou, taille=(1, 1, 0.8))
    faisceau(ou, vers, 0.95, coul, 0.4, 0.24, 0.05)
    projecteur(ou, vers, 1500, coul, 24, 0.5, 0.2)

# Le micro d'annonceur, qui descend du plafond.
chrome, fente = matiere("#eceef8", 0.3, metal=0.75), matiere("#4a4263", 0.4)
Z, k = 3.0, 1.35
tube([(0, 0.1, 6), (0, 0.1, Z + 0.4 * k)], 0.035, matiere("#1a1420", 0.4))
cylindre(0.075 * k, 0.2 * k, matiere("#f0b53a", 0.2, metal=1), (0, 0.1, Z + 0.36 * k))
boite((0.36 * k, 0.3 * k, 0.56 * k), chrome, (0, 0.1, Z), bord=0.15 * k)
for i in range(-1, 3):
    boite((0.27 * k, 0.32 * k, 0.03 * k), fente, (0, 0.1, Z + 0.03 + i * 0.085 * k), bord=0.013 * k)
boite((0.055 * k, 0.345 * k, 0.5 * k), chrome, (0, 0.1, Z + 0.03), bord=0.025 * k)
boite((0.4 * k, 0.34 * k, 0.07 * k), matiere(ROUGE, 0.3, vernis=0.5), (0, 0.1, Z - 0.14 * k), bord=0.03 * k)
projecteur((-1.2, -5, 3.4), (0, 0.1, Z), 260, "#fff4e6", 12, 0.5, 0.4)

# ---------------------------------------------------------------- la lumière
L = (-2.4, -7, 5)
zone(L, (0, 0, 1.2), 520, "#fff0e4", 1.4)
zone((0, 2.6, 5.2), (0, 0, 0.5), 420, "#ffd9ef", 2)
zone((-5, 1, 6), (-1, 7, 0), 900, "#ff5d7a", 3)
zone((5, 1, 6), (1, 7, 0), 900, "#5f7bff", 3)
tirer("pesee", places=[(-0.98, 0, H), (0.98, 0, H)], lampe=L)
