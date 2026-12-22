"""L'atelier des affiches de jeux : une scène en vraie 3D, avec les figurines du site, calculée par Blender (lumière, ombres, reflets).

    python3.13 -m venv /tmp/b3d && /tmp/b3d/bin/pip install bpy pillow       # une seule fois
    /tmp/b3d/bin/python <jeu>.py                                              # brouillon : /tmp/affiches/<jeu>.png, quelques secondes
    /tmp/b3d/bin/python <jeu>.py fini                                         # l'image du site : public/jeux/affiches/<jeu>.webp, -moyen et -2x

Repère : x vers la droite, y vers le fond, z vers le haut ; une figurine debout mesure environ 2,7 et regarde la caméra (vers -y).
Tout ce qui est posé entre `with sans_salle():` disparaît de l'image « salle » (le même décor, vide, pour les parties en cours).
"""
import fcntl, math, os, subprocess, sys, time
import bpy, bmesh
import numpy as np
from mathutils import Euler, Matrix, Vector

ICI = os.path.dirname(os.path.abspath(__file__))
RACINE = os.path.abspath(os.path.join(ICI, "../../../.."))
TMP = "/tmp/affiches"
os.makedirs(TMP, exist_ok=True)
FINI = "fini" in sys.argv[1:]

# ---------------------------------------------------------------- la scène
_salle = {"cache": False, "objets": []}


def scene(fond=(0.02, 0.02, 0.03), force=1.0):
    """Une scène vide ; `fond` est la couleur du ciel, qui éclaire aussi un peu partout (`force`)."""
    bpy.ops.wm.read_factory_settings(use_empty=True)
    _salle["objets"].clear()
    _MATS.clear()
    s = bpy.context.scene
    s.render.engine = "CYCLES"
    s.view_settings.view_transform = "Khronos PBR Neutral"
    w = bpy.data.worlds.new("ciel")
    s.world = w
    w.use_nodes = True
    f = w.node_tree.nodes["Background"]
    f.inputs[0].default_value = (*lin(fond), 1)
    f.inputs[1].default_value = force
    return s


def camera(ou, vise, focale=50, flou=None):
    """`ou` et `vise` : deux points ; `focale` en mm (35 large, 85 serré) ; `flou` = (distance nette ou point net, ouverture f/…)."""
    c = bpy.data.cameras.new("cam")
    c.lens, c.sensor_fit, c.sensor_height, c.sensor_width = focale, "VERTICAL", 36, 27
    o = bpy.data.objects.new("cam", c)
    o.location = ou
    o.rotation_euler = (Vector(vise) - Vector(ou)).to_track_quat("-Z", "Y").to_euler()
    bpy.context.scene.collection.objects.link(o)
    bpy.context.scene.camera = o
    if flou:
        d, f = flou
        c.dof.use_dof = True
        c.dof.focus_distance = d if isinstance(d, (int, float)) else (Vector(d) - Vector(ou)).length
        c.dof.aperture_fstop = f
    return o


class sans_salle:
    """Ce qui est posé dedans n'est pas sur l'image « salle »."""

    def __enter__(self):
        self.avant, _salle["cache"] = _salle["cache"], True

    def __exit__(self, *a):
        _salle["cache"] = self.avant


def _poser(o, ou=(0, 0, 0), tourne=(0, 0, 0), taille=1.0):
    o.location = ou
    o.rotation_euler = Euler([math.radians(a) for a in tourne])
    o.scale = (taille,) * 3 if isinstance(taille, (int, float)) else taille
    if o.name not in bpy.context.scene.collection.objects:
        bpy.context.scene.collection.objects.link(o)
    if _salle["cache"]:
        _salle["objets"].append(o)
    return o


