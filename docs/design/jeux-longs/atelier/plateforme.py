"""Un long hiver : quatre rêves, quatre mains différentes. Encre, pixels, bande dessinée, vitrail."""
import math
import random
import re

from rendus import *

_PLI = {}


def numero(o, n):
    for x in o if isinstance(o, (list, tuple)) else (o,):
        x.pass_index = n
    return o


# ---------------------------------------------------------------- le rêve du Chat : l'encre
def encre():
    S.scene("#ffffff", 1.0)
    g = random.Random(3)
    n = "#000000"

    def toit(x, y, l, h, pente=0.5, chem=True):
        S.boite((l, 1.6, h + 8), n, (x, y, h / 2 - 10), bord=0)
        S.forme([(-l / 2 - 0.25, 0), (l / 2 + 0.25, 0), (l * 0.32, l * pente * 0.45), (-l * 0.32, l * pente * 0.45)], 1.9, n, (x, y, h - 6), bord=0)
        k = int(l / 0.34)
        for i in range(k):
            S.tube([(x - l / 2 - 0.2 + i * 0.36, y - 1.0, h - 6.02), (x - l * 0.32 + i * 0.36 * 0.64, y - 1.0, h - 6 + l * pente * 0.45)], 0.035, "#ffffff")
        if chem:
            S.boite((0.5, 0.5, 1.3), n, (x + l * 0.2, y + 0.2, h - 5.3 + l * pente * 0.4), bord=0)
            S.boite((0.66, 0.66, 0.16), n, (x + l * 0.2, y + 0.2, h - 4.6 + l * pente * 0.4), bord=0)

    toit(-4.2, 0, 4.6, 4.0, 0.42, False)
    toit(4.9, 0.5, 4.2, 3.4, 0.55)
    for i, (y, base) in enumerate(((9, 4.4), (17, 6.4), (28, 8.4))):
        x = -14 - i * 5
        while x < 14 + i * 5:
            l = g.uniform(2.6, 4.6)
            toit(x, y, l, base + g.uniform(-0.8, 1.4), g.uniform(0.4, 0.9))
            x += l + g.uniform(-0.2, 0.9)
    # un fil à linge pour marcher
    S.tube([(-2.4, 0, -0.75), (0.6, 0, -1.25), (3.2, 0, -0.45)], 0.035, n, lisse=True)
    # l'Ours, sur le fil
    numero(S.figurine("ours", "inquiet", (-0.35, 0, -1.17), (0, -5, 42), 0.62, grosse_tete=1.1, jambes=(20, -20)), 2)
    # le Chat, immense, la tête dans la lune
    numero(S.figurine("chat", "suspicieux", (3.0, 6.2, -2.7), (0, 0, -24), 2.9, regard=(-0.8, -0.4), grosse_tete=1.1), 3)
    numero(S.sphere(8.6, "#ff0000", (5.6, 40, 8.6), taille=(1, 0.05, 1)), 9)
    S.zone((-9, -7, 9), (0, 0, 0), 2600, taille=2)
    S.camera((0, -17, 0.9), (0, 0, 0.9), 62)
    c = couches(1500, 1000, 16)
    h, l = c["z"].shape
    papier = hexa("#efe6d3") * (0.94 + 0.08 * bruit(h, l, 1.2, 1) + 0.05 * bruit(h, l, 60, 2))[..., None]
    noir = hexa("#16130f")
    dx, dy = (bruit(h, l, 5, 5) - 0.5) * 16, (bruit(h, l, 5, 6) - 0.5) * 16
    yy, xx = np.mgrid[:h, :l].astype(np.float32)

    def tremble(m, k=1.0):
        return nd.map_coordinates(m.astype(np.float32), [yy + dy * k, xx + dx * k], order=1, mode="nearest")

    ici = c["z"] < 900
    # plus c'est loin, plus le lavis est clair
    lavis = np.interp(c["z"], [18, 21, 25, 34, 46], [1.0, 0.94, 0.5, 0.26, 0.13]) * ici
    lavis *= 0.72 + 0.56 * bruit(h, l, 26, 8)
    lavis = np.where(c["z"] < 21, ici * 1.0, lavis)
    lav = np.clip(nd.gaussian_filter(tremble(lavis), 0.8), 0, 1)
    img = papier
    rond = np.clip((tremble(c["index"] == 9, 1.6)) * (0.8 + 0.3 * bruit(h, l, 40, 9)), 0, 1)
    img = img * (1 - rond[..., None]) + (hexa("#c8321f") * (0.92 + 0.16 * bruit(h, l, 8, 3)[..., None])) * rond[..., None]
    sans = c["index"] != 9
    k = (lav * (nd.gaussian_filter(sans.astype(np.float32), 0.8)))[..., None]
    img = img * (1 - k) + noir * k
    # le pinceau laisse le papier : arêtes éclairées des personnages, yeux
    lm = lum(c["beaute"])
    al = lum(ecran(c["albedo"]))
    for i, seuil in ((2, 0.30), (3, 0.36)):
        m = nd.binary_erosion(c["index"] == i, iterations=3)
        t = contours(c, 0.05, 0.6, 0.12) > 0.75
        trait = nd.binary_dilation(t, iterations=1) & m & (bruit(h, l, 7, 11) > (0.33 if i == 2 else 0.47))
        clair = m & (al > 0.66)
        n_ = c["normale"]
        cote = m & ((n_[..., 0] * -0.8 + n_[..., 2] * 0.45) > 0.79) & (bruit(h, l, 9, 13) > 0.42)
        b = np.clip(tremble(trait | clair | cote, 0.35), 0, 1)[..., None]
        img = img * (1 - b) + papier * b
    # éclaboussures
    r = np.random.default_rng(5)
    for _ in range(70):
        x, y, t = r.uniform(0, l), r.uniform(0, h), abs(r.normal(0, 2.6)) + 0.6
        d = (xx - x) ** 2 + (yy - y) ** 2 < t * t
        img[d] = noir * 0.7 + img[d] * 0.3
    ecrire("hiver-encre", img, 86)


