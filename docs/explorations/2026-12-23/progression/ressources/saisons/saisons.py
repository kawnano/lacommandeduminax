"""Les six saisons : six petits mondes posés sur le même socle rond, fond transparent.

    /tmp/b3d/bin/python saisons.py                      # brouillons des six, dans /tmp/saisons/<id>.png (420 px)
    /tmp/b3d/bin/python saisons.py lune western         # seulement celles-là
    /tmp/b3d/bin/python saisons.py fini [lune …]        # les images de la maquette : <id>.webp et <id>-petit.webp, et saisons.json

Repère : x vers la droite, y vers le fond, z vers le haut. Le sol du socle est à z = 0, son rayon 2,55.
La place du compagnon : le point PLACE, au premier plan. Rien ne dépasse 0,1 de haut devant lui ni sur 1,1 de chaque côté.
"""
import json, math, os, random, sys, time
ICI = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, os.path.abspath(os.path.join(ICI, "../../../../../design/affiches-jeux/atelier")))
from studio import *
from studio import _maille, _poser
from mathutils import noise
from bpy_extras.object_utils import world_to_camera_view

ICI = os.path.dirname(os.path.abspath(__file__))  # studio.py a le sien
SORTIE = os.path.abspath(os.path.join(ICI, "../../maquette/images/saisons"))
BROUILLON = "/tmp/saisons"
os.makedirs(BROUILLON, exist_ok=True)
os.makedirs(SORTIE, exist_ok=True)
R = 2.55
PLACE = (0, -1.38, 0)
OR = dict(couleur="#e9b44c", mat=0.24, metal=1.0)


# ================================================================ les outils
def groupe(faire, ou=(0, 0, 0), tourne=(0, 0, 0), taille=1.0):
    """Tout ce que `faire` pose, déplacé d'un bloc."""
    avant = set(bpy.data.objects)
    faire()
    M = Matrix.LocRotScale(Vector(ou), Euler([math.radians(a) for a in tourne]), Vector((taille,) * 3))
    neufs = [o for o in bpy.data.objects if o not in avant]
    for o in neufs:
        o.matrix_basis = M @ Matrix.LocRotScale(o.location, o.rotation_euler, o.scale)
    return neufs


def deformer(objets, f, coupes=5):
    """Tord un groupe de pièces : chaque point du monde passe par `f(x, y, z)`."""
    bpy.context.view_layer.update()
    dg = bpy.context.evaluated_depsgraph_get()
    for o in objets:
        if o.type not in ("MESH", "CURVE"):
            continue
        me = bpy.data.meshes.new_from_object(o.evaluated_get(dg), depsgraph=dg)
        me.transform(o.matrix_basis)
        bm = bmesh.new()
        bm.from_mesh(me)
        longs = [e for e in bm.edges if e.calc_length() > 0.35]
        if longs and len(bm.verts) < 4000:
            bmesh.ops.subdivide_edges(bm, edges=longs, cuts=coupes, use_grid_fill=True)
        for v in bm.verts:
            v.co = f(*v.co)
        bm.to_mesh(me)
        bm.free()
        n = bpy.data.objects.new("tordu", me)
        bpy.context.scene.collection.objects.link(n)
        bpy.data.objects.remove(o)


def melange(a, b, t):
    """Une couleur entre deux autres."""
    t = max(0.0, min(1.0, t))
    ha, hb = ([int(c[i : i + 2], 16) for i in (1, 3, 5)] for c in (a, b))
    return "#" + "".join(f"{round(x + (y - x) * t):02x}" for x, y in zip(ha, hb))


def nuance(c, k):
    return melange(c, "#ffffff", k - 1) if k > 1 else melange("#000000", c, k)


def doux(a, b, x):
    t = max(0.0, min(1.0, (x - a) / (b - a)))
    return t * t * (3 - 2 * t)


def peinte(mat=0.5, vernis=0.0, grain=0.0, verre=0.0, metal=0.0):
    """Une matière dont la couleur est peinte point par point (`couleur=` des formes ci-dessous)."""
    m = matiere("#fefefe", mat, metal, 0.0, verre, grain, vernis, 1.0).copy()
    n = m.node_tree
    a = n.nodes.new("ShaderNodeAttribute")
    a.attribute_name = "couleur"
    n.links.new(a.outputs["Color"], n.nodes["Principled BSDF"].inputs["Base Color"])
    return m


def _peindre(me, couleurs):
    c = me.color_attributes.new("couleur", "FLOAT_COLOR", "POINT")
    c.data.foreach_set("color", np.array([(*lin(k), 1) for k in couleurs], np.float32).ravel())


def nappe(f, nu, nv, m, epais=0.0, couleur=None, tour_u=False, ou=(0, 0, 0), tourne=(0, 0, 0), taille=1.0, bord=0.0):
    """Une surface : `f(u, v)` rend un point, u et v de 0 à 1. `epais` lui donne de la matière, `couleur(u, v)` la peint."""
    cu = nu if tour_u else nu + 1
    uv = [(i / nu, j / nv) for j in range(nv + 1) for i in range(cu)]
    F = [(j * cu + i, j * cu + (i + 1) % cu, (j + 1) * cu + (i + 1) % cu, (j + 1) * cu + i) for j in range(nv) for i in range(nu)]
    me = bpy.data.meshes.new("nappe")
    me.from_pydata([f(u, v) for u, v in uv], [], F)
    if couleur:
        _peindre(me, [couleur(u, v) for u, v in uv])
    o = _maille(me, m, ou, tourne, taille)
    if epais:
        s = o.modifiers.new("epais", "SOLIDIFY")
        s.thickness, s.offset = epais, 0
        b = o.modifiers.new("bord", "BEVEL")
        b.width, b.segments, b.limit_method, b.angle_limit = bord or epais * 0.4, 3, "ANGLE", math.radians(50)
    return o


def boule(r, f, m, ou=(0, 0, 0), tourne=(0, 0, 0), taille=1.0, fin=5):
    """Une boule sculptée : `f(direction)` rend (rayon relatif, couleur ou None)."""
    bm = bmesh.new()
    bmesh.ops.create_icosphere(bm, subdivisions=fin, radius=1)
    c = []
    for v in bm.verts:
        k, coul = f(v.co.normalized())
        v.co = v.co.normalized() * r * k
        c.append(coul)
    me = bpy.data.meshes.new("boule")
    bm.to_mesh(me)
    bm.free()
    if c[0]:
        _peindre(me, c)
    return _maille(me, m, ou, tourne, taille)


def rocher(r, m, ou=(0, 0, 0), taille=1.0, graine=0, pans=15, tourne=(0, 0, 0)):
    """Un rocher à gros pans, aux arêtes adoucies."""
    g = random.Random(graine)
    P = []
    for i in range(pans):  # répartis tout autour, puis bousculés
        z, a = 1 - 2 * (i + 0.5) / pans, i * 2.39996 + graine
        P.append((Vector((math.sqrt(1 - z * z) * math.cos(a), math.sqrt(1 - z * z) * math.sin(a), z)) + Vector((g.gauss(0, 0.2), g.gauss(0, 0.2), g.gauss(0, 0.2)))).normalized())
    H = [g.uniform(0.76, 0.98) for _ in P]

    def f(d):
        s = sum(math.exp(22 * max(0, d.dot(p)) / h) for p, h in zip(P, H))
        return min(1.25, 22 / math.log(s)), None

    return boule(r, f, m, ou, tourne, taille, 5)


def courbe(points, n):
    """Une courbe douce qui passe par les points (Catmull-Rom), et sa longueur cumulée."""
    p = [Vector(x) for x in points]
    p = [p[0] * 2 - p[1]] + p + [p[-1] * 2 - p[-2]]
    s = []
    for i in range(1, len(p) - 2):
        for k in range(n):
            t = k / n
            a, b, c, d = p[i - 1 : i + 3]
            s.append(0.5 * (2 * b + (c - a) * t + (2 * a - 5 * b + 4 * c - d) * t * t + (3 * b - a - 3 * c + d) * t**3))
    return s + [p[-2]]


def gaine(points, r, m, cotes=(0, 0.0), ondes=(0, 0.0), couleur=None, bouts=(True, True), ou=(0, 0, 0), tourne=(0, 0, 0), taille=1.0, n=26, seg=32):
    """Un boudin qui suit `points` : tronc, branche, corail, cactus. `r` : un rayon ou une liste. `cotes` = (nombre, relief), `ondes` = anneaux le long. Bouts ronds."""
    C = courbe(points, n)
    L = [0.0]
    for a, b in zip(C, C[1:]):
        L.append(L[-1] + (b - a).length)
    tot = L[-1]
    rr = r if isinstance(r, (list, tuple)) else (r, r)

    def rayon(s):
        k = s / tot * (len(rr) - 1)
        i = min(int(k), len(rr) - 2)
        return rr[i] + (rr[i + 1] - rr[i]) * (k - i)

    pas = set(L)
    for b, fin in ((0, bouts[0]), (1, bouts[1])):
        if fin:
            q = rayon(tot if b else 0)
            pas |= {(tot - x if b else x) for x in (q * (1 - math.cos(math.pi / 2 * i / 9)) for i in range(10))}
    pas = [x for i, x in enumerate(sorted(pas)) if 0 <= x <= tot]
    V, K, t0, nx = [], [], None, None
    for s in pas:
        i = min(max(0, int(np.searchsorted(L, s)) - 1), len(C) - 2)
        p = C[i].lerp(C[i + 1], (s - L[i]) / max(1e-6, L[i + 1] - L[i]))
        t = (C[min(i + 2, len(C) - 1)] - C[max(i - 1, 0)]).normalized()
        nx = t.orthogonal().normalized() if nx is None else (nx - t * nx.dot(t)).normalized()
        ny = t.cross(nx)
        q = rayon(s)
        if bouts[0] and s < q:
            q *= math.sqrt(max(0.0004, 1 - (1 - s / q) ** 2))
        if bouts[1] and tot - s < rayon(tot):
            q *= math.sqrt(max(0.0004, 1 - (1 - (tot - s) / rayon(tot)) ** 2))
        if ondes[0]:
            f = (s / tot * ondes[0]) % 1
            q *= 1 + ondes[1] * (f - 0.5)
        for k in range(seg):
            a = 2 * math.pi * k / seg
            w = q * (1 + cotes[1] * (abs(math.cos(a * cotes[0] / 2)) - 0.6)) if cotes[0] else q
            V.append(p + (nx * math.cos(a) + ny * math.sin(a)) * w)
            if couleur:
                K.append(couleur(s / tot, a))
    F = [(j * seg + i, j * seg + (i + 1) % seg, (j + 1) * seg + (i + 1) % seg, (j + 1) * seg + i) for j in range(len(pas) - 1) for i in range(seg)]
    me = bpy.data.meshes.new("gaine")
    me.from_pydata(V, [], F)
    if K:
        _peindre(me, K)
    return _maille(me, m, ou, tourne, taille)


def tour_douce(profil, m, pas=8, **k):
    """Comme `tour`, avec un profil en courbe."""
    return tour([(max(0, p.x), p.z) for p in courbe([(r, 0, z) for r, z in profil], pas)], m, **k)


def lisse(points, n=6):
    """Un contour adouci, fermé."""
    k = len(points)
    q = [Vector((*p, 0)) for p in points]
    s = []
    for i in range(k):
        a, b, c, d = q[i - 1], q[i], q[(i + 1) % k], q[(i + 2) % k]
        s += [0.5 * (2 * b + (c - a) * t + (2 * a - 5 * b + 4 * c - d) * t * t + (3 * b - a - 3 * c + d) * t**3) for t in (j / n for j in range(n))]
    return [(p.x, p.y) for p in s]


