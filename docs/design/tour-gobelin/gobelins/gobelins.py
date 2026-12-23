"""Les gobelins du jeu de la tour et le trésor du Roi, calculés par Blender avec l'atelier des affiches : le Roi, les piocheurs, les porteurs de chaque métier, les bustes de la boutique, le tas d'or en quatre tailles.

    /tmp/b3d/bin/python gobelins.py                 # tout, en brouillon : /tmp/tour-gobelins/<nom>.png (quelques secondes chacun)
    /tmp/b3d/bin/python gobelins.py roi pioche-0    # seulement les images dont le nom commence ainsi
    /tmp/b3d/bin/python gobelins.py fini            # les images du site : public/jeux/tour-gobelin/gobelins/<nom>.webp et sprites.json

Les gobelins de la mine sont faits comme sur l'affiche (tour.py) : la tête et les pieds du Roi, sans couronne ni cape, une tunique de travail,
des bras en tube qui prennent n'importe quelle pose, une coiffe et l'objet de leur métier. Fond transparent : le jeu les pose dans sa mine.
"""
import hashlib, json, math, os, random, subprocess, sys

DOSSIER = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, os.path.join(DOSSIER, "../../affiches-jeux/atelier"))
import studio as S  # noqa: E402
from studio import *  # noqa: E402,F403
from bpy_extras.object_utils import world_to_camera_view  # noqa: E402

FILTRE = [a for a in sys.argv[1:] if a != "fini"]
SORTIE = "/tmp/tour-gobelins"
SITE = os.path.join(S.RACINE, "public/jeux/tour-gobelin/gobelins")
CONTRAT = os.path.join(S.RACINE, "src/components/tour-gobelin/sprites.json")
os.makedirs(SORTIE, exist_ok=True)


def hexa(c):
    return "#%02x%02x%02x" % tuple(round(min(1, x) ** (1 / 2.2) * 255) for x in c)


# ---------------------------------------------------------------- les matières
def mats():
    g = {}
    g["or"] = matiere("#ffb51c", 0.3, metal=0.45, lueur=0.1, vernis=0.4)
    g["or2"] = matiere("#ffcf4d", 0.26, metal=0.4, lueur=0.12, vernis=0.4)
    g["fer"] = matiere("#d5dde8", 0.3, metal=0.5)
    g["fer2"] = matiere("#5d6472", 0.3, metal=1)
    g["bois"] = matiere("#b8773f", 0.6, grain=0.35)
    g["bois2"] = matiere("#8a5230", 0.65, grain=0.35)
    g["cuir"] = matiere("#4a2f1f", 0.5)
    g["peau"] = matiere("#5f9a45", 0.5)
    return g


M = {}


def groupe(faire, ou=(0, 0, 0), tourne=(0, 0, 0), taille=1.0):
    """Tout ce que `faire` pose, déplacé d'un bloc."""
    avant = set(bpy.data.objects)
    r = faire()
    T = Matrix.LocRotScale(Vector(ou), Euler([math.radians(a) for a in tourne]), Vector((taille,) * 3))
    for o in set(bpy.data.objects) - avant:
        o.matrix_basis = T @ Matrix.LocRotScale(o.location, o.rotation_euler, o.scale)
    return r


# ---------------------------------------------------------------- le corps : celui du Roi, sans ses atours
def points_du_roi(expression, regard, choix):
    f = f"{S.TMP}/gobelin-{expression}-{regard[0]}-{regard[1]}.bin"
    if not os.path.exists(f):
        subprocess.run(["node", os.path.join(S.ICI, "figurine.mjs"), "gobelin", expression, str(regard[0]), str(regard[1]), f], check=True)
    b = open(f, "rb").read()
    k, _ = np.frombuffer(b, np.uint32, 2)
    d = np.frombuffer(b, np.float32, k * 11, 8).reshape(k, 11)
    P = d[:, [0, 2, 1]] * (1, -1, 1)
    P = P - (0, 0, P[:, 2].min())
    return choix(P, np.sqrt(np.maximum(d[:, 6:9], 0)))


def dans(P, a, b):
    return ((P >= a) & (P <= b)).all(1)


def bras(points, r=0.085):
    tube(points, r, M["peau"], lisse=True)
    sphere(0.125, M["peau"], points[-1])


