"""Allô la tour : l'avion rouge fonce vers nous dans l'orage ; trois passagers se plaignent, l'enseigne approche.

    flock /tmp/blender.lock /tmp/b3d/bin/python allo.py          # brouillon → /tmp/affiches/allo.png
    flock /tmp/blender.lock /tmp/b3d/bin/python allo.py grand    # → ../images/affiche.webp (960 x 1280) et -moyen
"""
import math, os, random, re, sys

DOSSIER = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, os.path.abspath(os.path.join(DOSSIER, "../../../../../design/affiches-jeux/atelier")))
GRAND = "grand" in sys.argv[1:]
from studio import *
from studio import _maille

random.seed(5)
scene("#2a37a0", 0.8)
camera((0.5, -10.6, 4.3), (0.1, 0, 1.55), 45)
email = lambda c: matiere(c, 0.22, vernis=0.7)
ROUGE, CREME, LAITON, CUIR = email("#e0242c"), email("#fff0dc"), matiere("#f2b134", 0.2, metal=0.75), matiere("#b8652c", 0.45, grain=0.15)

# Le ciel : de la nuit profonde à une lueur violette au loin.
m = bpy.data.materials.new("ciel")
m.use_nodes = True
n = m.node_tree
n.nodes.clear()
so, lu, ra, pl, se = (n.nodes.new("ShaderNode" + x) for x in ("OutputMaterial", "Emission", "ValToRGB", "TexCoord", "SeparateXYZ"))
for a, b in ((pl.outputs["Generated"], se.inputs[0]), (se.outputs["Y"], ra.inputs[0]), (ra.outputs[0], lu.inputs[0]), (lu.outputs[0], so.inputs[0])):
    n.links.new(a, b)
e = ra.color_ramp.elements
e[0].color, e[1].color, e[0].position, e[1].position = (*lin("#5a3fa0"), 1), (*lin("#0c1142"), 1), 0.3, 0.68
panneau(110, 80, m, (0, 46, 4))


def nuage(x, y, z, k, c, graine):
    r = random.Random(graine)
    for i in range(15):
        a = r.uniform(0, 6.283)
        d = r.uniform(0, 1.9)
        sphere(r.uniform(0.7, 1.25) * k * (1 - d * 0.2), matiere(c, 0.75), (x + math.cos(a) * d * k * 1.35, y + math.sin(a) * d * k * 0.7, z + r.uniform(-0.3, 0.5) * k), taille=(1, 1, 0.86))


for x, y, z, k, c, g in ((-6.5, 9, 0.2, 2.1, "#3a46a8", 1), (6.8, 10, -0.6, 2.4, "#4a3f9e", 2), (0, 15, -3.2, 3.4, "#4650b4", 3), (-8.5, 18, 8.5, 2.8, "#262e80", 4), (8.5, 19, 9.5, 2.9, "#2b2a78", 5), (-3.6, 3, -3.4, 1.7, "#5560c8", 6), (3.8, 1, -3.7, 1.7, "#4a50b8", 7)):
    nuage(x, y, z, k, c, g)


def chemin(d):
    """Les points d'un petit dessin (les mêmes tracés que ../balises.ts) : M, L, C, H, V et Z suffisent."""
    traits, p, q = [], None, 0
    for ordre, reste in re.findall(r"([MLCHVZ])([^MLCHVZ]*)", d):
        v = [float(k) for k in re.findall(r"-?\d+\.?\d*", reste)]
        if ordre == "M":
            traits.append([tuple(v[:2])])
        elif ordre == "L":
            traits[-1] += [(v[i], v[i + 1]) for i in range(0, len(v), 2)]
        elif ordre == "H":
            traits[-1].append((v[0], traits[-1][-1][1]))
        elif ordre == "V":
            traits[-1].append((traits[-1][-1][0], v[0]))
        elif ordre == "Z":
            traits[-1].append(traits[-1][0])
        else:
            for i in range(0, len(v), 6):
                a, (b, c, e) = traits[-1][-1], [(v[i + j], v[i + j + 1]) for j in (0, 2, 4)]
                for k in range(1, 9):
                    t = k / 8
                    traits[-1].append(tuple((1 - t) ** 3 * a[j] + 3 * (1 - t) ** 2 * t * b[j] + 3 * (1 - t) * t * t * c[j] + t**3 * e[j] for j in (0, 1)))
    return traits