def etoile(r, creux=0.5, n=5):
    return [(math.sin(i * math.pi / n) * r * (creux if i % 2 else 1), math.cos(i * math.pi / n) * r * (creux if i % 2 else 1)) for i in range(2 * n)]


def bruit(x, y, z=0.0, e=1.0):
    return noise.noise(Vector((x * e, y * e, z)))


# ================================================================ ce que les six ont en commun
def socle():
    creme, dore = matiere("#f7ecd6", 0.32, vernis=0.35), matiere(**OR)
    tour([(0, -0.6), (2.5, -0.6), (2.6, -0.585), (2.68, -0.54), (2.725, -0.47), (2.74, -0.38), (2.74, -0.2), (2.735, -0.12), (2.715, -0.06), (2.67, -0.02), (2.6, -0.01), (2.56, -0.06), (2.55, -0.45), (0, -0.45)], creme, cotes=160)
    tore(2.735, 0.034, dore, (0, 0, -0.145))
    tore(R + 0.035, 0.034, dore, (0, 0, 0.0))


def sol(f, couleur, m=None, nr=110, na=360):
    """Le dessus du socle : `f(x, y)` rend sa hauteur, `couleur(x, y, z)` sa teinte. Le bord retombe tout seul."""
    P = lambda u, v: (R * v * math.cos(2 * math.pi * u), R * v * math.sin(2 * math.pi * u))

    def h(x, y):
        r = math.hypot(x, y) / R
        return -0.05 + (f(x, y) + 0.09) * math.sqrt(max(0, 1 - doux(0.94, 1.0, r) ** 2))

    return nappe(lambda u, v: (*P(u, v ** 0.8), h(*P(u, v ** 0.8))), na, nr, m or peinte(0.75, grain=0.15), couleur=lambda u, v: couleur(*P(u, v ** 0.8), h(*P(u, v ** 0.8))), tour_u=True)


def degager(x, y):
    """0 à la place du compagnon, 1 loin d'elle : pour aplanir le sol."""
    return doux(0.75, 1.5, math.hypot(x * 0.85, y - PLACE[1]))


def lumineux(couleur, force=1.0):
    """Une vitre éclairée de l'intérieur : la couleur reste franche, même en pleine lumière."""
    m = matiere(couleur, 0.35, lueur=force).copy()
    m.node_tree.nodes["Principled BSDF"].inputs["Base Color"].default_value = (*lin(nuance(couleur, 0.35)), 1)
    return m


def tige(ou, vers, r=0.03):
    """Une tige dorée de jouet, qui tient un astre ou un nuage en l'air."""
    a, b = Vector(ou), Vector(vers)
    c = a.lerp(b, 0.5) + Vector(((b.x - a.x) * -0.35, 0, 0.1))
    gaine([a, c, b], r, matiere(**OR), n=14, seg=16)
    sphere(r * 2.4, matiere(**OR), a, taille=(1, 1, 0.6))


def nuage(ou, t=1.0, couleur="#ffffff", graine=1):
    g = random.Random(graine)
    m = matiere(couleur, 0.7)
    for x, z, r in ((-0.52, 0, 0.24), (-0.22, 0.12, 0.34), (0.16, 0.17, 0.38), (0.5, 0.04, 0.27), (0, -0.05, 0.27), (0.3, -0.06, 0.22), (-0.3, -0.07, 0.2)):
        sphere(r * t, m, (ou[0] + x * t, ou[1] + g.uniform(-0.08, 0.08) * t, ou[2] + z * t), taille=(1, 0.8, 0.92))


def lumieres(ciel="#dfe6f2", force=0.55, cle="#fff1dc", contre="#dfeaff", k=1.0, kc=1.0):
    """En haut à gauche la lampe principale, à droite un rappel, derrière un contre-jour doux."""
    f = bpy.context.scene.world.node_tree.nodes["Background"]
    f.inputs[0].default_value, f.inputs[1].default_value = (*lin(ciel), 1), force
    zone((-6.5, -7.5, 9.5), (0, -0.2, 1.0), 1330 * k, cle, 3.2)
    zone((7.5, -7, 3.5), (0, 0, 1.4), 330 * k, "#dce6ff", 5)
    zone((3.5, 7.5, 7), (0, 0, 1.8), 1050 * kc, contre, 4)
    zone((-5.5, 5, 4), (-0.5, 0, 1.8), 380 * kc, contre, 3)
    projecteur((-1.8, -8, 6.5), (0, PLACE[1], 0), 330 * k, "#fff4e2", 17, 0.9, 0.8)  # la place du compagnon


# ================================================================ 1. la lune
def lune():
    CR = [(-1.75, -1.15, 0.42), (1.72, -1.2, 0.5), (0.95, 0.2, 0.36), (-0.35, 0.35, 0.3), (2.15, 0.1, 0.24), (-2.25, -0.1, 0.25), (-1.0, -2.1, 0.2), (1.05, -2.1, 0.17), (0.35, 1.7, 0.5), (0.55, -0.55, 0.16), (-1.05, -0.55, 0.17)]

    def h(x, y):
        z = 0.1 * bruit(x, y, 3, 0.9) + 0.42 * doux(0.2, 2.2, y + 0.3 * bruit(x, y, 1, 1.1)) * doux(2.6, 1.9, math.hypot(x, y))
        z *= degager(x, y)
        for a, b, r in CR:
            d = math.hypot(x - a, y - b) / r
            if d < 1.7:
                z += r * (0.3 * math.exp(-(((d - 1) / 0.23) ** 2)) - 0.36 * doux(1.0, 0.35, d))
        return z

    def teinte(x, y, z):
        c = melange("#9f9bc8", "#d3d0ec", doux(-0.1, 0.16, z))
        for a, b, r in CR:
            c = melange(c, "#6f69a6", 0.85 * doux(0.85, 0.4, math.hypot(x - a, y - b) / r))
        return c

    sol(h, teinte, nr=130, na=360)
    for i, (x, y, r) in enumerate(((-2.1, -0.75, 0.15), (2.15, -0.62, 0.17), (1.42, -1.85, 0.1), (-1.45, -1.75, 0.11), (2.3, 0.55, 0.12), (-0.95, 1.6, 0.25), (1.6, 1.4, 0.28), (-1.98, -1.42, 0.07))):
        rocher(r, matiere("#a5a0cc", 0.7), (x, y, h(x, y) + r * 0.3), (1.2, 1, 0.8), i)

    def fusee():
        blanc, rouge, bleu, dore = matiere("#fbf8f4", 0.25, vernis=0.5), matiere("#ef4a3c", 0.28, vernis=0.5), matiere("#3f7fe0", 0.3, vernis=0.4), matiere(**OR)
        cylindre(0.42, 0.06, blanc, (0, 0, 0.52))
        tour_douce([(0.42, 0.5), (0.46, 0.56), (0.56, 0.9), (0.64, 1.35), (0.66, 1.8), (0.62, 2.3), (0.52, 2.75), (0.44, 3.0)], blanc)
        tour_douce([(0.45, 2.97), (0.44, 3.02), (0.37, 3.2), (0.25, 3.42), (0.12, 3.6), (0.05, 3.67), (0, 3.68)], rouge)
        tore(0.448, 0.035, dore, (0, 0, 2.985))
        sphere(0.085, dore, (0, 0, 3.74))
        for z, r in ((1.02, 0.592), (1.16, 0.618)):
            tour([(r - 0.03, z - 0.05), (r + 0.014, z - 0.045), (r + 0.026, z + 0.045), (r - 0.02, z + 0.05)], bleu)
        tour([(0.26, 0.5), (0.3, 0.42), (0.38, 0.24), (0.4, 0.2), (0.35, 0.2), (0.24, 0.42)], matiere("#6a6890", 0.3, metal=0.8))
        aile = lisse([(0.0, 1.25), (0.28, 1.04), (0.5, 0.64), (0.6, 0.2), (0.57, 0.0), (0.42, 0.0), (0.3, 0.28), (0.0, 0.5)])
        for a in (-62, 58, 180):
            groupe(lambda: forme(aile, 0.15, rouge, (0.48, 0, 0), (90, 0, 0), bord=0.06), tourne=(0, 0, a - 90 + 2))
        for z, r in ((2.05, 0.25), (1.45, 0.15)):
            y = -0.635 if z > 1.8 else -0.645
            groupe(lambda: (tore(r, 0.06, dore), cylindre(r, 0.06, matiere("#1f3c86", 0.08, vernis=1.0)), sphere(r * 0.24, matiere("#cfe6ff", 0.3, lueur=0.5), (-r * 0.35, r * 0.35, 0.02), taille=(1, 1, 0.3))), (0, y, z), (90 - 5, 0, 0))

    groupe(fusee, (-1.42, 0.55, h(-1.42, 0.55) - 0.02), (2, -7, 14), 1.12)

    def terre(d):
        k = noise.noise(d * 1.55 + Vector((4.2, 0.4, 2.2))) + 0.35 * noise.noise(d * 4 + Vector((1, 5, 2)))
        t = doux(0.065, 0.085, k)
        glace = doux(0.86, 0.9, abs(d.z) + 0.1 * k)
        c = melange(melange("#2f8df0", "#1f6fdc", 0.5 + k), melange("#58c56a", "#9bd86a", doux(0.15, 0.5, k)), t)
        return 1 + 0.035 * max(t, glace), melange(c, "#ffffff", glace)

    T = (1.32, 0.95, 3.5)
    tige((1.3, 1.25, h(1.3, 1.25)), (T[0], T[1], T[2] - 0.7), 0.035)
    boule(0.78, terre, peinte(0.3, vernis=0.5), T, (18, 12, 40), fin=7)
    for a, b, t in ((-38, 22, 0.34), (28, -18, 0.3), (12, 48, 0.24), (-10, -40, 0.22)):
        d = Vector((math.sin(math.radians(a)) * math.cos(math.radians(b)), -math.cos(math.radians(a)) * math.cos(math.radians(b)), math.sin(math.radians(b))))
        nuage(Vector(T) + d * 0.84, t, graine=int(a))
    for x, y, z, r, a in ((-0.28, 1.3, 3.55, 0.15, 12), (0.38, 1.4, 2.75, 0.1, -10), (2.2, 0.75, 2.35, 0.12, 14)):
        tige((x * 0.85, y * 0.9, 0.2), (x, y, z - r * 0.8), 0.014)
        forme(etoile(r, 0.52), 0.07, matiere("#ffd45a", 0.3, vernis=0.4), (x, y, z), (90, a, 0), bord=0.03)

    def drapeau():
        tube([(0, 0, -0.1), (0, 0, 1.75)], 0.03, matiere("#f4f2fb", 0.25))
        sphere(0.065, matiere(**OR), (0, 0, 1.78))
        nappe(lambda u, v: (0.03 + 0.86 * u, 0.09 * math.sin(u * 7.0) * u ** 0.5, 1.68 - 0.6 * v - 0.05 * u), 40, 16, matiere("#ff8a2b", 0.5), 0.035)
        forme(etoile(0.17, 0.5), 0.02, matiere("#fff6e8", 0.5), (0.43, -0.035, 1.35), (90, 4, 8), bord=0.008)

    groupe(drapeau, (1.55, -0.45, h(1.55, -0.45)), (0, 5, -10), 1.0)
    lumieres("#cfd2f5", 0.5, "#fff3e2", "#b9c6ff", kc=1.25)


