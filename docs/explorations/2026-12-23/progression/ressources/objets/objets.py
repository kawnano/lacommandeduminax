"""Les objets de la maquette « progression » : un objet par jeu (en couleurs, bronze, argent, or), la caisse de livraison et la pièce d'or.

    /tmp/b3d/bin/python objets.py                    # tout
    /tmp/b3d/bin/python objets.py lucarne caisse     # seulement ceux-là (un nom de jeu, `caisse` ou `piece` ; `ballon`, `gant`… marchent aussi)
    /tmp/b3d/bin/python objets.py lucarne --or       # une seule finition : --couleur, --bronze, --argent ou --or
    /tmp/b3d/bin/python objets.py planche            # la planche de contrôle : /tmp/objets/planche-claire.png et -sombre.png

Même vocabulaire que l'atelier des affiches (`docs/design/affiches-jeux/atelier/studio.py`). x à droite, y vers le fond, z vers le haut.
Chaque objet est modelé à sa taille, puis remis à l'échelle et cadré tout seul : la caméra et les lampes sont les mêmes pour tous.
"""
import os, sys

ICI_ = os.path.dirname(os.path.abspath(__file__))
DEPOT = os.path.abspath(os.path.join(ICI_, "../../../../../.."))
sys.path.insert(0, os.path.join(DEPOT, "docs/design/affiches-jeux/atelier"))
import fcntl, math, random, time
from studio import *
from studio import _maille, _objet, _poser
from PIL import Image

SORTIE = os.path.abspath(os.path.join(ICI_, "../../maquette/images/objets"))
BROUILLON = "/tmp/objets"
os.makedirs(SORTIE, exist_ok=True)
os.makedirs(BROUILLON, exist_ok=True)

PLONGEE, LOIN = 15, 14.0  # la caméra : degrés vers le bas, distance (l'objet mesure environ 2)
# chaque métal : sa couleur, celle de ses creux, la teinte de ce qui s'y reflète
METAUX = {"bronze": ("#da8a5c", "#6e2c16", "#ffdcc6"), "argent": ("#eef1f6", "#66718a", "#eef3ff"), "or": ("#ffc94e", "#d2720a", "#ffe3b6")}
CREME, NUIT, ROUGE, OR = "#fff4dc", "#1c2440", "#e8262b", "#ffb52a"


# ---------------------------------------------------------------- les outils
def plastique(c, mat=0.3, vernis=0.55, **k):
    return matiere(c, mat, vernis=vernis, **k)


def dore(c=OR):
    return matiere(c, 0.26, metal=0.35, vernis=0.5)


def groupe(faire, ou=(0, 0, 0), tourne=(0, 0, 0), taille=1.0):
    """Tout ce que `faire` pose, déplacé d'un bloc."""
    avant = set(bpy.data.objects)
    r = faire()
    bpy.context.view_layer.update()
    M = Matrix.LocRotScale(Vector(ou), Euler([math.radians(a) for a in tourne]), Vector((taille,) * 3))
    for o in set(bpy.data.objects) - avant:
        o.matrix_world = M @ o.matrix_world
    return r


def points(o):
    """Les points d'un objet fini (arrondis compris), dans le monde."""
    e = o.evaluated_get(bpy.context.evaluated_depsgraph_get())
    me = e.to_mesh()
    p = np.empty(len(me.vertices) * 3, np.float32)
    me.vertices.foreach_get("co", p)
    p = p.reshape(-1, 3).astype(float)
    M = np.array(o.matrix_world)
    e.to_mesh_clear()
    return p @ M[:3, :3].T + M[:3, 3]


def pate(objets, m, grain=0.03, doux=8, deforme=None):
    """Plusieurs volumes fondus en un seul, comme de la pâte à modeler ; `deforme(P)` déplace ensuite ses points."""
    bpy.context.view_layer.update()
    dg = bpy.context.evaluated_depsgraph_get()
    bm = bmesh.new()
    for o in objets:
        me = bpy.data.meshes.new_from_object(o.evaluated_get(dg))
        me.transform(o.matrix_world)
        bm.from_mesh(me)
    for o in objets:
        bpy.data.objects.remove(o)
    me = bpy.data.meshes.new("pate")
    bm.to_mesh(me)
    bm.free()
    me.materials.clear()
    o = _maille(me, m, (0, 0, 0), (0, 0, 0), 1.0)
    r = o.modifiers.new("r", "REMESH")
    r.mode, r.voxel_size, r.use_smooth_shade = "VOXEL", grain, True
    s = o.modifiers.new("s", "SMOOTH")
    s.factor, s.iterations = 0.5, doux
    bpy.context.view_layer.update()
    fini = bpy.data.meshes.new_from_object(o.evaluated_get(bpy.context.evaluated_depsgraph_get()))
    bpy.data.objects.remove(o)
    if deforme:
        p = np.empty(len(fini.vertices) * 3, np.float32)
        fini.vertices.foreach_get("co", p)
        p = deforme(p.reshape(-1, 3).astype(float))
        fini.vertices.foreach_set("co", p.astype(np.float32).ravel())
    fini.materials.clear()
    return _maille(fini, m, (0, 0, 0), (0, 0, 0), 1.0)


def tournee(profil, m, *a, **k):
    """Comme `tour`, avec un profil adouci : aucune facette sur le contour."""
    return tour([(max(0, x), z) for x, z in courbe(profil, 8, ferme=False)], m, *a, cotes=128, **k)


def oeuf(ou, rayons, tourne=(0, 0, 0), m="#ffffff"):
    return sphere(1, m, ou, tourne, rayons)


def boudin(pts, m, rond=False):
    """Un tuyau dont le rayon change : `pts` = [(x, y, z, rayon), …] ; `rond` : les bouts en demi-boule."""
    n = 14
    q = [Vector(p) for p in ([pts[0], *pts, pts[-1]])]
    lisse = []
    for i in range(1, len(q) - 2):
        a, b, c, d = q[i - 1 : i + 3]
        for k in range(n):
            t = k / n
            lisse.append(0.5 * (2 * b + (c - a) * t + (2 * a - 5 * b + 4 * c - d) * t * t + (3 * b - a - 3 * c + d) * t**3))
    lisse.append(q[-2])
    if rond:
        def bout(p, avant):
            d, k = (Vector(p[:3]) - Vector(avant[:3])).normalized(), p[3]
            return [Vector((*(Vector(p[:3]) + d * k * math.sin(a)), k * math.cos(a))) for a in (math.radians(x) for x in (15, 30, 45, 60, 73, 84, 89))]
        lisse = bout(lisse[0], lisse[1])[::-1] + lisse + bout(lisse[-1], lisse[-2])
    o = tube([tuple(p)[:3] for p in lisse], 1.0, m)
    o.data.bevel_resolution = 20
    for s, p in zip(o.data.splines[0].points, lisse):
        s.radius = max(0.002, p[3])
    return o


def courbe(pts, n=12, ferme=True, coins=()):
    """Une ligne douce qui passe par des points (x, y) ; `coins` : les numéros des points qui restent pointus."""
    N, out = len(pts), []
    q = [Vector(p) for p in pts]
    for i in range(N if ferme else N - 1):
        b, c = q[i], q[(i + 1) % N]
        a = b if i in coins or (not ferme and i == 0) else q[i - 1]
        d = c if (i + 1) % N in coins or (not ferme and i == N - 2) else q[(i + 2) % N]
        for k in range(n):
            t = k / n
            out.append(tuple(0.5 * (2 * b + (c - a) * t + (2 * a - 5 * b + 4 * c - d) * t * t + (3 * b - a - 3 * c + d) * t**3)))
    return out if ferme else out + [tuple(q[-1])]


def cercle(r, n=64, x=0.0, y=0.0, a0=0, a1=360):
    k = n if a1 - a0 >= 360 else n + 1
    return [(x + r * math.cos(math.radians(a0 + (a1 - a0) * i / n)), y + r * math.sin(math.radians(a0 + (a1 - a0) * i / n))) for i in range(k)]


def rectangle(l, h, r, n=8):
    """Un rectangle aux coins ronds."""
    out = []
    for cx, cy, a in ((l / 2 - r, h / 2 - r, 0), (-l / 2 + r, h / 2 - r, 90), (-l / 2 + r, -h / 2 + r, 180), (l / 2 - r, -h / 2 + r, 270)):
        out += [(cx + r * math.cos(math.radians(a + 90 * i / n)), cy + r * math.sin(math.radians(a + 90 * i / n))) for i in range(n + 1)]
    return out


