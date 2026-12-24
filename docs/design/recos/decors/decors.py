"""Les décors de Recos : un lieu en vraie 3D par genre d'œuvre, avec un cadre vide au milieu où la page pose l'affiche.

    python3 decors.py <cinema|salon|disques|biblio|arcade|resto|affaires|mur|rayon> [fini]   → /tmp/affiches/reco-<nom>.png et la place du cadre dans reco-<nom>.json

Vue de face, sans aucune perspective sur le cadre : la page n'a qu'à poser une image droite par-dessus.
"""
import json, math, os, random, sys, time
sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), "../../affiches-jeux/atelier"))
import studio
from studio import *
from bpy_extras.object_utils import world_to_camera_view

nom = sys.argv[1]
random.seed(5)
CZ = 2.6                                        # le milieu de l'œuvre


def cadre(l, h, lueur=0.25, y=0.0):
    """L'emplacement de l'œuvre : un rectangle clair qui éclaire un peu autour de lui."""
    panneau(l, h, matiere("#d8d2c8", 0.9, lueur=lueur), (0, y, CZ))
    cadre.t = (l, h, y)


def bordure(l, h, e, p, m, y=-0.05, bord=0.05, bas=None):
    """Quatre montants autour de l'œuvre."""
    for x in (-1, 1):
        boite((e, p, h + 2 * e), m, (x * (l + e) / 2, y, CZ), bord=bord)
    boite((l + 0.02, p, e), m, (0, y, CZ + (h + e) / 2), bord=bord)
    boite((l + 0.02, p, bas or e), m, (0, y, CZ - (h + (bas or e)) / 2), bord=bord)


def rideau(x0, x1, z0, z1, y, m, plis=8, creux=0.13):
    n, k = int(plis * 14), 24
    v, f = [], []
    for j in range(k + 1):
        t = j / k
        for i in range(n + 1):
            u = i / n
            v.append((x0 + (x1 - x0) * u + 0.03 * math.sin(3 * t + 5 * u), y + creux * math.sin(2 * math.pi * plis * u + 0.5 * math.sin(4 * t)) * (0.65 + 0.5 * t), z1 + (z0 - z1) * t))
    for j in range(k):
        for i in range(n):
            a = j * (n + 1) + i
            f.append((a, a + 1, a + n + 2, a + n + 1))
    me = bpy.data.meshes.new("r")
    me.from_pydata(v, [], f)
    return studio._maille(me, m, (0, 0, 0), (0, 0, 0), 1.0)


def bois(clair, fonce, sens=(1, 1, 1), mat=0.4, vernis=0.25):
    m = bpy.data.materials.new("bois")
    m.use_nodes = True
    n, b = m.node_tree, m.node_tree.nodes["Principled BSDF"]
    c, e, t, r = (n.nodes.new("ShaderNode" + x) for x in ("TexCoord", "Mapping", "TexNoise", "ValToRGB"))
    e.inputs["Scale"].default_value = sens
    t.inputs["Scale"].default_value, t.inputs["Detail"].default_value, t.inputs["Distortion"].default_value = 3, 4, 0.6
    r.color_ramp.elements[0].color, r.color_ramp.elements[1].color = (*lin(fonce), 1), (*lin(clair), 1)
    r.color_ramp.elements[0].position, r.color_ramp.elements[1].position = 0.35, 0.62
    for a, z in ((c.outputs["Object"], e.inputs[0]), (e.outputs[0], t.inputs["Vector"]), (t.outputs[0], r.inputs[0]), (r.outputs[0], b.inputs["Base Color"])):
        n.links.new(a, z)
    b.inputs["Roughness"].default_value, b.inputs["Coat Weight"].default_value = mat, vernis
    return m


def damier(a, b, pas=0.8, mat=0.18, z=0.0, n=9, y0=1.6):
    ma, mb = matiere(a, mat, vernis=0.4), matiere(b, mat, vernis=0.4)
    for i in range(-n, n + 1):
        for j in range(9):
            boite((pas * 0.99, pas * 0.99, 0.1), ma if (i + j) % 2 else mb, (i * pas, y0 - j * pas, z - 0.05), bord=0.012)


def ampoules(l, h, e, n, m, y=-0.2, r=0.055):
    """Une guirlande d'ampoules sur le tour du cadre."""
    L, H = l + e, h + e
    nl, nh = round(n * L / (L + H)), round(n * H / (L + H))
    P = [(-L / 2 + L * i / nl, s * H / 2) for i in range(nl + 1) for s in (-1, 1)] + [(s * L / 2, -H / 2 + H * i / nh) for i in range(1, nh) for s in (-1, 1)]
    for x, z in P:
        sphere(r, m, (x, y, CZ + z))


def lettres(t, m, corps, ou, pas=0.32):
    """Un mot en relief, lettre par lettre : les lettres respirent."""
    for i, x in enumerate(t):
        if x != " ":
            texte(x, m, corps, 0.05, ou=(ou[0] + (i - (len(t) - 1) / 2) * pas * corps, ou[1], ou[2]))


def plante(x, y, z=0.0, t=1.0, pot="#e8643c", vert="#3f9a57"):
    tour([(0, 0), (0.24, 0), (0.33, 0.5), (0.36, 0.5), (0.36, 0.6), (0.28, 0.6), (0, 0.55)], matiere(pot, 0.5), (x, y, z), taille=t, bord=0.02)
    for i in range(15):
        a, p, g = i * 2.4, 22 + 42 * (i / 15), 0.62 + 0.3 * random.random()
        sphere(0.5, matiere(vert if i % 3 else "#59b86b", 0.45), (x + t * 0.36 * g * math.sin(math.radians(p)) * math.cos(a), y + t * 0.36 * g * math.sin(math.radians(p)) * math.sin(a), z + t * (0.6 + 0.62 * g * math.cos(math.radians(p)))), (p * -math.sin(a), p * math.cos(a), 0), (t * 0.17, t * 0.05, t * 0.8 * g))


