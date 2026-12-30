"""Tout le monde ment : le wagon-restaurant d'un train de nuit, gravé en noir et blanc. Le rouge n'apparaît que sur un mensonge."""
import math
import random

from rendus import *

SUSPECTS = ("nain", "gorille", "durag", "chat", "coureur")
ENCRE, PAPIER, ROUGE = hexa("#14110f"), hexa("#ece5d6"), hexa("#d3261b")


def graver(c, papier=PAPIER, encre=ENCRE):
    """Des tailles de burin : des traits qui suivent le volume et grossissent dans l'ombre."""
    h, l = c["z"].shape
    a = lum(ecran(c["albedo"]))
    t = ecran(lum(c["beaute"]) * 1.0)
    t = np.clip(0.1 + 0.95 * t, 0, 1) ** 0.9
    t = nd.gaussian_filter(t, 0.7)
    yy, xx = np.mgrid[:h, :l].astype(np.float32)
    n = c["normale"]
    nx, nz = nd.gaussian_filter(n[..., 0], 9), nd.gaussian_filter(n[..., 2], 9)

    def tailles(angle, pas, creux):
        k = math.radians(angle)
        p = (xx * math.sin(k) + yy * math.cos(k)) / pas + (nx * math.cos(k * 1.3) + nz) * creux
        return np.abs((p % 1) - 0.5) * 2  # 0 au milieu du trait

    e1, e2 = tailles(12, 5.2, 0.9), tailles(-52, 5.6, 0.6)
    # largeur du trait selon l'ombre ; la seconde taille croise dans le noir
    l1 = np.clip((0.66 - t) * 1.55, 0, 1.02)
    l2 = np.clip((0.3 - t) * 2.2, 0, 0.9)
    m = np.maximum(np.clip((l1 - e1) * 3.0 + 0.5, 0, 1) * (l1 > 0.02), np.clip((l2 - e2) * 3.0 + 0.5, 0, 1) * (l2 > 0.02))
    trait = np.clip((contours(c, 0.03, 0.7, 0.2) - 0.55) * 2.6, 0, 1)
    trait = np.clip(nd.gaussian_filter(nd.grey_dilation(trait, size=2), 0.5) * 1.3, 0, 1)
    sombre = t < 0.2
    # dans le noir, le contour est gravé en clair
    noir = np.where(sombre, m * (1 - trait * 0.95), np.maximum(m, trait))[..., None]
    return papier * (1 - noir) + encre * noir


