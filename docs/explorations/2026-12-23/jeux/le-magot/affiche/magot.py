"""Le magot : la nuit, sous une lune énorme, le Roi gobelin a la main dans le coffre ; une lanterne le surprend.

    flock /tmp/blender.lock /tmp/b3d/bin/python magot.py          # brouillon → /tmp/affiches/magot.png
    flock /tmp/blender.lock /tmp/b3d/bin/python magot.py grand    # → ../images/affiche.webp (960 x 1280) et -moyen
"""
import math, os, random, sys

DOSSIER = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, os.path.abspath(os.path.join(DOSSIER, "../../../../../design/affiches-jeux/atelier")))
GRAND = "grand" in sys.argv[1:]
from studio import *

random.seed(6)
scene("#1a1f7a", 0.55)
camera((0.0, -7.6, 2.3), (0.0, 0, 0.86), 42, flou=((0, -0.4, 1.6), 1.6))

OR = matiere("#ffb400", 0.26, metal=0.45, lueur=0.12)
LAITON = matiere("#f5aa33", 0.32, metal=0.6)
BOIS = matiere("#8a4524", 0.5, vernis=0.25)


def degrade(bas, haut, a, b):
    m = bpy.data.materials.new("ciel")
    m.use_nodes = True
    n = m.node_tree
    n.nodes.clear()
    sortie, lueur, rampe, place, sep = (n.nodes.new("ShaderNode" + x) for x in ("OutputMaterial", "Emission", "ValToRGB", "TexCoord", "SeparateXYZ"))
    n.links.new(place.outputs["Generated"], sep.inputs[0])
    n.links.new(sep.outputs["Y"], rampe.inputs[0])
    n.links.new(rampe.outputs[0], lueur.inputs[0])
    n.links.new(lueur.outputs[0], sortie.inputs[0])
    e = rampe.color_ramp.elements
    e[0].color, e[1].color, e[0].position, e[1].position = (*lin(bas), 1), (*lin(haut), 1), a, b
    return m


# Le ciel, les étoiles, la lune et ses cratères.
panneau(80, 50, degrade("#6a4fe0", "#0a1050", 0.38, 0.74), (0, 40, 9))
etoile = sphere(0.07, matiere("#ffffff", lueur=5), (0, 60, 0))
for i in range(70):
    copie(etoile, (random.uniform(-15, 15), 39, random.uniform(5, 20)), taille=random.uniform(0.4, 1.3))
LUNE = Vector((0.9, 34, 6.3))
sphere(6.7, matiere("#ffdc85", 0.9, lueur=0.9), LUNE)
for x, z, r in ((-2.6, 2.2, 1.15), (2.2, 3.4, 0.8), (3.2, -0.6, 1.4), (-3.9, -1.2, 0.8), (0.2, 4.9, 0.5), (0.3, 0.8, 0.55), (-1.2, -3.0, 1.0)):
    y = -math.sqrt(6.7**2 - x * x - z * z)
    d = Vector((x, y, z))
    cratere = cylindre(r, 0.12, matiere("#f2bd62", 0.9, lueur=0.85), LUNE + d, bord=0.05)
    cratere.rotation_euler = d.to_track_quat("Z", "Y").to_euler()
halo = bpy.data.materials.new("halo")
halo.use_nodes = True
n = halo.node_tree
n.nodes.clear()
so, me, tr, em, co, lo, ra = (n.nodes.new("ShaderNode" + x) for x in ("OutputMaterial", "MixShader", "BsdfTransparent", "Emission", "TexCoord", "VectorMath", "ValToRGB"))
lo.operation = "DISTANCE"
lo.inputs[1].default_value = (0.5, 0.5, 0)
n.links.new(co.outputs["UV"], lo.inputs[0])
n.links.new(lo.outputs["Value"], ra.inputs[0])
n.links.new(ra.outputs[0], me.inputs[0])
n.links.new(tr.outputs[0], me.inputs[1])
n.links.new(em.outputs[0], me.inputs[2])
n.links.new(me.outputs[0], so.inputs[0])
em.inputs[0].default_value = (*lin("#b9a2ff"), 1)
ra.color_ramp.elements[0].color, ra.color_ramp.elements[1].color = (0.6, 0.6, 0.6, 1), (0, 0, 0, 1)
ra.color_ramp.elements[0].position, ra.color_ramp.elements[1].position = 0.2, 0.5
panneau(30, 30, halo, (LUNE.x, 37, LUNE.z))

# Des nuages ronds au pied de la lune.
nuage = matiere("#4247c4", 0.9, lueur=0.35)
for cx, cz, e in ((-6.9, 3.2, 1.0), (7.4, 8.6, 0.8), (-7.0, 10.6, 0.7)):
    for k in range(6):
        sphere(1.0, nuage, (cx + (k - 2.5) * 1.05 * e, 30, cz + random.uniform(-0.15, 0.25)), taille=(e * random.uniform(0.85, 1.25), e * 0.6, e * random.uniform(0.6, 0.95)))