def bois(teinte="#e8b878", sens="X", fort=0.72):
    """Un bois clair, veiné dans la longueur de la planche, à peine marqué."""
    m = bpy.data.materials.new("bois")
    m.use_nodes = True
    n, b = m.node_tree, m.node_tree.nodes["Principled BSDF"]
    p, mp, t, r, bo, hasard, dec = (n.nodes.new("ShaderNode" + x) for x in ("TexCoord", "Mapping", "TexNoise", "ValToRGB", "Bump", "ObjectInfo", "VectorMath"))
    e = {"X": (0.55, 5, 5), "Y": (5, 0.55, 5), "Z": (5, 5, 0.55)}[sens]
    mp.inputs["Scale"].default_value = e
    dec.operation = "ADD"
    mul = n.nodes.new("ShaderNodeMath")
    mul.operation, mul.inputs[1].default_value = "MULTIPLY", 40
    t.inputs["Scale"].default_value, t.inputs["Detail"].default_value, t.inputs["Distortion"].default_value = 1.6, 4, 0.5
    c = lin(teinte)
    r.color_ramp.elements[0].position, r.color_ramp.elements[1].position = 0.34, 0.62
    r.color_ramp.elements[0].color, r.color_ramp.elements[1].color = (c[0] * fort, c[1] * fort * 0.88, c[2] * fort * 0.75, 1), (*c, 1)
    bo.inputs["Strength"].default_value, bo.inputs["Distance"].default_value = 0.25, 0.02
    b.inputs["Roughness"].default_value, b.inputs["Coat Weight"].default_value, b.inputs["Coat Roughness"].default_value = 0.45, 0.25, 0.2
    for x, y in ((p.outputs["Object"], dec.inputs[0]), (hasard.outputs["Random"], mul.inputs[0]), (mul.outputs[0], dec.inputs[1]), (dec.outputs[0], mp.inputs[0]), (mp.outputs[0], t.inputs[0]), (t.outputs[0], r.inputs[0]), (r.outputs[0], b.inputs["Base Color"]), (t.outputs[0], bo.inputs["Height"]), (bo.outputs[0], b.inputs["Normal"])):
        n.links.new(x, y)
    return m


def eclaircir(c, k):
    v = [int(c[i : i + 2], 16) for i in (1, 3, 5)]
    return "#" + "".join(f"{int(x + ((255 - x) * k if k > 0 else x * k)):02x}" for x in v)


# ---------------------------------------------------------------- les treize objets
def lucarne():
    """Le ballon : des panneaux bombés, cousus."""
    phi = (1 + 5**0.5) / 2
    P5 = np.array([v for i in (-1, 1) for k in (-1, 1) for v in ((0, i, k * phi), (i, k * phi, 0), (k * phi, 0, i))], float)
    P5 /= np.linalg.norm(P5, axis=1)[:, None]
    P6 = []
    for a in range(12):
        for b in range(a + 1, 12):
            for c in range(b + 1, 12):
                if min(P5[a] @ P5[b], P5[b] @ P5[c], P5[a] @ P5[c]) > 0.3:
                    P6.append(P5[a] + P5[b] + P5[c])
    P6 = np.array(P6)
    P6 /= np.linalg.norm(P6, axis=1)[:, None]
    bm = bmesh.new()
    bmesh.ops.create_icosphere(bm, subdivisions=8, radius=1)
    me = bpy.data.meshes.new("ballon")
    bm.to_mesh(me)
    bm.free()
    p = np.empty(len(me.vertices) * 3, np.float32)
    me.vertices.foreach_get("co", p)
    p = p.reshape(-1, 3).astype(float)
    p /= np.linalg.norm(p, axis=1)[:, None]
    R = np.array(Euler((math.radians(-14), math.radians(10), math.radians(16))).to_matrix())
    q = p @ R
    # chaque direction appartient au panneau dont le plan est touché en premier
    v = np.c_[q @ P5.T / 0.9393, q @ P6.T / 0.9150]
    ordre = np.sort(v, axis=1)
    e = ordre[:, -1] - ordre[:, -2]
    noir = v.argmax(1) < 12
    couture = np.exp(-((e / 0.022) ** 2))
    p *= (1 - 0.045 * couture + 0.012 * np.minimum(e / 0.12, 1))[:, None]
    me.vertices.foreach_set("co", p.astype(np.float32).ravel())
    c = np.where(noir[:, None], lin("#1a2150"), lin("#fbfaff"))
    k = pente(0.55, 1.0, couture)[:, None]
    c = c * (1 - k) + np.array(lin("#4a5590")) * k * ~noir[:, None] + c * k * noir[:, None]
    a = me.color_attributes.new("couleur", "FLOAT_COLOR", "POINT")
    a.data.foreach_set("color", np.c_[c, np.ones(len(c))].astype(np.float32).ravel())
    m = bpy.data.materials.new("ballon")
    m.use_nodes = True
    b = m.node_tree.nodes["Principled BSDF"]
    t = m.node_tree.nodes.new("ShaderNodeAttribute")
    t.attribute_name = "couleur"
    m.node_tree.links.new(t.outputs["Color"], b.inputs["Base Color"])
    b.inputs["Roughness"].default_value, b.inputs["Coat Weight"].default_value, b.inputs["Coat Roughness"].default_value = 0.35, 0.5, 0.08
    _maille(me, m, (0, 0, 0), (0, 0, 0), 1.0)


def course():
    """La liasse : des billets épais, à peine décalés, et leur bandeau."""
    random.seed(3)

    def f():
        L, H, n, e = 2.1, 1.3, 11, 0.068
        for i in range(n):
            x, y, r = (random.uniform(-0.035, 0.035), random.uniform(-0.03, 0.03), random.uniform(-2, 2)) if i < n - 1 else (0, 0, 0)
            boite((L, H, e * 0.9), plastique("#35b56a" if i % 2 else "#7fe0a0", 0.45, 0.2), (x, y, i * e), (0, 0, r), bord=0.025)
        z = (n - 1) * e + e * 0.45
        fonce, clair = plastique("#0f7d46", 0.4, 0.3), plastique("#c9f7d2", 0.45, 0.2)
        cadre = lambda l, h, r, t, m, zz: forme(rectangle(l, h, r), 0.05, m, (0, 0, zz), (0, 0, 0), 0.012, trous=[rectangle(l - t, h - t, max(0.02, r - t / 2))])
        cadre(L - 0.16, H - 0.16, 0.1, 0.1, fonce, z)
        for c in (-1, 1):
            cylindre(0.13, 0.06, fonce, (c * 0.74, 0, z), bord=0.02)
        # le bandeau fait le tour
        b = plastique("#ffd23a", 0.4, 0.3)
        boite((0.74, H + 0.09, n * e + 0.1), b, (0, 0, (n - 1) * e / 2), bord=0.05)
        cylindre(0.35, 0.07, plastique("#fff6d8", 0.4, 0.3), (0, 0, z + 0.07), bord=0.02)
        texte("€", fonce, 1.3, 0.05, "geologica-600", (0.035, 0, z + 0.12), (0, 0, 0), bord=0.02)

    groupe(f, (0, 0, 0), (48, 0, 0))
    bpy.context.view_layer.update()
    for o in list(bpy.context.scene.objects):
        o.matrix_world = Matrix.Rotation(math.radians(-24), 4, "Z") @ Matrix.Rotation(math.radians(-14), 4, "Y") @ o.matrix_world