# ---------------------------------------------------------------- les couleurs et les matières
def lin(c):
    """'#rrggbb' ou (r, v, b) d'écran → la lumière qu'attend Blender."""
    if isinstance(c, str):
        c = [int(c.lstrip("#")[i : i + 2], 16) / 255 for i in (0, 2, 4)]
    return tuple(x / 12.92 if x <= 0.04045 else ((x + 0.055) / 1.055) ** 2.4 for x in c)


_MATS = {}


def matiere(couleur, mat=0.45, metal=0.0, lueur=0.0, verre=0.0, grain=0.0, vernis=0.0, alpha=1.0):
    """`mat` : 0 miroir, 1 craie. `lueur` : brille toute seule (1 = sa couleur, 10 = une ampoule). `grain` : petites bosses. `vernis` : couche brillante."""
    cle = (str(couleur), mat, metal, lueur, verre, grain, vernis, alpha)
    if cle in _MATS:
        return _MATS[cle]
    m = bpy.data.materials.new("m")
    m.use_nodes = True
    n, b = m.node_tree, m.node_tree.nodes["Principled BSDF"]
    b.inputs["Base Color"].default_value = (*lin(couleur), 1)
    b.inputs["Roughness"].default_value = mat
    b.inputs["Metallic"].default_value = metal
    b.inputs["Transmission Weight"].default_value = verre
    b.inputs["Coat Weight"].default_value = vernis
    b.inputs["Coat Roughness"].default_value = 0.08
    b.inputs["Alpha"].default_value = alpha
    if lueur:
        b.inputs["Emission Color"].default_value = (*lin(couleur), 1)
        b.inputs["Emission Strength"].default_value = lueur
    if grain:
        t, r = n.nodes.new("ShaderNodeTexNoise"), n.nodes.new("ShaderNodeBump")
        t.inputs["Scale"].default_value = 18
        t.inputs["Detail"].default_value = 6
        r.inputs["Strength"].default_value = grain
        r.inputs["Distance"].default_value = 0.05
        n.links.new(t.outputs[0], r.inputs["Height"])
        n.links.new(r.outputs[0], b.inputs["Normal"])
    _MATS[cle] = m
    return m


def image(chemin, mat=0.5, lueur=0.0):
    """Une matière faite d'une image (affiche au mur, papier, écran) : à mettre sur un `panneau`."""
    m = bpy.data.materials.new("img")
    m.use_nodes = True
    n, b = m.node_tree, m.node_tree.nodes["Principled BSDF"]
    t = n.nodes.new("ShaderNodeTexImage")
    t.image = bpy.data.images.load(os.path.abspath(chemin))
    n.links.new(t.outputs[0], b.inputs["Base Color"])
    n.links.new(t.outputs[1], b.inputs["Alpha"])
    b.inputs["Roughness"].default_value = mat
    if lueur:
        n.links.new(t.outputs[0], b.inputs["Emission Color"])
        b.inputs["Emission Strength"].default_value = lueur
    return m


def _mat(m):
    return m if isinstance(m, bpy.types.Material) else matiere(m)


# ---------------------------------------------------------------- les volumes (les bords sont toujours arrondis, comme un jouet)
def _objet(bm, m, ou, tourne, taille, lisse=True, bord=0.0, crans=3):
    me = bpy.data.meshes.new("v")
    bm.to_mesh(me)
    bm.free()
    return _maille(me, m, ou, tourne, taille, lisse, bord, crans)


def _maille(me, m, ou, tourne, taille, lisse=True, bord=0.0, crans=3):
    o = bpy.data.objects.new("v", me)
    me.materials.append(_mat(m))
    if lisse:
        me.shade_smooth()
    if bord:
        b = o.modifiers.new("bord", "BEVEL")
        b.width, b.segments, b.limit_method, b.angle_limit, b.harden_normals = bord, crans, "ANGLE", math.radians(35), True
    return _poser(o, ou, tourne, taille)


