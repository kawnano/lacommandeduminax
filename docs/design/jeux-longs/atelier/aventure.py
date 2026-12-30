"""Les tours qui marchent : la ligne claire. Un trait fin et noir, des aplats, une ombre violette, un désert immense."""
import math
import random

from rendus import *

PIERRES = [("#f2c9a0", "#e6a878"), ("#efe0c0", "#d9b98a"), ("#e8a08a", "#d17c6c")]


def tour_vivante(x, y, z, t, graine, tourne=0, pas=1.0, couleurs=PIERRES[0], fenetres=True):
    """Une tour qui marche : un corps de pierre, des maisons accrochées, deux grandes jambes."""
    g = random.Random(graine)
    a0 = math.radians(tourne)

    def p(px, py, pz):
        return (x + t * (px * math.cos(a0) - py * math.sin(a0)), y + t * (px * math.sin(a0) + py * math.cos(a0)), z + t * pz)

    c1, c2 = couleurs
    # les jambes : hanche, genou, cheville, pied
    for s in (-1, 1):
        av = s * pas
        h, k, c = (s * 0.8, 0, 5.4), (s * 0.95 + av * 0.75, -0.7, 3.1), (s * 0.9 + av * 0.55, 0.0 + (0.4 if s < 0 else 0), 0.62)
        S.tube([p(*h), p(*k)], 0.46 * t, c1)
        S.tube([p(*k), p(*c)], 0.34 * t, c1)
        S.sphere(0.56 * t, c2, p(*k))
        for i in range(3):
            q = 0.25 + i * 0.25
            S.sphere(0.5 * t, c2, p(*[u + (v - u) * q for u, v in zip(h, k)]), taille=(1.0, 1.0, 0.16))
        S.boite((1.15 * t, 1.5 * t, 0.5 * t), c1, p(c[0] + 0.1, c[1] - 0.25, 0.26), (0, 0, tourne), bord=0.16 * t)
        for i in range(3):
            S.sphere(0.24 * t, c2, p(c[0] - 0.26 + i * 0.36, c[1] - 1.05, 0.22))
    # le corps, étage par étage
    zz, r = 5.0, 1.62
    S.tour([(0, -0.55), (0.9, -0.5), (r, 0)], c2, p(0, 0, zz), taille=t)
    etages = []
    for i in range(6):
        h = g.uniform(1.25, 1.7)
        r2 = r * g.uniform(0.88, 1.0)
        S.tour([(r, 0), (r2, h)], c1 if i % 2 == 0 else c2, p(0, 0, zz), taille=t)
        S.cylindre(r2 * 1.13 * t, 0.2 * t, c2 if i % 2 == 0 else c1, p(0, 0, zz + h), bord=0.04 * t)
        etages.append((zz, h, (r + r2) / 2))
        zz += h
        r = r2 * 0.97
    for (z0, h, r_) in etages:
        n = g.randint(3, 5) if fenetres else 0
        for i in range(n):
            a = -math.pi / 2 + (i - (n - 1) / 2) * 0.62 + g.uniform(-0.12, 0.12)
            q = p(r_ * math.cos(a), r_ * math.sin(a), z0 + h * 0.5)
            rot = (0, 0, math.degrees(a) + 90 + tourne)
            S.boite((0.32 * t, 0.12 * t, 0.56 * t), "#3b4a63" if g.random() < 0.7 else "#ffd75e", q, rot, bord=0.03 * t)
        if g.random() < 0.75 and fenetres:  # une maison accrochée
            a = -math.pi / 2 + g.choice((-1, 1)) * g.uniform(0.75, 1.2)
            q = [(r_ + 0.32) * math.cos(a), (r_ + 0.32) * math.sin(a), z0 + h * 0.45]
            rot = (0, 0, math.degrees(a) + 90 + tourne)
            S.boite((0.8 * t, 0.7 * t, 0.7 * t), "#fff3dc", p(*q), rot, bord=0.03 * t)
            S.cylindre(0.72 * t, 0.55 * t, g.choice(("#2f9aa0", "#d9573f", "#4a6fc0")), p(q[0], q[1], q[2] + 0.62), rot, r2=0.02, cotes=4, bord=0)
            S.boite((0.2 * t, 0.1 * t, 0.26 * t), "#3b4a63", p((r_ + 0.7) * math.cos(a), (r_ + 0.7) * math.sin(a), q[2]), rot, bord=0)
    # le chapeau pointu, une bannière
    S.tour([(r * 1.35, 0), (r * 0.7, 0.9), (0.05, 2.7)], "#d9573f", p(0, 0, zz), taille=t)
    S.tube([p(0, 0, zz + 2.6), p(0, 0, zz + 3.9)], 0.05 * t, "#3b4a63")
    S.forme([(0, 0), (1.5, -0.1), (1.05, -0.4), (1.5, -0.75), (0, -0.7)], 0.05, "#ffd75e", p(0.05, 0, zz + 3.8), (90, 0, 8), bord=0, taille=t)
    return p, etages, zz


