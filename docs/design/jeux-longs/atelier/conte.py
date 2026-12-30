"""Le Nain n'est pas d'accord : un vrai livre animé. Papier découpé, languettes, ombres portées, une lampe de chevet."""
import math
import random

from rendus import *


def decoupe(id, expr, tourne=0, large=700, **k):
    """La figurine imprimée à plat puis découpée aux ciseaux, avec son bord blanc. → chemin de l'image"""
    f = f"/tmp/longs/papier-{id}-{expr}-{tourne}.png"
    if os.path.exists(f):
        return f
    S.scene("#ffffff", 0.9)
    S.figurine(id, expr, (0, 0, 0), (0, 0, tourne), **k)
    S.zone((-4, -8, 7), (0, 0, 1.3), 700, taille=3)
    c = S.camera((0, -12, 1.4), (0, 0, 1.4), 50)
    c.data.type, c.data.ortho_scale = "ORTHO", 3.5
    c = couches(large, large, 24)
    m = c["z"] < 900
    a = ecran(c["beaute"] / np.percentile(lum(c["beaute"])[m], 97) * 0.95)
    o = lum(c["beaute"]) / np.maximum(lum(c["albedo"]), 0.02)
    o = nd.gaussian_filter(o / np.percentile(o[m], 85), 1.2)
    a = np.where((o < 0.62)[..., None], a * np.array([0.72, 0.66, 0.78]), a)
    e = np.clip(nd.gaussian_filter((contours(c, 0.05, 0.9, 0.25) > 0.9).astype(np.float32), 0.8), 0, 1)[..., None] * 0.75
    a = a * (1 - e) + hexa("#3b2417") * e
    b = nd.gaussian_filter(nd.binary_dilation(m, iterations=13).astype(np.float32), 5) > 0.5
    b = nd.binary_fill_holes(b)
    img = np.where(m[..., None], a, hexa("#fffaf0"))
    al = nd.gaussian_filter(b.astype(np.float32), 0.8)
    Image.fromarray((np.dstack([img, al]).clip(0, 1) * 255).astype(np.uint8)).save(f)
    return f


def papier(c):
    return S.matiere(c, 0.92, grain=0.1)


def feuille(points, m, ou, tourne=(90, 0, 0), t=1.0, ep=0.035):
    return S.forme(points, ep, papier(m), ou, tourne, bord=0.004, taille=t)


def cercle(x, y, r, n=28, a0=0, a1=math.tau):
    return [(x + r * math.cos(a0 + (a1 - a0) * i / n), y + r * math.sin(a0 + (a1 - a0) * i / n)) for i in range(n + 1)]


def bosses(l, h, n, g, creux=0.35):
    """Le haut d'un buisson ou d'une colline, en demi-ronds."""
    w = l / n
    r = [(-l / 2 + w * (i + 0.5), w * 0.62, h * (1 - creux * abs(2 * (i + 0.5) / n - 1) ** 1.6) + g.uniform(-0.1, 0.1) * h) for i in range(n)]
    p = [(-l / 2, 0)]
    for i in range(n * 16 + 1):
        x = -l / 2 + l * i / (n * 16)
        p.append((x, max(k + math.sqrt(max(0, q * q - (x - c) ** 2)) * 0.8 for c, q, k in r)))
    return p + [(l / 2, 0)]


def sapin(h, l):
    p = [(-0.07, 0), (-0.07, h * 0.12)]
    for i in range(4):
        y, w = h * (0.12 + i * 0.2), l * (1 - i * 0.22)
        p += [(-w, y), (-w * 0.42, y + h * 0.2)]
    q = [(-x, y) for x, y in reversed(p)]
    return p + [(0, h)] + q