def etage():
    """L'ascenseur du grand hôtel : son cadran, ses portes rouges qui s'ouvrent sur la lumière."""
    def f():
        o, rouge, creme = dore(), plastique("#c4122a", 0.25, 0.8), plastique(CREME, 0.4, 0.3)
        # le portique à gradins
        dehors = [(-0.98, 0), (0.98, 0), (0.98, 1.5), (0.84, 1.5), (0.84, 1.68), (0.68, 1.68), (0.68, 1.84), (-0.68, 1.84), (-0.68, 1.68), (-0.84, 1.68), (-0.84, 1.5), (-0.98, 1.5)]
        baie = [(-0.64, 0.05), (0.64, 0.05), (0.64, 1.36), (-0.64, 1.36)]
        forme(dehors, 0.5, o, (0, 0, 0), bord=0.045, trous=[baie])
        boite((1.6, 0.1, 1.7), matiere("#7a1020", 0.5), (0, 0.24, 0.85))
        panneau(1.3, 1.4, matiere("#ffd46a", lueur=1.6), (0, 0.17, 0.7))
        for c in (-1, 1):
            boite((0.52, 0.12, 1.36), rouge, (c * 0.41, -0.06, 0.7), bord=0.035)
            for z_, h_ in ((0.98, 0.46), (0.4, 0.5)):
                boite((0.24, 0.05, h_), plastique("#e8263c", 0.25, 0.8), (c * 0.43, -0.13, z_), bord=0.024)
            sphere(0.055, o, (c * 0.225, -0.15, 0.68))
            for k in (0, 1):  # les cannelures des piliers
                boite((0.05, 0.08, 1.28), plastique("#d01a30", 0.3), (c * (0.76 + k * 0.1), -0.25, 0.72), bord=0.022)
        # le cadran
        R, z = 0.62, 1.72
        forme(cercle(R, 48, a1=180), 0.44, o, (0, -0.06, z), bord=0.05)
        forme(cercle(R - 0.11, 48, a1=180), 0.06, creme, (0, -0.29, z + 0.03), bord=0.015)
        for i in range(1, 6):
            a = i * 30
            boite((0.13, 0.03, 0.045), NUIT, (math.cos(math.radians(a)) * 0.4, -0.33, z + 0.03 + math.sin(math.radians(a)) * 0.4), (0, -a, 0), bord=0.012)
        a = 52
        forme([(-0.05, 0), (0.05, 0), (0.012, 0.4), (-0.012, 0.4)], 0.05, rouge, (0, -0.35, z + 0.04), (90, 90 - a, 0), bord=0.012)
        cylindre(0.1, 0.12, rouge, (0, -0.35, z + 0.05), (90, 0, 0), bord=0.03)
        for i in range(7):  # les rayons au-dessus
            a = i * 30
            boite((0.16, 0.12, 0.07), o, (math.cos(math.radians(a)) * 0.71, 0, z + math.sin(math.radians(a)) * 0.71), (0, -a, 0), bord=0.03)
        boite((2.2, 0.85, 0.14), o, (0, -0.08, -0.05), bord=0.045)
        boite((2.4, 1.05, 0.14), rouge, (0, -0.1, -0.18), bord=0.045)

    groupe(f, (0, 0, 0), (0, 0, -20))


def plus():
    def f():
        jaune = plastique("#ffcb1f", 0.3, 0.6)
        tournee([(0, 0), (0.3, 0), (0.42, 0.03), (0.51, 0.13), (0.57, 0.3), (0.58, 0.46), (0.53, 0.66), (0.41, 0.82), (0.26, 0.9), (0, 0.93)], jaune)
        tube([(-0.3, 0, 0.7), (-0.37, 0, 0.98), (-0.27, 0, 1.22), (0, 0, 1.3), (0.27, 0, 1.22), (0.37, 0, 0.98), (0.3, 0, 0.7)], 0.1, jaune, lisse=True)
        cylindre(0.39, 0.12, plastique("#fffaf0", 0.4, 0.3), (0, -0.51, 0.46), (90, 0, 0), bord=0.03)
        e, l = 0.085, 0.26
        forme([(-l, -e), (-e, -e), (-e, -l), (e, -l), (e, -e), (l, -e), (l, e), (e, e), (e, l), (-e, l), (-e, e), (-l, e)], 0.13, plastique("#0f4a52", 0.3, 0.5), (0, -0.58, 0.46), bord=0.025)

    groupe(f, (0, 0, 0), (-4, 6, -15))


def neuf():
    """La patte du chat, coussinets en avant."""
    def f():
        pelage, rose = plastique("#ff9a35", 0.42, 0.3), plastique("#ff7497", 0.28, 0.7)
        corps = [oeuf((0, 0.03, 0.12), (0.76, 0.42, 0.58)), boudin([(0, 0.06, -1.15, 0.5), (0, 0.06, -0.7, 0.52), (0, 0.04, -0.2, 0.54), (0, 0.02, 0.1, 0.55)], "#ffffff")]
        doigts = ((-0.6, 0.45, 26), (-0.235, 0.72, 8), (0.235, 0.72, -8), (0.6, 0.45, -26))
        for x, z, a in doigts:
            corps.append(oeuf((x, -0.04, z), (0.29, 0.34, 0.31), (0, -a, 0)))
        pate(corps, pelage, 0.022, 4)
        for x, z, a in doigts:
            oeuf((x * 1.02, -0.34, z + 0.02), (0.145, 0.09, 0.175), (0, -a, 0), rose)
        pate([oeuf((0, -0.38, 0.2), (0.25, 0.13, 0.21)), oeuf((-0.24, -0.37, 0.0), (0.2, 0.12, 0.16), (0, 24, 0)), oeuf((0.24, -0.37, 0.0), (0.2, 0.12, 0.16), (0, -24, 0)), oeuf((0, -0.4, 0.03), (0.24, 0.11, 0.15))], rose, 0.016, 5)
        for z in (-0.45, -0.72):  # les rayures du bras
            tore(0.5, 0.06, plastique("#d9641a", 0.42, 0.3), (0, 0.055, z), taille=(1, 1, 1.3))
        tournee([(0, -1.4), (0.35, -1.4), (0.52, -1.36), (0.61, -1.25), (0.63, -1.1), (0.6, -0.95), (0.52, -0.87), (0.44, -0.86)], plastique("#5b3fc4", 0.32, 0.6), (0, 0.06, 0))
        oeuf((0, -0.56, -1.12), (0.12, 0.07, 0.12), m=dore())

    groupe(f, (0, 0, 0), (-4, 12, -14))


def poids():
    """Le gant de boxe."""
    def f():
        rouge, blanc = plastique("#ec1f2a", 0.24, 0.8), plastique("#fff6e8", 0.4, 0.4)

        def pli(P):  # le pli des doigts repliés sur la paume
            c = 0.5 + 0.12 * P[:, 0]
            k = np.exp(-(((P[:, 2] - c) / 0.04) ** 2)) * pente(0.0, -0.3, P[:, 1])
            P[:, 1] += 0.05 * k
            return P

        pate([oeuf((0.08, -0.03, 0.78), (0.8, 0.64, 0.66)), oeuf((0.06, 0, 0.35), (0.7, 0.54, 0.62)), oeuf((0.02, 0, 0.05), (0.56, 0.48, 0.5)), cylindre(0.45, 0.5, "#ffffff", (0, 0, -0.16))], rouge, 0.026, 34, pli)
        pate([boudin([(-0.42, -0.2, 0.0, 0.2), (-0.62, -0.38, 0.24, 0.25), (-0.56, -0.58, 0.52, 0.25), (-0.33, -0.68, 0.66, 0.22)], "#ffffff", True)], rouge, 0.024, 8)
        tournee([(0.4, -0.34), (0.5, -0.37), (0.55, -0.44), (0.57, -0.65), (0.56, -0.86), (0.5, -0.93), (0.4, -0.94)], blanc)
        tore(0.49, 0.075, rouge, (0, 0, -0.33))
        tore(0.52, 0.08, rouge, (0, 0, -0.95))
        cylindre(0.59, 0.16, plastique("#ffbf2a", 0.3, 0.5), (0, 0, -0.65), bord=0.03, cotes=128)

    groupe(f, (0, 0, 0), (4, 16, 14))