def ouvrier(expression, tunique, coiffe=None, mains=None, objet=None, tete=(0, 0, 0), regard=(0, 0), jambes=(0, 0), tablier=None, ceinture="#4a2f1f"):
    """Un gobelin de la mine, debout à l'origine, face à -y. `mains` : ((coude, main) à sa droite à l'écran, (coude, main) à sa gauche)."""

    def vert(P, C):
        vif = (C[:, 1] > C[:, 0] * 1.12) & (C[:, 1] > C[:, 2])  # la peau : la cape, la couronne, le sceptre et les bracelets s'en vont
        en_bras = (P[:, 2] > 0.45) & (P[:, 2] < 1.1) & (np.abs(P[:, 0]) > 0.2)
        visage = (P[:, 2] > 1.12) & (P[:, 2] < 1.9) & ~dans(P, (-0.85, -0.65, 1.0), (-0.45, -0.25, 1.9)) & ~((C[:, 2] > C[:, 1]) & (P[:, 2] > 1.6)) & ~((C[:, 0] > 0.8) & (C[:, 2] < 0.3) & (P[:, 2] > 1.75)) & ~((C[:, 0] > 0.75) & (C[:, 1] < 0.4)) & ~((C.min(1) > 0.65) & (P[:, 2] < 1.185))
        return (vif & ~en_bras) | visage

    g = points_du_roi(expression, regard, vert)
    figurine("gobelin", expression, regard=regard, tete=tete, jambes=jambes, garder=lambda P: g)
    tissu = matiere(tunique, 0.7, grain=0.2)
    tour([(0.0, 0.3), (0.4, 0.3), (0.42, 0.33), (0.37, 0.55), (0.3, 0.85), (0.22, 1.08), (0.14, 1.14), (0, 1.14)], tissu)
    if tablier:
        # Un tablier qui épouse la tunique, sur le devant seulement.
        prof = [(0.43, 0.32), (0.385, 0.55), (0.32, 0.8), (0.27, 0.92)]
        n = 24
        ang = [math.radians(-90 + (i / n - 0.5) * 110) for i in range(n + 1)]
        v = [(r * 1.04 * math.cos(a), r * 1.04 * math.sin(a), z) for r, z in prof for a in ang]
        f = [(k * (n + 1) + i, k * (n + 1) + i + 1, (k + 1) * (n + 1) + i + 1, (k + 1) * (n + 1) + i) for k in range(len(prof) - 1) for i in range(n)]
        me = bpy.data.meshes.new("tablier")
        me.from_pydata(v, [], f)
        o = S._maille(me, matiere(tablier, 0.55, grain=0.3), (0, 0, 0), (0, 0, 0), 1.0)
        o.modifiers.new("epais", "SOLIDIFY").thickness = 0.025
    tore(0.365, 0.045, matiere(ceinture, 0.5), (0, 0, 0.56))
    boite((0.15, 0.05, 0.13), M["or"], (0, -0.385, 0.56), bord=0.015)
    mains = mains or (((-0.42, -0.12, 0.72), (-0.36, -0.3, 0.55)), ((0.42, -0.12, 0.72), (0.36, -0.3, 0.55)))
    for c, (coude, main) in zip((-1, 1), mains):
        bras([(c * 0.23, -0.02, 0.98), coude, main])
        tube([(c * 0.2, -0.02, 1.0), tuple(Vector((c * 0.23, -0.02, 0.98)).lerp(Vector(coude), 0.75))], 0.115, tissu)
    if coiffe:
        R = rotation(*tete)
        cou = np.array((0, 0, 1.09))
        avant = set(bpy.data.objects)
        coiffe()
        for o in set(bpy.data.objects) - avant:  # la coiffe suit la tête
            o.matrix_basis = Matrix.Translation(cou) @ Matrix(R.tolist()).to_4x4() @ Matrix.Translation(-cou) @ Matrix.LocRotScale(o.location, o.rotation_euler, o.scale)
    if objet:
        objet()


# ---------------------------------------------------------------- les coiffes
def casque():
    """Le casque de mine et sa bougie."""
    tour([(0.62, 1.74), (0.63, 1.78), (0.51, 1.84), (0.48, 1.98), (0.37, 2.14), (0.2, 2.24), (0, 2.27)], matiere("#ffb52e", 0.35, vernis=0.5))
    tube([(0, -0.52, 1.9), (0, -0.4, 2.1), (0, -0.2, 2.24), (0, 0.1, 2.28)], 0.045, matiere("#d98a10", 0.4), lisse=True)
    cylindre(0.13, 0.09, M["fer"], (0, -0.54, 1.98), (70, 0, 0))
    cylindre(0.1, 0.1, matiere("#fff3c4", lueur=6), (0, -0.565, 1.99), (70, 0, 0))


def bonnet(couleur, bande, pompon="#fff2d8"):
    m = matiere(couleur, 0.8, grain=0.5)
    tour([(0.5, 1.72), (0.51, 1.8), (0.47, 1.95), (0.36, 2.13), (0.2, 2.27), (0.0, 2.32)], m)
    tore(0.505, 0.085, matiere(bande, 0.8, grain=0.5), (0, 0, 1.76))
    tube([(0, 0, 2.24), (0.05, 0.02, 2.42), (0.22, 0.02, 2.46)], 0.1, m, lisse=True)
    sphere(0.12, matiere(pompon, 0.9, grain=0.6), (0.31, 0.0, 2.42))