def boite(dims, m, ou=(0, 0, 0), tourne=(0, 0, 0), bord=0.05, taille=1.0):
    """Une boîte de `dims` = (large, profond, haut), posée par son centre."""
    bm = bmesh.new()
    bmesh.ops.create_cube(bm, size=1)
    bmesh.ops.scale(bm, vec=dims, verts=bm.verts)
    return _objet(bm, m, ou, tourne, taille, True, min(bord, min(dims) * 0.49))


def cylindre(r, h, m, ou=(0, 0, 0), tourne=(0, 0, 0), r2=None, bord=0.03, cotes=64, taille=1.0):
    """Debout, posé par son centre ; `r2` : le rayon du haut (cône)."""
    bm = bmesh.new()
    bmesh.ops.create_cone(bm, cap_ends=True, segments=cotes, radius1=r, radius2=r if r2 is None else r2, depth=h)
    return _objet(bm, m, ou, tourne, taille, True, min(bord, h * 0.49, r * 0.49))


def sphere(r, m, ou=(0, 0, 0), tourne=(0, 0, 0), taille=1.0):
    bm = bmesh.new()
    bmesh.ops.create_uvsphere(bm, u_segments=64, v_segments=32, radius=r)
    return _objet(bm, m, ou, tourne, taille)


def tour(profil, m, ou=(0, 0, 0), tourne=(0, 0, 0), taille=1.0, cotes=72, bord=0.0):
    """Une forme tournée : `profil` = [(rayon, hauteur), …] de bas en haut (vase, cloche, coupe, lampe)."""
    v = [(r * math.cos(a), r * math.sin(a), z) for r, z in profil for a in (2 * math.pi * i / cotes for i in range(cotes))]
    f = [(k * cotes + i, k * cotes + (i + 1) % cotes, (k + 1) * cotes + (i + 1) % cotes, (k + 1) * cotes + i) for k in range(len(profil) - 1) for i in range(cotes)]
    me = bpy.data.meshes.new("t")
    me.from_pydata(v, [], f)
    return _maille(me, m, ou, tourne, taille, True, bord)


def tore(R, r, m, ou=(0, 0, 0), tourne=(0, 0, 0), taille=1.0, arc=360):
    """Un anneau à plat ; `arc` en degrés pour un morceau."""
    n = max(8, int(96 * arc / 360))
    return tube([(R * math.cos(math.radians(arc) * i / n), R * math.sin(math.radians(arc) * i / n), 0) for i in range(n + (arc < 360))], r, m, ou, tourne, taille, ferme=arc >= 360)


def tube(points, r, m, ou=(0, 0, 0), tourne=(0, 0, 0), taille=1.0, ferme=False, lisse=False):
    """Un tuyau, une corde, un rail qui passe par `points` (`lisse` : en courbe douce)."""
    c = bpy.data.curves.new("c", "CURVE")
    c.dimensions, c.bevel_depth, c.bevel_resolution, c.use_fill_caps, c.resolution_u = "3D", r, 6, True, 24
    if lisse:
        s = c.splines.new("BEZIER")
        s.bezier_points.add(len(points) - 1)
        for b, p in zip(s.bezier_points, points):
            b.co, b.handle_left_type, b.handle_right_type = p, "AUTO", "AUTO"
    else:
        s = c.splines.new("POLY")
        s.points.add(len(points) - 1)
        for b, p in zip(s.points, points):
            b.co = (*p, 1)
    s.use_cyclic_u = ferme
    c.materials.append(_mat(m))
    return _poser(bpy.data.objects.new("c", c), ou, tourne, taille)


def forme(points, epais, m, ou=(0, 0, 0), tourne=(90, 0, 0), bord=0.02, trous=(), taille=1.0):
    """Une forme plate découpée (`points` = [(x, y), …]) avec de l'épaisseur ; debout face à la caméra par défaut."""
    c = bpy.data.curves.new("f", "CURVE")
    c.dimensions, c.fill_mode, c.extrude, c.bevel_depth, c.bevel_resolution = "2D", "BOTH", max(0.0, epais / 2 - bord), bord, 3
    for t in (points, *trous):
        s = c.splines.new("POLY")
        s.points.add(len(t) - 1)
        for b, p in zip(s.points, t):
            b.co = (*p, 0, 1)
        s.use_cyclic_u = True
    c.materials.append(_mat(m))
    return _poser(bpy.data.objects.new("f", c), ou, tourne, taille)