# ================================================================ 2. le far west
def western():
    def h(x, y):
        z = (0.12 * bruit(x, y, 5, 0.8) + 0.018 * math.sin(7 * (y + 0.35 * math.sin(1.6 * x)))) * degager(x, y)
        return z + 0.1 * doux(1.3, 2.4, abs(x)) * doux(-1.8, -0.6, y)

    sol(h, lambda x, y, z: melange("#cf8434", "#f0b45c", doux(-0.1, 0.12, z + 0.06 * bruit(x, y, 2, 2.5))))
    creme, bois, fonce, vert = matiere("#fbe9c4", 0.45), matiere("#9a5a30", 0.5), matiere("#6e3b22", 0.5), matiere("#1f8f8a", 0.4)

    def saloon():
        g = random.Random(3)
        L, H = 3.1, 2.75
        boite((L - 0.06, 1.0, H), matiere("#a8402c", 0.6), (0, 0.55, H / 2), bord=0.03)
        for i in range(15):  # le bardage
            boite((L, 0.09, 0.2), matiere(nuance("#d2553a", g.uniform(0.9, 1.06)), 0.5), (0, 0.03, 0.12 + i * 0.187), (-7, 0, 0), bord=0.025)
        # le fronton
        F = [(-L / 2 - 0.06, 2.7), (L / 2 + 0.06, 2.7), (L / 2 + 0.06, 3.3), (1.12, 3.3)] + [(1.0 * math.cos(a), 3.42 + 0.72 * math.sin(a)) for a in (math.pi * i / 24 for i in range(25))] + [(-1.12, 3.3), (-L / 2 - 0.06, 3.3)]
        forme(F, 0.2, matiere("#d2553a", 0.5), (0, 0.05, 0), bord=0.03)
        tube([(x, -0.06, z) for x, z in F[2:]], 0.075, creme)
        boite((L + 0.34, 0.36, 0.13), creme, (0, -0.02, 2.75), bord=0.045)
        boite((L + 0.2, 0.26, 0.1), creme, (0, 0, 2.63), bord=0.035)
        for i in range(12):
            boite((0.09, 0.2, 0.15), creme, (-1.43 + i * 0.26, -0.05, 2.56), bord=0.025)
        for c in (-1, 1):
            tour_douce([(0.09, 0), (0.1, 0.05), (0.05, 0.1), (0.1, 0.2), (0.07, 0.3), (0, 0.35)], matiere(**OR), ou=(c * 1.45, -0.02, 3.36))
        groupe(lambda: (cylindre(0.46, 0.1, matiere("#7b2c1e", 0.4), bord=0.03), tore(0.46, 0.05, matiere(**OR)), forme(etoile(0.38, 0.45), 0.12, matiere(**OR), (0, 0, 0.06), (0, 0, 0), bord=0.045)), (0, -0.12, 3.5), (90, 0, 0))
        for x in (-1.08, 0, 1.08):  # les fenêtres de l'étage
            boite((0.6, 0.14, 0.78), creme, (x, -0.05, 2.12), bord=0.03)
            boite((0.43, 0.1, 0.61), lumineux("#ffae3b", 0.95), (x, -0.09, 2.12), bord=0.02)
            boite((0.045, 0.06, 0.61), creme, (x, -0.15, 2.12), bord=0.01)
            boite((0.43, 0.06, 0.045), creme, (x, -0.15, 2.17), bord=0.01)
            for c in (-1, 1):
                boite((0.17, 0.07, 0.74), vert, (x + c * 0.385, -0.07, 2.12), bord=0.025)
                for k in range(5):
                    boite((0.11, 0.05, 0.06), matiere("#17706d", 0.45), (x + c * 0.385, -0.105, 1.88 + k * 0.12), (25, 0, 0), bord=0.012)
        # le balcon et la galerie
        for i in range(16):
            boite((0.2, 0.92, 0.09), matiere(nuance("#a9683a", g.uniform(0.86, 1.1)), 0.5), (-1.56 + i * 0.208, -0.42, 1.5), bord=0.02)
            boite((0.2, 1.0, 0.09), matiere(nuance("#b67644", g.uniform(0.86, 1.1)), 0.5), (-1.56 + i * 0.208, -0.45, 0.16), bord=0.02)
        boite((3.36, 0.08, 0.17), creme, (0, -0.88, 1.47), bord=0.03)
        boite((3.36, 0.9, 0.12), fonce, (0, -0.45, 0.06), bord=0.02)
        tube([(-1.6, -0.05, 1.93), (-1.6, -0.82, 1.93), (1.6, -0.82, 1.93), (1.6, -0.05, 1.93)], 0.045, creme)
        for i in range(21):
            tour([(0.028, 0), (0.028, 0.05), (0.048, 0.13), (0.024, 0.24), (0.03, 0.36)], creme, (-1.6 + i * 0.16, -0.82, 1.55), cotes=16)
        for x in (-1.55, -0.55, 0.55, 1.55):
            tour([(0.09, 0), (0.09, 0.14), (0.055, 0.19), (0.065, 0.7), (0.055, 1.05), (0.085, 1.09), (0.085, 1.2)], creme, (x, -0.82, 0.2), cotes=32)
            for c in (-1, 1):
                if abs(x + c * 0.2) < 1.6:
                    gaine([(x + c * 0.05, -0.82, 1.14), (x + c * 0.1, -0.82, 1.27), (x + c * 0.27, -0.82, 1.38)], 0.032, creme, n=6, seg=12)
        # la porte battante, à droite ; une fenêtre à gauche
        boite((0.92, 0.12, 1.2), creme, (1.02, -0.04, 0.8), bord=0.03)
        boite((0.74, 0.1, 1.1), lumineux("#ff9430", 0.8), (1.02, -0.07, 0.76), bord=0.01)
        for c in (-1, 1):
            q = [(0, 0), (0.35, 0), (0.35, 0.5)] + [(0.35 - 0.35 * t, 0.5 + 0.2 * math.sin(t * math.pi / 2)) for t in (0.2, 0.4, 0.6, 0.8, 1)]
            groupe(lambda: (forme([(x * c, y) for x, y in q], 0.07, vert, bord=0.02), [boite((0.24, 0.05, 0.045), matiere("#17706d", 0.45), (c * 0.175, -0.035, 0.12 + k * 0.1), (25, 0, 0), bord=0.01) for k in range(5)]), (1.02 - c * 0.37, -0.15, 0.42), (0, 0, -c * 16))
        boite((0.85, 0.12, 0.85), creme, (-1.03, -0.04, 0.85), bord=0.03)
        boite((0.68, 0.1, 0.68), lumineux("#ffae3b", 0.95), (-1.03, -0.07, 0.85), bord=0.01)
        boite((0.045, 0.06, 0.68), creme, (-1.03, -0.13, 0.85), bord=0.01)
        boite((0.68, 0.06, 0.045), creme, (-1.03, -0.13, 0.9), bord=0.01)

    groupe(saloon, (0.12, 0.72, 0.02), (0, 0, -5), 1.0)

    def cactus(H, bras, r=0.27):
        m = peinte(0.45)
        c = lambda s, a: melange("#1f7f4a", "#6cc65e", abs(math.cos(a * 5)) ** 1.5)
        gaine([(0, 0, -0.1), (0.02, 0, H * 0.5), (0, 0, H)], [r * 0.92, r * 1.05, r * 0.95], m, (10, 0.2), couleur=c, seg=80)
        for cote, z, l, up in bras:
            gaine([(0, 0, z), (cote * l * 0.6, -0.02, z + 0.02), (cote * l, -0.04, z + 0.22), (cote * l, -0.05, z + up)], [r * 0.6, r * 0.66, r * 0.7, r * 0.66], m, (10, 0.2), couleur=c, seg=80)
            fleur((cote * l, -0.05, z + up), 0.7)
        fleur((0, 0, H), 1.0)

    def fleur(ou, t):
        for i in range(6):
            a = i * math.pi / 3
            sphere(0.075 * t, matiere("#ff5f86", 0.4), (ou[0] + math.cos(a) * 0.08 * t, ou[1] + math.sin(a) * 0.08 * t, ou[2] + 0.03 * t), taille=(1, 1, 0.75))
        sphere(0.055 * t, matiere("#ffd23f", 0.4), (ou[0], ou[1], ou[2] + 0.07 * t))

    groupe(lambda: cactus(2.35, [(-1, 0.85, 0.52, 0.85), (1, 1.15, 0.5, 0.65)]), (-1.92, -0.32, 0.1), (0, -3, 12), 1.0)
    groupe(lambda: cactus(0.42, [], 0.24), (2.22, 0.35, 0.1), (0, 8, 0), 1.0)

    def tonneau():
        m = peinte(0.45)
        P = lambda u, v: ((0.36 + 0.11 * math.sin(math.pi * v)) * (1 - 0.05 * abs(math.sin(8 * 2 * math.pi * u)) ** 14))
        nappe(lambda u, v: (P(u, v) * math.cos(2 * math.pi * u), P(u, v) * math.sin(2 * math.pi * u), 0.92 * v), 192, 20, m, couleur=lambda u, v: nuance("#b06a34", 0.86 + 0.24 * ((int(u * 16) * 7) % 5) / 4 - 0.3 * abs(math.sin(8 * 2 * math.pi * u)) ** 14), tour_u=True)
        cylindre(0.35, 0.05, matiere("#8d5228", 0.5), (0, 0, 0.88))
        for z, r in ((0.09, 0.395), (0.27, 0.453), (0.65, 0.462), (0.84, 0.393)):
            tour([(r, z - 0.045), (r + 0.025, z - 0.04), (r + 0.025, z + 0.04), (r, z + 0.045)], matiere("#58566a", 0.3, metal=0.8))

    groupe(tonneau, (1.95, -0.62, h(1.95, -0.62)), (0, 0, 10), 0.98)

    def roue():
        tore(0.56, 0.065, bois)
        tore(0.63, 0.03, matiere("#58566a", 0.3, metal=0.8))
        for i in range(10):
            a = i * math.pi / 5
            groupe(lambda: tour([(0.03, 0.1), (0.045, 0.2), (0.032, 0.35), (0.035, 0.53)], matiere("#c98a4c", 0.5), tourne=(0, 90, 0), cotes=16), tourne=(0, 0, math.degrees(a)))
        cylindre(0.14, 0.2, bois, bord=0.04)
        cylindre(0.07, 0.27, matiere(**OR), bord=0.03)

    groupe(roue, (-1.62, -1.12, 0.64), (76, 0, 24), 0.98)
    for i, (x, y, r) in enumerate(((-2.2, -0.95, 0.17), (1.55, -1.45, 0.12), (2.1, -1.1, 0.11), (-1.1, -1.95, 0.08), (2.3, -0.1, 0.16))):
        rocher(r, matiere("#d4783c", 0.65), (x, y, h(x, y) + r * 0.3), (1.2, 1, 0.75), 20 + i)
    # le soleil, sur sa tige
    S = (1.7, 1.75, 3.62)
    tige((1.8, 1.4, 0), (S[0], S[1], S[2] - 0.5), 0.035)

    def soleil():
        sphere(0.42, matiere("#ffb21f", 0.65, lueur=0.18), taille=(1, 1, 0.55))
        tore(0.42, 0.05, matiere("#ff8a1f", 0.6))
        for i in range(12):
            l, w = (0.3, 0.1) if i % 2 else (0.2, 0.1)
            groupe(lambda: forme([(-w, 0), (w, 0), (0.012, l), (-0.012, l)], 0.12, matiere("#ff8a1f", 0.6), (0, 0.45, 0), (0, 0, 0), bord=0.03), tourne=(0, 0, 30 * i))

    groupe(soleil, S, (84, 0, 10), 1.05)
    lumieres("#ffe6c8", 0.5, "#ffeccc", "#ffd9a8")