OR = dict(couleur="#f0b43c", mat=0.22, metal=1.0)
yeux = dict(flou=((0, 0, CZ), 2.2))
D = 8.3333
F = dict(cinema=((0.02, 0.03, 0.09), 1), salon=((0.10, 0.06, 0.2), 1), disques=((0.03, 0.02, 0.10), 1), biblio=((0.10, 0.08, 0.05), 1), arcade=((0.03, 0.01, 0.10), 1), resto=((0.95, 0.75, 0.6), 0.45), affaires=((0.72, 0.95, 0.92), 0.5), mur=((0.8, 0.85, 1), 0.5), rayon=((0.9, 0.7, 0.5), 0.35))[nom]
scene(*F)
LAMPE = matiere("#ffdf9e", 0.4, lueur=9)
camera((0, -D, CZ - 0.18), (0, 0, CZ - 0.18), 50, **yeux)
c = bpy.context.scene.camera.data
c.sensor_height = 36

if nom == "cinema":
    cadre(2.0, 3.0, 0.6)
    mur, joint = matiere("#7d1424", 0.35, vernis=0.5), matiere("#3f0a18", 0.8)
    boite((16, 0.2, 8), joint, (0, 0.75, 3), bord=0)
    for i in range(-12, 13):                     # panneaux de velours capitonnés
        for j in range(8):
            boite((0.64, 0.24, 0.72), matiere("#8c1626" if (i + j) % 2 else "#7a1222", 0.55), (i * 0.66, 0.62, 0.4 + j * 0.74), bord=0.09)
    o, nuit = matiere(**OR), matiere("#1b1230", 0.3, vernis=0.6)
    bordure(2.0, 3.0, 0.07, 0.24, o, -0.02, 0.03)
    bordure(2.14, 3.14, 0.24, 0.34, nuit, 0.0, 0.05)
    ampoules(2.14, 3.14, 0.24, 46, LAMPE, -0.2)
    bordure(2.62, 3.62, 0.07, 0.4, o, 0.02, 0.03)
    for x in (-1, 1):                            # colonnes dorées, rideaux de scène
        for k, (dx, r) in enumerate(((1.62, 0.09), (1.83, 0.07), (2.0, 0.05))):
            cylindre(r, 6, o, (x * dx, 0.3, 3))
        rideau(x * 2.25, x * 4.8, 0.02, 6, 0.15, matiere("#c81f2e", 0.6), 9, 0.14)
        tour([(0, 0), (0.24, 0), (0.24, 0.05), (0.05, 0.1), (0.045, 0.95), (0.1, 1.0), (0.1, 1.08), (0, 1.16)], o, (x * 1.95, -1.35, 0))
        tour([(0, 0), (0.24, 0), (0.24, 0.05), (0.05, 0.1), (0.045, 0.95), (0.1, 1.0), (0.1, 1.08), (0, 1.16)], o, (x * 3.5, -2.1, 0))
        tube([(x * 1.95, -1.35, 0.98), (x * 2.35, -1.6, 0.68), (x * 2.75, -1.75, 0.6), (x * 3.15, -1.95, 0.7), (x * 3.5, -2.1, 0.98)], 0.07, matiere("#d8232f", 0.7), lisse=True)
        ampoule((x * 1.3, -0.8, 4.6), 60)
    boite((3.7, 0.7, 0.62), nuit, (0, -0.05, 4.88), bord=0.08)
    lettres("CE SOIR", matiere("#fff0c4", 0.4, lueur=3), 1.25, (0, -0.43, 4.86))
    for i in range(20):
        sphere(0.045, LAMPE, (-1.75 + 3.5 * i / 19, -0.42, 4.6))
    boite((20, 14, 0.1), matiere("#241226", 0.12, vernis=0.6), (0, -4, -0.05), bord=0)
    boite((2.7, 12, 0.03), matiere("#b3162a", 0.85, grain=0.3), (0, -5.4, 0.015), bord=0.01)
    # Le pop-corn et la boisson.
    px, py = -2.75, -1.1
    for i in range(16):
        a, b = 2 * math.pi * i / 16, 2 * math.pi * (i + 1) / 16
        me = bpy.data.meshes.new("s")
        me.from_pydata([(0.33 * math.cos(a), 0.33 * math.sin(a), 0), (0.33 * math.cos(b), 0.33 * math.sin(b), 0), (0.46 * math.cos(b), 0.46 * math.sin(b), 1), (0.46 * math.cos(a), 0.46 * math.sin(a), 1)], [], [(0, 1, 2, 3)])
        studio._maille(me, matiere("#fff4e2" if i % 2 else "#d8232f", 0.5), (px, py, 0), (0, 0, 0), 1.0, False)
    for i in range(70):
        a, r = random.random() * 6.28, 0.42 * math.sqrt(random.random())
        sphere(0.095, matiere(random.choice(("#fff1c4", "#ffe08a", "#fff8e4")), 0.7), (px + r * math.cos(a), py + r * math.sin(a), 1.0 + 0.3 * (1 - r / 0.42) + 0.06 * random.random()), taille=(1, 1.1, 0.8))
    cylindre(0.27, 0.95, matiere("#2d6fd0", 0.35, vernis=0.5), (2.8, -1.0, 0.48), r2=0.36)
    cylindre(0.38, 0.07, matiere("#ffffff", 0.3), (2.8, -1.0, 0.98))
    cylindre(0.035, 0.8, matiere("#d8232f", 0.4), (2.86, -1.0, 1.3), (0, 10, 0))
    projecteur((0, -5, 7), (0, 0, 1.6), 700, "#ffe6bd", 40, 0.6)
    for x in (-1, 1):
        projecteur((x * 3.4, -4.5, 6.5), (x * 3.0, 0, 1.6), 900, "#ff9a78", 45, 0.7)