# L'enseigne au néon, pendue dans le ciel : le canard au chapeau.
E, K = Vector((1.75, 5.2, 4.55)), 0.031
CANARD = "M16 64C17 82 40 87 57 85C78 82 88 68 85 52C75 60 63 60 57 53C63 45 61 27 45 27C33 27 28 36 30 45C24 45 16 46 11 51C17 56 26 55 31 53C25 56 15 57 16 64Z"
CHAPEAU = "M27 26H62M34 26L36 9H54L55 26"
boite((3.5, 0.22, 3.5), matiere("#0a0e2e", 0.4), E, (0, 0, 0), bord=0.2)
for a, b in (((-1, -1), (1, -1)), ((1, -1), (1, 1)), ((1, 1), (-1, 1)), ((-1, 1), (-1, -1))):
    tube([E + Vector((a[0] * 1.7, -0.12, a[1] * 1.7)), E + Vector((b[0] * 1.7, -0.12, b[1] * 1.7))], 0.075, LAITON)
for x in (-1.3, 1.3):
    tube([E + Vector((x, 0, 1.65)), E + Vector((x * 0.6, 0, 9))], 0.03, matiere("#8a93c8", 0.5))
for d, c in ((CANARD, "#ffc81f"), (CHAPEAU, "#ff2f78")):
    for t in chemin(d):
        tube([E + Vector(((x - 48) * K, -0.24, (47 - y) * K)) for x, y in t], 0.072, matiere(c, 0.3, lueur=1.7))
sphere(0.1, matiere("#ffc81f", 0.3, lueur=1.7), E + Vector(((43 - 48) * K, -0.24, (47 - 38) * K)))
ampoule(E + Vector((0, -1.2, 0)), 90, "#ffb84a", 0.6)

# La foudre.
forme([(-3.9, 9.4), (-2.9, 9.4), (-2.35, 7.25), (-2.9, 7.1), (-1.7, 4.95), (-2.45, 4.85), (-2.3, 2.6), (-3.2, 4.6), (-2.6, 4.75), (-3.7, 6.8), (-3.1, 6.95)], 0.12, matiere("#fff3a8", 0.4, lueur=5), (0, 7.5, 0), bord=0.0)
ampoule((-3, 6, 5), 900, "#cfd4ff", 0.8)

# L'avion, dans son repère à lui (le nez vers nous), puis penché d'un bloc.
avant = set(bpy.data.objects)
BORD, AVANT, LONG = 0.42, -3.7, 6.6
large = lambda q: 2.12 * math.sqrt(max(0, 1 - abs(q * 2 - 1) ** 2.6)) * (0.8 + q * 0.5 if q < 0.4 else 1)
creux = lambda q: 1.5 * math.sqrt(max(0, 1 - abs(q * 2 - 1.02) ** 2.4))


def coque(r, y0, y1, mat, nu=16, nv=48):
    v, f = [], []
    for j in range(nv + 1):
        q = 0.004 + j / nv * 0.992
        for i in range(nu + 1):
            a = (y0 + (y1 - y0) * i / nu) * math.pi
            v.append((math.cos(a) * large(q) * r, AVANT + q * LONG, BORD - math.sin(a) * creux(q) * r))
    for j in range(nv):
        for i in range(nu):
            k = j * (nu + 1) + i
            f.append((k, k + 1, k + nu + 2, k + nu + 1))
    me = bpy.data.meshes.new("coque")
    me.from_pydata(v, [], f)
    _maille(me, mat, (0, 0, 0), (0, 0, 0), 1.0, True)


for r, a, b, c in ((1, 0, 0.17, ROUGE), (1.006, 0.165, 0.185, LAITON), (1, 0.18, 0.82, CREME), (1.006, 0.815, 0.835, LAITON), (1, 0.83, 1, ROUGE), (0.93, 0, 1, matiere("#7a3b2a", 0.6))):
    coque(r, a, b, c)
bourrelet = []
for i in range(80):
    a = i / 80 * 2
    q = 0.004 + (a if a <= 1 else 2 - a) * 0.992
    bourrelet.append(((1 if a <= 1 else -1) * large(q) * 0.97, AVANT + q * LONG, BORD + 0.03))