def dunes(graine, z=0.0):
    g = random.Random(graine)
    me = S.bpy.data.meshes.new("d")
    n, v, f = 220, [], []
    ph = [(g.uniform(0.05, 0.16), g.uniform(0.02, 0.09), g.uniform(0, 6), g.uniform(0.3, 1.0)) for _ in range(6)]
    for j in range(n):
        yy = -10 + (j / n) ** 2.2 * 400
        for i in range(n):
            xx = (i / n - 0.5) * (30 + yy * 2.2)
            hh = sum(a * (1 - abs(math.sin(xx * p_ + yy * q + r))) for p_, q, r, a in ph) * min(1, 0.16 + max(0, yy) / 34)
            v.append((xx, yy, hh * 1.5 - 0.9))
    for j in range(n - 1):
        for i in range(n - 1):
            k = j * n + i
            f.append((k, k + 1, k + n + 1, k + n))
    me.from_pydata(v, [], f)
    return S._maille(me, "#f3b787", (0, 0, z), (0, 0, 0), 1.0)


def ligne_claire(c, nom, ciel, loin="#f7c8b4", portee=(40, 150)):
    h, l = c["z"].shape
    a = ecran(c["albedo"])
    fond = c["z"] > 900
    o = lum(c["beaute"]) / np.maximum(lum(c["albedo"]), 0.02)
    ref = np.percentile(o[~fond], 90)
    o = nd.gaussian_filter(o / ref, 0.9)
    m = a.mean(2, keepdims=True)
    a = np.clip(m + (a - m) * 1.12, 0, 1)
    ombre = np.clip((0.6 - o) * 22 + 0.5, 0, 1)[..., None]
    img = a * (1 - ombre) + a * np.array([0.6, 0.5, 0.78]) * ombre
    img = np.where((o > 1.12)[..., None], np.clip(img * 1.06 + 0.04, 0, 1), img)
    # hachures dans l'ombre
    yy, xx = np.mgrid[:h, :l].astype(np.float32)
    ha = (np.abs(((xx + yy * 1.7) / 9 + bruit(h, l, 30, 2) * 0.8) % 1 - 0.5) < 0.075) & (o < 0.42) & ~fond
    # l'air : plus c'est loin, plus c'est pâle
    d = np.clip((c["z"] - portee[0]) / (portee[1] - portee[0]), 0, 0.82)[..., None]
    encre = np.array(hexa("#2a2140"))
    e = np.clip((contours(c, 0.02, 0.62, 0.17) - 0.55) * 2.4, 0, 1)
    e = np.clip(nd.gaussian_filter(e, 0.55) * 1.5, 0, 1)
    img = img * (1 - d) + hexa(loin) * d
    k = (np.maximum(e, ha * 0.6) * (~fond))[..., None] * (1 - d * 0.75)
    ciels = np.array([hexa(x) for x in ciel])
    t = np.clip(yy / h * 1.55 * (len(ciel) - 1), 0, len(ciel) - 1.001)
    i = t.astype(int)
    cl = ciels[i] * (1 - (t - i))[..., None] + ciels[np.minimum(i + 1, len(ciel) - 1)] * (t - i)[..., None]
    sil = nd.gaussian_filter(nd.binary_dilation(~fond, iterations=1).astype(np.float32), 0.5)
    img = np.where(fond[..., None], cl, img)
    img = img * (1 - k) + encre * k
    bord_ = (np.clip(sil, 0, 1) * fond * 0.0)[..., None]
    img = img * (1 - bord_) + encre * bord_
    ecrire(nom, img * (0.975 + 0.025 * bruit(h, l, 1, 4))[..., None], 88)


