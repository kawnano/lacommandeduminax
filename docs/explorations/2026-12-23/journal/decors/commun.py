"""Les outils communs aux décors du journal : cadre, couche de devant, mesures, et quelques volumes qui reviennent.

    /tmp/b3d/bin/python <decor>.py            # brouillon : /tmp/decors/<decor>.png (et -devant.png)
    /tmp/b3d/bin/python <decor>.py fini devant   # seulement la couche de devant
    /tmp/b3d/bin/python <decor>.py fini       # images du journal : ../images/decors/ et decors.json à jour
Même atelier que les affiches des jeux : docs/design/affiches-jeux/atelier/ (LISEZMOI.md).
"""
import fcntl, json, math, os, random, sys, time

ICI = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, os.path.abspath(os.path.join(ICI, "../../../../design/affiches-jeux/atelier")))
from studio import *
from studio import _maille, _objet, _poser
from bpy_extras.object_utils import world_to_camera_view

IMAGES = os.path.abspath(os.path.join(os.path.dirname(os.path.abspath(__file__)), "../images/decors"))  # pas ICI : studio.py a le sien
BROUILLONS = "/tmp/decors"
os.makedirs(IMAGES, exist_ok=True)
os.makedirs(BROUILLONS, exist_ok=True)
ROSE, ENCRE, BLEU, JAUNE = "#f6c6cc", "#1a1420", "#2440e0", "#f4f04a"

_devant, SANS_DEVANT = [], []  # SANS_DEVANT : ce qui ne doit pas faire d'ombre à la couche de devant (le sol, souvent)


class devant:
    """Ce qui est posé dedans part sur l'image de devant, à fond transparent."""

    def __enter__(self):
        self.avant = set(bpy.context.scene.collection.objects)

    def __exit__(self, *a):
        _devant.extend(o for o in bpy.context.scene.collection.objects if o not in self.avant)


def cadre(d=8.2, haut=1.75, vise=1.52, champ=4.8, flou=2.0, x=0.0):
    """La caméra du photographe : à hauteur de poitrine de figurine ; `champ` : la hauteur vue au plan des figurines (y = 0)."""
    return camera((x, -d, haut), (x, 0, vise), 36 * d / champ, flou=((x, 0, 1.4), flou) if flou else None)


def _taille(l, h):
    r = bpy.context.scene.render
    r.resolution_x, r.resolution_y, r.resolution_percentage = l, h, 100
    bpy.context.view_layer.update()


def voir(p):
    """Un point de la scène → sa place dans l'image, en fractions (x, y depuis le haut)."""
    v = world_to_camera_view(bpy.context.scene, bpy.context.scene.camera, Vector(p))
    return round(v.x, 4), round(1 - v.y, 4)