if nom == "salon":
    cadre(2.0, 3.0, 0.8)
    for i in range(-22, 23):
        boite((0.36, 0.2, 9), matiere("#5b3fa6" if i % 2 else "#6a4cb8", 0.7), (i * 0.36, 1.3, 4), bord=0.02)
    boite((18, 0.14, 0.4), matiere("#efe4ff", 0.5), (0, 1.15, 0.2), bord=0.03)
    corps = matiere("#ff7a3d", 0.28, vernis=0.7)
    boite((2.72, 0.9, 4.15), corps, (0, 0.5, 2.36), bord=0.3)
    boite((2.32, 0.2, 3.32), matiere("#1c1430", 0.35), (0, 0.08, CZ), bord=0.12)
    creme = matiere("#fff0d6", 0.35, vernis=0.4)
    bordure(2.0, 3.0, 0.1, 0.16, creme, -0.03, 0.05)
    for x in (-0.75, -0.35):                     # boutons et haut-parleur
        cylindre(0.13, 0.16, creme, (x, 0.0, 0.72), (90, 0, 0), bord=0.04)
        boite((0.03, 0.04, 0.16), "#1c1430", (x, -0.09, 0.74), (0, 25 if x < -0.5 else -40, 0))
    for i in range(7):
        boite((0.045, 0.06, 0.24), "#7d2f14", (0.12 + i * 0.12, 0.04, 0.72), bord=0.02)
    for x in (-1, 1):
        tube([(x * 0.1, 0.5, 4.4), (x * 0.95, 0.6, 5.35)], 0.028, matiere(**{**OR, "couleur": "#d9dbe6"}))
        sphere(0.08, "#ffcf3d", (x * 0.95, 0.6, 5.35))
        tube([(x * 1.0, 0.4, 0.4), (x * 1.18, 0.35, 0.0)], 0.06, bois("#c98b48", "#8f5527"))
    b = bois("#c5783c", "#8a4a20", (0.4, 3, 3))
    for i in range(-9, 10):
        boite((12, 0.6, 0.1), bois("#a8683a", "#7e4824", (0.25, 2.5, 1), 0.3), (random.random() * 3, 1 - (i + 9) * 0.61, -0.05), bord=0.012)
    cylindre(2.3, 0.05, matiere("#ffb8c9", 0.95, grain=0.6), (0, -1.6, 0.03))
    cylindre(1.75, 0.06, matiere("#ffe3a6", 0.95, grain=0.6), (0, -1.6, 0.035))
    # Le lampadaire, la plante, le canapé.
    tour([(0, 0), (0.4, 0), (0.4, 0.06), (0.05, 0.12), (0.04, 2.9), (0, 2.9)], creme, (2.35, 0.4, 0))
    tour([(0.62, 2.7), (0.36, 3.5)], matiere("#ffd889", 0.6, lueur=2.6), (2.35, 0.4, 0))
    ampoule((2.35, 0.4, 2.6), 160, "#ffca7a", 0.3)
    plante(-2.3, 0.35, 0, 1.75, "#ffcf3d", "#2f9c74")
    for x in (-1, 1):
        boite((1.5, 0.9, 0.6), matiere("#2fa7a0", 0.8), (x * 3.9, -1.2, 0.5), bord=0.2)
        boite((0.45, 1.1, 1.0), matiere("#2a968f", 0.8), (x * 3.1, -1.2, 0.55), bord=0.2)
    boite((0.62, 0.3, 0.62), matiere("#ffcf3d", 0.85), (3.75, -1.35, 1.05), (12, 18, 0), bord=0.14)
    boite((1.0, 0.1, 1.25), creme, (-3.65, 1.12, 3.5), bord=0.05)
    panneau(0.84, 1.08, matiere("#ff9eb5", 0.6), (-3.65, 1.05, 3.5))
    cylindre(0.28, 0.04, matiere("#ffcf3d", 0.6), (-3.55, 1.03, 3.6), (90, 0, 0))
    boite((1.5, 0.35, 0.09), b, (3.7, 1.0, 3.35), bord=0.03)
    for i, c_ in enumerate(("#ff7a3d", "#ffcf3d", "#2fa7a0", "#ff9eb5", "#efe4ff")):
        boite((0.15, 0.25, 0.5 + 0.08 * (i % 3)), matiere(c_, 0.5), (3.2 + i * 0.17, 0.95, 3.66), bord=0.02)
    zone((0, -5, 5.5), (0, 0, 2), 300, "#c9b4ff", 4)
    zone((-4, -3, 4), (-1, 0, 1.5), 170, "#7fb0ff", 3)

