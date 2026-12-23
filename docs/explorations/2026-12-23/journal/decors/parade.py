"""La parade : une rue en fête, un podium étoilé, des fanions, des ballons ; devant, confettis et serpentins flous."""
from commun import *
from commun import _maille, _objet, _poser

random.seed(21)
scene("#8fd0ff", 0.85)
cadre(flou=1.5)
FETE = ["#ff4f5e", "#ffd21f", BLEU, "#ff8fae", "#19b38a", "#ff8a2b"]

degrade(90, 44, [(0.36, "#dff4ff"), (0.52, "#7fcbff"), (0.8, "#2f8cf0")], (0, 40, 10), 1.0)
nuage = matiere("#ffffff", 0.9, lueur=0.25)
for x, z, t in ((-5.2, 11.6, 1.0), (4.6, 13.0, 1.25), (0.9, 9.4, 0.7)):
    for dx, dz, r in ((-1.1, -0.1, 0.7), (-0.3, 0.3, 1.0), (0.7, 0.1, 0.85), (1.5, -0.15, 0.55)):
        sphere(r * t, nuage, (x + dx * t, 34, z + dz * t), taille=(1.15, 0.6, 0.85))

# La rue : pavés clairs, trottoirs, une bande peinte.
SANS_DEVANT.append(boite((40, 60, 0.2), matiere("#c9a79c", 0.6), (0, 18, -0.14), bord=0))
paves = [boite((0.56, 0.4, 0.1), matiere(c, 0.45, vernis=0.15), (0, 200, 0), bord=0.045) for c in ("#eebfae", "#e5b09f", "#f3cdbd")]
for j in range(-12, 36):
    for i in range(-10, 11):
        copie(random.choice(paves), ((i + 0.5 * (j % 2)) * 0.58, j * 0.42, -0.05 + random.uniform(-0.006, 0.006)))
for c in (-1, 1):
    boite((3, 40, 0.24), matiere("#fff0e4", 0.5), (c * 4.75, 16, 0.02), bord=0.08)


# ---------------------------------------------------------------- les façades
def facade(ou, ang, l, h, mur, volet, toit, graine, boutique=None):
    g = random.Random(graine)
    M = Matrix.LocRotScale(Vector(ou), Euler((0, 0, math.radians(ang))), None)
    p = lambda x, y, z: M @ Vector((x, y, z))
    r = (0, 0, ang)
    creme = matiere("#fff6ea", 0.45)
    boite((l, 1.6, h), matiere(mur, 0.5), p(0, 0.8, h / 2), r, bord=0.08)
    boite((l + 0.22, 1.8, 0.2), creme, p(0, 0.75, h), r, bord=0.07)
    # Le toit mansardé, ses lucarnes rondes.
    o = forme([(-l / 2, 0), (l / 2, 0), (l / 2 - 0.35, 1.05), (-l / 2 + 0.35, 1.05)], 1.5, matiere(toit, 0.35, vernis=0.3), p(0, 0.8, h + 0.08), (90, 0, ang), bord=0.08)
    n = max(1, int(l / 0.95))
    for i in range(n):
        x = (i - (n - 1) / 2) * l / n
        cylindre(0.24, 0.3, creme, p(x, 0.02, h + 0.58), (90, 0, ang), bord=0.05)
        cylindre(0.16, 0.34, matiere("#9be0ff", 0.1, vernis=0.8), p(x, 0.0, h + 0.58), (90, 0, ang), bord=0.02)
    # Les fenêtres et leurs volets ouverts.
    for k in range(int((h - 1.5) / 1.15)):
        z = 2.1 + k * 1.15
        for i in range(n):
            x = (i - (n - 1) / 2) * l / n
            boite((0.44, 0.12, 0.74), creme, p(x, -0.02, z), r, bord=0.04)
            boite((0.33, 0.1, 0.62), matiere(g.choice(["#7fd0ff", "#ffe08a", "#a8e4ff"]), 0.08, vernis=0.8), p(x, -0.055, z), r, bord=0.02)
            boite((0.03, 0.05, 0.62), creme, p(x, -0.11, z), r, bord=0.01)
            for c in (-1, 1):
                boite((0.17, 0.06, 0.7), matiere(volet, 0.35, vernis=0.3), p(x + c * 0.33, -0.05, z), (0, 0, ang + c * 14), bord=0.025)
            boite((0.62, 0.2, 0.13), matiere("#e9785a", 0.5), p(x, -0.13, z - 0.44), r, bord=0.04)
            for q in range(4):
                sphere(0.075, matiere(g.choice(["#ff4f5e", "#ff8fae", "#ffd21f", "#3cc46a"]), 0.6), p(x - 0.21 + q * 0.14, -0.15, z - 0.35))
    if boutique:
        a, b = (matiere(c, 0.4, vernis=0.2) for c in boutique)
        boite((l - 0.3, 0.14, 1.05), matiere(volet, 0.35, vernis=0.3), p(0, -0.02, 0.62), r, bord=0.05)
        boite((l * 0.5, 0.1, 0.72), matiere("#fff0b8", 0.2, lueur=0.5, vernis=0.6), p(-l * 0.14, -0.08, 0.7), r, bord=0.03)
        boite((0.5, 0.1, 0.92), a, p(l * 0.3, -0.08, 0.56), r, bord=0.05)
        m = 8
        for i in range(m):
            w = (l - 0.1) / m
            x = (i - (m - 1) / 2) * w
            boite((w, 0.72, 0.07), a if i % 2 else b, p(x, -0.36, 1.32), (24, 0, ang), bord=0.02)
            cylindre(w / 2, 0.06, a if i % 2 else b, p(x, -0.7, 1.15), (90, 0, ang), bord=0.015)