def bandeau(couleur):
    """Un foulard noué sur le crâne, les pans derrière."""
    m = matiere(couleur, 0.7, grain=0.4)
    tour([(0.505, 1.6), (0.52, 1.68), (0.49, 1.85), (0.38, 1.98), (0.2, 2.05), (0, 2.07)], m)
    sphere(0.09, m, (0.0, 0.5, 1.68))
    tube([(0.0, 0.52, 1.66), (0.08, 0.66, 1.5), (0.16, 0.72, 1.36)], 0.05, m, lisse=True)
    tube([(0.0, 0.52, 1.66), (-0.06, 0.7, 1.56), (-0.14, 0.8, 1.48)], 0.05, m, lisse=True)


def chapeau_pointu(couleur, bande):
    m = matiere(couleur, 0.6, grain=0.3)
    tour([(0.0, 1.73), (0.78, 1.73), (0.8, 1.77), (0.5, 1.82), (0.42, 1.95), (0.3, 2.25), (0.16, 2.55), (0.05, 2.8), (0.0, 2.84)], m, tourne=(-8, 0, 0))
    tore(0.44, 0.05, matiere(bande, 0.4, vernis=0.4), (0, 0.03, 1.86), (-8, 0, 0))
    for x, z in ((0.18, 2.2), (-0.2, 2.05), (0.05, 2.45)):
        sphere(0.04, matiere("#ffe46a", lueur=2.0), (x, -0.36 + (z - 2) * 0.3, z))


def haut_de_forme():
    m = matiere("#1d1a22", 0.45, vernis=0.4)
    tour([(0.0, 1.78), (0.62, 1.78), (0.64, 1.82), (0.4, 1.84), (0.37, 1.86), (0.38, 2.38), (0.0, 2.38)], m, tourne=(0, -10, 0))
    tour([(0.375, 1.88), (0.385, 1.88), (0.385, 2.0), (0.375, 2.0)], matiere("#b8862a", 0.3, metal=0.6), tourne=(0, -10, 0))
    # le monocle
    tore(0.075, 0.014, M["or"], (-0.18, -0.47, 1.4), (90, 0, 0))
    tube([(-0.25, -0.46, 1.38), (-0.32, -0.42, 1.2), (-0.3, -0.38, 1.0)], 0.008, M["or"], lisse=True)


def capuche(couleur, lueur=None):
    m = matiere(couleur, 0.75, grain=0.4)
    o = tour([(0.6, 1.0), (0.62, 1.2), (0.6, 1.5), (0.55, 1.75), (0.44, 1.98), (0.26, 2.14), (0.08, 2.24), (0.0, 2.25)], m, (0, 0.06, 0))
    # le trou du visage : un creux devant
    b = o.modifiers.new("trou", "BOOLEAN")
    t = sphere(0.5, m, (0, -0.48, 1.4), taille=(1.0, 0.8, 0.95))
    t.hide_render = True
    t.hide_viewport = True
    b.object, b.operation = t, "DIFFERENCE"
    tube([(0, 0.55, 2.1), (0, 0.72, 1.9), (0.04, 0.8, 1.66)], 0.06, m, lisse=True)
    if lueur:
        for c in (-1, 1):
            sphere(0.035, matiere(lueur, lueur=6), (c * 0.17, -0.47, 1.37))


def chauve_souris(ou, tourne=(0, 0, 0), taille=1.0):
    def faire():
        m = matiere("#3a2a45", 0.6)
        sphere(0.13, m, (0, 0, 0))
        for c in (-1, 1):
            forme([(0, 0), (c * 0.2, 0.12), (c * 0.42, 0.06), (c * 0.38, -0.02), (c * 0.3, 0.02), (c * 0.25, -0.06), (c * 0.16, -0.01), (c * 0.08, -0.08)], 0.02, m, (0, 0, 0.02), (90, 0, 0), 0.006)
            tour([(0.0, 0.0), (0.04, 0.0), (0.0, 0.1)], m, (c * 0.07, 0, 0.09), (0, c * -20, 0))
            sphere(0.024, matiere("#ffd84a", lueur=3), (c * 0.045, -0.115, 0.03))
    groupe(faire, ou, tourne, taille)


# ---------------------------------------------------------------- les objets des métiers
def outil(a, b, fer):
    """Un manche de `a` (bas) vers `b` (le bout), puis `fer()` posé au bout, son axe z le long du manche, son axe x vers l'avant du geste."""
    a, b = Vector(a), Vector(b)
    d = (b - a).normalized()
    tube([tuple(a - d * 0.12), tuple(b)], 0.05, M["bois"])
    x = Vector((1, 0, 0)).cross(d).normalized()
    if x.dot(Vector((0, -1, 0))) < 0 and abs(d.z) > 0.2:
        x = -x
    y = d.cross(x)
    R = Matrix((x, y, d)).transposed().to_4x4()
    avant = set(bpy.data.objects)
    fer()
    for o in set(bpy.data.objects) - avant:
        o.matrix_basis = Matrix.Translation(b) @ R @ Matrix.LocRotScale(o.location, o.rotation_euler, o.scale)