# ---------------------------------------------------------------- le rêve du Roi gobelin : 16 bits
def pixels():
    S.scene("#7fd6e8", 0.75)
    br, bc, he, te, bo = "#c9772f", "#f0b65a", "#4fc24a", "#8a4f2c", "#7a4a26"
    g = random.Random(8)

    def bloc(x, z, m=br, y=0):
        S.boite((0.96, 0.96, 0.96), m, (x, y, z), bord=0.09)
        if m == br:
            for dx, dz in ((-0.24, 0.22), (0.24, 0.22), (0, -0.22)):
                S.boite((0.4, 0.06, 0.34), bc, (x + dx, y - 0.49, z + dz), bord=0.03)

    def herbe(x0, n, z, prof=3):
        for i in range(n):
            for j in range(prof):
                S.boite((1, 1.4, 1), te if j else "#a5622f", (x0 + i, 0, z - j), bord=0.06)
                if g.random() < 0.6:
                    S.boite((0.26, 0.05, 0.2), "#c98a4e", (x0 + i + g.uniform(-0.25, 0.25), -0.72, z - j + g.uniform(-0.25, 0.1)), bord=0.02)
            S.boite((1.04, 1.6, 0.32), he, (x0 + i, 0, z + 0.48), bord=0.12)
            S.boite((0.5, 1.64, 0.3), he, (x0 + i + (0.2 if i % 2 else -0.2), 0, z + 0.32), bord=0.12)

    herbe(-9, 5, -3.2)
    herbe(3, 8, -3.2)
    for i, (x, z) in enumerate(((-3.2, -1.6), (-2.2, -1.6), (0.7, -0.2), (1.7, -0.2))):
        bloc(x, z)
    # la tour d'or
    or_, om, tx = S.matiere("#ffc93a", 0.3, 0.0), S.matiere("#e09a1c", 0.5), 5.0
    for i in range(7):
        S.cylindre(1.75 - i * 0.03, 0.96, or_ if i % 2 else om, (tx, 2.2, -2.2 + i * 0.96), bord=0.08, cotes=20)
    for i in range(8):
        a = math.tau * i / 8
        S.boite((0.6, 0.6, 0.6), or_, (tx + 1.65 * math.cos(a), 2.2 + 1.65 * math.sin(a), 4.35), (0, 0, math.degrees(a)), bord=0.08)
    S.boite((0.9, 0.3, 1.4), "#3a1d3f", (tx, 0.5, -1.9), bord=0.2)
    for z in (0.2, 2.2):
        S.boite((0.5, 0.3, 0.8), "#3a1d3f", (tx, 0.55, z), bord=0.2)
    S.figurine("gobelin", "defi", (tx - 0.1, 1.6, 4.0), (0, 0, -28), 0.92, regard=(-0.5, -0.5), grosse_tete=1.2)
    # collines et nuages
    for x, y, r, m in ((-9, 16, 6, "#3fae7a"), (0, 20, 7, "#5cc48a"), (10, 18, 7.5, "#3fae7a"), (-3, 14, 3.6, "#2f9468")):
        S.sphere(r, m, (x, y, -5.2), taille=(1, 0.5, 1))
    for x, z, t in ((-6.5, 5.2, 1), (0.8, 6.0, 0.8), (-6.2, 2.6, 0.5)):
        for dx, dz, r in ((-0.9, 0, 0.7), (0, 0.3, 1), (1, 0, 0.75)):
            S.sphere(r * t, S.matiere("#ffffff", 1, lueur=0.35), (x + dx * t, 12, z + dz * t))
    # pièces en arc, et le saut
    for i in range(6):
        a = math.radians(158 - i * 25)
        S.cylindre(0.3, 0.12, S.matiere("#ffdd3c", 0.25, lueur=0.35), (-0.7 + 2.9 * math.cos(a), -0.2, 0.6 + 2.3 * math.sin(a)), (90, 0, 25), bord=0.04, cotes=20)
    S.figurine("ours", "content", (-0.75, -0.2, 0.55), (0, 8, 52), 0.78, grosse_tete=1.25, jambes=(48, -42))
    for x in (-7.4, 7.2):
        S.cylindre(0.14, 1.5, bo, (x, -0.2, -2), cotes=8)
        S.sphere(0.8, "#2fa04a", (x, -0.2, -0.8), taille=(1, 0.8, 0.9))
    S.zone((-7, -10, 10), (0, 0, 0), 2600, "#fff3d6", 3)
    S.camera((0, -20, 1.2), (0, 0, 1.2), 72)
    c = couches(360, 240, 40)
    x = ecran(c["beaute"])
    h, l = x.shape[:2]
    m = x.mean(2, keepdims=True)
    x = np.clip(m + (x - m) * 1.35, 0, 1)
    yy = np.mgrid[:h, :l][0] / h
    ciel = c["z"] > 900
    bandes = [hexa(k) for k in ("#3aa0e0", "#5cbdf0", "#86d6f6", "#b8ecf4", "#e6f8e0")]
    t = np.clip(yy * 1.5 * 4, 0, 4) + (trame(h, l) - 0.5) * 0.9
    x = np.where(ciel[..., None], np.array(bandes)[np.clip(np.round(t), 0, 4).astype(int)], x)
    e = contours(c, 0.05, 1.1, 0.5) > 0.95
    x = np.where((e & ~ciel)[..., None], x * 0.36, x)
    x = np.clip(x + (trame(h, l)[..., None] - 0.5) * 0.05, 0, 1)
    p = Image.fromarray((x * 255).astype(np.uint8)).quantize(56, Image.Quantize.MEDIANCUT, dither=Image.Dither.NONE).convert("RGB")
    ecrire("hiver-pixels", np.asarray(p) / 255, sans_perte=True)