for c in (-1, 1):
    t = [("#ff9fb2", "#2440e0", "#6d5bd0"), ("#ffd76a", "#19a08a", "#e8604a"), ("#8fdcc6", "#ff6f61", "#3b63c8")] if c < 0 else [("#ffb25e", "#7b3fd0", "#3f7fd8"), ("#a9c8ff", "#ff5a7e", "#e8604a"), (ROSE, "#19a08a", "#6d5bd0")]
    b = [("#ff4f5e", "#fff6ea"), (BLEU, "#fff6ea"), ("#19b38a", "#fff6ea")]
    for k, (mur, volet, toit) in enumerate(t):
        y = 1.3 + k * 3.3
        facade((c * (3.72 - k * 0.12), y, 0.12), c * -80, 3.1, 4.4 + [0.0, 0.9, 0.2][k], mur, volet, toit, k + 10 * c, b[(k + (c > 0)) % 3])
for x, l, h, t in ((-2.0, 2.2, 4.6, ("#fff0c9", "#ff6f61", "#3b63c8")), (0.3, 2.2, 5.6, (ROSE, "#2440e0", "#6d5bd0")), (2.5, 2.1, 4.2, ("#9fe0d0", "#ff8a2b", "#e8604a"))):
    facade((x, 15.5, 0.1), 0, l, h, *t, int(x * 7), ("#ff4f5e", "#fff6ea"))

# ---------------------------------------------------------------- les fanions, tendus d'un côté à l'autre
def fanions(a, b, creux, n, debut=0, t=0.3):
    a, b = Vector(a), Vector(b)
    P = [a.lerp(b, i / 40) - Vector((0, 0, creux * 4 * (i / 40) * (1 - i / 40))) for i in range(41)]
    tube(P, 0.014, matiere("#fff6ea", 0.6))
    for i in range(n):
        u = (i + 0.5) / n
        p = a.lerp(b, u) - Vector((0, 0, creux * 4 * u * (1 - u)))
        inc = math.degrees(math.atan2((b - a).z - creux * 4 * (1 - 2 * u), (b - a).x))
        forme(adoucir([(-t * 0.5, 0), (t * 0.5, 0), (0, -t * 1.25)], 0.12, 3), 0.03, matiere(FETE[(i + debut) % 6], 0.45, vernis=0.2), p, (90 + random.uniform(-14, 10), -inc, 0), bord=0.01)