def fer_de_pioche():
    l = tube([(math.sin(math.radians(x)) * 0.8, 0, (math.cos(math.radians(x)) - 1) * 0.8) for x in range(-46, 47, 6)], 0.085, M["fer"])
    for p, x in zip(l.data.splines[0].points, range(-46, 47, 6)):
        p.radius = max(0.12, 1 - (abs(x) / 48) ** 2 * 0.95)
    boite((0.17, 0.17, 0.19), M["fer2"], (0, 0, 0), bord=0.03)


def pieces_or(n, centre, ecart, taille=1.0):
    modele = tour([(0, 0.016), (0.11, 0.016), (0.12, 0.0), (0.11, -0.016), (0, -0.016)], M["or"], cotes=28)
    for i in range(n):
        copie(modele, tuple(Vector(centre) + Vector((random.uniform(-ecart, ecart), random.uniform(-ecart, ecart), random.uniform(0, ecart * 0.5)))), [random.uniform(-60, 60) for _ in range(3)], taille)
    modele.hide_render = True


def sac(ou=(0.62, 0.34, 1.02)):
    """Le sac trop plein, sur l'épaule."""
    m = matiere("#c99a5a", 0.85, grain=0.6)
    x, y, z = ou
    tour([(0, -0.42), (0.26, -0.4), (0.44, -0.2), (0.47, 0.05), (0.38, 0.3), (0.24, 0.42), (0.31, 0.54), (0.27, 0.55), (0.18, 0.44), (0, 0.42)], m, ou, (0, 14, 0), 1.0)
    tore(0.26, 0.035, matiere("#7a4a26", 0.7), (x + 0.1, y, z + 0.42), (0, 14, 0))
    pieces_or(12, (x + 0.12, y, z + 0.55), 0.17, 1.1)


def lingots(n, ou, tourne=(0, 0, 0)):
    def faire():
        forme_l = [(-0.17, -0.05), (0.17, -0.05), (0.14, 0.05), (-0.14, 0.05)]
        k = 0
        for r, c in ((0, 3), (1, 2), (2, 1)):
            for i in range(c):
                if k >= n:
                    return
                forme(forme_l, 0.17, M["or2"], (0, (i - (c - 1) / 2) * 0.19, r * 0.1), (0, 0, 0), 0.02)
                k += 1
    groupe(faire, ou, tourne)


def epee(ou, tourne):
    def faire():
        fer = matiere("#e8eef6", 0.18, metal=0.9)
        forme([(-0.05, 0.0), (0.05, 0.0), (0.05, 0.85), (0.0, 0.98), (-0.05, 0.85)], 0.025, fer, (0, 0, 0.12), (90, 0, 0), 0.008)
        boite((0.3, 0.07, 0.05), M["or"], (0, 0, 0.1), bord=0.02)
        cylindre(0.032, 0.2, M["cuir"], (0, 0, -0.02))
        sphere(0.05, M["or"], (0, 0, -0.14))
    groupe(faire, ou, tourne)


def tonneau(ou, tourne=(0, 0, 0)):
    def faire():
        tour([(0.0, -0.22), (0.17, -0.22), (0.2, -0.1), (0.215, 0.0), (0.2, 0.1), (0.17, 0.22), (0.0, 0.22)], matiere("#a8652d", 0.6, grain=0.5), cotes=40)
        for z in (-0.15, 0.15):
            tore(0.205 - abs(z) * 0.15, 0.016, M["fer2"], (0, 0, z))
        cylindre(0.03, 0.08, M["bois2"], (0.2, 0, 0), (0, 90, 0))
        sphere(0.09, matiere("#b9ff5a", 0.3, lueur=0.6), (0, 0, 0.24), taille=(1, 1, 0.45))  # la mousse verte
    groupe(faire, ou, tourne)


def coffre(ou, tourne=(0, 0, 0), ouvert=False):
    def faire():
        b = matiere("#7a4524", 0.6, grain=0.4)
        boite((0.4, 0.28, 0.22), b, (0, 0, 0), bord=0.03)
        cylindre(0.14, 0.4, b, (0, 0, 0.11), (0, 90, 0), bord=0.02, taille=(1, 1, 1))
        for x in (-0.15, 0.15):
            boite((0.04, 0.3, 0.38), M["fer2"], (x, 0, 0.06), bord=0.01)
        boite((0.07, 0.03, 0.08), M["or"], (0, -0.15, 0.08), bord=0.01)
    groupe(faire, ou, tourne)