def poing(c):
    """Un bras du Gorille, levé, comme sur l'affiche de Plus ou moins."""
    if not _PLI:
        t = open(os.path.join(ICI, "../../affiches-jeux/atelier/plus.py")).read()
        exec("import math, numpy as np\nfrom studio import *\nfrom mathutils import Quaternion\n" + re.search(r"(?ms)^(?:def|class) pli.*?(?=^\S)", t).group(), _PLI)
    return _PLI["pli"]([(c * 0.6, -0.1, 1.32), (c * 0.76, -0.1, 1.02), (c * 0.87, -0.14, 0.72), (c * 0.79, -0.29, 0.38), (c * 0.735, -0.42, 0.2)], 0.3,
                       [(0.1, 0.5, (0, -c * 88, 0)), (0.6, 0.42, (14, -c * 122, 0))], (0.3, 0.85, 1.34), 0.06,
                       lambda P: S.pente(0.43 + 0.02 * S.pente(0.7, 0.9, P[:, 2]), 0.5 + 0.12 * S.pente(0.7, 0.9, P[:, 2]), P[:, 0] * c))


# ---------------------------------------------------------------- le rêve du Gorille : la bande dessinée
def planche():
    S.scene("#ffffff", 0.55)
    S.panneau(60, 40, "#ffd21f", (0, 9, 0))
    for i in range(18):
        a, b = math.tau * i / 18, math.tau * (i + 0.5) / 18
        S.forme([(0, 0), (40 * math.cos(a), 40 * math.sin(a)), (40 * math.cos(b), 40 * math.sin(b))], 0.1, "#ff9a1f", (2.0, 8.8, 0.8), bord=0)
    # le bruit du coup, sur lequel on marche
    for i, (ch, x, z, r, t) in enumerate((("B", -4.9, -2.1, 7, 4.6), ("O", -1.75, -2.55, -5, 4.6), ("U", 1.5, -2.5, 5, 4.6), ("M", 5.0, -2.3, -5, 4.6))):
        S.texte(ch, "#e8242f", t * 0.92, 1.1, "bowlby-one", (x, -0.4, z), (90, -r, 0), 0.03)
    S.figurine("gorille", "rage", (3.2, 2.4, -1.7), (0, 0, -20), 2.1, regard=(-0.6, -0.4), grosse_tete=1.12, poses=(poing(1), poing(-1)), eclat=1.6)
    S.figurine("ours", "crie", (-3.4, -0.4, 0.35), (0, -12, 40), 1.12, grosse_tete=1.2, jambes=(46, -46), eclat=1.25)
    g = random.Random(2)
    for _ in range(26):
        a, r = g.uniform(0, math.tau), g.uniform(2.6, 5)
        S.sphere(g.uniform(0.08, 0.26), "#5a4a6a", (0.3 + r * math.cos(a) * 1.4, 1.2, 0.4 + r * math.sin(a) * 0.8), taille=(1, 0.8, 0.7))
    S.zone((-8, -9, 9), (0, 0, 0), 2600, taille=1.2)
    S.camera((0, -18, 0.9), (0, 0, 0.9), 62)
    c = couches(1500, 1000, 24)
    h, l = c["z"].shape
    a = ecran(c["albedo"])
    o = lum(c["beaute"]) / np.maximum(lum(c["albedo"]), 0.02)
    o = nd.gaussian_filter(np.clip(o / np.percentile(o, 80), 0, 1.4), 1.2)
    m = a.mean(2, keepdims=True)
    a = np.clip(m + (a - m) * 1.25, 0, 1)
    a = np.round(a * 9) / 9
    yy, xx = np.mgrid[:h, :l].astype(np.float32)
    t, p = math.radians(30), 9.0
    u, v = (xx * math.cos(t) + yy * math.sin(t)) / p, (-xx * math.sin(t) + yy * math.cos(t)) / p
    d = np.hypot(u - np.round(u), v - np.round(v))
    r = np.clip((0.86 - o) * 0.8, 0, 0.6)
    points = np.clip((r - d) * p * 0.8 + 0.5, 0, 1)[..., None]
    img = a * (1 - points) + a * np.array([0.42, 0.34, 0.62]) * points
    # le fond : des points aussi
    f = (c["z"] > 25)
    df = np.clip((np.interp(np.hypot(xx - l * 0.62, yy - h * 0.45), [0, l * 0.62], [0.05, 0.62]) - d) * p * 0.8 + 0.5, 0, 1)
    fond = a * (1 - df[..., None] * 0.9) + hexa("#f2541b") * df[..., None] * 0.9
    img = np.where(f[..., None], fond, img)
    # encrage, plus épais autour des volumes
    e = contours(c, 0.035, 0.8, 0.3)
    gros = nd.binary_dilation(contours(c, 0.05, 9, 9) > 0.9, iterations=3)
    fin = nd.binary_dilation((e > 0.95) & ~f, iterations=1)
    enc = nd.gaussian_filter((gros | fin).astype(np.float32), 0.8)[..., None]
    img = img * (1 - enc) + hexa("#120d1c") * enc
    # l'encre rouge a un peu glissé, le papier est jauni
    img[..., 0] = np.roll(img[..., 0], 2, 1)
    img = img * (0.95 + 0.05 * bruit(h, l, 1.5, 3))[..., None] * hexa("#fff6e2")
    ecrire("hiver-bd", img, 86)