# ================================================================ 3. l'abordage
def abordage():
    def h(x, y):
        a = y + 0.28 * math.sin(1.5 * x + 0.6)
        c = abs(math.sin(2.1 * a + 0.4))
        ponton = doux(1.0, 1.35, abs(x)) if y > -2.45 else 1.0
        ponton = max(ponton, doux(0.0, 0.35, y + 0.0), doux(-2.2, -2.4, y))
        return -0.05 + (0.32 * (1 - c) ** 1.3 * (0.8 + 0.5 * bruit(x, y, 4, 0.9)) + 0.05 * bruit(x, y, 1, 2.2)) * (0.12 + 0.88 * ponton)

    sol(h, lambda x, y, z: melange(melange("#0f4fa6", "#2f8fe0", doux(-0.06, 0.16, z)), "#eefaff", doux(0.17, 0.22, z)), peinte(0.16, vernis=0.6), nr=150, na=420)
    dore, noir = matiere(**OR), matiere("#33344a", 0.3, metal=0.55)

    # le ponton, où l'on pose le pied
    g = random.Random(5)

    def ponton():
        for i in range(9):
            l = 2.05 + g.uniform(-0.1, 0.12)
            c = nuance("#c98a4e", g.uniform(0.85, 1.12))
            boite((l, 0.225, 0.11), matiere(c, 0.55), (g.uniform(-0.04, 0.04), -0.98 + i * 0.24, 0.12), (0, 0, g.uniform(-0.7, 0.7)), bord=0.035)
            for s in (-1, 1):
                sphere(0.03, noir, (s * (0.9), -0.98 + i * 0.24, 0.175), taille=(1, 1, 0.5))
        for x, y in ((-1.1, -0.95), (1.1, -0.95), (-1.1, 0.92), (1.1, 0.92)):
            cylindre(0.12, 0.62, matiere("#8a5730", 0.55), (x, y, 0.12), bord=0.045)
            cylindre(0.127, 0.09, matiere("#f3e3c4", 0.6), (x, y, 0.33), bord=0.02)

    groupe(ponton, (0, -1.18, 0), (0, 0, 0))

    def bateau():
        # la coque : s de la poupe (0) à la proue (1), t d'un bord à l'autre par la quille
        L = 3.7

        def bord_haut(s):
            return 1.02 + 0.55 * max(0, s - 0.55) ** 1.5 * 2.2 + 0.5 * doux(0.34, 0.26, s)

        def large(s):
            return 0.72 * (1 - max(0, (s - 0.45) / 0.55) ** 2.4) * (0.86 + 0.14 * doux(0, 0.3, s)) + 0.015

        def coque(s, t):
            a = (t - 0.5) * 2
            b = large(s)
            z0 = -0.35 + 0.5 * max(0, s - 0.6) ** 1.2
            y = b * math.copysign(abs(a) ** 0.55, a)
            z = z0 + (bord_haut(s) - z0) * abs(a) ** 1.7
            y *= 1 - 0.1 * doux(0.75, 1, abs(a))
            return (-L / 2 + L * s + 0.32 * doux(0.7, 1, s) * abs(a) ** 2, y, z)

        def peinture(s, t):
            a = abs(t - 0.5) * 2
            z = coque(s, t)[2]
            k = (z * 7.5) % 1
            c = nuance("#a65f31", 0.9 + 0.16 * ((int(z * 7.5) * 3) % 4) / 3)
            if bord_haut(s) - 0.36 < z < bord_haut(s) - 0.2:
                c = "#d8392f"
            return melange(c, "#5b2f1a", 0.75 * doux(0.13, 0.02, min(k, 1 - k)))

        nappe(coque, 200, 420, peinte(0.42, vernis=0.15), 0.07, couleur=peinture)
        nappe(lambda s, t: (-L / 2 + 0.04 + (L * 0.93) * s, (t - 0.5) * 2 * large(s * 0.93) * 0.88, 0.84 + 0.5 * doux(0.34, 0.26, s) + 0.3 * max(0, s - 0.6)), 60, 10, matiere("#c98a4e", 0.55), 0.06)
        for c in (-1, 1):
            tube([coque(s / 40, 0.5 + 0.5 * c) for s in range(41)], 0.055, dore)
        groupe(lambda: nappe(lambda u, v: (0, (u - 0.5) * 1.22 * (0.62 + 0.38 * v ** 0.5), 1.62 * v), 20, 20, matiere("#8d4d27", 0.5), 0.08), (-L / 2 + 0.03, 0, -0.1))
        for y in (-0.33, 0, 0.33):
            boite((0.07, 0.22, 0.27), dore, (-L / 2 - 0.02, y, 1.1), bord=0.03)
            boite((0.08, 0.14, 0.19), matiere("#ffd060", 0.3, lueur=1.5), (-L / 2 - 0.035, y, 1.1), bord=0.02)
        for c in (-1, 1):  # les sabords
            for s in (0.42, 0.55, 0.68):
                x, y, z = coque(s, 0.5 + 0.5 * c * 0.72)
                groupe(lambda: (boite((0.3, 0.07, 0.27), dore, bord=0.03), boite((0.21, 0.09, 0.18), matiere("#2a1a18", 0.6), bord=0.02), cylindre(0.065, 0.26, noir, (0, c * 0.1, 0), (90, 0, 0), bord=0.02)), (x, y, z + 0.02), (0, 0, 0 if s < 0.6 else -c * 12))
        gaine([(L / 2 + 0.1, 0, 1.2), (L / 2 + 0.55, 0, 1.45), (L / 2 + 0.95, 0, 1.72)], [0.09, 0.07, 0.045], matiere("#8a5730", 0.5))
        sphere(0.12, dore, (L / 2 + 0.33, 0, 1.08), taille=(1.2, 1, 1.2))
        # le mât, sa vergue, la grande voile rayée
        gaine([(0.05, 0, 0.6), (0.05, 0, 4.0)], [0.1, 0.06], matiere("#8a5730", 0.5))
        tour([(0.05, 0), (0.17, 0.02), (0.24, 0.2), (0.25, 0.25), (0.2, 0.25), (0.16, 0.08), (0.05, 0.08)], matiere("#a65f31", 0.5), (0.05, 0, 3.52), cotes=40)

        def voile(l, h, z, creux, x0):
            def f(u, v):
                a = (u - 0.5) * 2
                ll = l * (0.84 + 0.16 * v)
                ventre = creux * (1 - a * a) ** 0.7 * math.sin(math.pi * (0.12 + 0.8 * v)) + 0.05
                return (x0 + ventre, a * ll / 2, z - h * v + 0.13 * h * v * (1 - a * a) * 1.0)
            nappe(f, 80, 40, peinte(0.6), 0.035, couleur=lambda u, v: "#e2392f" if int(u * 7) % 2 else "#fff6e6")
            gaine([(x0, -l * 0.47, z + 0.03), (x0, l * 0.47, z + 0.03)], [0.045, 0.06, 0.045], matiere("#8a5730", 0.5))
            for y in (-0.44, 0.44):
                sphere(0.055, dore, (x0, y * l * 1.08, z + 0.03))

        groupe(lambda: voile(2.35, 1.72, 3.38, 0.6, 0.12), (0.05, 0, 0), (0, 0, 44))
        for c in (-1, 1):
            tube([(0.05, 0, 3.5), (-0.95, c * 0.6, 1.5)], 0.012, matiere("#e9d3a4", 0.7))
        tube([(0.05, 0, 3.75), (L / 2 + 0.85, 0, 1.68)], 0.014, matiere("#e9d3a4", 0.7))
        def pavillon():
            nappe(lambda u, v: (-0.72 * u, 0.06 * math.sin(6.5 * u + 0.5), 0.46 * (0.5 - v) - 0.05 * u), 36, 14, matiere("#23233a", 0.55), 0.035)
            os_ = matiere("#fffaf0", 0.5)
            def crane():
                for c in (-1, 1):
                    sphere(0.115, os_, (0, c * 0.03, 0.035), taille=(1.05, 0.35, 0.95))
                    boite((0.12, 0.06, 0.09), os_, (0, c * 0.025, -0.075), bord=0.025)
                    for q in (-1, 1):
                        sphere(0.03, "#23233a", (q * 0.045, c * 0.068, 0.03), taille=(1, 0.4, 1.25))
                        gaine([(-0.17 * q, c * 0.022, -0.16), (0, c * 0.03, -0.09), (0.17 * q, c * 0.022, 0.0)], 0.02, os_, n=4, seg=12)
            groupe(crane, (-0.37, 0.06 * math.sin(6.5 * 0.51 + 0.5), 0.0), (0, 0, 24))
        groupe(pavillon, (0.05, 0, 4.12), (0, 0, 150), 1.15)
        sphere(0.07, dore, (0.05, 0, 4.4))
        tube([(0.05, 0, 3.9), (0.05, 0, 4.38)], 0.03, matiere("#8a5730", 0.5))

    groupe(bateau, (-0.05, 0.95, -0.02), (-4, -3, -148), 1.0)

    def coffre():
        bois, fer = matiere("#a8592b", 0.45), matiere(**OR)
        boite((0.86, 0.56, 0.42), bois, (0, 0, 0.21), bord=0.04)
        for x in (-0.36, 0, 0.36):
            boite((0.1, 0.6, 0.45), fer, (x, 0, 0.215), bord=0.025)
        boite((0.9, 0.6, 0.07), fer, (0, 0, 0.4), bord=0.025)
        # le couvercle ouvert, bombé
        def couvercle():
            nappe(lambda u, v: ((v - 0.5) * 0.86, -0.28 + 0.28 * math.cos(math.pi * u), 0.24 * math.sin(math.pi * u)), 24, 4, bois, 0.06)
            for x in (-0.36, 0, 0.36):
                nappe(lambda u, v: (x + (v - 0.5) * 0.1, -0.28 + 0.3 * math.cos(math.pi * u), 0.265 * math.sin(math.pi * u)), 24, 2, fer, 0.05)
        groupe(couvercle, (0, 0.3, 0.45), (-68, 0, 0))
        boite((0.15, 0.06, 0.17), fer, (0, -0.31, 0.36), bord=0.025)
        k = random.Random(2)
        piece = cylindre(0.075, 0.025, matiere("#ffc83d", 0.2, metal=0.9), (0, 0, 0.45), bord=0.008, cotes=28)
        for i in range(75):
            x, y = k.uniform(-0.36, 0.36), k.uniform(-0.2, 0.2)
            copie(piece, (x, y, 0.43 + 0.17 * (1 - (x / 0.42) ** 2) * (1 - (y / 0.3) ** 2) + k.uniform(-0.02, 0.02)), (k.uniform(-40, 40), k.uniform(-40, 40), 0))
        for x, y, c in ((-0.17, -0.12, "#e9354f"), (0.16, -0.08, "#2fb7a8"), (0.02, 0.06, "#7a4be0")):
            boule(0.085, lambda d: (1, None), matiere(c, 0.1, vernis=1.0), (x, y, 0.63), (20, 30, 0), fin=1).data.shade_flat()

    groupe(coffre, (1.78, -0.92, 0.2), (0, 0, -24), 1.05)
    cylindre(0.5, 0.36, matiere("#8a5730", 0.55), (1.8, -0.92, 0.02), bord=0.05)

    def canon():
        tour([(0, -0.5), (0.05, -0.56), (0.1, -0.53), (0.11, -0.47), (0.17, -0.45), (0.21, -0.4), (0.22, -0.25), (0.195, 0.0), (0.18, 0.3), (0.165, 0.5), (0.21, 0.54), (0.21, 0.62), (0.15, 0.64), (0.115, 0.62), (0.115, 0.3), (0, 0.3)], noir, (0, -0.05, 0.42), (82, 0, 0))
        for y, r in ((0.2, 0.225), (-0.2, 0.2)):
            groupe(lambda: tour([(r - 0.03, -0.035), (r, -0.035), (r, 0.035), (r - 0.03, 0.035)], dore, bord=0.01), (0, y, 0.42 - y * 0.12), (82, 0, 0))
        for c in (-1, 1):
            forme([(-0.42, 0), (0.45, 0), (0.45, 0.16), (0.2, 0.2), (0.1, 0.36), (-0.12, 0.36), (-0.42, 0.22)], 0.1, matiere("#b3432e", 0.45), (c * 0.24, 0, 0.1), (90, 0, 90), bord=0.03)
            for y in (-0.28, 0.32):
                cylindre(0.13, 0.09, matiere("#8a5730", 0.5), (c * 0.34, y, 0.13), (0, 90, 0), bord=0.03)
                cylindre(0.05, 0.12, dore, (c * 0.35, y, 0.13), (0, 90, 0), bord=0.02)
        boite((0.44, 0.7, 0.07), matiere("#93351f", 0.45), (0, 0, 0.17), bord=0.02)

    cylindre(0.62, 0.36, matiere("#8a5730", 0.55), (-1.75, -0.95, 0.02), bord=0.05)
    groupe(canon, (-1.75, -0.92, 0.19), (0, 0, -32), 1.05)
    def vague(sens, teinte="#2b86dd", H=1.0):
        """Une vague de petit théâtre : sa silhouette enroulée face à nous, un ourlet d'écume, une veine claire. `sens` : 1 vers la droite."""
        dos = [(-0.78, -0.12), (-0.62, 0.0), (-0.42, 0.18), (-0.24, 0.42), (-0.02, 0.62), (0.24, 0.66), (0.43, 0.52), (0.46, 0.34)]
        creux = [(0.38, 0.25), (0.33, 0.36), (0.22, 0.42), (0.09, 0.36), (0.04, 0.22), (0.12, 0.08), (0.32, 0.0), (0.62, -0.03), (0.62, -0.14)]
        forme(lisse([(sens * x, z * H) for x, z in dos + creux], 8), 0.3, matiere(teinte, 0.2, vernis=0.6), bord=0.09)
        blanc = matiere("#ffffff", 0.5)
        gaine([(sens * x, -0.03, z * H + 0.01) for x, z in dos[2:]] + [(sens * 0.4, -0.04, 0.25 * H)], [0.03, 0.07, 0.1, 0.12, 0.12, 0.1, 0.07], blanc, n=14, seg=24)
        for x, z, q in ((0.44, 0.44, 0.1), (0.36, 0.58, 0.11), (0.2, 0.66, 0.1), (0.42, 0.29, 0.075), (0.03, 0.62, 0.085)):
            sphere(q, blanc, (sens * x, -0.09, z * H))
        gaine([(sens * x, -0.15, z * H) for x, z in ((-0.44, 0.02), (-0.22, 0.2), (-0.09, 0.4), (0.06, 0.5))], [0.012, 0.028, 0.028, 0.012], matiere("#8fd4ff", 0.3), n=10, seg=14)

    groupe(lambda: vague(1, H=1.55), (-1.66, 0.42, 0.02), (0, 0, -16), 1.08)
    groupe(lambda: vague(-1, H=1.6), (1.66, 0.36, 0.02), (0, 0, 18), 1.1)
    groupe(lambda: vague(1, "#3f9cec"), (-1.62, -1.62, 0.0), (0, 0, -30), 0.72)
    groupe(lambda: vague(-1, "#3f9cec"), (1.62, -1.62, 0.0), (0, 0, 30), 0.72)
    tige((1.9, 1.35, 0), (1.75, 1.5, 3.3), 0.03)
    nuage((1.75, 1.5, 3.5), 0.85, graine=3)
    tige((-1.95, 1.2, 0), (-2.0, 1.3, 2.75), 0.026)
    nuage((-2.0, 1.3, 2.9), 0.6, graine=5)
    lumieres("#d9ecff", 0.55, "#fff2dc", "#cfe6ff")