fanions((-3.7, 2.2, 4.3), (3.7, 3.0, 4.15), 0.55, 19, 0, 0.34)
fanions((-3.6, 5.5, 4.5), (3.6, 4.6, 4.75), 0.6, 21, 2, 0.32)
fanions((-3.4, 9.5, 4.9), (3.4, 9.0, 4.7), 0.6, 21, 4, 0.32)


# Les ballons, en grappes de chaque côté.
def ballon(x, y, z, r, c, att):
    tour([(0.0, -1.18), (0.05, -1.14), (0.1, -1.1), (0.04, -1.03), (0.3, -0.86), (0.72, -0.45), (0.97, 0.05), (0.95, 0.42), (0.7, 0.8), (0.35, 0.97), (0.0, 1.02)], matiere(c, 0.12, vernis=0.8), (x, y, z), (random.uniform(-8, 8), random.uniform(-14, 14), 0), r)
    tube([(x, y, z - 1.15 * r), (x * 0.99, y, (z + att[2]) / 2), att], 0.009, matiere("#fff6ea", 0.6), lisse=True)


for c in (-1, 1):
    att = (c * 2.35, 0.7, 0.75)
    for x, y, z, r, k in ((2.1, 0.9, 2.45, 0.27, 0), (2.55, 0.7, 2.75, 0.29, 1), (2.38, 1.0, 3.25, 0.27, 2), (2.85, 1.05, 2.25, 0.26, 3), (2.95, 0.9, 3.15, 0.28, 4)):
        ballon(c * x, y, z, r, FETE[(k + (0 if c < 0 else 3)) % 6], att)

# ---------------------------------------------------------------- le podium : deux ronds étagés, des étoiles, des ampoules
H = 0.3
blanc = matiere("#fff6ea", 0.35, vernis=0.4)
cylindre(1.95, 0.16, matiere(BLEU, 0.3, vernis=0.5), (0, 0.1, 0.08), bord=0.06, cotes=128)
tore(1.95, 0.045, matiere("#ffd21f", 0.25, vernis=0.5), (0, 0.1, 0.14))
cylindre(1.5, 0.18, matiere("#ff4f5e", 0.3, vernis=0.5), (0, 0.1, H - 0.09), bord=0.06, cotes=128)
cylindre(1.38, 0.02, blanc, (0, 0.1, H), bord=0.008, cotes=128)
cylindre(1.3, 0.02, matiere("#ff8fae", 0.4, vernis=0.3), (0, 0.1, H + 0.006), bord=0.008, cotes=128)
for k in range(28):
    a = 2 * math.pi * k / 28
    if k % 2:
        e = etoile(0.062, matiere("#ffd21f", 0.25, vernis=0.5), (1.97 * math.sin(a), 0.1 - 1.97 * math.cos(a), 0.062), (90, 0, math.degrees(a)), 0.05, 0.015)
    sphere(0.045, matiere("#fff3c4", lueur=2.5), (1.52 * math.sin(a), 0.1 - 1.52 * math.cos(a), H - 0.08))
# Les barrières de fête.
for c in (-1, 1):
    for i in range(3):
        x = c * (2.45 + i * 0.86)
        boite((0.8, 0.12, 0.22), blanc, (x, 0.62, 0.68), bord=0.05)
        for q in range(3):
            boite((0.13, 0.13, 0.23), matiere("#ff4f5e", 0.35, vernis=0.3), (x - 0.27 + q * 0.27, 0.618, 0.68), (0, 24, 0), bord=0.03)
        for d in (-0.33, 0.33):
            cylindre(0.045, 0.72, matiere(BLEU, 0.35, vernis=0.4), (x + d, 0.66, 0.36), bord=0.015)
            sphere(0.07, matiere("#ffd21f", 0.3, vernis=0.4), (x + d, 0.66, 0.84))