# La mer, en vagues lisses, et le chemin de lune.
bm = bmesh.new()
nx, ny = 160, 130
g = [[bm.verts.new((-24 + 48 * i / nx, 3.5 + 32 * j / ny, -1.3 + 0.16 * math.sin(i * 0.5 + j * 0.35) + 0.12 * math.sin(j * 0.9 - i * 0.18) + 0.07 * math.sin(i * 1.3 + j * 0.2))) for i in range(nx + 1)] for j in range(ny + 1)]
for j in range(ny):
    for i in range(nx):
        bm.faces.new((g[j][i], g[j][i + 1], g[j + 1][i + 1], g[j + 1][i]))
from studio import _objet

_objet(bm, matiere("#1c3fc4", 0.22, vernis=0.5), (0, 0, 0), (0, 0, 0), 1.0)
reflet = matiere("#ffd98a", 0.6, lueur=1.5)
for i in range(70):
    y = random.uniform(8, 33)
    l = random.uniform(0.25, 0.9) * (0.7 + (33 - y) * 0.03)
    sphere(1, reflet, (1.0 + random.uniform(-1, 1) * (0.9 + (33 - y) * 0.07), y, -1.02), taille=(l, 0.09, 0.025))

# Le pont : des planches bombées, puis le bastingage.
for i in range(13):
    y = -5.4 + i * 0.66
    x = -9 - random.uniform(0, 2)
    while x < 7:
        l = random.uniform(2.6, 4.4)
        boite((l - 0.04, 0.63, 0.24), matiere(random.choice(("#8a4f30", "#824829", "#935737", "#7a4327")), 0.55, vernis=0.15), (x + l / 2, y, -0.12), bord=0.06)
        for q in (x + 0.2, x + l - 0.2):
            sphere(0.045, matiere("#5a2f1a", 0.5), (q, y, 0), taille=(1, 1, 0.4))
        x += l
boite((20, 0.3, 0.16), matiere("#7d3a22", 0.4, vernis=0.4), (0, 3.15, 1.12), bord=0.07)
boite((20, 0.22, 0.42), matiere("#1f6f8f", 0.45), (0, 3.15, 0.2), bord=0.07)
for i in range(22):
    tour([(0, 0), (0.1, 0), (0.15, 0.12), (0.07, 0.3), (0.13, 0.46), (0.08, 0.64), (0, 0.64)], matiere("#ffeccb", 0.45), (-7.2 + i * 0.68, 3.15, 0.4))

# Les échelles de corde et un mât, sur les bords, et un bout de voile rayée.
corde = matiere("#e9c283", 0.8)


def echelle_corde(x0, x1):
    p = lambda c, u: (x0 + c * 0.55 * (1 - 0.7 * u) + (x1 - x0) * u, 3.0 - 0.6 * u, 1.2 + 9 * u)
    for c in (-1, 0, 1):
        tube([p(c, 0), p(c, 1)], 0.045, corde)
    for k in range(1, 15):
        tube([p(-1, k / 15), p(1, k / 15)], 0.035, corde)


echelle_corde(-2.75, -4.2)
cylindre(0.3, 12, matiere("#9a5529", 0.5, vernis=0.3), (-4.15, 2.2, 6))

# Le coffre, ouvert vers le fond, plein à ras bord : on le voit de trois quarts.
C = Vector((0.12, -1.55, 0))
A = math.radians(-9)


def pres(x, y, z):
    return (C.x + x * math.cos(A) - y * math.sin(A), C.y + x * math.sin(A) + y * math.cos(A), C.z + z)


rz = math.degrees(A)
L, P, H = 1.62, 0.98, 0.78
for i in range(3):
    boite((L, 0.09, H / 3 - 0.012), matiere("#a5402b", 0.45, vernis=0.35), pres(0, -P / 2, H / 6 + i * H / 3), (0, 0, rz), bord=0.03)
    boite((L, 0.09, H / 3 - 0.012), BOIS, pres(0, P / 2, H / 6 + i * H / 3), (0, 0, rz), bord=0.03)
    for c in (-1, 1):
        boite((0.09, P, H / 3 - 0.012), matiere("#93381f", 0.45, vernis=0.35), pres(c * L / 2, 0, H / 6 + i * H / 3), (0, 0, rz), bord=0.03)
for c in (-1, 1):
    for d in (-1, 1):
        boite((0.17, 0.17, H + 0.05), LAITON, pres(c * L / 2, d * P / 2, H / 2), (0, 0, rz), bord=0.05)
    boite((0.13, 0.05, H), LAITON, pres(c * 0.4, -P / 2 - 0.05, H / 2), (0, 0, rz), bord=0.025)
    boite((0.13, P + 0.1, 0.1), LAITON, pres(c * L / 2, 0, H), (0, 0, rz), bord=0.04)