def tirer(nom, l=1600, h=1200, places=((0, 0, 0),), lampe=(-3, -7, 6), emplacements=(), grains=None, transparent=False, meta=True, ech=0.4, qualite=82):
    s = bpy.context.scene
    r, c = s.render, s.cycles
    _taille(l, h) if FINI else _taille(int(l * ech), int(h * ech))
    c.samples = grains or (44 if FINI else 28)
    c.use_adaptive_sampling, c.adaptive_threshold = True, 0.035 if FINI else 0.05
    c.use_denoising, c.denoiser, c.denoising_input_passes, c.denoising_prefilter = True, "OPENIMAGEDENOISE", "RGB_ALBEDO_NORMAL", "ACCURATE" if FINI else "FAST"
    c.max_bounces, c.diffuse_bounces, c.glossy_bounces, c.transmission_bounces, c.transparent_max_bounces, c.volume_bounces = 8, 3, 3, 6, 12, 0
    c.caustics_reflective = c.caustics_refractive = False
    c.sample_clamp_indirect = 6
    r.image_settings.file_format = "PNG"
    objets = [o for o in s.collection.objects if o.type not in ("LIGHT", "CAMERA")]
    passes = [(nom, False)] + ([(nom + "-devant", True)] if _devant else [])
    for n, av in passes[1:] if "devant" in sys.argv[1:] and _devant else passes:
        r.film_transparent = av or transparent
        if r.film_transparent and FINI:  # la transparence n'est pas débruitée : plus de grains pour des bords flous bien lisses
            c.samples, c.adaptive_threshold = 140, 0.015
        r.image_settings.color_mode = "RGBA" if r.film_transparent else "RGB"
        for o in objets:
            if o in _devant:
                o.hide_render = not av
            elif av:
                o.visible_camera = False
                o.hide_render = o in SANS_DEVANT
        f = f"{BROUILLONS}/{n}{'-fini' if FINI else ''}.png"
        r.filepath = f
        with open(f"{TMP}/verrou", "w") as v:
            fcntl.flock(v, fcntl.LOCK_EX)
            t = time.time()
            bpy.ops.render.render(write_still=True)
        print(f"{f} ({time.time() - t:.0f} s)", flush=True)
        if FINI:
            from PIL import Image
            Image.open(f).save(f"{IMAGES}/{n}.webp", quality=qualite, method=6)
    if meta:
        pts = [voir(p) for p in places]
        x, y, z = places[0]
        haut = voir((x, y, z + 2.7))
        # L'ombre d'une figurine de 2,7 sous la lampe principale, vue dans l'image, ramenée à une longueur de 1.
        lx, ly, lz = lampe
        k = 2.7 / max(0.5, lz - 2.7)
        o = voir((x + (x - lx) * k, y + (y - ly) * k, z))
        dx, dy = (o[0] - pts[0][0]) * l, (o[1] - pts[0][1]) * h
        n_ = math.hypot(dx, dy) or 1
        fiche = dict(sol=pts[0][1], taille=round(pts[0][1] - haut[1], 4), places=[list(p) for p in pts], devant=f"{nom}-devant.webp" if _devant else None, ombre=[round(dx / n_, 2), round(dy / n_, 2)])
        if emplacements:
            fiche["emplacements"] = [list(e) for e in emplacements]
        noter(nom, fiche, IMAGES if FINI else BROUILLONS)


def noter(nom, fiche, ou):
    f = f"{ou}/decors.json"
    d = json.load(open(f)) if os.path.exists(f) else {}
    d[nom] = fiche
    with open(f + ".tmp", "w") as g:
        g.write("{\n" + ",\n".join(f"  {json.dumps(k)}: {json.dumps(v)}" for k, v in d.items()) + "\n}\n")
    os.replace(f + ".tmp", f)
    print(nom, fiche)


# ---------------------------------------------------------------- les petites formes
def pts_etoile(r, creux=0.5, n=5):
    return [((r if k % 2 == 0 else r * creux) * math.sin(k * math.pi / n), (r if k % 2 == 0 else r * creux) * math.cos(k * math.pi / n)) for k in range(2 * n)]


def adoucir(pts, rayon=0.25, n=5):
    """Arrondit les coins d'un contour (rayon en part du plus court côté voisin)."""
    s = []
    for i, p in enumerate(pts):
        a, b, c = Vector(pts[i - 1]), Vector(p), Vector(pts[(i + 1) % len(pts)])
        k = rayon * min((a - b).length, (c - b).length)
        u, v = b + (a - b).normalized() * k, b + (c - b).normalized() * k
        for j in range(n + 1):
            t = j / n
            s.append(tuple(u * (1 - t) ** 2 + b * 2 * t * (1 - t) + v * t * t))
    return s


def etoile(r, m, ou, tourne=(90, 0, 0), epais=0.08, bord=0.025, taille=1.0):
    """Une étoile bombée, aux pointes rondes."""
    return forme(adoucir(pts_etoile(r - bord), 0.22), epais, m, ou, tourne, bord=bord, taille=taille)