if nom == "disques":
    cadre(2.5, 2.5, 0.5)
    for i in range(-16, 17):
        boite((0.5, 0.2, 9), matiere("#1d2a78" if i % 2 else "#223391", 0.6), (i * 0.5, 1.6, 4), bord=0.06)
    for k, (r, c_) in enumerate(((2.15, "#ff3d8b"), (2.42, "#ffb52e"), (2.69, "#27d3e8"))):
        tore(r, 0.045, matiere(c_, 0.4, lueur=7), (0, 1.2, CZ), (90, 0, 0))
    noir = matiere("#0e0e14", 0.22, vernis=0.8)  # le grand disque, qui dépasse derrière la pochette
    cylindre(1.62, 0.06, noir, (0.0, 0.35, CZ + 0.22), (90, 0, 0), cotes=128)
    for r in [0.7 + 0.055 * i for i in range(17)]:
        tore(r, 0.011, matiere("#2a2a36", 0.25), (0.0, 0.315, CZ + 0.22), (90, 0, 0))
    boite((2.54, 0.07, 2.54), matiere("#f3efe4", 0.7), (0, 0.045, CZ), bord=0.015)
    b = bois("#d2894a", "#9a5a2a", (0.4, 3, 3))
    boite((3.9, 1.5, 0.75), b, (0, 0.0, 0.93), bord=0.08)
    for x in (-1, 1):
        boite((1.75, 0.05, 0.5), bois("#b8713a", "#87491f", (0.4, 3, 3)), (x * 0.93, -0.76, 0.93), bord=0.03)
        cylindre(0.06, 0.08, matiere(**OR), (x * 0.18, -0.82, 0.93), (90, 0, 0))
        tube([(x * 1.7, -0.5, 0.6), (x * 1.8, -0.55, 0)], 0.06, matiere(**OR))
        for z, s in ((1.2, 1.0), (3.35, 0.86)):  # les enceintes
            boite((1.5 * s, 1.0, 2.35 * s), matiere("#ff5a4e" if z < 2 else "#ffb52e", 0.35, vernis=0.5), (x * 3.05, 0.25, z), bord=0.12)
            for dz, r in ((-0.42, 0.56), (0.62, 0.32)):
                cylindre(r * s, 0.12, noir, (x * 3.05, -0.27, z + dz * s), (90, 0, 0), bord=0.03)
                tore(r * s, 0.05, matiere("#f3efe4", 0.3), (x * 3.05, -0.33, z + dz * s), (90, 0, 0))
                tour([(0, 0.02), (r * 0.3 * s, 0.05), (r * 0.85 * s, 0.13)], matiere("#33333f", 0.6), (x * 3.05, -0.28, z + dz * s), (90, 0, 0))
                sphere(r * 0.3 * s, matiere("#f3efe4", 0.3), (x * 3.05, -0.33, z + dz * s), taille=(1, 0.5, 1))
    boite((20, 14, 0.1), matiere("#1a1550", 0.08, vernis=0.9), (0, -4, -0.05), bord=0)
    for x, y, c_ in ((-1.95, -1.5, "#27d3e8"), (2.0, -1.6, "#ff3d8b")):  # les bacs à disques
        boite((1.1, 0.8, 0.55), b, (x, y, 0.28), (0, 0, 8 if x < 0 else -8), bord=0.04)
        for i in range(7):
            boite((0.94, 0.05, 0.9), matiere(random.choice(("#ff5a4e", "#ffb52e", "#27d3e8", "#f3efe4", "#ff3d8b", "#6f5bff")), 0.5), (x, y - 0.28 + i * 0.1, 0.62), (random.uniform(-9, -3), 0, 8 if x < 0 else -8), bord=0.01)
    projecteur((0, -5, 7), (0, 0, 2.0), 1300, "#ffe9d0", 44, 0.7)
    zone((0, -6, 3), (0, 0, 1.2), 260, "#ffd9c4", 4)
    for x, c_ in ((-1, "#ff3d8b"), (1, "#27a8ff")):
        projecteur((x * 4.5, -4, 6), (x * 2.9, 0, 1.6), 650, c_, 50, 0.7)