def fiole(ou, couleur, tourne=(0, 0, 0)):
    def faire():
        tour([(0.0, 0.0), (0.09, 0.005), (0.13, 0.06), (0.13, 0.14), (0.08, 0.2), (0.04, 0.24), (0.04, 0.34), (0.0, 0.34)], matiere("#dfffee", 0.05, verre=1.0), cotes=40)
        tour([(0.0, 0.015), (0.08, 0.02), (0.115, 0.065), (0.115, 0.13), (0.0, 0.13)], matiere(couleur, 0.2, lueur=2.5), cotes=40)
        cylindre(0.045, 0.06, M["bois2"], (0, 0, 0.35))
        for i in range(3):
            sphere(0.022 + 0.01 * i, matiere(couleur, 0.2, lueur=2.0, alpha=0.8), (0.02 * i, 0, 0.42 + 0.07 * i))
    groupe(faire, ou, tourne)


def bourse(ou):
    m = matiere("#6b3f8a", 0.8, grain=0.5)
    tour([(0, -0.15), (0.12, -0.14), (0.16, -0.04), (0.13, 0.06), (0.06, 0.12), (0.09, 0.17), (0.0, 0.17)], m, ou)
    tore(0.07, 0.02, M["or"], (ou[0], ou[1], ou[2] + 0.12))


# ---------------------------------------------------------------- les gobelins du jeu
PEAUX = [None]
PIOCHEURS = [
    dict(tunique="#8a5a2c", coiffe=casque),
    dict(tunique="#5d7a3a", coiffe=lambda: bonnet("#c8432f", "#f0b049")),
    dict(tunique="#6e6a78", coiffe=lambda: bandeau("#2f6fb0")),
    dict(tunique="#9c4a2a", coiffe=lambda: bonnet("#3f6fa8", "#e8e0c8", "#e8e0c8")),
]
# Le geste : (bas du manche, direction du manche, expression), le gobelin face à -y, ses mains du côté -x (vers la caméra).
GESTES = [
    ((-0.3, 0.06, 1.2), (0, 0.42, 1.0), "concentre"),
    ((-0.3, -0.42, 1.16), (0, -1.0, 0.75), "effort"),
    ((-0.3, -0.5, 0.74), (0, -1.0, -0.32), "effort"),
]


def piocheur(v, j):
    p = PIOCHEURS[v]
    base, d, exp = GESTES[j]
    base, d = Vector(base), Vector(d).normalized()
    m1, m2 = base + d * 0.06, base + d * 0.3
    m1.x, m2.x = -0.34, -0.24
    s1, s2 = Vector((-0.23, -0.02, 0.98)), Vector((0.23, -0.02, 0.98))
    c1 = (s1 + m1) / 2 + Vector((-0.16, 0.05, -0.1))
    c2 = (s2 + m2) / 2 + Vector((0.08, 0.02, -0.14))
    ouvrier(exp, p["tunique"], p["coiffe"], ((tuple(c1), tuple(m1)), (tuple(c2), tuple(m2))), lambda: outil(tuple(base), tuple(base + d * 1.0), fer_de_pioche), tete=(4 if j == 2 else -3, 0, 0))


# Les métiers 1 à 9 : ce qu'ils portent jusqu'au Roi. Le gobelin est face à -y ; les mains et l'objet sont posés pour lui.
def porteur_de(k):
    tenue = hexa(METIERS[k]["tenue"])
    bas = ((-0.36, -0.18, 0.7), (-0.32, -0.32, 0.56))
    devant = (((-0.38, -0.3, 0.78), (-0.26, -0.48, 0.86)), ((0.38, -0.3, 0.78), (0.26, -0.48, 0.86)))
    return {
        1: dict(tunique=tenue, coiffe=lambda: bonnet("#e2683c", "#f3b04a"), mains=(bas, ((0.52, -0.1, 1.0), (0.55, -0.08, 1.38))), objet=sac, exp="content"),
        2: dict(tunique=tenue, coiffe=lambda: bandeau("#3a3a3a"), mains=devant, objet=lambda: lingots(6, (0, -0.52, 0.92)), exp="fier", tablier="#3b2a20"),
        3: dict(tunique=tenue, coiffe=lambda: bandeau("#b0302a"), mains=(bas, ((0.46, -0.16, 0.95), (0.34, -0.3, 1.2))), objet=lambda: epee((0.34, -0.3, 1.2), (-12, -38, 0)), exp="defi", tablier="#4a3020"),
        4: dict(tunique=tenue, coiffe=lambda: bonnet("#4f7f3a", "#d9c27a"), mains=devant, objet=lambda: tonneau((0, -0.58, 0.88), (0, 90, 0)), exp="content", tablier="#e6dcc4"),
        5: dict(tunique=tenue, coiffe=lambda: capuche("#4a3d5c"), mains=devant, objet=lambda: coffre((0, -0.56, 0.9)), exp="malicieux"),
        6: dict(tunique=tenue, coiffe=lambda: chapeau_pointu("#5a3a8a", "#ffcf3f"), mains=(bas, ((0.46, -0.2, 0.92), (0.3, -0.46, 1.12))), objet=lambda: fiole((0.3, -0.5, 1.12), "#6cff7a"), exp="malicieux"),
        7: dict(tunique=tenue, coiffe=lambda: (bandeau("#4a3a5a"), chauve_souris((0.25, -0.02, 2.12), (0, 0, 10), 1.0)), mains=(bas, ((0.46, -0.2, 0.92), (0.3, -0.44, 1.1))), objet=lambda: (bourse((0.3, -0.46, 1.0)), chauve_souris((0.3, -0.5, 1.3), (0, 0, -20), 0.8)), exp="rire"),
        8: dict(tunique=tenue, coiffe=haut_de_forme, mains=devant, objet=lambda: lingots(5, (0, -0.52, 0.92)), exp="fier"),
        9: dict(tunique=tenue, coiffe=lambda: capuche("#1a2420", "#7dff8a"), mains=(bas, ((0.46, -0.2, 0.92), (0.3, -0.46, 1.12))), objet=lambda: fiole((0.3, -0.5, 1.12), "#7dff8a"), exp="malicieux"),
    }[k]