def soleil():
    l = S.bpy.data.lights.new("s", "SUN")
    l.energy, l.angle, l.color = 3.4, 0.01, S.lin("#fff2da")
    return S._poser(S.bpy.data.objects.new("s", l), (0, 0, 0), (48, -8, -52))


def rencontre():
    S.scene("#cfe8ff", 0.75)
    dunes(5)
    tour_vivante(3.7, 22, -0.6, 1.78, 4, -16, 1.15)
    tour_vivante(-21, 78, -2, 1.5, 9, 24, 0.9, PIERRES[2])
    tour_vivante(36, 120, -2, 1.7, 12, -20, 1.0, PIERRES[1], False)
    tour_vivante(-9, 170, -2, 1.7, 15, 10, 0.8, PIERRES[2], False)
    S.boite((3.6, 2.6, 1.2), "#dd9566", (-2.7, 1.2, -0.78), (0, 0, 14), bord=0.3)
    S.figurine("gobelin", "surpris", (-2.7, 0.9, -0.2), (0, 0, 152), 1.0, tete=(-16, 0, -14), grosse_tete=1.1)
    # des oiseaux
    g = random.Random(4)
    for _ in range(9):
        x, y, z = g.uniform(-9, 0), 32, g.uniform(12, 19)
        S.tube([(x - 0.5, y, z + 0.22), (x, y, z), (x + 0.5, y, z + 0.22)], 0.05, "#2a2140")
    soleil()
    S.camera((-0.6, -8.4, 1.5), (0.2, 10, 6.6), 29)
    ligne_claire(couches(1500, 1000, 24), "tours-rencontre", ("#3fb3c4", "#7fd0cf", "#c9e6cf", "#ffe3b8", "#ffc9a3"))


def escalade():
    S.scene("#cfe8ff", 0.75)
    dunes(7, -20)
    p, et, haut = tour_vivante(1.1, 6, -21.5, 1.9, 21, -8, 1.0)
    tour_vivante(-40, 100, -21, 2.2, 9, 24, 0.9, PIERRES[2])
    tour_vivante(52, 150, -21, 2.2, 12, -20, 1.0, PIERRES[1], False)
    # des prises : poutres, cordes, linge
    for x, z, l in ((-2.7, -1.22, 2.9), (-3.0, 2.3, 1.9), (3.9, 0.5, 1.5)):
        S.boite((l, 0.7, 0.2), "#9a5b3c", (x, 2.7, z), bord=0.04)
        S.tube([(x - 0.5, 2.9, z), (x - 0.2, 3.4, z - 0.8)], 0.06, "#9a5b3c")
    S.tube([(4.4, 2.7, 4.4), (6.5, 2.7, 3.6), (9.5, 2.7, 4.8)], 0.04, "#2a2140", lisse=True)
    for i, m in enumerate(("#ffd75e", "#4a6fc0", "#d9573f", "#fff3dc")):
        S.panneau(0.6, 0.85, m, (5.0 + i * 1.0, 2.7, 3.5 + (0.12 if i in (0, 3) else -0.14)))
    S.figurine("gobelin", "effort", (-2.55, 2.75, -1.1), (6, 0, 128), 1.15, regard=(0.2, 0.9), tete=(-12, 0, -10), grosse_tete=1.1)
    soleil()
    S.camera((-2.6, -8.5, 4.2), (0.2, 6, 0.0), 36)
    ligne_claire(couches(1500, 1000, 24), "tours-escalade", ("#3fb3c4", "#7fd0cf", "#c9e6cf", "#ffe3b8", "#ffc9a3"), portee=(60, 210))


for f in (rencontre, escalade):
    if voulu(f.__name__):
        f()