if nom == "biblio":
    cadre(1.94, 2.9, 0.2)
    boite((1.98, 0.42, 2.96), matiere("#f7ecd2", 0.8), (0.03, 0.24, CZ), bord=0.02)   # l'épaisseur du livre
    boite((2.02, 0.05, 3.0), matiere("#6b3b20", 0.5), (0.02, 0.47, CZ), bord=0.02)
    b, f = bois("#8a4b25", "#5f2f14", (0.3, 3, 3)), bois("#7a4120", "#532911", (3, 3, 0.3))
    boite((18, 0.1, 9), matiere("#3a1d0d", 0.7), (0, 1.75, 4), bord=0)
    teintes = ("#c33c2b", "#e2952e", "#2f7d6b", "#274f86", "#ead9b0", "#7b3458", "#3f8f4e", "#d86a3a", "#f0c65a", "#4a3a80")
    for e in range(5):
        z0 = -0.05 + e * 1.18
        boite((18, 0.75, 0.1), b, (0, 1.35, z0), bord=0.02)
        x = -5.4
        while x < 5.4:
            l, h = random.uniform(0.11, 0.24), random.uniform(0.7, 0.98)
            if random.random() < 0.07:
                x += random.uniform(0.15, 0.4)
            t_ = 0 if random.random() < 0.92 else 9
            m = matiere(random.choice(teintes), 0.55)
            boite((l, 0.5, h), m, (x + l / 2, 1.3, z0 + 0.05 + h / 2), (0, t_, 0), bord=0.025)
            if random.random() < 0.6:
                for dz in (0.28, 0.33):
                    boite((l * 1.01, 0.02, 0.022), matiere(**OR), (x + l / 2, 1.045, z0 + 0.05 + h / 2 + dz * h), (0, t_, 0), bord=0)
            x += l + 0.012 + (0.1 if t_ else 0)
    for x in (-3.6, -1.75, 1.75, 3.6):
        boite((0.13, 0.8, 9), f, (x, 1.34, 4), bord=0.02)
    for i, (l, p, h, c_, r) in enumerate(((3.1, 1.5, 0.36, "#274f86", 2), (2.75, 1.35, 0.34, "#c33c2b", -4), (2.9, 1.3, 0.36, "#2f7d6b", 1))):  # la pile qui le porte
        z = 0.2 + i * 0.355
        boite((l, p, h), matiere(c_, 0.5, vernis=0.2), (0, 0.15, z), (0, 0, r), bord=0.05)
        boite((l + 0.01, p - 0.12, h - 0.12), matiere("#f7ecd2", 0.85), (0.03, 0.12, z), (0, 0, r), bord=0.01)
        boite((l * 0.5, 0.02, 0.05), matiere(**OR), (0, -p / 2 + 0.14, z + 0.0), (0, 0, r), bord=0)
    table = bois("#a8622f", "#74401b", (0.25, 2.5, 1), 0.2, 0.6)
    boite((12, 5, 0.14), table, (0, -1.4, -0.05), bord=0.05)
    # La lampe verte, les lunettes, la tasse.
    tour([(0, 0), (0.42, 0), (0.42, 0.08), (0.08, 0.16), (0.05, 1.5), (0, 1.5)], matiere(**OR), (-2.2, -0.35, 0.02))
    boite((1.35, 0.55, 0.36), matiere("#1f8a5c", 0.15, vernis=1, lueur=0.5), (-2.2, -0.45, 1.62), bord=0.17)
    ampoule((-2.2, -0.5, 1.3), 95, "#ffc977", 0.2)
    tour([(0, 0), (0.26, 0), (0.32, 0.55), (0.28, 0.55), (0.24, 0.08), (0, 0.08)], matiere("#f7ecd2", 0.3, vernis=0.6), (2.15, -0.8, 0.02), bord=0.01)
    cylindre(0.27, 0.02, matiere("#5a2c12", 0.15), (2.15, -0.8, 0.48))
    tore(0.17, 0.045, matiere("#f7ecd2", 0.3, vernis=0.6), (2.5, -0.8, 0.3), (90, 0, 0))
    for x in (1.0, 1.5):
        tore(0.19, 0.022, matiere("#2a1a12", 0.3), (x + 0.1, -2.05, 0.06), (18, 0, 0))
    zone((3.5, -5, 5.5), (0, 0, 2.2), 420, "#ffdca8", 3)
    zone((-4, -4, 5), (-1, 0.5, 2.5), 110, "#ffb070", 3)

if nom == "arcade":
    cadre(2.0, 3.0, 0.9)
    boite((18, 0.2, 9), matiere("#1a0f4a", 0.7), (0, 2.6, 4), bord=0)
    violet, rose, bleu = matiere("#6b2ff0", 0.3, vernis=0.6), matiere("#ff3fa0", 0.3, lueur=2.4), matiere("#24d6f0", 0.3, lueur=5)

    def borne(x, y, corps, ecran, tourne=0, t=1.0, seul=True):
        e = bpy.data.objects.new("borne", None)
        bpy.context.scene.collection.objects.link(e)
        P = [boite((2.7, 1.5, 4.7), corps, (0, 0.85, 2.3), bord=0.08)]
        for s in (-1, 1):
            P.append(boite((0.16, 1.9, 4.95), corps, (s * 1.34, 0.6, 2.45), bord=0.07))
            P.append(boite((0.05, 0.05, 4.7), bleu, (s * 1.34, -0.36, 2.45), bord=0.02))
        P.append(boite((2.5, 0.5, 0.6), matiere("#ffcf3d", 0.4, lueur=2.4), (0, 0.0, 4.6), bord=0.05))
        P.append(boite((2.5, 1.0, 0.14), matiere("#241052", 0.4), (0, -0.35, 0.86), (12, 0, 0), bord=0.05))
        P.append(boite((2.5, 0.3, 0.8), matiere("#241052", 0.4), (0, 0.0, 0.42), bord=0.03))
        if not seul:
            P.append(panneau(2.0, 2.6, matiere(ecran, 0.4, lueur=2.2), (0, 0.05, 2.7)))
        for o in P:
            o.parent = e
        e.location, e.rotation_euler, e.scale = (x, y, 0), (0, 0, math.radians(tourne)), (t,) * 3
        return e

    borne(0, 0.12, violet, "#24d6f0")
    bordure(2.0, 3.0, 0.12, 0.14, matiere("#120a2e", 0.3, vernis=0.5), -0.0, 0.03)
    lettres("JOUE", matiere("#5a14c0", 0.4), 1.35, (0, -0.28, 4.6))
    cylindre(0.035, 0.42, matiere("#d9dbe6", 0.2, metal=1), (-0.72, -0.42, 1.1))
    sphere(0.15, matiere("#ff3b3b", 0.15, vernis=1), (-0.72, -0.42, 1.36))
    for i, (x, c_) in enumerate(((0.15, "#ffcf3d"), (0.52, "#24d6f0"), (0.89, "#ff3fa0"))):
        cylindre(0.13, 0.12, matiere(c_, 0.25, vernis=0.8, lueur=0.7), (x, -0.55 + 0.04 * (i % 2), 0.98), (12, 0, 0), bord=0.03)
    borne(-3.3, 0.9, matiere("#ff5a4e", 0.3, vernis=0.6), "#ffb52e", -14, 0.92, False)
    borne(3.3, 0.9, matiere("#19a7a0", 0.3, vernis=0.6), "#ff3fa0", 14, 0.92, False)
    for z, m in ((5.3, rose), (5.0, bleu)):
        tube([(-9, 2.4, z), (9, 2.4, z)], 0.045, m)
    boite((20, 14, 0.1), matiere("#150a3a", 0.12, vernis=0.7), (0, -4, -0.05), bord=0)
    for i in range(-7, 8):                       # le sol en dalles, quelques-unes allumées
        for j in range(8):
            k = random.random()
            m = matiere("#ff3fa0", 0.3, lueur=1.1) if k < 0.1 else matiere("#24d6f0", 0.3, lueur=1.1) if k < 0.2 else matiere("#2a1470" if (i + j) % 2 else "#1b0d52", 0.14, vernis=0.7)
            boite((0.78, 0.78, 0.08), m, (i * 0.8, 0.9 - j * 0.8, -0.02), bord=0.015)
    projecteur((0, -5.5, 6.5), (0, 0, 1.2), 520, "#ffd9f2", 34, 0.7)
    zone((-4, -4, 4), (-1.5, 0, 1.5), 160, "#ff4fb0", 3)
    zone((4, -4, 4), (1.5, 0, 1.5), 160, "#3fc4ff", 3)