def couronne(r, m, ou, tourne=(90, 0, 0), epais=0.08, bord=0.02, perles=None, taille=1.0):
    p = [(-0.8, -0.6), (0.8, -0.6), (1.0, 0.45), (0.48, 0.02), (0, 0.72), (-0.48, 0.02), (-1.0, 0.45)]
    o = forme(adoucir([(x * r, y * r) for x, y in p], 0.12), epais, m, ou, tourne, bord=bord, taille=taille)
    if perles:
        M = o.matrix_basis
        for x, y in ((1.0, 0.52), (0, 0.8), (-1.0, 0.52)):
            sphere(r * 0.15, perles, M @ Vector((x * r, y * r, 0)))
    return o


def sonnette(r, m, ou, tourne=(90, 0, 0), bouton=None, epais=0.08, taille=1.0):
    """La petite sonnette du Minax, de face, en relief."""
    d = [(r * math.cos(a), r * math.sin(a) - 0.12 * r) for a in (math.pi * i / 24 for i in range(25))]
    o = forme(adoucir(d, 0.2, 2), epais, m, ou, tourne, bord=0.02, taille=taille)
    M = o.matrix_basis
    forme(adoucir([(-1.2 * r, -0.5 * r), (1.2 * r, -0.5 * r), (1.2 * r, -0.24 * r), (-1.2 * r, -0.24 * r)], 0.45), epais * 1.15, bouton or m, ou, tourne, bord=0.02, taille=taille)
    sphere(0.17 * r, bouton or m, M @ Vector((0, 1.0 * r, 0)))
    return o


def rideau(large, haut, m, ou, plis=18, creux=0.16, tourne=(0, 0, 0), serre=0.0, seme=0):
    """Un rideau à gros plis ronds, debout, posé par le milieu de son bas ; `serre` : combien il se resserre en bas."""
    g = random.Random(seme)
    nx, nz = plis * 14, 24
    ph = [g.uniform(-0.5, 0.5) for _ in range(plis + 2)]
    v = []
    for j in range(nz + 1):
        z = j / nz
        for i in range(nx + 1):
            u = i / nx
            k = u * plis
            a = ph[int(k)] * (1 - k % 1) + ph[int(k) + 1] * (k % 1)
            s = math.sin(2 * math.pi * k + a * (1.6 - z))
            v.append(((u - 0.5) * large * (1 - serre * (1 - z)), -creux * (abs(s) ** 0.75 * (1 if s > 0 else -1)) * (0.75 + 0.25 * (1 - z)), z * haut))
    f = [(j * (nx + 1) + i, j * (nx + 1) + i + 1, (j + 1) * (nx + 1) + i + 1, (j + 1) * (nx + 1) + i) for j in range(nz) for i in range(nx)]
    me = bpy.data.meshes.new("rideau")
    me.from_pydata(v, [], f)
    return _maille(me, m, ou, tourne, 1.0, True)


def degrade(large, haut, stops, ou, force=1.0, tourne=(90, 0, 0)):
    """Un fond lumineux en dégradé, de bas en haut : `stops` = [(0..1, couleur), …]. N'éclaire pas la scène."""
    m = bpy.data.materials.new("degrade")
    m.use_nodes = True
    n = m.node_tree
    n.nodes.clear()
    so, em, ra, co, se = (n.nodes.new("ShaderNode" + x) for x in ("OutputMaterial", "Emission", "ValToRGB", "TexCoord", "SeparateXYZ"))
    n.links.new(co.outputs["Generated"], se.inputs[0])
    n.links.new(se.outputs["Y"], ra.inputs[0])
    n.links.new(ra.outputs[0], em.inputs[0])
    n.links.new(em.outputs[0], so.inputs[0])
    em.inputs[1].default_value = force
    e = ra.color_ramp.elements
    while len(e) < len(stops):
        e.new(0.5)
    for k, (p, c) in zip(e, stops):
        k.position, k.color = p, (*lin(c), 1)
    o = panneau(large, haut, m, ou, tourne)
    o.visible_diffuse = o.visible_shadow = False
    return o


