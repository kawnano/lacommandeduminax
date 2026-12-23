"""Reprend les décors des affiches et ajoute ce que le film demande : pluie, colis, rochers, éclairs."""
import ast, types
from PIL import Image, ImageDraw, ImageFont, ImageFilter
from outils import *
from outils import _objet, _maille, _poser, _tourner

ATELIER = os.path.join(ICI_FILM, "../affiches-jeux/atelier/")


def affiche(nom, persos=False, jusqua=None, change=()):
    """Rejoue le script d'une affiche (décor et lumières) sans ses figurines ni sa caméra, et rend ses outils."""
    src = open(ATELIER + nom + ".py").read()
    if jusqua:
        src = src[: src.index(jusqua)]
    if not persos:
        src = src.replace("with sans_salle():", "if False:")
    for a, b in change:
        assert a in src, a
        src = src.replace(a, b)
    src = src.replace("\nrendre(", "\n(lambda *a, **k: None)(").replace("\ncamera(", "\n_c = camera(")
    ns = {"__name__": nom, "__file__": ATELIER + nom + ".py"}
    exec(compile(src, nom, "exec"), ns)
    return types.SimpleNamespace(**ns)


def outils_de(nom, *noms):
    """Seulement quelques fonctions ou classes d'une affiche."""
    src = open(ATELIER + nom + ".py").read()
    for n in ast.parse(src).body:
        if isinstance(n, (ast.FunctionDef, ast.ClassDef)) and n.name in noms:
            exec(compile(ast.get_source_segment(src, n), nom, "exec"), globals())


outils_de("course", "Lot", "Corps", "_t", "papier", "_papier_pose")
outils_de("tour", "groupe", "rond", "fond_seul", "rocher")
outils_de("file", "bras_leves")
outils_de("nain", "noeuds")
import random


def tete(id, expression, *place, regard=(0, 0), **o):
    f = f"{TMP}/tete-{id}-{expression}-{regard[0]}-{regard[1]}.bin"
    if not os.path.exists(f):
        code = open(ATELIER + "figurine.mjs").read().replace("visages/${id}.corps", "visages/tetes/${id}.corps").replace("import.meta.dirname", repr(ATELIER))
        p = f"{TMP}/tete-{os.getpid()}.mjs"
        open(p, "w").write(code)
        subprocess.run(["node", p, id, expression, str(regard[0]), str(regard[1]), f], check=True)
        os.remove(p)
    return figurine("tete-" + id, expression, *place, regard=regard, **o)


def police_pil(corps, nom="bungee"):
    return ImageFont.truetype(os.path.join(RACINE, f"public/polices/{nom}.woff2"), corps)


def degrade(*etapes, force=1.0):
    """Le ciel : des couleurs du bas (0) vers le haut (1)."""
    s = bpy.context.scene
    n = s.world.node_tree
    c, x, r = (n.nodes.new("ShaderNode" + k) for k in ("TexCoord", "SeparateXYZ", "ValToRGB"))
    n.links.new(c.outputs["Generated"], x.inputs[0])
    n.links.new(x.outputs["Z"], r.inputs[0])
    n.links.new(r.outputs[0], n.nodes["Background"].inputs[0])
    n.nodes["Background"].inputs[1].default_value = force
    etapes = [(max(0.0, (p - 0.4) * 1.15), k) for p, k in etapes]
    e = r.color_ramp.elements
    e[0].position, e[0].color = etapes[0][0], (*lin(etapes[0][1]), 1)
    e[1].position, e[1].color = etapes[-1][0], (*lin(etapes[-1][1]), 1)
    for p, k in etapes[1:-1]:
        e.new(p).color = (*lin(k), 1)


def soleil(vers, force, couleur, doux=2.0):
    l = bpy.data.lights.new("soleil", "SUN")
    l.energy, l.color, l.angle = force, lin(couleur), math.radians(doux)
    o = bpy.data.objects.new("soleil", l)
    o.rotation_euler = Vector(vers).to_track_quat("-Z", "Y").to_euler()
    bpy.context.scene.collection.objects.link(o)


def translucide(couleur, alpha, lueur=1.0):
    m = bpy.data.materials.new("tr")
    m.use_nodes = True
    n = m.node_tree
    n.nodes.clear()
    s, e, t, x = (n.nodes.new("ShaderNode" + k) for k in ("OutputMaterial", "Emission", "BsdfTransparent", "MixShader"))
    e.inputs[0].default_value, e.inputs[1].default_value, x.inputs[0].default_value = (*lin(couleur), 1), lueur, alpha
    for a, b in ((t.outputs[0], x.inputs[1]), (e.outputs[0], x.inputs[2]), (x.outputs[0], s.inputs[0])):
        n.links.new(a, b)
    return m