# ================================================================ 4. le lagon
def lagon():
    def fond(x, y):  # le sable : un îlot devant, le lagon autour
        d = math.hypot(x * 0.8, (y + 1.55) * 1.0)
        ile = doux(1.45, 0.85, d + 0.12 * bruit(x, y, 2, 1.3))
        return -0.32 + 0.38 * ile + 0.03 * bruit(x, y, 7, 2.5) * (1 - ile)

    # une cuvette : le sable descend, l'eau la remplit
    P = lambda u, v: (R * v * math.cos(2 * math.pi * u), R * v * math.sin(2 * math.pi * u))
    nappe(lambda u, v: (*P(u, v), fond(*P(u, v))), 220, 80, peinte(0.8, grain=0.15), couleur=lambda u, v: melange("#1b9fb4", "#ffe6bd", doux(-0.3, -0.02, fond(*P(u, v)))), tour_u=True)

    def ondes(x, y):
        return 0.012 * math.sin(6 * x + 3 * math.sin(2 * y)) + 0.012 * math.sin(7 * y + 2 * math.sin(3 * x))

    eau = matiere("#22d0d6", 0.06, vernis=0.8, alpha=0.6)
    o = nappe(lambda u, v: (*P(u, v), (0.01 + ondes(*P(u, v))) * (1 if v < 0.99 else 0)), 220, 80, eau, tour_u=True)
    o.visible_shadow = False
    # l'écume, en rubans le long du sable
    for niveau, r, k in ((1.17, 0.032, 1.0), (1.36, 0.02, 0.9)):
        pts = []
        for i in range(120):
            a = 2 * math.pi * i / 120
            d = niveau + 0.05 * math.sin(5 * a) + 0.03 * math.sin(9 * a + 1)
            pts.append((d * math.cos(a) / 0.8, -1.55 + d * math.sin(a), 0.025))
        suite = []
        for p in pts + [None]:
            if p and math.hypot(p[0], p[1]) < R - 0.03:
                suite.append(p)
            elif len(suite) > 3:
                tube(suite, r, matiere("#ffffff", 0.5))
                suite = []

    # le grand coquillage, trône et auréole de la Sirène
    def valve(n=11):
        def f(u, v):
            a = (u - 0.5) * math.radians(172)
            c = abs(math.cos(n * math.pi * (u - 0.5)))
            r = 0.1 + v * (1.62 + 0.1 * c) * (1 - 0.13 * abs(2 * u - 1) ** 3)
            return (r * math.sin(a), 0.5 * v * v - 0.62 * math.sin(math.pi * v * 0.62) - 0.1 * c * v ** 0.7, r * math.cos(a))
        def coul(u, v):
            c = abs(math.cos(n * math.pi * (u - 0.5)))
            return melange(melange("#fff1e6", "#ff9fb6", doux(0.15, 0.95, v)), "#e8668f", 0.65 * (1 - c) ** 1.3 * doux(0.05, 0.3, v) + 0.25 * doux(0.93, 1, v))
        nappe(f, 220, 40, peinte(0.25, vernis=0.5), 0.07, couleur=coul)

    groupe(valve, (0.12, 0.62, 0.42), (-14, 0, 0), 1.47)
    groupe(valve, (0.05, 0.6, 0.38), (78, 0, 0), 1.0)
    sphere(0.24, matiere("#ffd2cc", 0.25, vernis=0.5), (0.09, 0.6, 0.4), taille=(1.5, 0.8, 0.8))
    for x in (-0.36, 0.42):
        gaine([(x - 0.3, 0.72, 0.35), (x, 0.66, 0.4), (x + 0.3, 0.72, 0.35)], [0.1, 0.17, 0.1], matiere("#ffd9d0", 0.25, vernis=0.5))

    sphere(0.3, matiere("#fff6f2", 0.12, vernis=1.0), (-0.78, 0.0, 0.4))  # la perle

    def corail(c, graine, h=1.2, br=5, r=0.1):
        g = random.Random(graine)
        m, bout = matiere(c, 0.4), matiere(melange(c, "#ffffff", 0.45), 0.4)

        def branche(p, d, l, r, n):
            q = p + d * l
            m2 = p + d * l * 0.5 + Vector((g.uniform(-0.05, 0.05), g.uniform(-0.05, 0.05), 0.02))
            gaine([p, m2, q], [r, r * 0.86, r * 0.8], m, n=8, seg=20)
            if n == 0:
                sphere(r * 1.05, bout, q)
                return
            for s in (-1, 1):
                dd = (d + Vector((s * g.uniform(0.45, 0.75), g.uniform(-0.35, 0.35), g.uniform(0.0, 0.25)))).normalized()
                branche(q, dd, l * g.uniform(0.62, 0.8), r * 0.8, n - 1)

        for i in range(br):
            a = 2 * math.pi * i / br + 0.4
            branche(Vector((0.08 * math.cos(a), 0.08 * math.sin(a), -0.1)), Vector((0.45 * math.cos(a), 0.4 * math.sin(a), 1)).normalized(), h * 0.42, r, 2)

    groupe(lambda: corail("#ff6a3d", 4, 1.35, 4, 0.1), (1.85, -0.35, -0.1), (0, 0, 10), 1.0)
    groupe(lambda: corail("#a45be0", 9, 1.0, 4, 0.085), (-1.95, -0.62, -0.12), (0, 0, 60), 0.95)
    groupe(lambda: corail("#ff4f86", 7, 0.7, 3, 0.07), (1.62, -1.25, -0.1), (0, 0, 30), 0.8)

    def eventail(c):
        nappe(lambda u, v: ((u - 0.5) * 2 * 0.55 * math.sin(math.pi * (0.12 + 0.62 * v)) , 0.05 * math.sin(9 * u), 1.05 * v * (1 - 0.35 * (2 * u - 1) ** 2)), 40, 20, matiere(c, 0.45), 0.06)

    for i, (x, y, r, t) in enumerate(((-1.55, 0.55, 0.62, (1.1, 1, 1.1)), (-2.05, 0.15, 0.36, (1.1, 1, 0.9)), (1.78, 0.75, 0.55, (1, 1, 1.35)), (2.18, 0.2, 0.3, (1, 1, 0.9)), (-1.05, 1.35, 0.5, (1, 1, 1)))):
        rocher(r, matiere("#8f8fb8", 0.6), (x, y, r * 0.35 - 0.12), t, 40 + i)
        for k in range(5):  # la mousse qui coule du haut
            a = k * 1.3 + i
            sphere(r * 0.36, matiere("#6fc27a", 0.7), (x + r * 0.38 * math.cos(a), y + r * 0.38 * math.sin(a), r * (0.35 + 0.78 * t[2]) - 0.14), taille=(1.2, 1.2, 0.5))

    def palmier():
        T = [(0, 0, 0), (-0.12, 0, 0.9), (-0.08, 0, 1.9), (0.22, 0, 2.85)]
        gaine(T, [0.21, 0.155, 0.13, 0.13], peinte(0.55), ondes=(13, 0.26), couleur=lambda s, a: melange("#8a5a34", "#cf9a5e", (s * 13) % 1), n=40, bouts=(False, True))
        X = Vector(T[-1])
        for i in range(9):
            a = 2 * math.pi * i / 9 + 0.25
            tombe = 0.75 + 0.3 * (i % 2)
            c1, c2 = ("#2f9e4f", "#7fd35c") if i % 2 else ("#37ad5a", "#9be06a")

            def feuille(u, v):
                s = (u - 0.5) * 2
                L = 1.32
                w = 0.27 * math.sin(math.pi * (0.1 + v * 0.83)) ** 0.7 * (1 - 0.42 * ((v * 8) % 1) * abs(s))
                r = L * math.sin(v * 1.35) / 1.0 * 0.98
                z = 0.38 * math.sin(v * 2.3) - tombe * v ** 2.2 - 0.32 * abs(s) * w * 2.0
                p, q = r, s * w
                return (p * math.cos(a) - q * math.sin(a), p * math.sin(a) + q * math.cos(a), z)

            nappe(feuille, 16, 64, peinte(0.45), 0.04, couleur=lambda u, v: melange(c1, c2, 0.25 + 0.75 * abs(2 * u - 1)) if abs(u - 0.5) > 0.04 else "#d9f08a", ou=X)
        for a in (-70, -140, 0):
            sphere(0.15, matiere("#7a4626", 0.45), X + Vector((0.17 * math.cos(math.radians(a)), 0.17 * math.sin(math.radians(a)), -0.12)))

    groupe(palmier, (-1.6, 0.85, 0.45), (0, -3, 0), 1.16)

    def etoile_mer(c, ou, t, a):
        groupe(lambda: ([gaine([(0, 0, 0.05), (0.13 * math.cos(b), 0.13 * math.sin(b), 0.05), (0.27 * math.cos(b), 0.27 * math.sin(b), 0.02)], [0.09, 0.075, 0.035], matiere(c, 0.5), n=6, seg=16) for b in (2 * math.pi * i / 5 for i in range(5))], [sphere(0.016, matiere("#fff0d0", 0.5), (0.05 * k * math.cos(b), 0.05 * k * math.sin(b), 0.135 - 0.012 * k)) for b in (2 * math.pi * i / 5 for i in range(5)) for k in range(4)]), ou, (6, 0, a), t)

    etoile_mer("#ff8a2b", (1.18, -1.98, 0.06), 0.8, 20)
    etoile_mer("#ff5f86", (-1.32, -1.62, 0.05), 0.65, 50)
    for x, y, r in ((-0.98, -2.05, 0.06), (0.72, -2.22, 0.045), (-1.12, -1.92, 0.04)):
        sphere(r, matiere("#fffaf2", 0.15, vernis=0.8), (x, y, 0.09))
    tige((1.6, 1.25, 0), (1.5, 1.35, 3.6), 0.03)
    nuage((1.5, 1.35, 3.78), 0.8, "#fff4f4", 4)
    lumieres("#dff6ff", 0.6, "#fff2dc", "#ffe0ea")