def metier(k, jambes=(0, 0), exp=None):
    p = porteur_de(k)
    ouvrier(exp or p["exp"], p["tunique"], p["coiffe"], p["mains"], p["objet"], jambes=jambes, tablier=p.get("tablier"))


# ---------------------------------------------------------------- la lumière et l'image
def lumiere(k=1.0):
    """La mine : la torche chaude devant à gauche, une lueur d'or par en bas, un contre-jour qui détache la silhouette. `k` : la force de tout."""
    zone((-4.5, -7, 6.5), (0, 0, 1.2), 1500 * k, "#ffe2b8", 4)
    zone((5.5, -4.5, 2.5), (0, 0, 1.2), 380 * k, "#bfe6ff", 3)
    zone((0, -5, -1.5), (0, 0, 1.0), 220 * k, "#ffbe55", 3)
    projecteur((2.5, 6, 6), (0, 0, 1.4), 2600 * k, "#ffd27a", 40, 0.9, 0.6)
    projecteur((-3, 5, 4), (0, 0, 1.4), 1200 * k, "#9fe9ff", 40, 0.9, 0.6)


def camera_ortho(cible_z, hauteur, large, haut, ppu, tilt=12):
    """Vue de la mine : orthographique, un peu plongeante (comme le jeu). `hauteur` en unités du monde, `ppu` : pixels par unité."""
    t = math.radians(tilt)
    c = camera((0, -20 * math.cos(t), cible_z + 20 * math.sin(t)), (0, 0, cible_z), 50)
    c.data.type, c.data.sensor_fit, c.data.ortho_scale = "ORTHO", "HORIZONTAL", max(large, haut * large / haut)
    s = bpy.context.scene
    s.render.resolution_x, s.render.resolution_y = round(large * ppu), round(haut * ppu)
    c.data.ortho_scale = large
    return c


FAITES = {}


def image(nom, construire, tourne_z, large, haut, ppu, cible_z=1.2, echelle=1.0, grains=64, ancre=(0, 0, 0), lumieres=1.0, ciel=("#000000", 0.0), **extra):
    """Construit, tourne de `tourne_z` degrés, calcule, recadre au plus juste. `ancre` : le point du sol sous ses pieds."""
    if FILTRE and not any(nom.startswith(f) for f in FILTRE):
        return
    S.scene(*ciel)
    M.clear()
    M.update(mats())
    random.seed(hash(nom) & 0xFFFF)
    groupe(construire, (0, 0, 0), (0, 0, tourne_z), echelle)
    lumiere(lumieres)
    cam = camera_ortho(cible_z, haut, large, haut, ppu)
    s = bpy.context.scene
    r, c = s.render, s.cycles
    r.film_transparent = True
    c.samples = grains if S.FINI else 20
    c.use_adaptive_sampling, c.adaptive_threshold = True, 0.01 if S.FINI else 0.05
    c.use_denoising, c.denoiser, c.denoising_input_passes = True, "OPENIMAGEDENOISE", "RGB_ALBEDO_NORMAL"
    c.max_bounces, c.diffuse_bounces, c.glossy_bounces, c.transmission_bounces, c.transparent_max_bounces = 8, 3, 3, 6, 8
    c.sample_clamp_indirect = 6
    r.image_settings.file_format, r.image_settings.color_mode = "PNG", "RGBA"
    f = f"{SORTIE}/{nom}.png"
    r.filepath = f
    bpy.ops.render.render(write_still=True)
    a = world_to_camera_view(s, cam, Vector(ancre))
    FAITES[nom] = dict(fichier=f, ancre=(a.x, 1 - a.y), ppu=ppu, extra=extra)
    print(nom, flush=True)