def chateau(t):
    p = [(-1.6, 0), (-1.6, 2.1)]
    cr = lambda x0, x1, y, n: [(x0 + (x1 - x0) * (i + j) / (2 * n - 1), y + (0.2 if (i % 2 == 0) else 0)) for i in range(2 * n - 1) for j in (0, 1)]
    p += cr(-1.6, -0.95, 2.1, 3) + [(-0.95, 1.5)] + cr(-0.95, 0.95, 1.5, 5)[1:] + [(0.95, 2.1)] + cr(0.95, 1.6, 2.1, 3) + [(1.6, 0), (0.42, 0)] + cercle(0, 0.62, 0.42, 14, 0, math.pi) + [(-0.42, 0)]
    return [(x * t, y * t) for x, y in p]


def livre(etat):
    """etat 0 : le Nain minuscule devant le château. 1 : il a tiré la languette, et c'est lui le géant."""
    img = decoupe("nain", "colere" if etat == 0 else "fier", 14 if etat == 0 else -8, regard=(0.4, 0.2) if etat == 0 else (0, 0))
    drag = decoupe("gobelin", "surpris" if etat else "malicieux", -26, regard=(-0.5, 0))
    S.scene("#5a4a5e", 0.6)
    g = random.Random(6)
    S.boite((60, 40, 1), S.matiere("#5a2f22", 0.45, grain=0.08), (0, 6, -1.0), bord=0)
    # le livre ouvert : couverture, tranches, deux pages un peu bombées
    S.boite((13.2, 8.6, 0.16), S.matiere("#9c2f2a", 0.6, grain=0.1), (0, 0.2, -0.42), bord=0.07)
    for s in (-1, 1):
        for i in range(6):
            S.boite((6.2 - i * 0.03, 7.9, 0.045), papier("#efe2c8" if i % 2 else "#fbf2de"), (s * 3.12, 0.2, -0.32 + i * 0.05), (0, s * (0.5 + i * 0.1), 0), bord=0.01)
    S.cylindre(0.05, 8, papier("#d9c7a5"), (0, 0.2, 0.02), (90, 0, 0), bord=0)
    y0 = 0.03
    # le ciel de papier, plié au fond
    S.panneau(12.2, 5.6, papier("#2f55a0"), (0, 4.0, 2.75), (82, 0, 0))
    lune = cercle(0, 0, 0.8, 40)
    feuille(lune, "#ffe9a8", (-3.6, 3.7, 4.1), (84, 0, 0))
    for _ in range(26):
        x, z = g.uniform(-5.7, 5.7), g.uniform(2.6, 5.3)
        r = g.uniform(0.05, 0.12)
        feuille([(r * (1 if i % 2 == 0 else 0.42) * math.cos(math.tau * i / 10), r * (1 if i % 2 == 0 else 0.42) * math.sin(math.tau * i / 10)) for i in range(10)], "#ffe9a8", (x, 3.75 + (z - 2.75) * 0.14 - 0.06, z), (82, 0, 0), ep=0.02)
    for x, z, t, m in ((-1.9, 4.55, 0.75, "#f4f0ea"), (3.9, 4.2, 1.0, "#f4f0ea"), (0.9, 5.05, 0.5, "#dfe3ee")):
        feuille(bosses(2.4, 0.3, 4, g), m, (x, 3.2, z), t=t)
        S.tube([(x, 3.2, z + 0.3), (x, 3.2, z + 3)], 0.008, "#c9c2b4")
    # collines et sapins, plan par plan
    feuille(bosses(12, 1.0, 5, g, 0.1), "#3f6f8f", (0, 3.3, y0))
    feuille(bosses(11.6, 0.55, 7, g, -0.2), "#3f8f84", (0, 2.6, y0))
    for x, y, h, l, m in ((-5.2, 2.2, 2.5, 0.62, "#2f7466"), (-4.1, 1.7, 2.0, 0.55, "#3f8f6a"), (5.2, 2.1, 2.7, 0.66, "#2f7466"), (4.2, 1.5, 1.8, 0.5, "#3f8f6a"), (-5.4, 0.8, 1.6, 0.46, "#58a86f"), (5.5, 0.6, 1.5, 0.44, "#58a86f")):
        feuille(sapin(h, l), m, (x, y, y0), (90, 0, g.uniform(-8, 8)))
    t = 1.35 if etat == 0 else 0.62
    cx, cy = (1.7, 1.5) if etat == 0 else (2.75, 0.2)
    # le château : deux épaisseurs, toits, fanions
    feuille(chateau(t), "#e8b7a0", (cx, cy, y0))
    for s in (-1, 1):
        feuille([(-0.5 * t, 0), (0.5 * t, 0), (0, 1.05 * t)], "#c2453b", (cx + s * 1.27 * t, cy - 0.05, y0 + 2.3 * t))
        feuille([(-0.13 * t, 0), (0.13 * t, 0)] + cercle(0, 0.34 * t, 0.13 * t, 10, 0, math.pi), "#4a2c4a", (cx + s * 1.27 * t, cy - 0.05, y0 + 1.35 * t))
    feuille([(-0.6 * t, 0), (-0.6 * t, 3.0 * t), (0.6 * t, 3.0 * t), (0.6 * t, 0)], "#d99a86", (cx, cy + 0.5, y0))
    feuille([(-0.8 * t, 0), (0.8 * t, 0), (0, 1.35 * t)], "#c2453b", (cx, cy + 0.45, y0 + 3.0 * t))
    # le Roi gobelin au balcon
    k = 1.9 * t
    S.panneau(k, k, S.image(drag, 0.9, 0.12), (cx, cy - 0.12, y0 + 1.5 * t + k * 0.36), (88, 0, 0))
    feuille([(-0.8 * t, 0), (0.8 * t, 0), (0.8 * t, 0.4 * t), (-0.8 * t, 0.4 * t)], "#f0c7b2", (cx, cy - 0.2, y0 + 1.42 * t))
    # le Nain
    h = 2.5 if etat == 0 else 6.4
    x, y = (-1.75, -0.9) if etat == 0 else (-1.5, 0.5)
    S.panneau(h, h, S.image(img, 0.9, 0.12), (x, y, y0 + h * 0.475), (87, 0, -3))
    S.boite((0.5, 0.5, 0.02), papier("#fffaf0"), (x, y + 0.25, y0 + 0.02), bord=0)
    # l'herbe devant
    for x_, y_, l, m in ((-4.0, -0.4, 2.6, "#7fc07a"), (4.5, -0.9, 2.4, "#7fc07a")):
        feuille(bosses(l, 0.18, 6, g), m, (x_, y_, y0))
    # la languette à tirer
    s = 0 if etat == 0 else 1.1
    S.boite((1.0, 2.0, 0.03), papier("#c2453b"), (0.95, -3.6 - s, 0.08), bord=0.01)
    feuille([(-0.24, 0.16), (0.24, 0.16), (0, -0.26)], "#fff6e2", (0.95, -4.15 - s, 0.12), (0, 0, 0), ep=0.02)
    # la lampe
    S.zone((-6, -3.5, 8.5), (0, 1, 1), 1750, "#ffdcb0", 0.8)
    S.zone((8, -4, 6), (0, 1, 1), 420, "#a9b8ff", 3)
    S.camera((0, -13.2, 5.6), (0.0, 0.4, 1.95), 55, flou=((0, 0.3, 1.6), 1.6))
    c = couches(1500, 1000, 48)
    x = c["beaute"] * 1.15
    x = 1.3 * x / (1 + x * 0.42)
    h_, l_ = x.shape[:2]
    yy, xx = np.mgrid[:h_, :l_]
    v = 1 - 0.55 * np.clip(np.hypot((xx - l_ / 2) / l_, (yy - h_ / 2) / h_) - 0.32, 0, 1)
    ecrire(f"conte-{etat}", ecran(x) * v[..., None], 88)


for e in (0, 1):
    if voulu(str(e)):
        livre(e)