# ================================================================ 5. le manoir
def manoir():
    def h(x, y):
        return (0.16 * bruit(x, y, 6, 0.9) + 0.3 * doux(-0.2, 1.4, y) * doux(2.6, 1.6, math.hypot(x, y))) * degager(x, y)

    def teinte(x, y, z):
        c = melange("#3f5a4c", "#6f9a5e", doux(-0.08, 0.3, z + 0.08 * bruit(x, y, 2, 3)))
        # l'allée claire, qui mène à la porte
        a = abs(x - 0.12 * math.sin(1.6 * y + 0.4)) + 0.06 * bruit(x, y, 9, 2.0)
        l = 0.98 - 0.42 * doux(-1.0, 0.2, y)
        d, q = noise.voronoi(Vector((x * 2.6, y * 2.6, 0.5)))
        pave = melange("#a28bc6", "#c9b9e2", (math.sin(q[0].x * 37 + q[0].y * 17) + 1) / 2)
        return melange(c, melange("#6a5590", pave, doux(0.05, 0.15, d[1] - d[0])), doux(l + 0.05, l - 0.03, a))

    sol(h, teinte, peinte(0.85, grain=0.3), nr=190, na=560)
    violet, creme, feu = "#6b4a9e", matiere("#e9dcc4", 0.5), lumineux("#ffb52a", 1.35)
    toit, fonce = matiere("#3b2c66", 0.45), matiere("#33264f", 0.5)
    g = random.Random(8)

    def fenetre(x, z, l=0.4, H=0.62, y=0.0):
        rond = [(-l / 2, 0), (l / 2, 0), (l / 2, H - l / 2)] + [(l / 2 * math.cos(a), H - l / 2 + l / 2 * math.sin(a)) for a in (math.pi * i / 12 for i in range(1, 12))] + [(-l / 2, H - l / 2)]
        gros = [(px * 1.36, (py - H / 2) * 1.22 + H / 2) for px, py in rond]
        forme(gros, 0.13, creme, (x, y - 0.03, z), bord=0.03)
        forme(rond, 0.1, feu, (x, y - 0.07, z), bord=0.01)
        boite((0.035, 0.05, H), fonce, (x, y - 0.13, z + H / 2), bord=0.01)
        boite((l, 0.05, 0.035), fonce, (x, y - 0.13, z + H * 0.48), bord=0.01)
        boite((l * 1.6, 0.2, 0.08), creme, (x, y - 0.07, z - 0.07), bord=0.025)

    def murs(l, p, H, z0, coul):
        boite((l - 0.05, p - 0.05, H), matiere(nuance(coul, 0.7), 0.6), (0, p / 2, z0 + H / 2), bord=0.02)
        n = int(H / 0.17)
        for i in range(n):
            boite((l, p, H / n + 0.02), matiere(nuance(coul, g.uniform(0.92, 1.12)), 0.55), (0, p / 2, z0 + (i + 0.5) * H / n), (-2.5, 0, 0), bord=0.03)
        for c in (-1, 1):
            boite((0.13, 0.13, H), creme, (c * l / 2, 0.02, z0 + H / 2), bord=0.03)

    def comble(l, p, z, H, sorciere=0.0):
        """Un toit pointu à quatre pans, creusé, tout en écailles."""
        def f(u, v):
            a = 2 * math.pi * u
            q = 1 / max(abs(math.cos(a)), abs(math.sin(a)))
            r = (1 - v) ** 1.35 * 0.97 + 0.03
            k = 1 + 0.045 * (1 - (v * 9) % 1)
            return (math.cos(a) * q * r * k * l / 2 + sorciere * v ** 3, p / 2 + math.sin(a) * q * r * k * p / 2, z + H * v)
        nappe(f, 192, 216, peinte(0.45, vernis=0.15), couleur=lambda u, v: melange("#3d2f78", "#7458c4", ((v * 9) % 1) ** 0.8), tour_u=True)
        boite((l * 1.02, p * 1.02, 0.1), creme, (0, p / 2, z - 0.02), bord=0.04)
        tour([(0.05, 0), (0.05, 0.1), (0.09, 0.16), (0.03, 0.24), (0.02, 0.42), (0, 0.44)], matiere(**OR), (sorciere, p / 2, z + H - 0.05), cotes=24)

    def maison():
        murs(2.05, 1.1, 1.95, 0, "#7b5bb0")
        fenetre(-0.68, 0.85), fenetre(0.68, 0.85)
        boite((2.3, 1.3, 0.12), creme, (0, 0.55, 1.95), bord=0.045)
        groupe(lambda: comble(2.55, 1.5, 0, 1.15), (0, -0.2, 2.02))
        # la porte, en haut de deux marches
        boite((0.62, 0.12, 0.95), creme, (0, -0.03, 0.5), bord=0.04)
        boite((0.45, 0.1, 0.8), matiere("#3a7a5e", 0.45), (0, -0.08, 0.45), bord=0.03)
        sphere(0.035, matiere(**OR), (0.15, -0.15, 0.45))
        for i in range(2):
            boite((1.0 - 0.15 * i, 0.5 - 0.2 * i, 0.12), matiere("#a89ab8", 0.6), (0, -0.25 + 0.1 * i, 0.05 + 0.11 * i), bord=0.03)
        # la tour, à droite, qui monte bien plus haut
        def tourelle():
            murs(1.02, 0.95, 3.05, 0, "#8a68c4")
            fenetre(0, 2.2, 0.44, 0.66), fenetre(0, 0.9, 0.34, 0.55)
            comble(1.45, 1.35, 3.05, 1.35, 0.2)
        groupe(tourelle, (0.98, -0.22, 0))
        # la lucarne et la cheminée
        groupe(lambda: (boite((0.52, 0.6, 0.55), matiere("#7b5bb0", 0.55), (0, 0.3, 0.27), bord=0.02), fenetre(0, 0.08, 0.26, 0.4), forme([(-0.4, 0.5), (0.4, 0.5), (0, 0.98)], 0.75, toit, (0, 0.28, 0), bord=0.04)), (-0.42, -0.08, 2.05))
        boite((0.26, 0.26, 0.95), matiere("#a4506a", 0.6), (-0.85, 0.7, 2.75), bord=0.03)
        boite((0.36, 0.36, 0.1), creme, (-0.85, 0.7, 3.24), bord=0.03)

    deformer(groupe(maison, (0.24, 0.62, 0.12), (0, 0, -6), 0.91), lambda x, y, z: (x + 0.1 * z + 0.13 * math.sin(1.5 * z), y, z + 0.05 * x * (z > 0.3)))

    def arbre():
        m = matiere("#4b3350", 0.6)
        def b(p, r, **k):
            gaine(p, r, m, (7, 0.14), n=12, seg=42, **k)
        b([(0.05, 0, -0.1), (-0.1, 0, 0.5), (0.12, 0, 1.1), (-0.08, 0, 1.75), (0.1, 0, 2.3)], [0.3, 0.2, 0.17, 0.14, 0.1])
        for q, r in (([(0.1, 0, 2.2), (0.3, 0, 2.6), (0.15, 0, 2.95), (0.42, 0, 3.2), (0.62, 0, 3.1)], [0.1, 0.08, 0.06, 0.04, 0.025]),
                     ([(0.02, 0, 2.05), (-0.3, 0, 2.4), (-0.25, 0, 2.85), (-0.55, 0, 3.1), (-0.72, 0, 2.95)], [0.1, 0.08, 0.055, 0.04, 0.025]),
                     ([(0.05, 0, 1.2), (-0.35, -0.05, 1.45), (-0.62, -0.05, 1.4), (-0.78, -0.05, 1.7)], [0.1, 0.07, 0.05, 0.025]),
                     ([(-0.02, 0, 1.6), (0.35, -0.05, 1.8), (0.55, -0.05, 2.1), (0.78, -0.05, 2.05)], [0.1, 0.065, 0.045, 0.025]),
                     ([(-0.27, 0, 2.6), (-0.5, 0, 2.6), (-0.62, 0, 2.45)], [0.05, 0.035, 0.02]),
                     ([(0.2, 0, 2.75), (-0.05, 0, 3.1), (0.02, 0, 3.4)], [0.05, 0.04, 0.02])):
            b(q, r)
        for a in (200, 260, 320, 30, 100):
            c, s = math.cos(math.radians(a)), math.sin(math.radians(a))
            b([(0, 0, 0.2), (0.28 * c, 0.28 * s, 0.05), (0.55 * c, 0.55 * s, -0.06)], [0.14, 0.09, 0.03])
        sphere(0.085, matiere("#241729", 0.7), (0.0, -0.17, 1.0), taille=(0.9, 0.5, 1.4))

    groupe(arbre, (-1.85, 0.12, 0.05), (0, 4, 10), 1.05)

    def citrouille(visage=True):
        c = lambda u, v: melange("#d9580f", "#ff9a2e", abs(math.cos(math.pi * u * 11)) ** 0.8)
        def f(u, v):
            a, b = 2 * math.pi * u, math.pi * (v - 0.5)
            k = 0.86 + 0.16 * abs(math.cos(math.pi * u * 11)) ** 0.6
            r = 0.5 * math.cos(b) ** 0.75 * k
            return (r * math.cos(a), r * math.sin(a), 0.36 + 0.36 * math.sin(b) * (0.85 + 0.15 * k) - 0.09 * math.exp(-((r / 0.13) ** 2)) * math.copysign(1, b))
        nappe(f, 220, 40, peinte(0.35, vernis=0.4), couleur=c, tour_u=True)
        gaine([(0, 0, 0.6), (0.02, 0, 0.78), (0.12, -0.02, 0.92)], [0.085, 0.06, 0.055], matiere("#5c8a45", 0.55), (6, 0.2), n=8, seg=36)
        if visage:
            for p, x, z in (([(-0.1, -0.06), (0.1, -0.06), (0, 0.11)], -0.17, 0.46), ([(-0.1, -0.06), (0.1, -0.06), (0, 0.11)], 0.17, 0.46), ([(-0.26, 0.06), (-0.13, 0.0), (-0.09, 0.05), (-0.03, 0.05), (0, -0.01), (0.05, 0.0), (0.09, 0.05), (0.14, 0.01), (0.26, 0.06), (0.17, -0.1), (0.07, -0.14), (0.02, -0.09), (-0.05, -0.14), (-0.17, -0.1)], 0, 0.27)):
                p = [(a * 0.92, b * 0.92 + 0.02) for a, b in p]
                forme([(a * 1.16, (b - 0.0) * 1.2) for a, b in p], 0.14, matiere("#8f3208", 0.6), (x, -0.4 if z > 0.4 else -0.415, z), (90 - (8 if z > 0.4 else -8), 0, x * 90), bord=0.02)
                forme(p, 0.16, feu, (x, -0.42 if z > 0.4 else -0.43, z), (90 - (8 if z > 0.4 else -8), 0, x * 90), bord=0.005)

    groupe(citrouille, (1.78, -0.92, h(1.78, -0.92)), (0, 0, -16), 1.08)
    groupe(lambda: citrouille(False), (2.2, -0.35, h(2.2, -0.35)), (0, -6, 40), 0.68)
    groupe(citrouille, (-1.62, -1.2, h(-1.62, -1.2)), (0, 0, 20), 0.78)
    ampoule((1.7, -1.75, 0.35), 9, "#ff9a3a", 0.2)

    def tombe(t, a, ou, croix=False):
        p = [(-0.24, 0), (0.24, 0), (0.24, 0.4)] + [(0.24 * math.cos(b), 0.4 + 0.24 * math.sin(b)) for b in (math.pi * i / 14 for i in range(1, 14))] + [(-0.24, 0.4)]
        groupe(lambda: (forme(p, 0.17, matiere("#a9a3c0", 0.6), bord=0.05), boite((0.62, 0.32, 0.12), matiere("#8d87a8", 0.6), (0, 0, 0.03), bord=0.04), boite((0.24, 0.05, 0.05), matiere("#7a7496", 0.6), (0, -0.085, 0.42), bord=0.015), boite((0.05, 0.05, 0.26), matiere("#7a7496", 0.6), (0, -0.085, 0.37), bord=0.015)), ou, (0, a, 8), t)

    tombe(1.0, -8, (-1.2, -0.42, h(-1.2, -0.42)))
    tombe(0.8, 9, (-2.22, -0.55, h(-2.22, -0.55)))
    # la grille
    fer = matiere("#2c2440", 0.35, metal=0.4)
    for a0, a1 in ((8, 62), (128, 172)):
        pts = [(2.38 * math.cos(math.radians(a)), 2.38 * math.sin(math.radians(a))) for a in range(a0, a1 + 1, 6)]
        for z in (0.2, 0.55):
            tube([(x, y, z) for x, y in pts], 0.022, fer)
        for x, y in pts:
            tube([(x, y, 0), (x, y, 0.72)], 0.024, fer)
            cylindre(0.05, 0.14, fer, (x, y, 0.77), r2=0.004, cotes=12, bord=0)
    # la lune, sur sa tige
    M = (-0.72, 1.7, 3.62)
    tige((-0.95, 1.5, 0.2), (M[0], M[1], M[2] - 0.7), 0.035)
    boule(0.74, lambda d: (1 - 0.05 * max(doux(r, r * 0.6, (d - Vector(c).normalized()).length) for c, r in (((-0.4, -1, 0.35), 0.3), ((0.35, -1, 0.1), 0.22), ((0.0, -1, -0.5), 0.34), ((0.1, -1, 0.75), 0.2), ((-0.75, -1, -0.25), 0.2))), None), matiere("#ffd566", 0.6, lueur=0.2), M, fin=6)

    def souris():
        noir = matiere("#2c2145", 0.5)
        sphere(0.1, noir, taille=(0.8, 0.8, 1))
        for c in (-1, 1):
            cylindre(0.035, 0.09, noir, (c * 0.045, 0, 0.11), r2=0.004, cotes=12, bord=0)
            forme([(0.04 * c, 0.06), (0.2 * c, 0.16), (0.42 * c, 0.12), (0.5 * c, -0.05), (0.38 * c, 0.0), (0.28 * c, -0.08), (0.18 * c, 0.0), (0.06 * c, -0.07)], 0.04, noir, tourne=(90, 0, c * 14), bord=0.015)
            sphere(0.018, feu, (c * 0.035, -0.08, 0.03))
    for ou, t, a in (((-0.05, 1.0, 3.92), 0.8, 12), ((-2.1, 0.2, 3.72), 0.85, -12)):
        tige((ou[0] * 0.95, ou[1] + 0.25, 0.1), (ou[0], ou[1] + 0.05, ou[2] - 0.05), 0.012)
        groupe(souris, ou, (0, a, 0), t)
    lumieres("#c9c2ee", 0.42, "#ffeedd", "#b9a2ff", k=0.92, kc=1.45)