if nom == "resto":
    cadre(2.16, 2.88, 0.3)
    for j in range(16):                          # la façade en briques peintes
        for i in range(-10, 11):
            boite((0.72, 0.2, 0.34), matiere(random.choice(("#f2a65a", "#efa052", "#f5ad66", "#e99a4d")), 0.75, grain=0.15), (i * 0.75 + (0.375 if j % 2 else 0), 0.75, 0.2 + j * 0.37), bord=0.035)
    boite((18, 0.1, 9), matiere("#d98842", 0.9), (0, 0.8, 4), bord=0)
    vert, creme = matiere("#1f6b52", 0.32, vernis=0.5), matiere("#fff3dc", 0.5)
    boite((2.9, 0.4, 3.9), vert, (0, 0.42, CZ - 0.05), bord=0.06)
    bordure(2.16, 2.88, 0.2, 0.3, vert, 0.02, 0.05)
    bordure(2.16, 2.88, 0.045, 0.36, matiere(**OR), -0.02, 0.02)
    boite((3.1, 0.7, 0.14), vert, (0, 0.15, 0.86), bord=0.04)
    n = 12                                        # le store rayé
    for i in range(n):
        x, l = -1.95 + (i + 0.5) * 3.9 / n, 3.9 / n
        m = matiere("#e0332b" if i % 2 == 0 else "#fff6e6", 0.65)
        boite((l * 1.0, 1.35, 0.05), m, (x, -0.28, 4.62), (38, 0, 0), bord=0.012)
        cylindre(l / 2, 0.05, m, (x, -0.82, 4.2), (90, 0, 0), bord=0.01)
    for x in (-1, 1):
        plante(x * 1.95, -0.15, 0, 1.25, "#e0332b" if x < 0 else "#2d6fd0", "#3f9a57")
        plante(x * 3.6, 0.1, 0, 1.7, "#2d6fd0" if x < 0 else "#ffcf3d", "#3f9a57")
        tour([(0, 0), (0.2, 0.02), (0.26, 0.3), (0.16, 0.5), (0.06, 0.55), (0.05, 0.66), (0, 0.66)], matiere("#ffd98a", 0.3, lueur=3), (x * 2.0, 0.2, 3.35))
        ampoule((x * 2.0, -0.25, 3.5), 45, "#ffc36b", 0.2)
    P = [(-4.6 + 0.4 * i, -0.9, 5.05 - 0.3 * abs(math.sin(math.pi * i / 6))) for i in range(24)]
    tube(P, 0.015, matiere("#3a2a1a", 0.6))
    for p in P[::1]:
        sphere(0.07, LAMPE, (p[0], p[1], p[2] - 0.09))
    damier("#f6e7cc", "#dd8a5a", 0.9, 0.5)
    # La table au premier plan : nappe à carreaux, bougie, verre, couverts.
    zt = 0.62
    cylindre(1.75, 0.08, creme, (0, -2.1, zt), cotes=96)
    for i in range(-8, 9):
        w = math.sqrt(max(0, 1.72**2 - (i * 0.21) ** 2)) * 2
        if i % 2 == 0 and w > 0.1:
            boite((0.105, w, 0.006), matiere("#e0332b", 0.7), (i * 0.21, -2.1, zt + 0.043), bord=0)
            boite((w, 0.105, 0.006), matiere("#e0332b", 0.7), (0, -2.1 + i * 0.21, zt + 0.045), bord=0)
    for x in (-1, 1):
        tour([(0, 0), (0.16, 0), (0.16, 0.02), (0.02, 0.05), (0.02, 0.3), (0.13, 0.42), (0.15, 0.62), (0.12, 0.74)], matiere("#ffffff", 0.02, verre=1.0), (x * 1.0, -2.0, zt + 0.05))
        tour([(0, 0.33), (0.12, 0.43), (0.14, 0.56), (0, 0.56)], matiere("#8c1626", 0.1), (x * 1.0, -2.0, zt + 0.05))
    zone((-4, -6, 6), (0, 0, 2.2), 620, "#ffe2b8", 2.5)
    zone((4, -4, 3), (0, 0, 2), 130, "#ffb0a0", 3)