def bal():
    """Le loup violet, bordé d'or, avec ses plumes."""
    plie = lambda x: 0.26 * x * x
    def f():
        violet, o = plastique("#7a2bd0", 0.28, 0.7), dore()
        d = [(0, 0.3), (0.3, 0.46), (0.7, 0.56), (1.2, 0.92), (1.16, 0.38), (1.06, -0.12), (0.8, -0.5), (0.42, -0.5), (0.17, -0.2), (0, -0.06)]
        n = len(d)
        bord = d + [(-x, z) for x, z in reversed(d[1:-1])]
        bord = courbe(bord, 10, coins=(3, len(bord) - 3))
        oeil = lambda c: [(c * (0.55 + 0.3 * math.cos(t)), 0.03 + 0.215 * math.sin(t) + 0.09 * math.cos(t) - 0.05 * math.cos(t) ** 2) for t in (i * math.tau / 48 for i in range(48))]
        yeux = [oeil(-1), oeil(1)]

        def courber(P):
            # bombé : le nez avance, les tempes s'enroulent autour du visage
            P[:, 1] += 0.26 * P[:, 0] ** 2 - 0.16 * np.exp(-(((P[:, 0]) / 0.22) ** 2)) * pente(0.5, -0.05, P[:, 2])
            return P

        pate([forme(bord, 0.16, "#ffffff", bord=0.05, trous=yeux)], violet, 0.017, 4, courber)
        ligne = lambda c, r, m, y=-0.075, ferme=True: tube([tuple(q) for q in courber(np.array([(x, y, z) for x, z in c]))], r, m, ferme=ferme)
        ligne(bord, 0.045, o, -0.03)
        for y in yeux:
            ligne([(x + (x - (0.55 if x > 0 else -0.55)) * 0.12, z + (z - 0.03) * 0.12) for x, z in y], 0.036, o)
        for c in (-1, 1):  # les volutes du front
            ligne(courbe([(c * 0.12, 0.27), (c * 0.4, 0.39), (c * 0.76, 0.46), (c * 1.02, 0.62)], ferme=False), 0.024, o, -0.085, False)
            for x, z in ((0.98, 0.1), (0.98, 0.26)):
                sphere(0.045, o, (c * x, plie(x) - 0.08, z))
        # les plumes, à gauche
        for i, (c, a, l) in enumerate((("#ffb91f", -30, 1.1), ("#17b8a6", -4, 1.4), ("#b04bf5", 24, 1.3), ("#ff5b8f", 50, 1.05))):
            def plume():
                p = boudin([(0, 0, 0, 0.04), (0.03, 0, 0.3 * l, 0.18), (0.02, 0, 0.62 * l, 0.27), (-0.1, 0, 0.92 * l, 0.23), (-0.34, 0, 1.08 * l, 0.06)], plastique(c, 0.45, 0.3))
                p.scale = (1, 0.3, 1)
                boudin([(0, -0.05, 0, 0.026), (0.02, -0.06, 0.4 * l, 0.022), (-0.02, -0.07, 0.75 * l, 0.018), (-0.16, -0.06, 0.95 * l, 0.012)], o)
            groupe(plume, (-0.7 + i * 0.05, 0.16 - i * 0.05, 0.4), (0, a - 6, 0))
        # la pierre qui tient les plumes, et celle du front
        cylindre(0.19, 0.1, o, (-0.66, -0.05, 0.42), (90, 0, 0), bord=0.04)
        oeuf((-0.66, -0.12, 0.42), (0.13, 0.09, 0.13), m=plastique("#ff2f6d", 0.12, 1.0))
        oeuf((0, -0.17, 0.14), (0.09, 0.07, 0.13), m=plastique("#ff2f6d", 0.12, 1.0))

    groupe(f, (0, 0, 0), (0, 7, -14))


def lueur_bleue():
    """Le dôme allumé : clair au milieu, bleu profond sur les bords."""
    m = matiere("#1450f5", 0.1, vernis=1.0, lueur=0.5).copy()
    n = m.node_tree
    b, l, r = n.nodes["Principled BSDF"], n.nodes.new("ShaderNodeLayerWeight"), n.nodes.new("ShaderNodeValToRGB")
    l.inputs[0].default_value = 0.35
    n.links.new(l.outputs["Facing"], r.inputs[0])
    e = r.color_ramp.elements
    e[0].position, e[0].color, e[1].position, e[1].color = 0.0, (*lin("#59b4ff"), 1), 0.6, (*lin("#0b3fe0"), 1)
    n.links.new(r.outputs[0], b.inputs["Emission Color"])
    return m


def balance():
    """Le gyrophare, allumé."""
    def f():
        nuit, bleu = plastique("#232b4d", 0.32, 0.5), lueur_bleue()
        acier = matiere("#cfd8e6", 0.22, metal=0.6)
        tournee([(0, 0), (0.8, 0), (0.93, 0.03), (0.97, 0.13), (0.95, 0.26), (0.86, 0.33), (0.7, 0.34), (0, 0.34)], nuit)
        cylindre(0.79, 0.2, acier, (0, 0, 0.41), bord=0.05, cotes=128)
        # le dôme, avec les anneaux de sa lentille
        prof = [(0.66, 0.48), (0.68, 0.85), (0.66, 1.05), (0.59, 1.25), (0.46, 1.4), (0.26, 1.49), (0, 1.52)]
        q = courbe(prof, 24, ferme=False)
        q = [(x * (1 - 0.03 * math.exp(-(((z - 0.62) / 0.02) ** 2)) - 0.03 * math.exp(-(((z - 0.75) / 0.02) ** 2))), z) for x, z in q]
        tour(q, bleu, cotes=128)
        for i in range(6):
            a = math.radians(-90 + i * 60 + 8)
            cylindre(0.06, 0.08, acier, (0.94 * math.cos(a), 0.94 * math.sin(a), 0.17), (90, 0, math.degrees(a) + 90), bord=0.025)
        for a in (12, 51, 90, 129, 168):  # les éclats
            c, q_ = math.cos(math.radians(a)), math.sin(math.radians(a))
            r0, r1 = 0.96, 1.2
            boudin([(c * r0, 0, 0.86 + q_ * r0, 0.07), (c * r1, 0, 0.86 + q_ * r1, 0.085)], plastique("#36a0ff", 0.25, 0.7, lueur=0.25), True)

    groupe(f, (0, 0, 0), (8, -7, 0))


def file():
    """Le wagon de tête du grand huit, sur son bout de voie."""
    def f():
        violet, o, creme = plastique("#6a3fe0", 0.28, 0.7), dore(), plastique("#fff1da", 0.35, 0.4)
        K, n, hx, hy = 64, 3.2, 1.0, 0.98
        def anneau(e, z, monte=0.42):
            l = []
            for i in range(K):
                a = math.tau * i / K
                c, q = math.cos(a), math.sin(a)
                x, y = math.copysign(abs(c) ** (2 / n), c), math.copysign(abs(q) ** (2 / n), q)
                l.append((float(x * e * hx), float(y * e * hy), float(z + monte * pente(-0.5, 1.0, np.float64(y * e)) * pente(0.2, 0.85, np.float64(z)))))
            return l
        profil = [(0.55, 0.13), (0.78, 0.13), (0.88, 0.2), (0.95, 0.36), (1.0, 0.62), (1.0, 0.86), (0.985, 0.92), (0.94, 0.92), (0.92, 0.86), (0.9, 0.6), (0.86, 0.32), (0.5, 0.3)]
        A = [anneau(*p) for p in profil]
        v = [p for l in A for p in l]
        fa = [(k * K + i, k * K + (i + 1) % K, (k + 1) * K + (i + 1) % K, (k + 1) * K + i) for k in range(len(A) - 1) for i in range(K)] + [tuple(range((len(A) - 1) * K, len(A) * K))]
        me = bpy.data.meshes.new("coque")
        me.from_pydata(v, [], fa)
        _maille(me, violet, (0, 0, 0), (0, 0, 0), 1.0)
        tube([(x * 0.99, y * 0.99, z + 0.02) for x, y, z in A[6]], 0.06, o, ferme=True)
        tube(A[3], 0.04, creme, ferme=True)
        boite((1.5, 0.24, 1.35), violet, (0, 0.8, 1.15), (-8, 0, 0), bord=0.11)
        for i in range(3):
            boite((1.3, 0.24, 0.4), plastique("#ff5a72", 0.45, 0.3), (0, 0.6 + i * 0.053, 0.78 + i * 0.375), (-8, 0, 0), bord=0.115)
        tube([(-0.93, 0.1, 0.95), (-0.9, -0.35, 1.12), (-0.72, -0.56, 1.16), (0.72, -0.56, 1.16), (0.9, -0.35, 1.12), (0.93, 0.1, 0.95)], 0.06, o, lisse=True)
        for x in (-0.66, 0.66):
            for y in (-0.55, 0.55):
                cylindre(0.2, 0.16, plastique("#33264a", 0.4), (x, y, 0.13), (0, 90, 0), bord=0.05)
        def plaque():
            cylindre(0.4, 0.12, o, (0, 0, 0), (90, 0, 0), bord=0.04)
            cylindre(0.32, 0.12, plastique("#fffaf0", 0.4, 0.3), (0, -0.035, 0), (90, 0, 0), bord=0.02)
            texte("7", plastique("#4b22a8", 0.35), 1.45, 0.12, ou=(0, -0.11, 0), bord=0.02)
        groupe(plaque, (0, -0.99, 0.56), (-8, 0, 0))
        for c in (-1, 1):
            cylindre(0.15, 0.14, o, (c * 0.68, -0.92, 0.52), (90, 0, c * 22), bord=0.04)
            oeuf((c * 0.7, -1.0, 0.52), (0.11, 0.06, 0.11), m=plastique("#fff3c4", 0.2, 0.8, lueur=0.6))
        tube([(-0.95, -0.6, 0.17), (-0.8, -0.98, 0.15), (0.8, -0.98, 0.15), (0.95, -0.6, 0.17)], 0.09, creme, lisse=True)
        # la voie
        for x in (-0.66, 0.66):
            tube([(x, -1.25, -0.14), (x, 1.15, -0.14)], 0.09, plastique("#ef3550", 0.3, 0.6))
        for y in (-1.02, -0.5, 0.02, 0.54, 1.02):
            boite((1.8, 0.26, 0.14), creme, (0, y, -0.27), bord=0.045)

    groupe(f, (0, 0, 0), (0, 0, -27))