def faisceau(ou, vers, r, coul, force=0.13, r0=0.16, bas=0.0):
    """Un faisceau de projecteur visible dans l'air (celui du Poids lourd) ; `bas` : ce qu'il en reste au bout."""
    m = bpy.data.materials.new("faisceau")
    m.use_nodes = True
    n = m.node_tree
    n.nodes.clear()
    so, em, tr, mi, co, se, ra, fr = (n.nodes.new("ShaderNode" + x) for x in ("OutputMaterial", "Emission", "BsdfTransparent", "MixShader", "TexCoord", "SeparateXYZ", "ValToRGB", "LayerWeight"))
    em.inputs[0].default_value, em.inputs[1].default_value = (*lin(coul), 1), 1.4
    n.links.new(co.outputs["Generated"], se.inputs[0])
    n.links.new(se.outputs["Z"], ra.inputs[0])
    ra.color_ramp.elements[0].color, ra.color_ramp.elements[1].color = (bas,) * 3 + (1,), (force,) * 3 + (1,)
    fr.inputs[0].default_value = 0.5
    inv, mul = n.nodes.new("ShaderNodeMath"), n.nodes.new("ShaderNodeMath")
    inv.operation, inv.inputs[0].default_value, mul.operation = "SUBTRACT", 1, "MULTIPLY"
    n.links.new(fr.outputs["Facing"], inv.inputs[1])
    n.links.new(inv.outputs[0], mul.inputs[0])
    n.links.new(ra.outputs[0], mul.inputs[1])
    n.links.new(mul.outputs[0], mi.inputs[0])
    n.links.new(tr.outputs[0], mi.inputs[1])
    n.links.new(em.outputs[0], mi.inputs[2])
    n.links.new(mi.outputs[0], so.inputs[0])
    d = Vector(ou) - Vector(vers)
    bm = bmesh.new()
    bmesh.ops.create_cone(bm, cap_ends=False, segments=64, radius1=r, radius2=r0, depth=d.length)
    o = _objet(bm, m, (Vector(ou) + Vector(vers)) / 2, (0, 0, 0), 1)
    o.rotation_euler = d.to_track_quat("Z", "Y").to_euler()
    o.visible_shadow = o.visible_diffuse = o.visible_glossy = False
    return o


def halo(r, coul, ou, force=1.0, dur=2.0):
    """Une lueur ronde et douce, face à la caméra (flash, lampe dans la nuit)."""
    m = bpy.data.materials.new("halo")
    m.use_nodes = True
    n = m.node_tree
    n.nodes.clear()
    so, em, tr, mi, co, gr, ma, mp = (n.nodes.new("ShaderNode" + x) for x in ("OutputMaterial", "Emission", "BsdfTransparent", "MixShader", "TexCoord", "TexGradient", "Math", "Mapping"))
    gr.gradient_type = "SPHERICAL"
    mp.inputs["Location"].default_value = (-1, -1, 0)
    mp.inputs["Scale"].default_value = (2, 2, 0)
    n.links.new(co.outputs["UV"], mp.inputs[0])
    n.links.new(mp.outputs[0], gr.inputs[0])
    n.links.new(gr.outputs["Fac"], ma.inputs[0])
    ma.operation, ma.inputs[1].default_value = "POWER", dur
    n.links.new(ma.outputs[0], mi.inputs[0])
    n.links.new(tr.outputs[0], mi.inputs[1])
    n.links.new(em.outputs[0], mi.inputs[2])
    n.links.new(mi.outputs[0], so.inputs[0])
    em.inputs[0].default_value, em.inputs[1].default_value = (*lin(coul), 1), force
    o = panneau(2 * r, 2 * r, m, ou)
    o.visible_shadow = o.visible_diffuse = o.visible_glossy = False
    return o


def fondre(objets, range_=True):
    """Plusieurs volumes en une seule pièce, facile à répéter avec `copie`. La pièce de départ est rangée loin, hors du champ."""
    bpy.context.view_layer.update()
    g = bpy.context.evaluated_depsgraph_get()
    v, f, mats, quoi = [], [], [], []
    for o in objets:
        e = o.evaluated_get(g).to_mesh()
        n = len(v)
        v += [tuple(o.matrix_world @ p.co) for p in e.vertices]
        f += [tuple(n + i for i in p.vertices) for p in e.polygons]
        quoi += [len(mats)] * len(e.polygons)
        mats.append(o.data.materials[0])
        bpy.data.objects.remove(o)
    me = bpy.data.meshes.new("lot")
    me.from_pydata(v, [], f)
    for m in mats:
        me.materials.append(m)
    me.polygons.foreach_set("material_index", quoi)
    me.shade_smooth()
    o = bpy.data.objects.new("lot", me)
    o.location = (0, 300, 0) if range_ else (0, 0, 0)
    bpy.context.scene.collection.objects.link(o)
    return o