METIERS = json.load(open(os.path.join(DOSSIER, "metiers.json")))

# Le Roi : regards et humeurs. 0 vers ses gobelins (le filon, à gauche), 1 devant lui, 2 vers la droite (les menaces), puis son rire et sa colère.
ROI = [("roi-0", "sourire", -38, (0.1, -0.3)), ("roi-1", "malicieux", -6, (0, 0)), ("roi-2", "suspicieux", 36, (0.2, 0)), ("roi-rire", "rire", -10, (0, 0)), ("roi-colere", "colere", 34, (0.15, 0))]
for nom, exp, a, rg in ROI:
    image(nom, lambda exp=exp, rg=rg: figurine("gobelin", exp, regard=rg), a, 2.4, 2.9, 220, cible_z=1.35)

# Les piocheurs : quatre allures, trois temps du coup de pioche, de trois quarts vers la droite (le jeu les retourne de l'autre côté du filon).
for v in range(len(PIOCHEURS)):
    for j in range(3):
        image(f"pioche-{v}-{j}", lambda v=v, j=j: piocheur(v, j), 58, 3.6, 3.4, 110, cible_z=1.15)

# Les porteurs : deux pas chacun, vers la droite (le Roi).
for k in range(1, len(METIERS)):
    for j, jb in enumerate(((18, -16), (-16, 18))):
        image(f"porte-{k}-{j}", lambda k=k, jb=jb: metier(k, jb), 62, 3.0, 3.4, 110, cible_z=1.3)

# Les bustes de la boutique : de trois quarts, cadrés à la ceinture.
for k in range(len(METIERS)):
    image(f"buste-{k}", (lambda: piocheur(0, 0)) if k == 0 else (lambda k=k: metier(k, exp="content" if k in (2, 8) else None)), 22 if k else 40, 2.4, 2.4, 80, cible_z=1.35)

# ---------------------------------------------------------------- le trésor du Roi : quatre tailles, de la poignée de pièces à la montagne
TRESORS = [(1.05, 0.28), (1.35, 0.48), (1.65, 0.72), (1.9, 0.98)]  # (rayon, hauteur du sommet), en unités du monde