def traits(pts, m, larg=0.01):
    """Beaucoup de traits fins (pluie, vitesse) : pts = [(a, b), …] en une seule pièce."""
    v, f = [], []
    for a, b in pts:
        a, b = np.array(a, float), np.array(b, float)
        d = (b - a) / np.linalg.norm(b - a)
        u = np.cross(d, (0.3, 1, 0.2)); u /= np.linalg.norm(u)
        w = np.cross(d, u)
        k = len(v)
        for p in (a, b):
            for i in range(3):
                t = i * 2.094
                v.append(tuple(p + (u * math.cos(t) + w * math.sin(t)) * larg))
        f += [(k + i, k + (i + 1) % 3, k + 3 + (i + 1) % 3, k + 3 + i) for i in range(3)]
    me = bpy.data.meshes.new("traits")
    me.from_pydata(v, [], f)
    me.materials.append(m)
    o = bpy.data.objects.new("traits", me)
    bpy.context.scene.collection.objects.link(o)
    return fond_seul(o)


def pluie(n, mini, maxi, long=0.6, larg=0.006, vent=(0.25, 0, -1), alpha=0.35, couleur="#cfe4ff"):
    r = random.Random(9)
    d = Vector(vent).normalized()
    pts = []
    for _ in range(n):
        a = Vector([r.uniform(mini[i], maxi[i]) for i in range(3)])
        pts.append((a, a + d * long * r.uniform(0.6, 1.3)))
    return traits(pts, translucide(couleur, alpha * 0.8, 0.9), larg * 0.6)


def _etiquette():
    f = f"{TMP}/film-etiquette.png"
    i = Image.new("RGB", (1200, 760), "#fffaf0")
    d = ImageDraw.Draw(i)
    d.rectangle((0, 0, 1200, 150), fill="#d8281c")
    d.text((60, 76), "COLIS URGENT", fill="#fffaf0", font=police_pil(92), anchor="lm")
    d.text((60, 235), "POUR", fill="#8b8172", font=police_pil(64), anchor="lm")
    d.text((56, 385), "LE MINAX", fill="#1d1a1a", font=police_pil(210), anchor="lm")
    d.line((60, 520, 1140, 520), fill="#1d1a1a", width=7)
    r = random.Random(3)
    x = 60
    while x < 620:
        w = r.choice((5, 5, 9, 14))
        d.rectangle((x, 560, x + w, 700), fill="#1d1a1a")
        x += w + r.choice((6, 9, 13))
    d.text((1140, 600), "ADRESSE :", fill="#8b8172", font=police_pil(48), anchor="rm")
    d.text((1140, 666), "TOUT EN HAUT", fill="#1d1a1a", font=police_pil(56), anchor="rm")
    i.save(f)
    return f


def colis(ou=(0, 0, 0), tourne=(0, 0, 0), taille=1.0, ouvert=False, mot=True):
    """Le colis : un cube de carton d'environ 1 de côté, posé sur son dessous, l'étiquette vers -y. `ouvert` : rabats levés, l'or qui brille dedans."""
    C, C2, S = matiere("#c58d50", 0.75, grain=0.15), matiere("#a87139", 0.8, grain=0.15), matiere("#ecc48a", 0.35)

    def f():
        if ouvert:
            for d, p in (((1.1, 0.04, 0.95), (0, -0.45, 0.475)), ((1.1, 0.04, 0.95), (0, 0.45, 0.475)), ((0.04, 0.9, 0.95), (-0.53, 0, 0.475)), ((0.04, 0.9, 0.95), (0.53, 0, 0.475))):
                boite(d, C, p, bord=0.012)
            boite((1.05, 0.88, 0.02), matiere("#ffd35a", lueur=9), (0, 0, 0.62), bord=0)
            boite((1.1, 0.46, 0.03), C2, (0, -0.63, 1.06), (-35, 0, 0), bord=0.01)
            boite((1.1, 0.46, 0.03), C2, (0, 0.63, 1.06), (35, 0, 0), bord=0.01)
            boite((0.46, 0.88, 0.03), C2, (-0.72, 0, 1.06), (0, 35, 0), bord=0.01)
            boite((0.46, 0.88, 0.03), C2, (0.72, 0, 1.06), (0, -35, 0), bord=0.01)
        else:
            boite((1.1, 0.92, 0.95), C, (0, 0, 0.475), bord=0.03)
            boite((0.16, 0.935, 0.965), S, (0, 0, 0.475), bord=0.03)
        boite((0.78, 0.012, 0.5), matiere("#fffaf0", 0.5), (0, -0.468, 0.47), bord=0.004)
        panneau(0.76, 0.48, image(_etiquette(), 0.45), (0, -0.476, 0.47))
        if mot:
            for c in (-1, 1):
                texte("MINAX", matiere("#8f1d14", 0.6), 0.22, 0.008, ou=(c * 0.553, 0, 0.6), tourne=(90, 0, c * 90), bord=0.001)
    groupe(f, ou, tourne, taille)