for d in (-1, 1):
    boite((L + 0.1, 0.13, 0.1), LAITON, pres(0, d * P / 2, H), (0, 0, rz), bord=0.04)
# La serrure : une tête de mort toute ronde.
boite((0.36, 0.08, 0.4), LAITON, pres(0, -P / 2 - 0.07, H - 0.12), (0, 0, rz), bord=0.05)
os_ = matiere("#fff3da", 0.4)
sphere(0.115, os_, pres(0, -P / 2 - 0.12, H - 0.09), taille=(1, 0.5, 0.92))
boite((0.12, 0.08, 0.09), os_, pres(0, -P / 2 - 0.12, H - 0.2), (0, 0, rz), bord=0.03)
for c in (-1, 1):
    sphere(0.03, matiere("#2b1a2e", 0.4), pres(c * 0.045, -P / 2 - 0.172, H - 0.09))

# L'or : une bosse de pièces dans le coffre, d'autres répandues devant.
piece = tour([(0, -0.02), (0.098, -0.02), (0.11, -0.01), (0.11, 0.012), (0.1, 0.022), (0.08, 0.022), (0.075, 0.014), (0, 0.014)], OR, (0, 60, 0))
sphere(1, matiere("#f0a000", 0.4, metal=0.3, lueur=0.0), pres(0, 0, H - 0.16), taille=(L / 2 - 0.08, P / 2 - 0.06, 0.3))
for i in range(330):
    a, q = random.uniform(0, 6.283), random.random() ** 0.5
    x, y = math.cos(a) * q * (L / 2 - 0.13), math.sin(a) * q * (P / 2 - 0.13)
    copie(piece, pres(x, y, H - 0.1 + 0.29 * math.sqrt(max(0, 1 - q * q)) + random.uniform(-0.02, 0.03)), (random.uniform(-42, 42), random.uniform(-42, 42), random.uniform(0, 360)))
for i in range(46):
    a = random.uniform(math.pi * 1.0, math.pi * 2.0)
    q = random.uniform(0.75, 1.75)
    copie(piece, (C.x + math.cos(a) * q * 1.25, C.y + math.sin(a) * q * 0.62, 0.025), (random.uniform(-10, 10), random.uniform(-10, 10), random.uniform(0, 360)))
for x, k in ((-1.35, 7), (-1.12, 4), (1.42, 5), (1.66, 9)):
    for i in range(k):
        copie(piece, (C.x + x + random.uniform(-0.012, 0.012), C.y - 0.45 + abs(x) * 0.1, 0.025 + i * 0.042), (0, 0, random.uniform(0, 360)))
for (x, y, z), c in (((-0.42, -0.2, 0.2), "#ff2f7a"), ((0.5, -0.12, 0.2), "#28d0ff"), ((0.12, -0.3, 0.17), "#35e08a")):
    sphere(0.1, matiere(c, 0.08, vernis=0.8, lueur=0.25), pres(x, y, H + z - 0.06), (20, 30, 10), taille=(1, 1, 0.85))

# Celui qui se sert : penché sur le coffre, pris sur le fait. Celui qui l'attrape : la lanterne levée.
figurine("gobelin", "choque", (-0.5, -0.62, 0.02), (12, 0, 14), 1.02, regard=(0.7, 0.1), tete=(-8, 0, 6), grosse_tete=1.1)
figurine("chat", "malicieux", (-1.92, 1.5, 0.0), (0, 0, 4), 0.95, regard=(0.7, 0), tete=(2, -4, 4))
T = (1.28, 0.5, 0.0)
figurine("parrain", "colere", T, (0, 0, -22), 1.04, regard=(-0.8, -0.3), tete=(6, 0, -4), grosse_tete=1.05)