def panneau(large, haut, m, ou=(0, 0, 0), tourne=(90, 0, 0), taille=1.0):
    """Un rectangle plat, face à la caméra par défaut : pour une `image`, un sol, un mur."""
    me = bpy.data.meshes.new("p")
    a, b = large / 2, haut / 2
    me.from_pydata([(-a, -b, 0), (a, -b, 0), (a, b, 0), (-a, b, 0)], [], [(0, 1, 2, 3)])
    uv = me.uv_layers.new()
    for i, p in enumerate(((0, 0), (1, 0), (1, 1), (0, 1))):
        uv.data[i].uv = p
    return _maille(me, m, ou, tourne, taille, False)


_POLICES = {}


def police(nom):
    """Une police du site (public/polices/<nom>.woff2) ou un chemin .ttf/.woff2."""
    if nom not in _POLICES:
        p = nom if os.path.exists(nom) else os.path.join(RACINE, "public/polices", nom + ".woff2")
        _POLICES[nom] = p
    return bpy.data.fonts.load(_POLICES[nom], check_existing=True)


def texte(t, m, corps=1.0, epais=0.08, nom="bungee", ou=(0, 0, 0), tourne=(90, 0, 0), bord=0.012, taille=1.0):
    """Des lettres en relief, centrées, face à la caméra."""
    c = bpy.data.curves.new("txt", "FONT")
    c.body, c.size, c.extrude, c.bevel_depth, c.bevel_resolution = t, corps, epais / 2, bord, 2
    c.align_x, c.align_y = "CENTER", "CENTER"
    c.font = police(nom)
    c.materials.append(_mat(m))
    return _poser(bpy.data.objects.new("txt", c), ou, tourne, taille)


def copie(o, ou, tourne=(0, 0, 0), taille=1.0):
    """La même pièce ailleurs, sans rien recalculer (gradins, briques, billets)."""
    c = o.copy()
    return _poser(c, ou, tourne, taille)


# ---------------------------------------------------------------- la lumière
def zone(ou, vise, force, couleur="#ffffff", taille=2.0):
    """Une grande lampe douce, tournée vers `vise`."""
    l = bpy.data.lights.new("z", "AREA")
    l.energy, l.color, l.size = force, lin(couleur), taille
    o = _poser(bpy.data.objects.new("z", l), ou)
    o.rotation_euler = (Vector(vise) - Vector(ou)).to_track_quat("-Z", "Y").to_euler()
    o.visible_camera = False
    return o


def projecteur(ou, vise, force, couleur="#ffffff", angle=35, doux=0.4, rayon=0.15):
    """Un faisceau rond, comme au théâtre."""
    l = bpy.data.lights.new("s", "SPOT")
    l.energy, l.color, l.spot_size, l.spot_blend, l.shadow_soft_size = force, lin(couleur), math.radians(angle), doux, rayon
    o = _poser(bpy.data.objects.new("s", l), ou)
    o.rotation_euler = (Vector(vise) - Vector(ou)).to_track_quat("-Z", "Y").to_euler()
    return o


def ampoule(ou, force, couleur="#ffd9a0", rayon=0.1):
    l = bpy.data.lights.new("a", "POINT")
    l.energy, l.color, l.shadow_soft_size = force, lin(couleur), rayon
    return _poser(bpy.data.objects.new("a", l), ou)