# ---------------------------------------------------------------- le rêve du Parrain : le vitrail
def vitrail():
    S.scene("#ffffff", 0.9)
    S.panneau(60, 40, "#1d3f8f", (0, 12, 0))
    cx, cz = 1.4, 1.9
    for r, m, y in ((5.6, "#0f6f7a", 11.5), (4.7, "#d9a01c", 11), (4.2, "#a3162c", 10.5), (2.9, "#e8b53a", 10)):
        S.cylindre(r, 0.1, m, (cx, y, cz), (90, 0, 0), bord=0)
    for i in range(12):
        a = math.tau * (i + 0.5) / 12
        S.cylindre(0.55, 0.1, ("#2c9c6a", "#3f63d6")[i % 2], (cx + 3.55 * math.cos(a), 10.2, cz + 3.55 * math.sin(a)), (90, 0, 0), bord=0)
    S.figurine("parrain", "defi", (cx, 3, -3.4), (0, 0, -10), 2.25, regard=(-0.5, -0.6), grosse_tete=1.12)
    # des marches de plomb et de verre
    for x, z, l, m in ((-6.6, -3.0, 3.6, "#6a2fa0"), (-3.7, -1.9, 2.0, "#2f7fd0"), (-5.6, 0.0, 1.8, "#2c9c6a"), (-3.0, 1.35, 1.6, "#c43a2f"), (5.6, -2.4, 3.4, "#6a2fa0")):
        S.boite((l, 0.6, 0.45), m, (x, 0, z), bord=0)
    S.figurine("ours", "emerveille", (-3.7, -0.2, -1.66), (0, 0, 38), 0.86, regard=(0.3, 0.8), grosse_tete=1.2)
    S.zone((-5, -10, 9), (0, 0, 0), 1800, taille=6)
    S.camera((0, -20, 0.6), (0, 0, 0.6), 70)
    c = couches(1500, 1000, 16)
    h, l = c["z"].shape
    a = ecran(c["albedo"])
    o = lum(c["beaute"]) / np.maximum(lum(c["albedo"]), 0.02)
    o = np.clip(o / np.percentile(o, 85), 0.3, 1.1)[..., None]
    from scipy.spatial import cKDTree

    perso = (c["z"] < 26.5) & (c["z"] > 1)
    # couleurs à plat d'abord
    q = Image.fromarray((nd.median_filter(a, (5, 5, 1)) * 255).astype(np.uint8)).quantize(26, Image.Quantize.MEDIANCUT, dither=Image.Dither.NONE)
    q = nd.median_filter(np.asarray(q), 7).astype(int)
    r = np.random.default_rng(4)
    pts, G, P = [], 74, 40
    for pas, zone in ((G, ~perso), (P, perso)):
        for y in range(0, h, pas):
            for x in range(0, l, pas):
                yy_, xx_ = y + r.uniform(0.1, 0.9) * pas, x + r.uniform(0.1, 0.9) * pas
                if zone[min(h - 1, int(yy_)), min(l - 1, int(xx_))]:
                    pts.append((yy_, xx_))
    yy, xx = np.mgrid[:h, :l]
    cel = cKDTree(np.array(pts)).query(np.c_[yy.ravel(), xx.ravel()], workers=-1)[1].reshape(h, l)
    cle = np.unique(cel * 64 + q, return_inverse=True)[1].reshape(h, l)
    n = cle.max() + 1
    taille = np.bincount(cle.ravel(), minlength=n)
    ton = r.uniform(0.68, 1.3, n)
    moy = np.dstack([np.bincount(cle.ravel(), (a[..., i] * o[..., 0]).ravel(), n) / taille for i in range(3)])[0]
    m = moy.mean(1, keepdims=True)
    moy = np.clip((m + (moy - m) * 1.7) * ton[:, None], 0.015, 1)
    img = moy[cle]
    # verre soufflé, et le soleil derrière
    img = img * (0.86 + 0.3 * bruit(h, l, 5, 2) * bruit(h, l, 24, 7)[..., ] ** 0.5)[..., None]
    sol = np.exp(-np.hypot((xx - l * 0.6) / l, (yy - h * 0.36) / h) * 2.1)
    img = img * (0.62 + 1.0 * sol)[..., None]

    def bord(k, e):
        b = (np.roll(k, 1, 0) != k) | (np.roll(k, 1, 1) != k)
        return nd.binary_dilation(b, iterations=e)

    petit = taille[cle] < 60
    plomb = nd.gaussian_filter((bord(cel, 1) | (bord(q, 1) & ~petit)).astype(np.float32), 0.7)
    fort = nd.gaussian_filter(nd.binary_dilation(contours(c, 0.05, 9, 9) > 0.9, iterations=4).astype(np.float32), 0.9)
    k = np.clip(np.maximum(plomb * np.where(perso, 0.62, 1), fort), 0, 1)[..., None]
    lueur = nd.gaussian_filter(img, (14, 14, 0))
    img = img * (1 - k) + hexa("#0b0a10") * k + lueur * 0.22
    ecrire("hiver-vitrail", img, 86)


for f in (encre, pixels, planche, vitrail):
    if voulu(f.__name__):
        f()