tube(bourrelet, 0.15, CUIR, ferme=True)
boite((11.2, 1.9, 0.26), ROUGE, (0, -0.7, -0.1), bord=0.12)
for s in (-1, 1):
    boite((0.72, 1.94, 0.29), CREME, (s * 4.6, -0.7, -0.09), bord=0.12)
    x = s * 2.95
    tour([(0.02, -1.7), (0.26, -1.4), (0.46, -0.7), (0.52, 0), (0.52, 0.4), (0.5, 0.5)], CREME, (x, -1.7, 0.05), (90, 0, 0))
    tore(0.5, 0.075, LAITON, (x, -2.22, 0.05), (90, 0, 0))
    cylindre(0.46, 0.1, matiere("#141833", 0.5), (x, -2.2, 0.05), (90, 0, 0))
    for k in range(3):
        a = math.radians(k * 120 + (18 if s > 0 else 50))
        sphere(0.5, email("#ffc531"), (x + math.cos(a) * 0.62, -2.48, 0.05 + math.sin(a) * 0.62), (0, -math.degrees(a), 0), taille=(1.15, 0.1, 0.3))
    sphere(0.17, ROUGE, (x, -2.55, 0.05), taille=(1, 1.3, 1))
    boite((0.16, 0.8, 1.0), ROUGE, (s * 1.62, 3.12, 0.5), bord=0.08)
sphere(0.32, LAITON, (0, -3.75, 0), taille=(1, 0.7, 1))
sphere(0.22, matiere("#ffe9a8", 0.3, lueur=6), (0, -3.95, 0), taille=(1, 0.6, 1))
boite((2.3, 0.3, 0.55), matiere("#8a4a26", 0.35, vernis=0.4), (0, -2.55, 0.3), bord=0.12)
boite((3.4, 0.28, 1.0), matiere("#b8482f", 0.5), (0, 1.75, 0.2), bord=0.14)

# L'équipage.
B = 0.98
figurine("randonneur", "crie", (-0.1, -1.45, -0.5), (0, 0, -8), B, regard=(0.2, 0.1), grosse_tete=1.1)
figurine("chat", "colere", (-1.32, 0.75, 0.02), (0, -7, 14), B, regard=(0.4, -0.2), grosse_tete=1.12)
figurine("gorille", "larmes", (0.12, 1.35, 0.6), (0, 3, -4), B, regard=(0, -0.3), grosse_tete=1.1)
figurine("ours", "peur", (1.42, 0.7, -0.02), (0, 9, -20), B, regard=(-0.4, -0.3), grosse_tete=1.1)

tout = [o for o in bpy.data.objects if o not in avant]
pivot = bpy.data.objects.new("avion", None)
bpy.context.scene.collection.objects.link(pivot)
for o in tout:
    if o.parent is None:
        o.parent = pivot
pivot.rotation_euler = [math.radians(a) for a in (-4, 15, 16)]
pivot.location = (-0.15, -0.3, 0.55)
pivot.scale = (0.86,) * 3
bpy.context.view_layer.update()

# La fumée rose du moteur, et la pluie.
M = pivot.matrix_world
for i in range(22):
    u = i / 21
    p = M @ Vector((2.95 + math.sin(u * 5) * 0.3 + u * 1.6, -1.0 + u * 5.5, 0.6 + u * 1.5))
    sphere(0.2 + u * 0.75, matiere("#ff5fa8", 0.8, lueur=0.12), p + Vector([random.gauss(0, 0.12 + u * 0.2) for _ in range(3)]))
eau = matiere("#cfe0ff", 0.2, lueur=0.5)
for i in range(120):
    p = Vector((random.uniform(-6, 6), random.uniform(-5, 9), random.uniform(-3, 10)))
    tube([p, p + Vector((0.09, 0.1, 0.42))], 0.012, eau)

zone((-4.5, -7, 6.5), (0, 0, 1.2), 1250, "#ffe6c4", 3)
zone((5.5, -5, 2.5), (0, 0, 1.2), 420, "#a9b6ff", 3)
zone((1.5, 6, 7), (0, 0, 1.4), 1500, "#ffc48a", 3)
if GRAND:
    rendre("allo-grand", large=960, grains=72)
    from PIL import Image

    i = Image.open("/tmp/affiches/allo-grand.png").convert("RGB")
    ou = os.path.join(DOSSIER, "../images")
    i.save(f"{ou}/affiche.webp", quality=84, method=6)
    i.resize((480, 640), Image.LANCZOS).save(f"{ou}/affiche-moyen.webp", quality=82, method=6)
else:
    rendre("allo")