def brume(dims, ou, densite=0.02, couleur="#ffffff", avant=0.4):
    """De l'air visible dans une boîte : les faisceaux s'y dessinent. Plus long à calculer ; rester sous 0.05."""
    o = boite(dims, "#ffffff", ou, bord=0)
    m = bpy.data.materials.new("brume")
    m.use_nodes = True
    n = m.node_tree
    n.nodes.clear()
    s, v = n.nodes.new("ShaderNodeOutputMaterial"), n.nodes.new("ShaderNodeVolumeScatter")
    v.inputs["Color"].default_value = (*lin(couleur), 1)
    v.inputs["Density"].default_value = densite
    v.inputs["Anisotropy"].default_value = avant
    n.links.new(v.outputs[0], s.inputs["Volume"])
    o.data.materials.clear()
    o.data.materials.append(m)
    return o


# ---------------------------------------------------------------- les figurines
COU = dict(nain=-0.66, gobelin=-0.36, chat=-0.27, parrain=-0.18, randonneur=-0.26, coureur=-0.34, gorille=-0.36, ours=-0.25, durag=-0.15, rat=-0.31, controleur=-0.26, fee=-0.67, troll=-0.34, livreur=-0.27, arbitre=-0.27, dore=-0.27, base=-0.27)
HANCHE = dict(nain=-1.2, gobelin=-1.12, chat=-1.0, parrain=-1.28, randonneur=-1.1, coureur=-1.0, gorille=-1.1, ours=-1.0, durag=-1.25, rat=-1.1, controleur=-1.12, fee=-1.12, troll=-1.1, livreur=-1.1, arbitre=-1.1, dore=-1.1, base=-1.1)


def pente(a, b, x):
    t = np.clip((x - a) / (b - a), 0, 1)
    return t * t * (3 - 2 * t)


def _tourner(P, N, poids, pivot, R):
    """Tourne les points autour de `pivot`, plus ou moins selon leur `poids`."""
    p = np.array(pivot)
    P += ((P - p) @ R.T + p - P) * poids[:, None]
    N += (N @ R.T - N) * poids[:, None]


def rotation(x=0, y=0, z=0):
    return np.array(Euler([math.radians(a) for a in (x, y, z)]).to_matrix())


class membre:
    """Plie un bras, une jambe, une queue : tout ce qui est à moins de `r` du segment `a`→`b` tourne autour de `a`, de `tourne` degrés.
    Les points se lisent avec `regarder.py <id>` (repère de la figurine : pieds à z=0, face à -y). `doux` : la longueur du pli."""

    def __init__(self, a, b, r, tourne, doux=0.12, bord=0.08):
        self.a, self.b, self.r, self.tourne, self.doux, self.bord = np.array(a, float), np.array(b, float), r, tourne, doux, bord

    def __call__(self, P, N):
        d = self.b - self.a
        long = np.linalg.norm(d)
        d = d / long
        t = (P - self.a) @ d
        ecart = np.linalg.norm(P - self.a - np.clip(t, 0, long)[:, None] * d, axis=1)
        w = pente(-self.doux, self.doux, t) * (1 - pente(self.r, self.r + self.bord, ecart))
        _tourner(P, N, w, self.a, rotation(*self.tourne))