# ================================================================ 6. le temple
def temple():
    def h(x, y):
        return (0.12 * bruit(x, y, 8, 1.0) + 0.24 * doux(-0.6, 1.2, y) + 0.12 * doux(1.2, 2.2, abs(x))) * degager(x, y)

    sol(h, lambda x, y, z: melange("#cfdcf0", "#ffffff", doux(-0.1, 0.12, z + 0.04)), peinte(0.65, grain=0.12))
    rouge, fonce, neige, dore = matiere("#e0392b", 0.32, vernis=0.35), matiere("#2f2b3f", 0.4), matiere("#ffffff", 0.6), matiere(**OR)
    creme = matiere("#fbeed2", 0.5)

    # le chemin de pas japonais
    for i, (x, y, r) in enumerate(((0.05, -2.2, 0.27), (-0.06, -1.42, 0.42), (0.1, -0.62, 0.36), (-0.05, 0.0, 0.34))):
        boule(r, lambda d: (1 + 0.05 * noise.noise(d * 1.5 + Vector((i, 0, 0))), None), matiere("#a7adc8", 0.65), (x, y, 0.05), (0, 0, i * 40), (1.25, 1, 0.2 / r * 0.5), fin=4)
        tore(r * 1.12, 0.035, neige, (x, y, 0.035), (0, 0, 0), (1.18, 0.95, 1))

    def pagode():
        boite((1.95, 1.95, 0.22), matiere("#b4b7cc", 0.6), (0, 0, 0.1), bord=0.05)
        boite((1.6, 1.6, 0.14), matiere("#c9cbdc", 0.6), (0, 0, 0.27), bord=0.04)

        def pan(l, z, H, bout=0.1):
            def f(e, dz, k=1.0):
                def s(u, v):
                    a = 2 * math.pi * u
                    q = 1 / max(abs(math.cos(a)), abs(math.sin(a)))
                    coin = ((q - 1) / 0.4142) ** 2
                    r = (bout + (l / 2 - bout) * v) * e
                    return (r * q * math.cos(a), r * q * math.sin(a), z + dz + H * (1 - v) ** 1.7 + 0.26 * coin * v ** 3 * (l / 2))
                return s
            nappe(f(1.0, 0), 160, 24, matiere("#27646b", 0.4, vernis=0.2), 0.09, tour_u=True)
            # la neige, épaisse, au bord qui ondule
            g = f(1.0, 0.085)
            nappe(lambda u, v: g(u, v * (0.87 + 0.05 * math.sin(2 * math.pi * u * 12 + 0.8 * math.sin(2 * math.pi * u * 5)))), 480, 30, neige, 0.12, tour_u=True, bord=0.05)
            for c in range(4):
                a = math.radians(45 + 90 * c)
                b = f(1.0, 0)((45 + 90 * c) / 360, 1)
                sphere(0.06, dore, (b[0], b[1], b[2] + 0.02))
            boite((l * 0.8, l * 0.8, 0.08), rouge, (0, 0, z - 0.08), bord=0.02)

        z = 0.34
        for l, H, toit_, ht in ((1.2, 0.92, 2.15, 0.48), (0.95, 0.74, 1.75, 0.42), (0.72, 0.62, 1.4, 0.5)):
            boite((l, l, H), creme, (0, 0, z + H / 2), bord=0.02)
            for a in range(4):
                def face():
                    for x in (-l / 2, -l / 6, l / 6):
                        cylindre(0.05, H, rouge, (x, -l / 2 - 0.01, z + H / 2), bord=0.01, cotes=24)
                    for k in (0.12, 0.86):
                        boite((l, 0.07, 0.07), rouge, (0, -l / 2 - 0.01, z + H * k), bord=0.015)
                    boite((l / 3 - 0.09, 0.05, H * 0.55), lumineux("#ffae3b", 1.0), (0, -l / 2, z + H * 0.48), bord=0.01)
                    boite((0.025, 0.07, H * 0.55), rouge, (0, -l / 2, z + H * 0.48), bord=0.005)
                    boite((l + 0.34, 0.05, 0.05), rouge, (0, -l / 2 - 0.17, z + 0.2), bord=0.012)
                    for i in range(7):
                        boite((0.035, 0.035, 0.2), rouge, (-(l + 0.3) / 2 + i * (l + 0.3) / 6, -l / 2 - 0.17, z + 0.1), bord=0.008)
                groupe(face, tourne=(0, 0, 90 * a))
            z += H
            pan(toit_, z + 0.1, ht, 0.06 if toit_ < 1.5 else l * 0.38)
            z += ht * 0.72 if toit_ > 1.5 else ht
        for i in range(5):
            tore(0.1 - 0.012 * i, 0.028, dore, (0, 0, z + 0.2 + i * 0.09))
        tube([(0, 0, z), (0, 0, z + 0.68)], 0.028, dore)
        sphere(0.06, dore, (0, 0, z + 0.72))

    groupe(pagode, (1.0, 1.15, 0.12), (0, 0, 27), 0.93)

    def torii():
        for c in (-1, 1):
            gaine([(c * 1.44, 0, 0), (c * 1.36, 0, 1.4), (c * 1.28, 0, 2.75)], [0.165, 0.15, 0.135], rouge, bouts=(False, False))
            tour([(0.23, 0), (0.24, 0.06), (0.235, 0.24), (0.19, 0.3), (0.15, 0.3)], fonce, (c * 1.44, 0, 0))
            cylindre(0.2, 0.09, fonce, (c * 1.285, 0, 2.7), bord=0.03)
            sphere(0.27, neige, (c * 1.46, -0.02, 0.02), taille=(1.35, 1.2, 0.5))
        boite((3.3, 0.2, 0.24), rouge, (0, 0, 2.18), bord=0.05)
        boite((0.3, 0.16, 0.42), rouge, (0, 0, 2.47), bord=0.03)
        boite((0.42, 0.14, 0.48), dore, (0, -0.09, 2.47), bord=0.04)
        boite((0.31, 0.14, 0.37), fonce, (0, -0.11, 2.47), bord=0.02)
        forme(etoile(0.12, 0.42, 4), 0.05, dore, (0, -0.185, 2.47), bord=0.02)

        def poutre(l, ep, p, z, m, leve=0.2, vague=0.0):
            return nappe(lambda u, v: ((u - 0.5) * l, p / 2 * math.cos(2 * math.pi * v) * abs(math.cos(2 * math.pi * v)) ** -0.55 if abs(math.cos(2 * math.pi * v)) > 1e-3 else 0, z + leve * abs(2 * u - 1) ** 2.4 + ep / 2 * (math.copysign(abs(math.sin(2 * math.pi * v)) ** 0.45, math.sin(2 * math.pi * v)) if abs(math.sin(2 * math.pi * v)) > 1e-9 else 0) * (1 + vague * math.sin(u * 31))), 90, 40, m)
        poutre(3.75, 0.24, 0.34, 2.85, rouge)
        poutre(4.02, 0.16, 0.46, 3.03, fonce)
        for c in (-1, 1):
            boite((0.06, 0.34, 0.24), rouge, (c * 1.87, 0, 3.03), bord=0.02)
            boite((0.06, 0.46, 0.16), fonce, (c * 2.0, 0, 3.22), bord=0.02)
        poutre(3.92, 0.17, 0.5, 3.16, neige, 0.21, 0.22)
        for x, r in ((-1.95, 0.13), (1.95, 0.13), (-1.2, 0.12), (0.9, 0.12)):
            sphere(r, neige, (x, -0.05, 3.17 + 0.21 * abs(x / 1.96) ** 2.4), taille=(1.5, 1.3, 0.8))
        tube([(-1.5, 0, 2.33), (1.5, 0, 2.33)], 0.06, neige)
        for x, l, t in ((-1.72, 0.25, 1.05), (1.72, 0.25, 1.05)):
            groupe(lampion, (x, -0.04, 2.36), (0, 0, 0), t)

    def lampion():
        papier = lumineux("#ff4a22", 0.75)
        tour([(0.09, -0.24)] + [(0.24 * math.cos(b) ** 0.6 * (1 + 0.035 * math.sin(b * 22)) + 0.005, 0.24 * math.sin(b)) for b in (-1.28 + 2.56 * i / 60 for i in range(61))] + [(0.09, 0.24)], papier)
        for z in (-0.25, 0.25):
            cylindre(0.105, 0.06, dore, (0, 0, z), bord=0.015)
        tube([(0, 0, 0.26), (0, 0, 0.46)], 0.014, fonce)
        tube([(0, 0, -0.27), (0, 0, -0.42)], 0.022, dore)

    groupe(torii, (0, -0.35, 0.03), (0, 0, 0), 1.0)

    def lanterne():
        pierre = matiere("#a4a8c0", 0.65)
        cylindre(0.3, 0.12, pierre, (0, 0, 0.06), cotes=6, bord=0.03)
        tour([(0.2, 0.1), (0.12, 0.2), (0.11, 0.55), (0.2, 0.66)], pierre)
        cylindre(0.27, 0.11, pierre, (0, 0, 0.7), cotes=6, bord=0.03)
        cylindre(0.16, 0.3, lumineux("#ffa51f", 1.5), (0, 0, 0.9), cotes=6, bord=0.01)
        for i in range(6):
            a = math.radians(60 * i)
            boite((0.06, 0.06, 0.3), pierre, (0.18 * math.cos(a), 0.18 * math.sin(a), 0.9), (0, 0, 60 * i), bord=0.015)
        tour([(0.0, 1.04), (0.36, 1.03), (0.4, 1.07), (0.25, 1.18), (0.1, 1.27), (0, 1.29)], pierre, cotes=6)
        boule(0.36, lambda d: (1 + 0.1 * noise.noise(d * 2), None), neige, (0, 0, 1.2), taille=(1, 1, 0.42), fin=4)
        sphere(0.08, pierre, (0, 0, 1.4))

    groupe(lanterne, (-1.9, -0.95, h(-1.9, -0.95)), (0, 0, 14), 1.0)
    ampoule((-1.75, -1.5, 0.95), 7, "#ffb65a", 0.2)

    def bambou(H, graine):
        g = random.Random(graine)
        c = g.choice(("#58b04a", "#7cc653", "#46a05a"))
        px, py = g.uniform(-0.2, 0.2), g.uniform(-0.08, 0.08)
        n = int(H / 0.42)
        P = lambda t: Vector((px * t * t, py * t * t, H * t))
        for i in range(n):
            a, b = P(i / n), P((i + 1) / n)
            gaine([a, a.lerp(b, 0.5), b], [0.088, 0.075, 0.088], matiere(c, 0.3, vernis=0.3), n=5, seg=24)
            tore(0.083, 0.016, matiere(melange(c, "#f2ffc8", 0.5), 0.4), b)
            if i >= n // 2 - 1:
                for s in (-1, 1):
                    a0 = g.uniform(-0.6, 0.6) + (0 if s > 0 else math.pi)
                    for k in range(2):
                        L, w, dz = g.uniform(0.38, 0.52), 0.07, g.uniform(-0.25, 0.2) - 0.2 * k
                        a1 = a0 + (k - 0.5) * 0.9
                        nappe(lambda u, v: (math.cos(a1) * L * v - math.sin(a1) * (u - 0.5) * 2 * w * math.sin(math.pi * v ** 0.7), math.sin(a1) * L * v + math.cos(a1) * (u - 0.5) * 2 * w * math.sin(math.pi * v ** 0.7), dz * v + 0.1 * math.sin(math.pi * v) - 0.04 * abs(2 * u - 1)), 6, 14, matiere(g.choice(("#4fa045", "#86cf5a")), 0.45), 0.02, ou=b)
        sphere(0.12, neige, P(1), taille=(1.2, 1.2, 0.8))

    for i, (x, y, H) in enumerate(((-2.05, 0.35, 2.9), (-1.72, 0.85, 3.7), (-2.12, 0.85, 2.4), (-1.3, 1.25, 4.15), (-1.68, 1.4, 3.0), (2.18, 0.05, 1.7), (2.28, 0.45, 2.3))):
        groupe(lambda: bambou(H, i), (x, y, 0.1))
    for i, (x, y, r) in enumerate(((1.88, -0.9, 0.38), (2.2, -0.52, 0.24), (1.48, -1.35, 0.2), (-1.35, -1.55, 0.17), (-2.25, -0.35, 0.22))):
        rocher(r, matiere("#7f86aa", 0.6), (x, y, h(x, y) + r * 0.5), (1.15, 1, 1.0), 60 + i)
        boule(r * 0.86, lambda d: (1 + 0.12 * noise.noise(d * 2 + Vector((i, 1, 2))), None), neige, (x, y, h(x, y) + r * 1.2), taille=(0.95, 0.85, 0.42), fin=4)
    lumieres("#dbe6fb", 0.52, "#fff0da", "#cfe0ff", k=0.95)