if nom == "affaires":                            # la boutique des bons plans : étiquettes géantes, sacs, cadeaux, outils
    cadre(2.16, 2.88, 0.35)
    boite((18, 0.2, 9), matiere("#17a08f", 0.75), (0, 1.2, 4), bord=0)
    for i in range(-14, 15):
        boite((0.3, 0.08, 9), matiere("#1fae9c", 0.7), (i * 0.62, 1.08, 4), bord=0.03)
    o, jaune, creme, rouge = matiere(**OR), matiere("#ffc62e", 0.34, vernis=0.5), matiere("#fff4dc", 0.45), matiere("#e2281c", 0.34, vernis=0.5)
    boite((2.78, 0.35, 3.5), jaune, (0, 0.24, CZ), bord=0.14)
    bordure(2.16, 2.88, 0.08, 0.2, creme, -0.02, 0.04)
    ampoules(2.16, 2.88, 0.34, 26, matiere("#fff0cf", 0.4, lueur=6), 0.02, 0.055)
    # Le store, au-dessus.
    n = 26
    for i in range(n):
        l = 13 / n
        x, m = -6.5 + (i + 0.5) * l, rouge if i % 2 else creme
        boite((l, 1.2, 0.05), m, (x, -0.1, 5.02), (38, 0, 0), bord=0.012)
        cylindre(l / 2, 0.05, m, (x, -0.58, 4.62), (90, 0, 0), bord=0.01)
    # Le comptoir sous l'affiche.
    boite((3.5, 0.95, 0.14), creme, (0, 0.0, 0.84), bord=0.05)
    boite((3.3, 0.8, 0.78), rouge, (0, 0.1, 0.39), bord=0.05)
    for x in (-1.1, 0, 1.1):
        boite((0.9, 0.06, 0.46), matiere("#c51f16", 0.4), (x, -0.32, 0.4), bord=0.05)

    def etiquette(x, z, t, c_, r, mot, y=-0.55):
        """Une étiquette de prix qui pend, avec son œillet et sa ficelle."""
        P = [(-0.42, 0.42), (0.0, 0.8), (0.42, 0.42), (0.42, -0.75), (-0.42, -0.75)]
        forme(P, 0.12, c_, (x, y, z), (90, r, 0), 0.05, taille=t)
        a = math.radians(r)
        hx, hz = x + 0.5 * t * math.sin(a), z + 0.5 * t * math.cos(a)
        tore(0.1 * t, 0.032 * t, o, (hx, y - 0.08 * t, hz), (90, 0, 0))
        tube([(hx, y - 0.1 * t, hz), (hx + 0.05, y, (hz + 4.5) / 2), (hx, y + 0.05, 4.6)], 0.014, matiere("#fff4dc", 0.6), lisse=True)
        texte(mot, matiere("#1d1708", 0.5) if c_ is not rouge else creme, (0.95 if mot == "%" else 0.46) * t, 0.05, ou=(x - 0.2 * t * math.sin(a), y - 0.09 * t, z - 0.22 * t), tourne=(90, r, 0))

    etiquette(-2.25, 3.3, 1.12, jaune, -7, "%")
    etiquette(-3.45, 2.75, 0.95, creme, 6, "-50")
    etiquette(2.25, 2.95, 1.12, creme, 7, "%")
    etiquette(3.5, 3.35, 0.95, rouge, -6, "-30")
    damier("#fff4dc", "#0f6f68", 0.8, 0.14)
    # Des sacs, des cadeaux, une boîte à outils.
    for x, y, l, h, c_, r in ((-2.35, -0.75, 0.95, 1.25, jaune, 8), (-3.3, -0.35, 1.05, 1.5, rouge, -8)):
        boite((l, 0.5, h), c_, (x, y, h / 2), (0, 0, r), bord=0.03)
        for d in (-0.2, 0.2):
            tube([(x - 0.2, y + d, h - 0.02), (x - 0.17, y + d, h + 0.3), (x + 0.17, y + d, h + 0.3), (x + 0.2, y + d, h - 0.02)], 0.028, creme, lisse=True)
        etoile = [((0.26 if i % 2 == 0 else 0.13) * math.cos(math.radians(90 + 36 * i)), (0.26 if i % 2 == 0 else 0.13) * math.sin(math.radians(90 + 36 * i))) for i in range(10)]
        forme(etoile, 0.04, creme, (x + 0.27 * math.sin(math.radians(r)), y - 0.27 * math.cos(math.radians(r)), h * 0.48), (90, 0, r), 0.012)
    bleu, acier = matiere("#2d6fd0", 0.35, vernis=0.5), matiere("#dfe4ea", 0.22, metal=1.0)
    boite((1.5, 0.7, 0.62), bleu, (2.75, -0.75, 0.33), (0, 0, -7), bord=0.05)       # la boîte à outils
    boite((1.54, 0.74, 0.12), matiere("#2359ac", 0.35), (2.75, -0.75, 0.66), (0, 0, -7), bord=0.03)
    tube([(2.4, -0.71, 0.7), (2.42, -0.71, 0.96), (3.08, -0.79, 0.96), (3.1, -0.79, 0.7)], 0.05, jaune, lisse=True)
    boite((0.22, 0.06, 0.16), acier, (2.7, -1.13, 0.6), (0, 0, -7), bord=0.02)
    cadeau = ((4.0, -0.3, 0.55, 1.1, "#ff7a3d"), (3.95, -0.3, 1.45, 0.72, "#7d5bd6"))
    for x, y, z, l, c_ in cadeau:
        boite((l, l * 0.8, l if l > 1 else 0.7), matiere(c_, 0.45), (x, y, z), (0, 0, 9), bord=0.04)
        boite((0.16, l * 0.83, (l if l > 1 else 0.7) + 0.03), creme, (x, y, z), (0, 0, 9), bord=0.02)
    for s_ in (-1, 1):
        tore(0.16, 0.05, creme, (3.95 + s_ * 0.17, -0.3, 1.92), (90, 0, s_ * 25), (1, 1, 0.8))
    zone((0, -6, 6), (0, 0, 2.2), 560, "#fff4e0", 3)
    zone((-4, -4, 4), (-2, 0, 1.5), 170, "#ffe9b0", 3)