def figurine(id, expression="neutre", ou=(0, 0, 0), tourne=(0, 0, 0), taille=1.0, regard=(0, 0), tete=(0, 0, 0), grosse_tete=1.0, jambes=(0, 0), poses=(), garder=None, eclat=1.0):
    """Une figurine du site, posée sur ses pieds.
    `tourne` en degrés (le dernier la fait pivoter sur elle-même : 30 = vers sa gauche à l'écran droit) ; `regard` : où vont ses yeux, -1 à 1 ;
    `tete` : la tête tournée (penchée en avant, penchée de côté, tournée) ; `grosse_tete` : 1.25 pour l'allure des jeux ; `jambes` : pas en avant, en degrés ;
    `poses` : des `membre(…)` ; `garder` : une fonction (P) → vrai pour les points gardés (une tête seule : lambda P: P[:, 2] > 1.1)."""
    f = f"{TMP}/{id}-{expression}-{regard[0]}-{regard[1]}.bin"
    if not os.path.exists(f):
        t = f"{f}.{os.getpid()}"
        subprocess.run(["node", os.path.join(ICI, "figurine.mjs"), id, expression, str(regard[0]), str(regard[1]), t], check=True)
        os.replace(t, f)
    brut = open(f, "rb").read()
    n, ni = np.frombuffer(brut, np.uint32, 2)
    d = np.frombuffer(brut, np.float32, n * 11, 8).reshape(n, 11).astype(np.float64)
    T = np.frombuffer(brut, np.uint32, ni, 8 + n * 44).reshape(-1, 3)
    P, N = d[:, [0, 2, 1]] * (1, -1, 1), d[:, [3, 5, 4]] * (1, -1, 1)
    bas = P[:, 2].min()
    P[:, 2] -= bas
    cou, hanche = COU.get(id, -0.27) - bas, HANCHE.get(id, -1.1) - bas
    if any(jambes):
        pres = (1 - pente(hanche - 0.1, hanche + 0.02, P[:, 2])) * (1 - pente(0.4, 0.5, np.abs(P[:, 0])))
        for a, w in ((jambes[0], pente(-0.03, 0.05, P[:, 0])), (jambes[1], 1 - pente(-0.05, 0.03, P[:, 0]))):
            _tourner(P, N, pres * w, (0, 0, hanche), rotation(-a))
    for p in poses:
        p(P, N)
    haut = pente(cou - 0.05, cou + 0.05, P[:, 2])
    if any(tete):
        _tourner(P, N, haut, (0, 0, cou), rotation(*tete))
    if grosse_tete != 1:
        P += ((P - (0, 0, cou)) * (grosse_tete - 1)) * haut[:, None]
    N /= np.maximum(np.linalg.norm(N, axis=1), 1e-6)[:, None]
    if garder is not None:
        g = garder(P)
        T = T[g[T].all(1)]
    me = bpy.data.meshes.new(id)
    me.vertices.add(n)
    me.vertices.foreach_set("co", P.astype(np.float32).ravel())
    me.loops.add(T.size)
    me.loops.foreach_set("vertex_index", T.astype(np.int32).ravel())
    me.polygons.add(len(T))
    me.polygons.foreach_set("loop_start", np.arange(0, T.size, 3, dtype=np.int32))
    me.update(calc_edges=True)
    me.shade_smooth()
    me.normals_split_custom_set_from_vertices(N.astype(np.float32))
    c = me.color_attributes.new("couleur", "FLOAT_COLOR", "POINT")
    c.data.foreach_set("color", np.c_[d[:, 6:9], np.ones(n)].astype(np.float32).ravel())
    for nom, v in (("brillance", d[:, 9]), ("dehors", d[:, 10])):
        me.attributes.new(nom, "FLOAT", "POINT").data.foreach_set("value", v.astype(np.float32))
    me.materials.append(_peau(eclat))
    return _poser(bpy.data.objects.new(id, me), ou, tourne, taille)