def tresor(n):
    R, H = TRESORS[n]

    def dome(x, y):
        r = math.hypot(x / R, y / (R * 0.62))
        return H * max(0.0, 1 - r * r) ** 0.85 + 0.03 * math.sin(x * 7.1 + y * 3) * math.cos(y * 5.3) * (r < 1)

    k = 70
    pts = [(-R * 1.05 + 2.1 * R * i / k, -R * 0.68 + 1.36 * R * j / k) for j in range(k + 1) for i in range(k + 1)]
    me = bpy.data.meshes.new("or")
    dedans = lambda x, y: math.hypot(x / R, y / (R * 0.62)) < 0.98
    me.from_pydata([(x, y, max(-0.02, dome(x, y) - 0.05)) for x, y in pts], [], [(j * (k + 1) + i, j * (k + 1) + i + 1, (j + 1) * (k + 1) + i + 1, (j + 1) * (k + 1) + i) for j in range(k) for i in range(k) if dedans(*pts[j * (k + 1) + i])])
    S._maille(me, matiere("#d98f12", 0.45, metal=0.15, grain=0.6), (0, 0, 0), (0, 0, 0), 1.0)
    modeles = []
    for c in ("#ffc229", "#ffd34d", "#f5a81a"):
        r, e = 0.15, 0.024
        m = matiere(c, 0.3, metal=0.2, lueur=0.04, vernis=0.7)
        modeles.append(tour([(0, e), (r * 0.62, e), (r * 0.66, e * 0.7), (r * 0.8, e * 0.7), (r * 0.9, e * 1.05), (r, e * 0.6), (r, -e * 0.6), (r * 0.9, -e), (0, -e)], m, (0, 0, -9), cotes=32))
    nb = int(330 * R * R)
    for i in range(nb):
        a, u = random.uniform(0, math.tau), math.sqrt(random.random()) * 1.02
        x, y = math.cos(a) * u * R, math.sin(a) * u * R * 0.62
        z = dome(x, y)
        if z <= 0 and u > 1.0:
            z = 0.0
        e = 0.05
        nx, ny = (dome(x - e, y) - dome(x + e, y)) / (2 * e), (dome(x, y - e) - dome(x, y + e)) / (2 * e)
        p = 30 if random.random() < 0.85 else 80
        # Penchées vers la caméra : vues par la tranche, les pièces deviendraient des traits.
        copie(modeles[i % 3], (x, y, z + random.uniform(-0.03, 0.04)), (math.degrees(-ny) + 38 + random.gauss(0, p * 0.5), math.degrees(nx) + random.gauss(0, p * 0.5), random.uniform(0, 360)), random.uniform(0.95, 1.2))
    # Des pièces tombées autour, sur le sol.
    for i in range(int(14 * R)):
        a = random.uniform(0, math.tau)
        u = random.uniform(1.02, 1.25)
        copie(modeles[i % 3], (math.cos(a) * u * R, math.sin(a) * u * R * 0.62, 0.0), (random.gauss(0, 8), random.gauss(0, 8), random.uniform(0, 360)))

    def joyau(r, couleur, ou, tourne=(0, 0, 0)):
        bm = bmesh.new()
        bmesh.ops.create_cone(bm, cap_ends=True, segments=8, radius1=r * 0.05, radius2=r, depth=r)
        bmesh.ops.create_cone(bm, cap_ends=True, segments=8, radius1=r, radius2=r * 0.55, depth=r * 0.4, matrix=Matrix.Translation((0, 0, r * 0.7)))
        m = bpy.data.meshes.new("j")
        bm.to_mesh(m)
        bm.free()
        return S._maille(m, matiere(couleur, 0.08, lueur=0.35, vernis=1.0), ou, tourne, 1.0, False, 0.012, 2)

    bijoux = [(-0.55, -0.35, 0.12, "#ff2f4e", (60, 20, 0)), (0.5, -0.4, 0.11, "#2f8dff", (75, -30, 0)), (0.05, -0.55, 0.1, "#b04dff", (50, 10, 40)), (0.85, -0.15, 0.1, "#ff2f4e", (70, -20, 0)), (-0.9, -0.12, 0.1, "#2f8dff", (60, 30, 0)), (-0.3, -0.6, 0.1, "#3ad17a", (65, 0, 20))]
    for x, y, r, c, t in bijoux[: 2 + n]:
        x, y = x * R, y * R * 0.62
        joyau(r, c, (x, y, dome(x, y) + 0.06), t)
    if n >= 2:  # un calice couché
        tour([(0, 0), (0.15, 0), (0.16, 0.03), (0.04, 0.08), (0.035, 0.24), (0.1, 0.3), (0.17, 0.42), (0.18, 0.56), (0.155, 0.56), (0.14, 0.42), (0, 0.32)], M["or2"], (-0.42 * R, -0.42 * R * 0.62, dome(-0.42 * R, -0.42 * R * 0.62) + 0.1), (62, 20, 35), 0.8)
    if n >= 3:  # un coffre ouvert qui déborde, derrière
        coffre((0.62 * R, 0.25 * R, dome(0.62 * R, 0.25 * R) + 0.05), (8, 0, -25))
    for m in modeles:
        m.hide_render = True


for n, (R, H) in enumerate(TRESORS):
    image(f"tresor-{n}", lambda n=n: tresor(n), 0, 2 * R * 1.3, H + 1.0, 200, cible_z=H * 0.5, grains=48, lumieres=0.55, ciel=("#5a3a14", 0.6), sommet=H)

# ---------------------------------------------------------------- recadrer, ranger, écrire le contrat du jeu
if FAITES:
    from PIL import Image

    contrat = json.load(open(CONTRAT)) if os.path.exists(CONTRAT) else {}
    if S.FINI:
        os.makedirs(SITE, exist_ok=True)
    for nom, f in FAITES.items():
        im = Image.open(f["fichier"]).convert("RGBA")
        bb = im.getchannel("A").point(lambda a: 255 if a > 6 else 0).getbbox()
        if not bb:
            continue
        x0, y0, x1, y1 = max(0, bb[0] - 2), max(0, bb[1] - 2), min(im.width, bb[2] + 2), min(im.height, bb[3] + 2)
        if nom.startswith("buste"):
            y1 = min(y1, y0 + int((x1 - x0) * 1.05))  # un buste : à peu près carré, depuis le haut
        im = im.crop((x0, y0, x1, y1))
        ax, ay = f["ancre"]
        W0, H0 = Image.open(f["fichier"]).size
        px, py = ax * W0 - x0, ay * H0 - y0
        contrat[nom] = dict(l=round(im.width / f["ppu"], 4), h=round(im.height / f["ppu"], 4), cx=round(px / im.width, 4), pied=round(1 - py / im.height, 4), **f["extra"])
        im.save(f"{SORTIE}/{nom}-coupe.png")
        if S.FINI:
            im.save(f"{SITE}/{nom}.webp", quality=82, alpha_quality=90, method=6)
            contrat[nom]["v"] = hashlib.md5(open(f"{SITE}/{nom}.webp", "rb").read()).hexdigest()[:8]
    if S.FINI:
        with open(CONTRAT, "w") as f:
            f.write("{\n" + ",\n".join(f"{json.dumps(k)}:{json.dumps(v, separators=(',', ':'))}" for k, v in sorted(contrat.items())) + "\n}\n")