def nain():
    """La gemme verte, et la pioche plantée derrière."""
    random.seed(5)
    vert = "#08b455"
    def gemme():
        # vue de côté : la table en haut, la pointe en bas
        n = 8
        c = lambda R, z, d=0: [(R * math.cos((i + d) * math.tau / n), R * math.sin((i + d) * math.tau / n), z) for i in range(n)]
        v = c(0.6, 0.5, 0.5) + c(0.85, 0.31) + c(1.0, 0.06, 0.5) + c(1.0, -0.03, 0.5) + c(0.6, -0.42) + [(0, 0, -1.0)]
        f = [tuple(range(n))]
        for i in range(n):
            k = (i + 1) % n
            f += [(i, n + k, k), (i, 2 * n + i, n + i), (i, n + k, 2 * n + i), (n + k, 2 * n + k, 2 * n + i), (2 * n + i, 3 * n + i, 3 * n + k, 2 * n + k)]
            f += [(3 * n + i, 4 * n + k, 3 * n + k), (4 * n + i, 3 * n + i, 5 * n), (3 * n + i, 4 * n + k, 5 * n)]
        me = bpy.data.meshes.new("gemme")
        me.from_pydata(v, [], f)
        bm = bmesh.new()
        bm.from_mesh(me)
        bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
        bm.to_mesh(me)
        bm.free()
        g = lambda k: matiere(eclaircir(vert, k), 0.14, lueur=0.4, vernis=0.4)
        o = _maille(me, g(0.35), (0, 0, 0), (0, 0, 0), 1.0, False, 0.022, 3)
        for k in (-0.62, -0.4, -0.1, 0.18, 0.45):
            me.materials.append(g(k))
        for p in me.polygons[1:]:
            h = -p.center.x * 1.6 + p.center.z * 0.9 + 2.3 + random.choice((-1.1, 0, 1.1))
            p.material_index = 1 + int(min(4, max(0, h)))
        return o
    def pioche():
        manche = plastique("#c9803c", 0.4, 0.4)
        cylindre(0.12, 2.5, manche, (0, 0, 0), bord=0.04)
        cylindre(0.15, 0.55, plastique("#ff8a1f", 0.35, 0.5), (0, 0, -0.95), bord=0.04)
        fer = matiere("#c3ccd8", 0.22, metal=0.85)
        boite((0.36, 0.28, 0.34), matiere("#6a7384", 0.3, metal=0.7), (0, 0, 1.12), bord=0.06)
        boudin([(-1.08, 0, 0.72, 0.02), (-0.75, 0, 0.98, 0.13), (-0.35, 0, 1.13, 0.18), (0, 0, 1.17, 0.19), (0.35, 0, 1.13, 0.18), (0.75, 0, 0.98, 0.13), (1.08, 0, 0.72, 0.02)], fer)

    groupe(gemme, (-0.15, -0.75, -0.12), (9, -7, 10), 1.1)
    groupe(pioche, (0.04, 0.45, 0.12), (0, 40, 0), 1.12)


def frappe(r, m, motif=None, cotes=40):
    """Une pièce au bord relevé, face à la caméra."""
    e = r * 0.16
    d = [(0, e * 0.55), (r * 0.72, e * 0.55), (r * 0.76, e * 0.6), (r * 0.8, e * 0.95), (r * 0.84, e), (r * 0.92, e), (r * 0.97, e * 0.85), (r, e * 0.5)]
    return tour(d + [(x, -z) for x, z in reversed(d)], m, tourne=(90, 0, 0), cotes=cotes)


COURONNE = [(-0.2, -0.13), (0.2, -0.13), (0.25, 0.14), (0.1, 0.03), (0, 0.2), (-0.1, 0.03), (-0.25, 0.14)]


def tour_():
    """Le sac du Roi gobelin, trop plein."""
    random.seed(8)
    def f():
        toile = plastique("#d9ae74", 0.6, 0.12)
        prof = [(0, 0), (0.4, 0.0), (0.66, 0.06), (0.86, 0.24), (0.93, 0.5), (0.87, 0.78), (0.72, 1.02), (0.55, 1.18), (0.5, 1.27), (0.56, 1.36), (0.68, 1.46), (0.7, 1.5), (0.64, 1.5), (0.5, 1.4), (0.42, 1.27), (0, 1.2)]
        o = tour([tuple(p) for p in courbe(prof, 6, ferme=False)], toile, cotes=144)
        for v in o.data.vertices:  # les plis du col
            x, y, z = v.co
            a = math.atan2(y, x)
            k = float(pente(0.75, 1.25, np.float64(z))) * 0.05 + float(pente(1.3, 1.5, np.float64(z))) * 0.05
            q = 1 + k * math.cos(a * 11 + 0.5) + 0.018 * math.sin(a * 3 + z * 2)
            v.co = (x * q, y * q, z + 0.03 * math.sin(a * 3) * float(pente(1.3, 1.5, np.float64(z))))
        tore(0.53, 0.055, plastique("#7a3f1c", 0.5), (0, 0, 1.24))
        ors = [matiere(c, 0.24, metal=0.4, vernis=0.4) for c in ("#ffb92b", "#ffa914", "#ffcb48")]
        def piece(m, *place, r=0.27):
            groupe(lambda: (frappe(r, m), forme([(x * r * 2.1, y * r * 2.1) for x, y in COURONNE], r * 0.12, m, (0, -r * 0.1, 0), bord=r * 0.03)), *place)
        # le tas qui déborde
        oeuf((0, 0, 1.42), (0.5, 0.5, 0.2), m=ors[1])
        for i in range(26):
            a, d = i * 2.4, 0.54 * math.sqrt((i + 0.5) / 26)
            piece(ors[i % 3], (d * math.cos(a), d * math.sin(a), 1.64 - d * d * 0.5 + random.uniform(0, 0.03)), (random.uniform(-85, -30), random.uniform(-25, 25), random.uniform(-40, 40)))
        piece(ors[2], (0.02, -0.3, 1.78), (-14, 8, -8), r=0.3)
        piece(ors[0], (-0.36, -0.2, 1.7), (-20, -24, 14), r=0.27)
        piece(ors[0], (0.4, -0.2, 1.68), (-24, 24, -10), r=0.27)
        # celles qui sont tombées
        piece(ors[0], (0.86, -0.62, 0.2), (-16, 20, -22), r=0.29)
        piece(ors[2], (-0.86, -0.6, 0.06), (-76, 0, 10), r=0.29)
        piece(ors[1], (-0.62, -0.86, 0.06), (-78, 6, 0), r=0.27)
        piece(ors[0], (-0.76, -0.68, 0.15), (-72, -6, 30), r=0.27)
        piece(ors[2], (0.5, -0.92, 0.05), (-80, 0, 0), r=0.27)
        def bomber(P):  # la couronne épouse le ventre du sac
            P[:, 1] += -0.93 + 0.55 * P[:, 0] ** 2 + 0.55 * (P[:, 2] - 0.5) ** 2
            return P
        pate([forme([(x * 1.75, y * 1.75) for x, y in COURONNE], 0.14, "#ffffff", (0, 0, 0.5), bord=0.03)], ors[0], 0.018, 3, bomber)

    groupe(f, (0, 0, 0), (0, 0, 12))