def _peau(eclat):
    """La matière des figurines : leur couleur et leur brillance, point par point, comme sur le site."""
    cle = ("peau", eclat)
    if cle in _MATS:
        return _MATS[cle]
    m = bpy.data.materials.new("peau")
    m.use_nodes = True
    n = m.node_tree
    b, L = n.nodes["Principled BSDF"], n.links.new

    def attribut(nom):
        a = n.nodes.new("ShaderNodeAttribute")
        a.attribute_name = nom
        return a

    def calcul(op, a, b_, c=None):
        k = n.nodes.new("ShaderNodeMath")
        k.operation = op
        for i, x in enumerate((a, b_, c)):
            if x is None:
                continue
            if isinstance(x, (int, float)):
                k.inputs[i].default_value = x
            else:
                L(x, k.inputs[i])
        return k.outputs[0]

    c, g, j = attribut("couleur"), attribut("brillance").outputs["Fac"], attribut("dehors").outputs["Fac"]
    v = n.nodes.new("ShaderNodeVectorMath")
    v.operation = "SCALE"
    v.inputs["Scale"].default_value = eclat
    L(c.outputs["Color"], v.inputs[0])
    L(v.outputs[0], b.inputs["Base Color"])
    metal = calcul("GREATER_THAN", g, 1.02)
    mate = calcul("MULTIPLY_ADD", calcul("MINIMUM", g, 1.0), -0.52, 0.66)
    fer = calcul("MAXIMUM", calcul("SUBTRACT", 2.0, g), 0.12)
    L(metal, b.inputs["Metallic"])
    L(calcul("ADD", calcul("MULTIPLY", fer, metal), calcul("MULTIPLY", mate, calcul("SUBTRACT", 1.0, metal))), b.inputs["Roughness"])
    L(calcul("GREATER_THAN", j, 0.0), b.inputs["Alpha"])
    b.inputs["Subsurface Weight"].default_value = 0.12
    b.inputs["Subsurface Radius"].default_value = (1.0, 0.4, 0.25)
    b.inputs["Subsurface Scale"].default_value = 0.04
    _MATS[cle] = m
    return m


# ---------------------------------------------------------------- l'image
def rendre(nom, salle=False, grains=None, large=None):
    """Calcule l'affiche. En brouillon : 360 x 480 dans /tmp/affiches/<nom>.png. Avec `fini` : 960 x 1280 (la « salle », 720 x 960), rangée dans public/jeux/affiches/."""
    s = bpy.context.scene
    r, c = s.render, s.cycles
    r.resolution_x = large or (960 if FINI else 360)
    r.resolution_y = r.resolution_x * 4 // 3
    c.samples = grains or (72 if FINI else 24)
    c.use_adaptive_sampling, c.adaptive_threshold = True, 0.015 if FINI else 0.05
    c.use_denoising, c.denoiser, c.denoising_input_passes, c.denoising_prefilter = True, "OPENIMAGEDENOISE", "RGB_ALBEDO_NORMAL", "ACCURATE" if FINI else "FAST"
    c.max_bounces, c.diffuse_bounces, c.glossy_bounces, c.transmission_bounces, c.transparent_max_bounces, c.volume_bounces = 8, 3, 3, 6, 8, 0
    c.caustics_reflective = c.caustics_refractive = False
    c.sample_clamp_indirect = 6
    r.image_settings.file_format = "PNG"
    r.film_transparent = False
    faites = []
    # Un seul calcul à la fois sur la machine : à plusieurs, chacun attend son tour et tout le monde va plus vite.
    with open(f"{TMP}/verrou", "w") as verrou:
        for vide in (False, True) if salle else (False,):
            for o in _salle["objets"]:
                o.hide_render = vide
            if vide and FINI:
                r.resolution_x, r.resolution_y = 720, 960
            fichier = f"{TMP}/{nom}{'-salle' if vide else ''}{'-fini' if FINI else ''}.png"
            r.filepath = fichier
            fcntl.flock(verrou, fcntl.LOCK_EX)
            t = time.time()
            bpy.ops.render.render(write_still=True)
            fcntl.flock(verrou, fcntl.LOCK_UN)
            print(f"{fichier} ({time.time() - t:.0f} s)", flush=True)
            faites.append((fichier, nom + ("-salle" if vide else "")))
    if FINI:
        from PIL import Image

        ou = os.path.join(RACINE, "public/jeux/affiches")
        os.makedirs(ou, exist_ok=True)
        for f, n in faites:
            i = Image.open(f).convert("RGB")
            i.save(f"{ou}/{n}-2x.webp", quality=80, method=6)
            for large, fin in ((640, "-moyen"), (480, "")):
                i.resize((large, large * 4 // 3), Image.LANCZOS).save(f"{ou}/{n}{fin}.webp", quality=80, method=6)