# ---------------------------------------------------------------- les confettis
def confetti(ou, t, c):
    r = [random.uniform(0, 360) for _ in range(3)]
    k = random.random()
    m = matiere(c, 0.4, vernis=0.2)
    if k < 0.5:
        boite((0.11 * t, 0.012 * t, 0.075 * t), m, ou, r, bord=0.005 * t)
    elif k < 0.8:
        cylindre(0.05 * t, 0.012 * t, m, ou, r, bord=0.004 * t, cotes=32)
    else:
        etoile(0.075 * t, m, ou, r, 0.02 * t, 0.005 * t)


for _ in range(210):
    confetti((random.uniform(-4, 4), random.uniform(-0.9, 6), random.uniform(0.7, 5.2)), random.uniform(0.8, 1.2), random.choice(FETE + ["#ffffff"]))
for _ in range(90):
    x, y = random.uniform(-3.5, 3.5), random.uniform(-3.0, 2.5)
    if math.hypot(x, y - 0.1) > 2.05:
        o = boite((0.11, 0.075, 0.012), matiere(random.choice(FETE), 0.4), (x, y, 0.012), (0, 0, random.uniform(0, 360)), bord=0.004)

# ---------------------------------------------------------------- devant : gros confettis et serpentins, flous, sur les bords
with devant():
    def spirale(x, y, z, r, tours, pas, incl, c, large=0.1):
        M = Matrix.LocRotScale(Vector((x, y, z)), Euler([math.radians(a) for a in incl]), None)
        n = int(tours * 8)
        ruban([M @ Vector((r * math.cos(k * math.pi / 4), r * math.sin(k * math.pi / 4), -k * pas / 8)) for k in range(n + 1)], large, matiere(c, 0.4, vernis=0.3), 0.006)

    spirale(-1.02, -4.0, 2.62, 0.13, 4.5, 0.17, (0, -16, 0), "#ff4f5e")
    spirale(1.08, -3.9, 2.6, 0.12, 4, 0.18, (0, 18, 40), "#ffd21f")
    spirale(1.7, -3.2, 1.7, 0.13, 4, 0.17, (10, -8, 80), BLEU)
    spirale(-1.75, -3.2, 1.5, 0.12, 3.5, 0.17, (0, 14, 0), "#ff8fae")
    for x, y, z, t, c in ((-0.98, -4.9, 1.05, 1.25, "#ffd21f"), (-0.88, -4.4, 0.62, 1.1, BLEU), (1.02, -4.6, 0.72, 1.3, "#ff8fae"), (0.86, -5.0, 1.2, 0.95, "#ff4f5e"), (-1.3, -4.3, 1.75, 1.1, "#19b38a"), (1.3, -4.4, 1.25, 1.1, "#19b38a"), (-1.5, -4.0, 0.7, 1.4, "#ff4f5e"), (1.55, -4.0, 0.75, 1.4, "#ffd21f"), (-0.6, -4.7, 2.5, 0.9, BLEU), (0.55, -4.5, 2.62, 0.95, "#ff4f5e"), (-0.35, -5.0, 0.62, 0.9, "#ff8a2b")):
        confetti((x, y, z), t, c)

# ---------------------------------------------------------------- la lumière : un franc soleil
s = bpy.data.lights.new("soleil", "SUN")
s.energy, s.color, s.angle = 3.1, lin("#fff0d2"), math.radians(2.5)
o = _poser(bpy.data.objects.new("soleil", s), (-4, -6, 7))
o.rotation_euler = (Vector((0, 0, 0)) - Vector((-4.2, -5.6, 7.4))).to_track_quat("-Z", "Y").to_euler()
L = (-12, -16, 21)
zone((4, -6, 3), (0, 0, 1.5), 160, "#ffd9e4", 3)
tirer("parade", places=[(0, 0, H), (-0.95, 0, H), (0.95, 0, H)], lampe=L)