# ================================================================ l'image
SCENES = dict(lune=lune, western=western, abordage=abordage, lagon=lagon, manoir=manoir, temple=temple)
CADRE = 6.4  # ce que l'image montre, en hauteur, à la distance du socle


def photographier(nom, fini):
    t = time.time()
    s = scene()
    random.seed(1)
    socle()
    SCENES[nom]()
    vise, d, a = Vector((0, 0, 1.68)), 20.0, math.radians(14)
    o = camera(vise + Vector((0, -d * math.cos(a), d * math.sin(a))), vise, 36 * d / CADRE)
    r, c = s.render, s.cycles
    r.resolution_x = r.resolution_y = 1000 if fini else 420
    c.samples = 128 if fini else 24
    c.use_adaptive_sampling, c.adaptive_threshold = True, 0.012 if fini else 0.05
    c.use_denoising, c.denoiser, c.denoising_input_passes, c.denoising_prefilter = True, "OPENIMAGEDENOISE", "RGB_ALBEDO_NORMAL", "ACCURATE" if fini else "FAST"
    c.max_bounces, c.diffuse_bounces, c.glossy_bounces, c.transmission_bounces, c.transparent_max_bounces = 8, 3, 3, 6, 8
    c.caustics_reflective = c.caustics_refractive = False
    c.sample_clamp_indirect = 5
    r.film_transparent = True
    r.image_settings.file_format, r.image_settings.color_mode = "PNG", "RGBA"
    r.filepath = f"{BROUILLON}/{nom}{'-fini' if fini else ''}.png"
    bpy.context.view_layer.update()
    p = world_to_camera_view(s, o, Vector(PLACE))
    duo = [world_to_camera_view(s, o, Vector(q)) for q in ((-0.82, -1.25, 0), (0.82, -1.45, 0))]
    pose = time.time() - t
    with open(f"{TMP}/verrou", "w") as verrou:  # un seul calcul à la fois sur la machine
        fcntl.flock(verrou, fcntl.LOCK_EX)
        bpy.ops.render.render(write_still=True)
    print(f"{r.filepath} (décor {pose:.0f} s, calcul {time.time() - t - pose:.0f} s)", flush=True)
    from PIL import Image
    i = Image.open(r.filepath)
    print("  cadre occupé :", [round(v / i.width * 100, 1) for v in i.getchannel("A").point(lambda v: 255 * (v > 8)).getbbox()], flush=True)
    if fini:
        i.save(f"{SORTIE}/{nom}.webp", quality=86, method=6)
        i.resize((420, 420), Image.LANCZOS).save(f"{SORTIE}/{nom}-petit.webp", quality=86, method=6)
    place = dict(x=round(p.x * 100, 1), y=round((1 - p.y) * 100, 1), h=54)
    if nom in ("manoir", "temple"):  # deux compagnons mènent la saison
        place["duo"] = [dict(x=round(q.x * 100, 1), y=round((1 - q.y) * 100, 1), h=44) for q in duo]
    return place


if __name__ == "__main__":
    fini = "fini" in sys.argv[1:]
    noms = [a for a in sys.argv[1:] if a in SCENES] or list(SCENES)
    f = os.path.join(SORTIE, "saisons.json")
    for nom in noms:  # noté après chaque image : on peut s'arrêter en route
        place = photographier(nom, fini)
        tout = json.load(open(f)) if os.path.exists(f) else {}
        tout[nom] = place
        tout = {"_lire": "x, y : où poser le milieu du bas de l'image du compagnon, en % de l'image du diorama. h : la hauteur du fichier du compagnon (3:4, public/bande/compagnons/), en % de celle du diorama ; la figurine elle-même, sans le vide au-dessus, en fait environ 45 %. duo : la même chose pour deux compagnons côte à côte, à poser dans cet ordre (le second passe devant).", **{n: tout[n] for n in SCENES if n in tout}}
        with open(f, "w") as sortie:
            json.dump(tout, sortie, ensure_ascii=False, indent=2)