# ---------------------------------------------------------------- deux surfaces qui se répètent sans raccord
REPETE = dict(mur=(6.0, 4.0, 1200, 800), rayon=(6.0, 4.2, 1200, round(840 * math.cos(math.radians(14))))).get(nom)


def soleil(vise, force, couleur, doux):
    l = bpy.data.lights.new("soleil", "SUN")
    l.energy, l.color, l.angle = force, lin(couleur), math.radians(doux)
    o = studio._poser(bpy.data.objects.new("soleil", l))
    o.rotation_euler = Vector(vise).to_track_quat("-Z", "Y").to_euler()


if REPETE:
    L, H = REPETE[:2]
    PENTE = math.radians(14 if nom == "rayon" else 0)          # vu d'un peu haut, pour voir le dessus de la planche
    c = bpy.context.scene.camera
    c.data.type, c.data.sensor_fit, c.data.ortho_scale, c.data.dof.use_dof = "ORTHO", "HORIZONTAL", L, False
    c.location = (0, -8 * math.cos(PENTE), CZ + 8 * math.sin(PENTE))
    c.rotation_euler = (math.pi / 2 - PENTE, 0, 0)
    cadre.t = (1, 1, 0)
if nom == "mur":                                 # des briques peintes : 8 par rang, 12 rangs
    boite((L * 2, 0.1, H * 2), matiere("#17323d", 0.9), (0, 0.12, CZ), bord=0)
    briques = {(i, j): (random.choice(("#24505e", "#275665", "#214a58", "#2a5b69")), random.uniform(-0.02, 0.02), random.uniform(-0.7, 0.7)) for i in range(8) for j in range(12)}
    for j in range(-1, 13):
        for i in range(-1, 10):
            t_, y, r_ = briques[i % 8, j % 12]
            boite((0.72, 0.2, 0.305), matiere(t_, 0.6, grain=0.25, vernis=0.15), (-L / 2 + (i + (0.5 if j % 2 else 0)) * 0.75, y, CZ - H / 2 + (j + 0.5) * H / 12), (0, r_, 0), bord=0.045)
    soleil((0.5, 1, -0.9), 3.2, "#ffe9cf", 8)
if nom == "rayon":                               # un rayon : le fond en lattes, la planche, la lumière cachée dessous
    for i in range(-9, 9):
        boite((L / 12 * 0.985, 0.1, H * 2), matiere(("#2c2f78", "#30347f", "#292c70", "#2e327b")[(i % 12) * 7 % 4], 0.6), ((i + 0.5) * L / 12, 0.9, CZ), bord=0.02)
    for k in (-1, 0, 1):
        z = CZ - H / 2 + 0.55 + k * H
        boite((L * 2, 1.0, 0.16), matiere("#e6b787", 0.35, vernis=0.4), (0, 0.35, z), bord=0.03)
        boite((L * 2, 0.06, 0.4), matiere("#cf9561", 0.35, vernis=0.4), (0, -0.2, z - 0.1), bord=0.03)
        boite((L * 2, 0.1, 0.03), matiere("#ffd694", 0.4, lueur=14), (0, 0.1, z - 0.3), bord=0)
        l = bpy.data.lights.new("bande", "AREA")   # la lumière descend le long du fond
        l.shape, l.size, l.size_y, l.energy, l.color = "RECTANGLE", L * 2, 0.12, 260, lin("#ffcf8a")
        o = studio._poser(bpy.data.objects.new("bande", l), (0, 0.15, z - 0.28))
        o.rotation_euler = Vector((0, 0.3, -1)).to_track_quat("-Z", "Y").to_euler()
        o.visible_camera = False
    soleil((0.1, 1, -0.35), 1.5, "#ffe2bd", 25)

# ---------------------------------------------------------------- l'image
s = bpy.context.scene
r, c = s.render, s.cycles
r.resolution_x, r.resolution_y = REPETE[2:] if REPETE else (1920, 1280) if FINI else (600, 400)
c.samples = 24 if FINI else 20
c.use_adaptive_sampling, c.adaptive_threshold = True, 0.03 if FINI else 0.06
c.use_denoising, c.denoiser, c.denoising_input_passes, c.denoising_prefilter = True, "OPENIMAGEDENOISE", "RGB_ALBEDO_NORMAL", "ACCURATE" if FINI else "FAST"
c.max_bounces, c.diffuse_bounces, c.glossy_bounces, c.transmission_bounces = 6, 3, 3, 5
c.caustics_reflective = c.caustics_refractive = False
c.sample_clamp_indirect = 5
r.image_settings.file_format = "PNG"
r.filepath = f"{TMP}/reco-{nom}{'-fini' if FINI else ''}.png"
bpy.context.view_layer.update()
l, h, y = cadre.t
a, b = (world_to_camera_view(s, s.camera, Vector(p)) for p in ((-l / 2, y, CZ + h / 2), (l / 2, y, CZ - h / 2)))
json.dump(dict(x=a.x, y=1 - a.y, l=b.x - a.x, h=a.y - b.y), open(f"{TMP}/reco-{nom}.json", "w"))
t = time.time()
bpy.ops.render.render(write_still=True)
print(r.filepath, f"{time.time() - t:.0f} s", flush=True)