def eclair(ou, haut, m=None, graine=1, larg=0.12):
    r = random.Random(graine)
    m = m or matiere("#e9f3ff", lueur=14)
    def branche(p, d, n, w):
        pts = [Vector(p)]
        for _ in range(n):
            pts.append(pts[-1] + Vector((r.uniform(-0.55, 0.55) + d, 0, -1)) * haut / 9)
        tube([tuple(q) for q in pts], w, m)
        return pts
    q = branche(ou, 0, 9, larg)
    branche(q[3], 0.7, 4, larg * 0.55)
    branche(q[5], -0.8, 3, larg * 0.45)


def sol(m, taille=80, z=0, bosses=0.0, pas=0.25, graine=2, plat=None):
    """Un terrain ; `bosses` : sa hauteur, `plat(x, y)` : combien de bosses à cet endroit (0 à 1)."""
    if not bosses:
        return boite((taille, taille, 0.2), m, (0, 0, z - 0.1), bord=0)
    from mathutils import noise
    n = int(taille / pas)
    v = []
    for j in range(n + 1):
        for i in range(n + 1):
            x, y = -taille / 2 + i * pas, -taille / 2 + j * pas
            h = noise.fractal(Vector((x * 0.45 + graine, y * 0.45, 0)), 1.0, 2.0, 5) * bosses
            v.append((x, y, z + h * (plat(x, y) if plat else 1)))
    f = [(j * (n + 1) + i, j * (n + 1) + i + 1, (j + 1) * (n + 1) + i + 1, (j + 1) * (n + 1) + i) for j in range(n) for i in range(n)]
    me = bpy.data.meshes.new("sol")
    me.from_pydata(v, [], f)
    return _maille(me, m, (0, 0, 0), (0, 0, 0), 1.0)


def fumee(ou, r, couleur="#ffffff", n=14, graine=1, lueur=0.15, aplati=0.8):
    q = random.Random(graine)
    m = matiere(couleur, 0.95, lueur=lueur)
    for _ in range(n):
        a = q.uniform(0, 6.28); d = r * q.random() ** 0.6
        sphere(r * q.uniform(0.28, 0.5), m, (ou[0] + math.cos(a) * d, ou[1] + math.sin(a) * d * 0.6, ou[2] + q.uniform(0, r * 0.8)), taille=(1, 1, aplati))


def bonnet_de_nuit(o):
    """Un bonnet de nuit rayé, posé sur la tête du Nain."""
    m, b = matiere("#5b7fd1", 0.85, grain=0.4), matiere("#f7f3ea", 0.9, grain=0.5)
    pieces = [tour([(0.47, 1.12), (0.475, 1.2), (0.43, 1.36), (0.33, 1.52), (0.2, 1.63), (0.0, 1.68)], m), tore(0.47, 0.07, b, (0, 0, 1.15)),
              tube([(0, 0, 1.56), (0.16, 0, 1.72), (0.42, -0.02, 1.62), (0.56, -0.04, 1.32)], 0.1, m, lisse=True), sphere(0.11, b, (0.57, -0.04, 1.2))]
    bpy.context.view_layer.update()
    for q in pieces:
        q.matrix_world = o.matrix_world @ q.matrix_world


def bande(o, z, r, penche=(0, 0, 0), dy=0.0, m="#f8f4ea"):
    """Un bandage autour de la tête."""
    M = matiere(m, 0.9, grain=0.3)
    R = Euler([math.radians(a) for a in penche]).to_matrix()
    pieces = [tore(r - 0.012 * abs(k), 0.026, M, Vector((0, dy, z)) + R @ Vector((0, 0, k * 0.046)), penche) for k in (-1.5, -0.5, 0.5, 1.5)]
    bpy.context.view_layer.update()
    for q in pieces:
        q.matrix_world = o.matrix_world @ q.matrix_world


def pansement(o, ou, tourne=(0, 0, 0), t=1.0):
    pieces = [boite((0.3 * t, 0.03, 0.1 * t), matiere("#f0b98a", 0.6), ou, tourne, bord=0.014), boite((0.1 * t, 0.036, 0.085 * t), matiere("#ffe3c2", 0.7), ou, tourne, bord=0.01)]
    bpy.context.view_layer.update()
    for q in pieces:
        q.matrix_world = o.matrix_world @ q.matrix_world


PLANS = {}


def plan_(f):
    PLANS[f.__name__[1:]] = f
    return f


def lancer():
    for n in [a for a in sys.argv[1:] if a != "fini"] or sorted(PLANS):
        random.seed(5)
        try:
            PLANS[n]()
            plan(n)
        except Exception as e:
            import traceback; print(n, "ERREUR", traceback.format_exc()[-600:], flush=True)