def tierlist():
    """L'ardoise d'écolier et son S à la craie."""
    def f():
        cadre, ardoise, craie = bois("#e39a4e", "X"), plastique("#24473f", 0.6, 0.1), matiere("#fff3cf", 0.75)
        montant = bois("#e39a4e", "Z")
        l, h, e = 1.72, 1.72, 0.2
        boite((l, 0.12, h), ardoise, (0, 0.02, 0), bord=0.02)
        for c in (-1, 1):
            boite((l + 2 * e, 0.26, e), cadre, (0, 0, c * (h / 2 + e / 2 - 0.02)), bord=0.06)
            boite((e, 0.25, h), montant, (c * (l / 2 + e / 2 - 0.02), 0, 0), bord=0.06)
            for k in (-1, 1):
                sphere(0.05, dore(), (c * (l / 2 + e / 2 - 0.02), -0.12, k * (h / 2 + e / 2 - 0.02)), taille=(1, 0.6, 1))
        texte("S", matiere("#ffce3a", 0.55, vernis=0.2), 4.5, 0.14, ou=(0, -0.09, 0.0), bord=0.045)
        # la tablette, sa craie et sa brosse
        boite((l + 2 * e + 0.1, 0.42, 0.1), cadre, (0, -0.2, -h / 2 - e - 0.02), bord=0.04)
        cylindre(0.075, 0.5, craie, (-0.52, -0.28, -h / 2 - e + 0.1), (0, 90, 8), bord=0.025)
        cylindre(0.075, 0.32, matiere("#ff7f8c", 0.75), (0.0, -0.26, -h / 2 - e + 0.1), (0, 90, -10), bord=0.025)

    groupe(f, (0, 0, 0), (-7, 0, -22))


def contrat():
    """Le parchemin et son cachet de cire."""
    def f():
        papier, encre, cire = plastique("#ffe9bd", 0.55, 0.1), plastique("#6b4a35", 0.5, 0.1), plastique("#d3141f", 0.2, 0.9)
        # le profil de la feuille : un rouleau en haut, un en bas
        r, H = 0.17, 0.82
        spire = lambda n=60, tours=1.6: [(r * (1 - 0.42 * i / n), math.tau * tours * i / n) for i in range(n + 1)]
        haut = [(-r + q * math.cos(a), H + q * math.sin(a)) for q, a in spire()]
        bas = [(-r + q * math.cos(a), -H - q * math.sin(a)) for q, a in spire()]
        pr = list(reversed(haut)) + [(0.05 * math.sin(math.pi * (1 - 2 * i / 24)) * 0, H - 2 * H * i / 24) for i in range(1, 24)] + bas
        L = 1.36
        v = [(x, y, z) for y, z in pr for x in (-L / 2, L / 2)]
        fa = [(2 * i, 2 * i + 1, 2 * i + 3, 2 * i + 2) for i in range(len(pr) - 1)]
        me = bpy.data.meshes.new("feuille")
        me.from_pydata(v, [], fa)
        o = _maille(me, papier, (0, 0, 0), (0, 0, 0), 1.0)
        s = o.modifiers.new("e", "SOLIDIFY")
        s.thickness, s.offset = 0.045, 0
        b = o.modifiers.new("b", "BEVEL")
        b.width, b.segments, b.limit_method, b.angle_limit = 0.016, 3, "ANGLE", math.radians(50)
        for z, l, x in ((0.5, 0.7, 0), (0.28, 1.0, 0), (0.1, 1.0, 0), (-0.08, 0.5, -0.25), (-0.26, 0.42, -0.29)):
            e = 0.1 if z == 0.5 else 0.06
            boite((l, 0.05, e), cire if z == 0.5 else encre, (x, -0.03, z), bord=0.022)
        # le cachet : une goutte écrasée, irrégulière, et ses deux rubans
        for a in (-16, 14):
            forme([(-0.12, 0), (0.12, 0), (0.12, -0.5), (0, -0.41), (-0.12, -0.5)], 0.05, plastique("#a50d1a", 0.35, 0.4), (0.3, -0.12, -0.2), (90, a, 0), bord=0.015)
        bord = [((0.33 + 0.022 * math.sin(5 * t) + 0.016 * math.sin(8 * t + 1)) * math.cos(t), (0.33 + 0.022 * math.sin(5 * t) + 0.016 * math.sin(8 * t + 1)) * math.sin(t)) for t in (i * math.tau / 80 for i in range(80))]
        forme(bord, 0.17, cire, (0.3, -0.17, -0.2), bord=0.07)
        tore(0.215, 0.028, cire, (0.3, -0.255, -0.2), (90, 0, 0))
        texte("M", cire, 0.8, 0.05, ou=(0.3, -0.255, -0.2), bord=0.015)

    groupe(f, (0, 0, 0), (-4, 9, -20))


JEUX = dict(lucarne=lucarne, course=course, etage=etage, plus=plus, neuf=neuf, poids=poids, bal=bal, balance=balance, file=file, nain=nain, tour=tour_, tierlist=tierlist, contrat=contrat)
AUTRES_NOMS = dict(ballon="lucarne", liasse="course", ascenseur="etage", haltere="plus", patte="neuf", gant="poids", masque="bal", gyrophare="balance", wagon="file", gemme="nain", sac="tour", ardoise="tierlist", parchemin="contrat")


# ---------------------------------------------------------------- la lumière, la même pour tous
def ciel(haut, milieu, bas, teinte="#ffffff"):
    """Un studio photo : clair en haut, plus sombre à l'horizon ; les reflets du métal viennent de là."""
    s = bpy.context.scene
    n = s.world.node_tree
    t = lin(teinte)
    f = n.nodes["Background"]
    for x in [x for x in n.nodes if x.type in ("TEX_COORD", "SEPXYZ", "VALTORGB")]:
        n.nodes.remove(x)
    c, x, r = (n.nodes.new("ShaderNode" + k) for k in ("TexCoord", "SeparateXYZ", "ValToRGB"))
    m = n.nodes.new("ShaderNodeMapRange")
    m.inputs[1].default_value, m.inputs[2].default_value = -1, 1
    n.links.new(c.outputs["Generated"], x.inputs[0])
    n.links.new(x.outputs["Z"], m.inputs[0])
    n.links.new(m.outputs[0], r.inputs[0])
    n.links.new(r.outputs[0], f.inputs[0])
    e = r.color_ramp.elements
    e[0].position, e[0].color = 0.0, (*[bas * x for x in t], 1)
    e[1].position, e[1].color = 1.0, (*[haut * x for x in t], 1)
    for p, k in ((0.42, bas), (0.5, milieu), (0.62, milieu), (0.72, haut)):
        e.new(p).color = (*[k * x for x in t], 1)
    f.inputs[1].default_value = 1.0


def lumiere(metal, teinte="#ffffff"):
    for o in [o for o in bpy.context.scene.objects if o.type == "LIGHT"]:
        bpy.data.objects.remove(o)
    if metal:
        ciel(0.85, 0.2, 0.42, teinte)
        zone((-4.5, -5.0, 5.0), (0, 0, 0.1), 640, "#fff8ee", 3.6)
        zone((5.0, -3.0, 1.5), (0, 0, 0), 190, "#f0f5ff", 2.2)
        zone((0.5, 4.5, 4.5), (0, 0, 0.3), 420, "#ffffff", 3)
        zone((-2.2, -8, -1.2), (0, 0, 0), 260, "#fffaf2", 4.5)  # devant et en bas : les faces tournées vers nous ne sont jamais noires
    else:
        ciel(0.62, 0.46, 0.34)
        zone((-4.0, -5.0, 6.0), (0, 0, 0.1), 400, "#fff4e2", 2.2)
        zone((5.0, -4.0, 1.5), (0, 0, 0), 80, "#dbe8ff", 3)
        zone((0.8, 4.5, 4.5), (0, 0, 0.3), 330, "#ffffff", 2.5)