def feuille(l, h, m, ou, tourne, creux=0.25, epais=0.012, onde=1.0):
    """Une feuille de papier qui se courbe dans l'air."""
    n = 16
    v = [((i / n - 0.5) * l, (j / n - 0.5) * h, creux * h * (math.sin(math.pi * j / n * onde) - 0.5 + 0.35 * (i / n - 0.5) * (j / n - 0.5) * 4)) for j in range(n + 1) for i in range(n + 1)]
    f = [(j * (n + 1) + i, j * (n + 1) + i + 1, (j + 1) * (n + 1) + i + 1, (j + 1) * (n + 1) + i) for j in range(n) for i in range(n)]
    me = bpy.data.meshes.new("feuille")
    me.from_pydata(v, [], f)
    o = _maille(me, m, ou, tourne, 1.0, True)
    s = o.modifiers.new("e", "SOLIDIFY")
    s.thickness = epais
    return o


def ruban(points, large, m, epais=0.01):
    """Un serpentin : une bande plate qui suit `points`."""
    c = bpy.data.curves.new("ruban", "CURVE")
    c.dimensions, c.extrude, c.bevel_depth, c.resolution_u = "3D", large / 2, epais, 16
    s = c.splines.new("BEZIER")
    s.bezier_points.add(len(points) - 1)
    for b, p in zip(s.bezier_points, points):
        b.co, b.handle_left_type, b.handle_right_type = p, "AUTO", "AUTO"
    c.materials.append(m if isinstance(m, bpy.types.Material) else matiere(m))
    return _poser(bpy.data.objects.new("ruban", c))


def papier(fond=ROSE, encre=ENCRE, lignes=8, lueur=0.0):
    """Une page imprimée vue de loin : des lignes, une colonne plus courte, aucun mot. À mettre sur une `feuille`."""
    m = bpy.data.materials.new("papier")
    m.use_nodes = True
    n = m.node_tree
    b = n.nodes["Principled BSDF"]
    co, se = n.nodes.new("ShaderNodeTexCoord"), n.nodes.new("ShaderNodeSeparateXYZ")
    n.links.new(co.outputs["Generated"], se.inputs[0])

    def k(op, a, v=None):
        o = n.nodes.new("ShaderNodeMath")
        o.operation = op
        for i, x in enumerate((a, v)):
            if x is None:
                continue
            if isinstance(x, (int, float)):
                o.inputs[i].default_value = x
            else:
                n.links.new(x, o.inputs[i])
        return o.outputs[0]

    x, y = se.outputs["X"], se.outputs["Y"]
    et = lambda a, *r: et(k("MULTIPLY", a, r[0]), *r[1:]) if r else a
    lig = k("LESS_THAN", k("FRACT", k("MULTIPLY", y, lignes)), 0.38)
    corps_ = et(lig, k("GREATER_THAN", x, 0.12), k("LESS_THAN", x, 0.88), k("GREATER_THAN", y, 0.1), k("LESS_THAN", y, 0.68))
    titre = et(k("GREATER_THAN", y, 0.76), k("LESS_THAN", y, 0.89), k("GREATER_THAN", x, 0.12), k("LESS_THAN", x, 0.7))
    mx = n.nodes.new("ShaderNodeMixRGB")
    n.links.new(k("MAXIMUM", corps_, titre), mx.inputs[0])
    mx.inputs[1].default_value, mx.inputs[2].default_value = (*lin(fond), 1), (*lin(encre), 1)
    n.links.new(mx.outputs[0], b.inputs["Base Color"])
    b.inputs["Roughness"].default_value = 0.6
    return m