def wagon():
    S.scene("#30303a", 0.35)
    bois, clair, cuir = S.matiere("#4a3526", 0.5), S.matiere("#a98560", 0.5), S.matiere("#5a2c2a", 0.6)
    S.boite((16, 9, 0.2), "#3a2c24", (0, 2, -0.1), bord=0)
    # le fond du wagon : panneaux, fenêtres, la neige dehors
    nuit = S.matiere("#0a0f1c", 0.4)
    for i in range(4):
        x = -5.7 + i * 3.8
        S.panneau(3.0, 2.3, nuit, (x, 4.2, 2.75))
        S.forme([(-1.9, 0), (1.9, 0), (1.9, 5), (-1.9, 5)], 0.25, bois, (x, 4.0, 0), trous=[[(-1.3, 1.75), (1.3, 1.75), (1.3, 3.45)] + [(1.3 * math.cos(a), 3.45 + 0.4 * math.sin(a)) for a in (math.pi * j / 12 for j in range(1, 12))] + [(-1.3, 3.45)]])
        S.tore(0.01, 0.01, clair, (x, 3.8, 1))
        S.boite((2.9, 0.3, 0.12), clair, (x, 3.8, 1.7), bord=0.03)
        for s in (-1, 1):  # rideaux
            for j in range(4):
                S.cylindre(0.1, 2.05, cuir, (x + s * (1.36 - j * 0.12), 3.78, 2.78), bord=0, r2=0.08)
        S.boite((1.5, 0.12, 0.9), clair, (x, 3.82, 0.75), bord=0.05)
        S.boite((0.16, 0.2, 5), clair, (x + 1.9, 3.82, 2.5), bord=0.04)
        S.sphere(0.2, S.matiere("#ffffff", lueur=7), (x + 1.9, 3.5, 3.35), taille=(1, 1, 1.3))
        S.ampoule((x + 1.9, 3.1, 3.4), 40, "#ffffff", 0.15)
    g = random.Random(2)
    for _ in range(120):
        S.sphere(g.uniform(0.012, 0.04), S.matiere("#ffffff", lueur=2), (g.uniform(-7, 7), 4.12, g.uniform(1.8, 3.8)), taille=(1.8, 0.4, 0.7))
    # la grande table, la nappe
    nappe = S.matiere("#f4f0e6", 0.8)
    S.boite((10.4, 2.0, 0.12), nappe, (0, 0.2, 1.18), bord=0.04)
    for i in range(52):
        S.cylindre(0.12, 1.0, nappe, (-5.15 + i * 0.202, -0.74, 0.72), bord=0, cotes=12, r2=0.09)
    # le plafond, en berceau
    for i in range(9):
        S.boite((16, 0.9, 0.12), bois if i % 2 else clair, (0, 4.0 - i * 0.75, 4.55 + 0.75 * math.sin(math.pi * i / 16)), (-i * 5 + 20, 0, 0), bord=0.03)
    # les suspects, assis derrière
    etats = {"nain": ("boude", (0.7, 0), 8, 1.2, 1.05), "gorille": ("sceptique", (0.6, 0), 8, 1.08, 0.62), "durag": ("siffle", (-0.8, 0.5), -4, 1.12, 0.42), "chat": ("gene", (-0.6, -0.4), -8, 1.08, 0.38), "coureur": ("peur", (-0.7, 0), -16, 1.08, 0.5)}
    for i, id in enumerate(SUSPECTS):
        e, r, t, k, z = etats[id]
        o = S.figurine(id, e, (-4.05 + i * 2.02, 1.85, z), (0, 0, t), k, regard=r, grosse_tete=1.12)
        o.pass_index = i + 1
    # sur la table : lampe, assiettes, verres, l'écrin vide
    for x in (-1.9, 2.1, 4.2):
        S.cylindre(0.42, 0.04, "#ffffff", (x, 0.1, 1.27), bord=0.015)
        S.cylindre(0.26, 0.05, "#d8d2c4", (x, 0.1, 1.29), bord=0.015)
    for x in (-4.7, -1.15, 1.35, 3.15):
        S.tour([(0.16, 0), (0.03, 0.03), (0.03, 0.26), (0.15, 0.36), (0.17, 0.62)], S.matiere("#e8e8f0", 0.1), (x, -0.2, 1.25))
    S.tour([(0.3, 0), (0.08, 0.1), (0.06, 0.62), (0.06, 0.66)], clair, (-3.0, -0.15, 1.25))
    S.tour([(0.42, 0), (0.24, 0.42)], S.matiere("#ffffff", 0.7, lueur=1.6), (-3.0, -0.15, 1.8))
    S.ampoule((-3.0, -0.45, 2.2), 26, "#ffffff", 0.2)
    ec = S.matiere("#201818", 0.4)
    S.boite((0.55, 0.45, 0.16), ec, (0.15, -0.45, 1.34), bord=0.03)
    S.boite((0.55, 0.05, 0.42), ec, (0.15, -0.2, 1.62), (-14, 0, 0), bord=0.02)
    S.boite((0.42, 0.32, 0.05), "#ffffff", (0.15, -0.46, 1.43), bord=0.02)
    S.zone((-5, -7, 6.5), (0, 1.5, 2.2), 1500, taille=1.2)
    S.camera((0.0, -11.2, 3.0), (0.0, 1, 2.42), 61)
    c = couches(1500, 1000, 32)
    H, L = c["z"].shape
    grain = (0.96 + 0.04 * bruit(H, L, 1.0, 5))[..., None]
    ecrire("enquete-base", graver(c) * grain, 84)
    # chaque suspect, en rouge : une couche transparente par personne
    r = graver(c, papier=hexa("#ffdcd0"), encre=ROUGE)
    pos = {}
    for i, id in enumerate(SUSPECTS):
        m = c["index"] == i + 1
        ys, xs = np.where(m)
        x0, x1, y0, y1 = xs.min(), xs.max() + 1, ys.min(), ys.max() + 1
        al = nd.gaussian_filter(m.astype(np.float32), 0.6)
        im = Image.fromarray((np.dstack([r, al])[y0:y1, x0:x1].clip(0, 1) * 255).astype(np.uint8))
        im.save(f"{SORTIE}/enquete-{id}.webp", quality=84, method=6)
        pos[id] = [round(100 * v, 2) for v in (x0 / L, y0 / H, (x1 - x0) / L, (y1 - y0) / H)]
    print("PLACES", pos)


wagon()