def en_metal():
    """Chaque matière devient du métal poli ; les parties foncées restent un peu plus foncées et les creux s'assombrissent : tout reste lisible."""
    faits = {}

    def convertir(m):
        if m.name in faits:
            return faits[m.name]
        k = m.copy()
        faits[m.name] = k
        n = k.node_tree
        b = n.nodes["Principled BSDF"]
        for e in ("Emission Strength", "Transmission Weight", "Coat Weight", "Subsurface Weight"):
            b.inputs[e].default_value = 0
        b.inputs["Metallic"].default_value, b.inputs["Roughness"].default_value = 1, 0.22
        base = b.inputs["Base Color"]
        gris, plage, ao, mel = (n.nodes.new("ShaderNode" + x) for x in ("RGBToBW", "MapRange", "AmbientOcclusion", "ValToRGB"))
        if base.is_linked:
            n.links.new(base.links[0].from_socket, gris.inputs[0])
        else:
            gris.inputs[0].default_value = base.default_value
        plage.inputs[1].default_value, plage.inputs[2].default_value, plage.inputs[3].default_value, plage.inputs[4].default_value = 0.0, 0.45, 0.5, 1.0
        n.links.new(gris.outputs[0], plage.inputs[0])
        ao.inputs["Distance"].default_value, ao.samples = 0.22, 4
        p = n.nodes.new("ShaderNodeMath")
        p.operation = "MULTIPLY_ADD"
        p.inputs[1].default_value, p.inputs[2].default_value = 0.75, 0.25
        n.links.new(ao.outputs["AO"], p.inputs[0])
        q = n.nodes.new("ShaderNodeMath")
        q.operation = "MULTIPLY"
        n.links.new(p.outputs[0], q.inputs[0])
        n.links.new(plage.outputs[0], q.inputs[1])
        mel.name = "teinte"
        n.links.new(q.outputs[0], mel.inputs[0])
        mel.color_ramp.elements[0].position, mel.color_ramp.elements[1].position = 0.12, 0.95
        n.links.new(mel.outputs[0], base)
        return k

    for d in {o.data for o in bpy.context.scene.objects if hasattr(o.data, "materials")}:
        for i, m in enumerate(d.materials):
            d.materials[i] = convertir(m)
    return faits


# ---------------------------------------------------------------- l'image
class mon_tour:
    """Un seul calcul à la fois sur la machine, comme les affiches : on garde la place le temps d'un objet."""

    def __enter__(self):
        self.v = open(f"{TMP}/verrou", "w")
        fcntl.flock(self.v, fcntl.LOCK_EX)

    def __exit__(self, *a):
        self.v.close()


def viser(plongee=PLONGEE, loin=LOIN):
    a = math.radians(plongee)
    return camera((0, -loin * math.cos(a), loin * math.sin(a)), (0, 0, 0), 100)


def cadrer(P, cam, large, haut, marge):
    """Règle le zoom et le décalage pour que les points `P` remplissent l'image."""
    bpy.context.view_layer.update()
    M = np.array(cam.matrix_world.inverted())
    q = P @ M[:3, :3].T + M[:3, 3]
    u, v = q[:, 0] / -q[:, 2], q[:, 1] / -q[:, 2]
    c = cam.data
    c.sensor_fit, c.sensor_width = "HORIZONTAL", 36
    l, h = u.max() - u.min(), v.max() - v.min()
    f = min((1 - 2 * marge) / l, (haut / large) * (1 - 2 * marge * large / haut) / h)
    c.lens = f * 36
    c.shift_x, c.shift_y = (u.max() + u.min()) / 2 * f, (v.max() + v.min()) / 2 * f


def normaliser():
    """L'objet au centre, à la même taille que les autres : les lampes le voient toutes pareil."""
    bpy.context.view_layer.update()
    objets = [o for o in bpy.context.scene.objects if o.type not in ("LIGHT", "CAMERA")]
    P = np.vstack([points(o) for o in objets])
    a = math.radians(PLONGEE)
    v = P @ np.array((0, math.sin(a), math.cos(a)))
    k = 2 / max(np.ptp(P[:, 0]), np.ptp(v))
    c = Vector((float(P[:, 0].max() + P[:, 0].min()) / 2, float(P[:, 1].max() + P[:, 1].min()) / 2, 0))
    c.z = (float(v.max() + v.min()) / 2 - c.y * math.sin(a)) / math.cos(a)
    M = Matrix.Scale(k, 4) @ Matrix.Translation(-c)
    for o in objets:
        o.matrix_world = M @ o.matrix_world
    bpy.context.view_layer.update()
    return (P - np.array(c)) * k


def calculer(nom, large, haut, grains=40, sur=1.5):
    """Une image à fond transparent, calculée plus grande puis réduite."""
    s = bpy.context.scene
    r, c = s.render, s.cycles
    r.resolution_x, r.resolution_y, r.resolution_percentage = round(large * sur), round(haut * sur), 100
    r.film_transparent, r.image_settings.file_format, r.image_settings.color_mode, r.image_settings.color_depth = True, "PNG", "RGBA", "16"
    c.samples, c.use_adaptive_sampling, c.adaptive_threshold = grains, True, 0.04
    c.use_denoising, c.denoiser, c.denoising_input_passes, c.denoising_prefilter = True, "OPENIMAGEDENOISE", "RGB_ALBEDO_NORMAL", "ACCURATE"
    c.max_bounces, c.diffuse_bounces, c.glossy_bounces, c.transmission_bounces, c.transparent_max_bounces = 6, 3, 4, 4, 6
    c.caustics_reflective = c.caustics_refractive = False
    c.sample_clamp_indirect = 6
    f = f"{BROUILLON}/{nom}.png"
    r.filepath = f
    t = time.time()
    bpy.ops.render.render(write_still=True)
    a = np.asarray(Image.open(f).convert("RGBA"), np.float32) / 255
    a = np.dstack([a[..., :3] * a[..., 3:], a[..., 3]])  # réduit en couleurs prémultipliées : aucun liseré
    p = np.dstack([np.asarray(Image.fromarray(a[..., k]).resize((large, haut), Image.LANCZOS)) for k in range(4)]).clip(0, 1)
    p[..., :3] = np.where(p[..., 3:] > 0.002, p[..., :3] / np.maximum(p[..., 3:], 0.002), 0).clip(0, 1)
    Image.fromarray((p * 255 + 0.5).astype(np.uint8), "RGBA").save(f"{SORTIE}/{nom}.webp", quality=88, alpha_quality=100, method=6)
    print(f"{nom} ({time.time() - t:.1f} s)", flush=True)


def jeu(id, finitions=("", *METAUX)):
    scene("#ffffff", 1)
    JEUX[id]()
    P = normaliser()
    cadrer(P, viser(), 320, 320, 0.02)
    if "" in finitions:
        lumiere(False)
        calculer(id, 320, 320)
    metal = None
    for nom, (clair, creux, reflet) in METAUX.items():
        if nom not in finitions:
            continue
        lumiere(True, reflet)
        metal = metal or en_metal()
        for k in metal.values():
            e = k.node_tree.nodes["teinte"].color_ramp.elements
            e[0].color, e[1].color = (*lin(creux), 1), (*lin(clair), 1)
        bpy.context.scene.view_settings.exposure = 0.28 if nom == "or" else 0  # l'or, un peu plus éclatant
        calculer(f"{id}-{nom}", 320, 320)


# ---------------------------------------------------------------- la caisse de livraison
def sonnette(m, taille=1.0):
    """Le logo du site, en relief, face à la caméra, centré."""
    def f():
        # une vraie sonnette, à moitié prise dans le bois
        tournee([(1.98, -0.72), (2.0, -0.6), (1.93, -0.1), (1.7, 0.45), (1.25, 0.95), (0.65, 1.22), (0, 1.28)], m)
        cylindre(2.3, 0.62, m, (0, 0, -1.32), bord=0.24, cotes=128)
        cylindre(0.34, 0.7, m, (0, 0, 1.45), bord=0.05)
        cylindre(0.8, 0.46, m, (0, 0, 1.78), bord=0.2, cotes=128)
    avant = set(bpy.data.objects)
    f()
    bpy.context.view_layer.update()
    for o in set(bpy.data.objects) - avant:
        o.matrix_world = Matrix.Diagonal((taille, taille * 0.5, taille, 1)) @ o.matrix_world