# Le chapeau du capitaine : un grand rabat devant, un autre derrière, la calotte entre les deux.
def chapeau(ou, tourne, e):
    noir = matiere("#20225c", 0.5, vernis=0.2)
    R = Euler([math.radians(v) for v in tourne]).to_matrix()
    pt = lambda x, y, z: tuple(Vector(ou) + R @ (Vector((x, y, z)) * e))
    sphere(0.66 * e, noir, pt(0, 0.03, 0.05), tourne, taille=(1, 0.92, 0.72))
    for c, haut in ((-1, 0.62), (1, 0.72)):
        n = 40
        dessus = [(-1.12 + 2.24 * i / n, 0.1 + haut * math.sin(math.pi * i / n) ** 0.75) for i in range(n + 1)]
        dessous = [(1.12 - 2.24 * i / n, 0.1 - 0.2 * math.sin(math.pi * i / n)) for i in range(1, n)]
        # Le rabat s'enroule autour de la tête : il part des deux pointes et passe devant (ou derrière).
        bm = bmesh.new()
        lignes = []
        for x, z in dessus:
            k = math.sqrt(max(0, 1 - (x / 1.12) ** 2))
            lignes.append([bm.verts.new((x, c * (0.62 * k + 0.1 * u * k), 0.1 - 0.2 * k + (z - 0.1 + 0.2 * k) * u)) for u in (0, 0.25, 0.5, 0.75, 1)])
        for i in range(n):
            for j in range(4):
                bm.faces.new((lignes[i][j], lignes[i + 1][j], lignes[i + 1][j + 1], lignes[i][j + 1]))
        o = _objet(bm, noir, ou, tourne, e)
        ep = o.modifiers.new("ep", "SOLIDIFY")
        ep.thickness, ep.offset = 0.07, 0
        bord = [pt(x, c * (0.72 * math.sqrt(max(0, 1 - (x / 1.12) ** 2))), z) for x, z in dessus]
        tube(bord, 0.05 * e, LAITON)
    # La tête de mort, sur le rabat de devant.
    sphere(0.17 * e, os_, pt(0, -0.73, 0.33), tourne, taille=(1, 0.42, 0.9))
    boite((0.17, 0.09, 0.12), os_, pt(0, -0.73, 0.17), tourne, bord=0.04, taille=e)
    for q in (-1, 1):
        sphere(0.047 * e, matiere("#20225c", 0.5), pt(q * 0.068, -0.8, 0.33), tourne)
    # Une plume rouge.
    for i in range(9):
        u = i / 8
        sphere(0.13 * e * math.sin(math.pi * (0.16 + 0.8 * u)), matiere("#ff3f55", 0.7), pt(0.55 + 0.42 * u, 0.1 + 0.1 * u, 0.55 + 0.62 * math.sin(u * 1.9)), tourne, taille=(1.1, 0.6, 1.35))


chapeau((T[0] - 0.09, T[1] - 0.12, 2.27), (4, -3, -26), 0.86)

# La lanterne, tenue haut entre les deux.
X = Vector((0.42, -0.1, 1.98))
verre = matiere("#ffd27a", 0.2, lueur=9)
cylindre(0.13, 0.3, verre, X, bord=0.05)
cylindre(0.19, 0.06, LAITON, X + Vector((0, 0, -0.18)), bord=0.025)
tour([(0.2, 0), (0.17, 0.05), (0.07, 0.15), (0.05, 0.2), (0, 0.2)], LAITON, X + Vector((0, 0, 0.16)), bord=0.0)
for i in range(4):
    a = math.pi / 4 + i * math.pi / 2
    tube([X + Vector((math.cos(a) * 0.165, math.sin(a) * 0.165, -0.17)), X + Vector((math.cos(a) * 0.165, math.sin(a) * 0.165, 0.17))], 0.016, LAITON)
tore(0.1, 0.018, LAITON, X + Vector((0, 0, 0.44)), (90, 0, 0))
ampoule(X + Vector((0, -0.25, 0)), 120, "#ffb45a", 0.12)

# Des pièces qui sautent de ses mains.
for i in range(16):
    a = random.uniform(0.0, 0.3) if i % 3 else random.uniform(2.75, 3.1)
    q = random.uniform(0.75, 1.3)
    copie(piece, (C.x + 0.05 + math.cos(a) * q * 0.8, C.y - 0.25 + random.uniform(-0.2, 0.2), H + 0.05 + math.sin(a) * q * 0.6), (random.uniform(0, 360), random.uniform(0, 360), 0))

# L'or éclaire par-dessous ; la lune fait le contre-jour ; une lumière douce garde les visages lisibles.
ampoule(pres(0, -0.1, H + 0.55), 13, "#ffd050", 0.2)
zone((-3.6, -5.5, 4.6), (0, 0, 1.5), 600, "#ffecd2", 2.8)
zone((3.8, -4.6, 2.6), (0.6, 0, 1.3), 420, "#b4c0ff", 2.6)
zone((-4.5, -1.5, 3.2), (-1.9, 1.7, 1.4), 260, "#ffe2c4", 1.6)
zone((1.4, 6.0, 6.2), (0, 0, 1.4), 1100, "#b9c4ff", 2.6)
if GRAND:
    rendre("magot-grand", large=960, grains=72)
    from PIL import Image

    i = Image.open("/tmp/affiches/magot-grand.png").convert("RGB")
    # `ICI` est celui de studio.py : on range dans notre dossier.
    ou = os.path.join(DOSSIER, "../images")
    i.save(f"{ou}/affiche.webp", quality=84, method=6)
    i.resize((480, 640), Image.LANCZOS).save(f"{ou}/affiche-moyen.webp", quality=82, method=6)
else:
    rendre("magot")