def caisse():
    random.seed(11)
    scene("#ffffff", 1)
    L, P, H, e = 3.5, 2.1, 1.75, 0.13  # large, profond, haut, épaisseur
    teintes = ["#f0c58a", "#ebbb7c", "#f4cd96"]
    clair = {s: [bois(t, s, 0.8) for t in teintes] for s in "XYZ"}
    rouge, fer = matiere("#dd1f28", 0.5), matiere("#8b93a3", 0.3, metal=0.9)
    rouge.node_tree.nodes["Principled BSDF"].inputs["Specular IOR Level"].default_value = 0.15  # une bande peinte : la lumière rasante ne la blanchit pas
    dedans = [bois(t, "X", 0.75) for t in ("#dba868", "#d39f5f", "#e0b074")]

    def lot(faire):
        avant = set(bpy.data.objects)
        faire()
        return set(bpy.data.objects) - avant

    def clou(x, y, z, t=(90, 0, 0)):
        cylindre(0.036, 0.05, fer, (x, y, z), t, bord=0.018, cotes=24)

    def planches(y, mats, n=3, l=L - 0.1):
        h = H / n
        for i in range(n):
            boite((l, e, h - 0.022), mats[i % len(mats)], (0, y, -H / 2 + h * (i + 0.5)), bord=0.035)

    def fond():
        planches(P / 2, dedans)
        for c in (-1, 1):
            for i in range(3):
                h = H / 3
                boite((e, P - e, h - 0.022), [bois("#dba868", "Y", 0.75), clair["Y"][1]][0], (c * (L / 2 - e / 2 - 0.05), 0.02, -H / 2 + h * (i + 0.5)), bord=0.035)
            # les montants de derrière et le chant du dessus
            boite((0.3, 0.12, H + 0.06), clair["Z"][0], (c * (L / 2 - 0.15), P / 2 - 0.12, 0.03), bord=0.035)
            boite((0.2, P, 0.1), clair["Y"][i % 3], (c * (L / 2 - 0.11), 0.05, H / 2 + 0.05), bord=0.035)
        boite((L, 0.2, 0.1), clair["X"][2], (0, P / 2, H / 2 + 0.052), bord=0.035)
        boite((L - 0.2, P - 0.1, 0.1), dedans[0], (0, 0, -H / 2 + 0.05))

    def devant():
        y = -P / 2
        planches(y, clair["X"])
        for c in (-1, 1):
            boite((0.36, 0.13, H + 0.1), clair["Z"][1], (c * (L / 2 - 0.18), y - 0.1, 0.02), bord=0.045)
            for k, z in enumerate((-0.72, -0.44, -0.14, 0.14, 0.44, 0.72)):
                clou(c * (L / 2 - 0.18 + (0.07 if k % 2 else -0.07)), y - 0.17, z)
            boite((0.22, 0.05, H + 0.04), rouge, (c * (L / 2 - 0.62), y - 0.075, 0.0), bord=0.02)
        boite((L + 0.04, 0.26, 0.13), clair["X"][2], (0, y - 0.03, H / 2 + 0.05), bord=0.045)
        # la sonnette, en relief dans son rond de tampon
        def logo():
            tore(0.74, 0.036, rouge, (0, 0.03, 0.0), (90, 0, 0))
            groupe(lambda: sonnette(plastique("#e3232b", 0.22, 0.8), 0.225), (0, 0.0, -0.02))
        groupe(logo, (0, y - 0.09, -0.06))

    def dessus():
        z = H / 2 + 0.175
        for i in range(4):
            q = (P + 0.16) / 4
            boite((L + 0.12, q - 0.022, 0.12), clair["X"][i % 3], (0, -P / 2 - 0.08 + q * (i + 0.5), z), bord=0.04)
        for c in (-1, 1):
            boite((0.34, P + 0.1, 0.1), clair["Y"][1], (c * (L / 2 - 0.2), 0, z + 0.1), bord=0.04)
            boite((0.22, P + 0.18, 0.03), rouge, (c * (L / 2 - 0.62), 0, z + 0.065), bord=0.012)
            boite((0.22, 0.05, 0.12), rouge, (c * (L / 2 - 0.62), -P / 2 - 0.09, z + 0.02), bord=0.02)
            for y in (-0.85, -0.3, 0.3, 0.85):
                clou(c * (L / 2 - 0.2), y, z + 0.155, (0, 0, 0))

    F, D, T = lot(fond), lot(devant), lot(dessus)
    cam = viser(21, 11)
    bpy.context.view_layer.update()
    cadrer(np.vstack([points(o) for o in F | D | T]), cam, 900, 760, 0.012)
    ciel(0.75, 0.55, 0.42)
    zone((-5.0, -7.0, 7.5), (0, 0, 0.1), 820, "#fff4e2", 3)
    zone((6.0, -5.0, 2), (0, 0, 0), 150, "#dbe8ff", 4)
    zone((0.8, 5.0, 6), (0, 0, 0.3), 260, "#ffffff", 3)

    def montrer(vus, caches):
        """`vus` se dessinent ; `caches` disparaissent tout à fait ; le reste garde son ombre sans se montrer."""
        for o in F | D | T:
            o.visible_camera, o.hide_render = o in vus, o in caches

    montrer(F, T)
    calculer("caisse-dos", 900, 760, 48, 1.25)
    montrer(D, T)
    calculer("caisse-face", 900, 760, 48, 1.25)
    montrer(T, set())
    calculer("caisse-couvercle", 900, 760, 48, 1.25)


# ---------------------------------------------------------------- la pièce Minax
def piece():
    # (basculée vers nous ou en arrière, penchée, tournée sur elle-même)
    poses = [(-9, 0, 7), (-15, -10, 32), (-20, 14, -38), (-48, 8, 12), (-78, -8, 0), (-10, 12, 62), (-15, 16, 84), (30, -20, -20)]
    scene("#ffffff", 1)
    m, m2 = matiere("#ffbf42", 0.24, metal=1), matiere("#ffd486", 0.22, metal=1)
    r, e = 1.0, 0.15
    d = [(0, e * 0.55), (r * 0.74, e * 0.55), (r * 0.78, e * 0.62), (r * 0.81, e * 0.98), (r * 0.84, e * 1.05), (r * 0.91, e * 1.05), (r * 0.96, e * 0.92), (r * 0.99, e * 0.6), (r, e * 0.25)]
    o = [tour(d + [(x, -z) for x, z in reversed(d)], m, tourne=(90, 0, 0), cotes=128)]
    for c in (0, 180):
        k = math.cos(math.radians(c))
        o.append(texte("M", m2, 3.1, 0.09, ou=(0, -k * 0.09, 0), tourne=(90, 0, c), bord=0.03))
        o.append(tore(0.665, 0.018, m2, (0, -k * 0.088, 0), (90, 0, 0)))
    bpy.context.view_layer.update()
    repos = [x.matrix_world.copy() for x in o]
    cam = viser()
    a = [t * math.tau / 60 for t in range(60)]
    cadrer(np.array([(1.03 * math.cos(t), 0, 1.03 * math.sin(t) * 1.0) for t in a] + [(0, 0, 1.03), (0, 0, -1.03)]), cam, 128, 128, 0.03)
    cam.data.shift_x = cam.data.shift_y = 0
    lumiere(True, METAUX["or"][2])
    zone((0, -9, 2.4), (0, 0, 0), 260, "#fff0d0", 6)  # derrière l'appareil photo : le M ne s'éteint pas quand la pièce est de face
    bpy.context.scene.view_settings.exposure = 0.2
    for i, (x, y, z) in enumerate(poses):
        R = Matrix.Rotation(math.radians(y), 4, "Y") @ Matrix.Rotation(math.radians(x), 4, "X") @ Matrix.Rotation(math.radians(z), 4, "Z")
        for q, w in zip(o, repos):
            q.matrix_world = R @ w
        calculer(f"piece-{i}", 128, 128, 64, 3)


# ---------------------------------------------------------------- la planche de contrôle
def planche():
    for nom, fond in (("claire", "#e4e8ea"), ("sombre", "#14181a")):
        t, p = 200, 64
        im = Image.new("RGB", (len(JEUX) * t // 2 + t // 2, 2 * 4 * t + 2 * (p + 16)), fond)
        lit = lambda n: Image.open(f"{SORTIE}/{n}.webp").convert("RGBA")
        for i, id in enumerate(JEUX):
            x, y = i % 7, i // 7
            for k, s in enumerate(("", "-bronze", "-argent", "-or")):
                if not os.path.exists(f"{SORTIE}/{id}{s}.webp"):
                    continue
                a = lit(id + s)
                g = a.resize((t - 10, t - 10), Image.LANCZOS)
                im.paste(g, (x * t + 5, y * (4 * t + p + 16) + k * t + 5), g)
                g = a.resize((p, p) if k == 0 else (40, 40), Image.LANCZOS)
                im.paste(g, (x * t + (4 if k == 0 else 30 + k * 42), y * (4 * t + p + 16) + 4 * t + 8), g)
        im.save(f"{BROUILLON}/planche-{nom}.png")


if __name__ == "__main__":
    t = time.time()
    demandes = [AUTRES_NOMS.get(a, a) for a in sys.argv[1:] if not a.startswith("-")] or [*JEUX, "caisse", "piece", "planche"]
    couleurs = [f for f in ("", *METAUX) if "--" + (f or "couleur") in sys.argv] or ("", *METAUX)
    for d in demandes:
        with mon_tour():
            {"caisse": caisse, "piece": piece, "planche": planche}.get(d, lambda: jeu(d, couleurs))()
    print(f"en tout : {time.time() - t:.0f} s")
