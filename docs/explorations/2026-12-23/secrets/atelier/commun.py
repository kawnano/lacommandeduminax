"""Ce que partagent les décors des secrets : un cadre au pixel près, des couches qui se superposent, et les pièces qui reviennent (briques, engrenages, tuyaux…).

    /tmp/b3d/bin/python sous_sol.py          # brouillons dans /tmp/decors
    /tmp/b3d/bin/python sous_sol.py fini     # les images dans ../images

Le vocabulaire (matières, volumes, lampes) est celui des affiches : docs/design/affiches-jeux/atelier/studio.py.
Partout ici, 1 unité = 100 px sur le plan y = 0 ; z = 0 est le bas de l'image, x = 0 son milieu.
"""
import os, random, sys, time
ICI = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, os.path.abspath(os.path.join(ICI, "../../../../design/affiches-jeux/atelier")))
from studio import *
from studio import _maille, _poser
from PIL import Image

maille, _poser = _maille, _poser

TMP2 = "/tmp/decors"
ICI = os.path.dirname(os.path.abspath(__file__))  # studio a la sienne
os.makedirs(TMP2, exist_ok=True)
IMAGES = os.path.abspath(os.path.join(ICI, "../images"))


def cadre(large, haut, recul, oeil=None):
    """La caméra regarde droit devant ; le plan y = 0 fait exactement `large` x `haut` unités. `oeil` : sa hauteur."""
    oeil = haut / 2 if oeil is None else oeil
    c = bpy.data.cameras.new("cam")
    c.sensor_fit, c.sensor_width, c.lens = "HORIZONTAL", 36, 36 * recul / large
    if haut > large:
        c.sensor_fit, c.sensor_height, c.lens = "VERTICAL", 36, 36 * recul / haut
    c.shift_y = (haut / 2 - oeil) / max(large, haut)
    c.clip_end = 500
    o = bpy.data.objects.new("cam", c)
    o.location, o.rotation_euler = (0, -recul, oeil), (math.pi / 2, 0, 0)
    bpy.context.scene.collection.objects.link(o)
    bpy.context.scene.camera = o
    return o


def calculer(nom, large, haut, transparent=False, grains=48, brouillon=0.4, qualite=82, maxi=160, seulement=None, sur=1.0, rogne=None):
    """L'image `nom` de `large` x `haut` pixels. `seulement` : les objets vus par la caméra ; les autres continuent de faire de l'ombre.
    `sur` : calculée plus grande puis réduite (petits objets). `rogne` : fonction (image) → image avant de ranger."""
    s = bpy.context.scene
    r, c = s.render, s.cycles
    k = sur if FINI else brouillon * max(1, sur)
    r.resolution_x, r.resolution_y, r.resolution_percentage = round(large * k), round(haut * k), 100
    c.samples = grains if FINI else max(10, grains // 4)
    c.use_adaptive_sampling, c.adaptive_threshold = True, 0.02 if FINI else 0.06
    c.use_denoising, c.denoiser, c.denoising_input_passes, c.denoising_prefilter = True, "OPENIMAGEDENOISE", "RGB_ALBEDO_NORMAL", "ACCURATE" if FINI else "FAST"
    c.max_bounces, c.diffuse_bounces, c.glossy_bounces, c.transmission_bounces, c.transparent_max_bounces, c.volume_bounces = 7, 3, 3, 6, 8, 0
    c.caustics_reflective = c.caustics_refractive = False
    c.sample_clamp_indirect = 5
    r.image_settings.file_format, r.image_settings.color_mode = "PNG", "RGBA" if transparent else "RGB"
    r.film_transparent = transparent
    vus = {}
    if seulement is not None:
        garde = set(seulement)
        for o in s.objects:
            if o.type in ("MESH", "CURVE", "FONT"):
                vus[o] = o.visible_camera
                o.visible_camera = o in garde
    f = r.filepath = f"{TMP2}/{nom}{'-fini' if FINI else ''}.png"
    t = time.time()
    bpy.ops.render.render(write_still=True)
    for o, v in vus.items():
        o.visible_camera = v
    print(f"{f} ({time.time() - t:.0f} s)", flush=True)
    if FINI:
        ranger(f, nom, large, haut, transparent, qualite, maxi, rogne)
    return f


def ranger(f, nom, large, haut, transparent, qualite=82, maxi=160, rogne=None):
    i = Image.open(f).convert("RGBA" if transparent else "RGB")
    if i.size != (large, haut):
        i = i.resize((large, haut), Image.LANCZOS)
    if rogne:
        i = rogne(i)
    p = f"{IMAGES}/{nom}.webp"
    while True:
        i.save(p, quality=qualite, method=6)
        if os.path.getsize(p) < maxi * 1000 or qualite < 50:
            break
        qualite -= 4
    print(f"{p} {i.size} {os.path.getsize(p) // 1000} Ko, qualite {qualite}", flush=True)


def poses(faire):
    """Les objets posés par `faire`."""
    avant = set(bpy.data.objects)
    faire()
    return [o for o in bpy.data.objects if o not in avant]


def groupe(faire, ou=(0, 0, 0), tourne=(0, 0, 0), taille=1.0):
    """Tout ce que `faire` pose, déplacé d'un bloc."""
    l = poses(faire)
    M = Matrix.LocRotScale(Vector(ou), Euler([math.radians(a) for a in tourne]), Vector((taille,) * 3))
    for o in l:
        o.matrix_basis = M @ Matrix.LocRotScale(o.location, o.rotation_euler, o.scale)
    return l


def bois(couleur, fonce=0.72, mat=0.5, vernis=0.15, sens="x", echelle=1.0):
    """Un bois de jouet : des veines larges et douces, dans la longueur `sens`."""
    m = bpy.data.materials.new("bois")
    m.use_nodes = True
    n, b, L = m.node_tree, m.node_tree.nodes["Principled BSDF"], m.node_tree.links.new
    p, mp, t, r, oi, ad = (n.nodes.new("ShaderNode" + x) for x in ("TexCoord", "Mapping", "TexNoise", "ValToRGB", "ObjectInfo", "VectorMath"))
    mp.inputs["Scale"].default_value = [0.35 * echelle if a == sens else 3.2 * echelle for a in "xyz"]
    ad.operation = "ADD"
    L(p.outputs["Object"], ad.inputs[0])
    co = n.nodes.new("ShaderNodeCombineXYZ")
    k = n.nodes.new("ShaderNodeMath")
    k.operation, k.inputs[1].default_value = "MULTIPLY", 37
    L(oi.outputs["Random"], k.inputs[0])
    for i in range(3):
        L(k.outputs[0], co.inputs[i])
    L(co.outputs[0], ad.inputs[1])
    L(ad.outputs[0], mp.inputs[0])
    L(mp.outputs[0], t.inputs["Vector"])
    t.inputs["Scale"].default_value, t.inputs["Detail"].default_value, t.inputs["Distortion"].default_value = 1.6, 3, 0.6
    e = r.color_ramp.elements
    c = lin(couleur)
    e[0].position, e[0].color = 0.38, (*[x * fonce ** 2 for x in c], 1)
    e[1].position, e[1].color = 0.6, (*c, 1)
    L(t.outputs[0], r.inputs[0])
    L(r.outputs[0], b.inputs["Base Color"])
    h = n.nodes.new("ShaderNodeBump")
    h.inputs["Strength"].default_value, h.inputs["Distance"].default_value = 0.25, 0.03
    L(t.outputs[0], h.inputs["Height"])
    L(h.outputs[0], b.inputs["Normal"])
    b.inputs["Roughness"].default_value, b.inputs["Coat Weight"].default_value, b.inputs["Coat Roughness"].default_value = mat, vernis, 0.15
    return m


def mur_de_briques(x0, x1, z0, z1, y, couleurs, l=0.9, h=0.42, joint="#1c1a2a", e=0.4, trou=None, hasard=0.05, bord=0.07, mat=0.8, grain=0.35):
    """Des briques une à une, en quinconce ; `trou(x, z, l)` → vrai : pas de brique ici."""
    ms = [boite((l * 0.95, e, h * 0.9), matiere(c, mat, grain=grain), (0, 500, 0), bord=bord) for c in couleurs]
    demi = [boite((l * 0.45, e, h * 0.9), matiere(c, mat, grain=grain), (0, 500, 0), bord=bord) for c in couleurs]
    rangs, l_ = int((z1 - z0) / h) + 1, []
    for j in range(rangs):
        z = z0 + (j + 0.5) * h
        x = x0 - (l / 2 if j % 2 else 0)
        while x < x1 + l:
            if trou is None or not trou(x, z, l / 2):
                l_.append(copie(random.choice(ms), (x, y + e / 2 + random.uniform(-hasard, hasard), z), (random.uniform(-1.5, 1.5), random.uniform(-0.6, 0.6), random.uniform(-1.5, 1.5))))
            else:  # au bord d'une ouverture, une demie
                for c in (-1, 1):
                    if not trou(x + c * l / 4, z, l / 4):
                        l_.append(copie(random.choice(demi), (x + c * l / 4, y + e / 2 + random.uniform(-hasard, hasard), z)))
            x += l
    return l_


def rond_pts(r, n=48, cx=0.0, cy=0.0, a0=0.0):
    return [(cx + r * math.cos(a0 + math.tau * i / n), cy + r * math.sin(a0 + math.tau * i / n)) for i in range(n)]


def engrenage(r, dents, e, m, ou, tourne=0.0, moyeu=None, fenetres=5, creux=0.17):
    """Une roue dentée face à la caméra ; `r` : jusqu'au bout des dents, `tourne` en degrés."""
    h = min(0.42, math.tau * r / dents * 0.42)
    pts = []
    for i in range(dents):
        a = math.tau * i / dents
        p = math.tau / dents
        for u, rr in ((-0.29, r - h), (-0.17, r), (0.17, r), (0.29, r - h)):
            pts.append((rr * math.cos(a + u * p), rr * math.sin(a + u * p)))
    ri, rm = (r - h) * 0.78, r * 0.3
    trous = []
    for i in range(fenetres):
        a0, a1 = math.tau * i / fenetres + 0.16, math.tau * (i + 1) / fenetres - 0.16
        ext = [(ri * math.cos(a0 + (a1 - a0) * t / 10), ri * math.sin(a0 + (a1 - a0) * t / 10)) for t in range(11)]
        d = 0.16 * 0.8
        inte = [(rm * 1.25 * math.cos(a1 - d - (a1 - a0 - 2 * d) * t / 6), rm * 1.25 * math.sin(a1 - d - (a1 - a0 - 2 * d) * t / 6)) for t in range(7)]
        trous.append(ext + inte)

    def faire():
        forme(pts, e, m, bord=min(0.05, e * 0.3), trous=trous)
        cylindre(rm, e * 1.5, m, tourne=(90, 0, 0), bord=0.05)
        cylindre(rm * 0.55, e * 2.0, moyeu or m, tourne=(90, 0, 0), bord=0.05)
    return groupe(faire, ou, (0, tourne, 0))


def tuyau(points, r, m, coude=0.45, brides=(), mb=None):
    """Un tuyau à coudes ronds, dans le plan du mur ; `brides` : les points où il porte un collier."""
    P = [Vector(p) for p in points]
    pts = [P[0]]
    for a, b, c in zip(P, P[1:], P[2:]):
        k = min(coude, (a - b).length / 2, (c - b).length / 2)
        u, v = b + (a - b).normalized() * k, b + (c - b).normalized() * k
        for t in range(9):
            t /= 8
            pts.append((1 - t) ** 2 * u + 2 * t * (1 - t) * b + t * t * v)
    pts.append(P[-1])
    o = tube([tuple(p) for p in pts], r, m)
    for p, axe in brides:
        cylindre(r * 1.38, r * 0.75, mb or m, p, (0, 90, 0) if axe == "x" else (0, 0, 0) if axe == "z" else (90, 0, 0), bord=0.04)
    return o


def cadran(r, ou, aiguille=40, cadre_="#e8b04a", secteurs=True):
    """Un manomètre : boîtier de laiton, face crème, graduations, aiguille rouge."""
    def faire():
        L = matiere(cadre_, 0.22, metal=0.85)
        cylindre(r * 1.1, 0.34, L, tourne=(90, 0, 0), bord=0.08)
        tore(r, r * 0.13, L, (0, -0.18, 0), (90, 0, 0))
        cylindre(r * 0.95, 0.05, matiere("#fff0cf", 0.5, lueur=0.25), (0, -0.17, 0), (90, 0, 0), bord=0.01)
        for i in range(9):
            a = math.radians(210 - i * 30)
            boite((r * 0.05, 0.03, r * 0.17), "#3a2a3a", (r * 0.74 * math.cos(a), -0.2, r * 0.74 * math.sin(a)), (0, 90 - math.degrees(a), 0), bord=0.005)
        if secteurs:
            tube([(r * 0.52 * math.cos(math.radians(a)), -0.2, r * 0.52 * math.sin(math.radians(a))) for a in range(-28, 34, 4)], r * 0.06, matiere("#e5372c", 0.4))
            tube([(r * 0.52 * math.cos(math.radians(a)), -0.2, r * 0.52 * math.sin(math.radians(a))) for a in range(40, 208, 4)], r * 0.06, matiere("#1fa079", 0.4))
        a = math.radians(aiguille)
        tube([(-r * 0.2 * math.cos(a), -0.24, -r * 0.2 * math.sin(a)), (r * 0.72 * math.cos(a), -0.24, r * 0.72 * math.sin(a))], r * 0.05, matiere("#d3231c", 0.35))
        sphere(r * 0.13, L, (0, -0.25, 0))
    return groupe(faire, ou)


def lampe_nue(ou, fil, force=60, r=0.3, couleur="#ffb648"):
    """Une ampoule au bout de son fil, avec sa douille. `ou` : le centre du verre, `fil` : la hauteur d'accroche."""
    x, y, z = ou
    tube([(x, y, z + r * 1.6), (x, y, fil)], 0.035, matiere("#191521", 0.6))
    cylindre(r * 0.5, r * 0.9, matiere("#e8b04a", 0.25, metal=0.85), (x, y, z + r * 1.45), bord=0.04)
    tour([(0, -r), (r * 0.5, -r * 0.88), (r * 0.87, -r * 0.5), (r, 0), (r * 0.85, r * 0.5), (r * 0.5, r * 0.95), (r * 0.42, r * 1.2)], matiere(couleur, 0.1, lueur=5.0), ou).visible_shadow = False
    return ampoule(ou, force, "#ffb45a", r)


def rond_lueur(couleur, opacite, force=1.0, creux=1.0):
    """Une lueur ronde qui s'efface vers le bord d'un `panneau`."""
    m = bpy.data.materials.new("rond")
    m.use_nodes = True
    n = m.node_tree
    n.nodes.clear()
    s, e, t, mel, g, p, mp, k, q = (n.nodes.new("ShaderNode" + x) for x in ("OutputMaterial", "Emission", "BsdfTransparent", "MixShader", "TexGradient", "TexCoord", "Mapping", "Math", "Math"))
    g.gradient_type = "SPHERICAL"
    mp.inputs["Location"].default_value, mp.inputs["Scale"].default_value = (-1, -1, 0), (2, 2, 2)
    k.operation, k.inputs[1].default_value, q.operation, q.inputs[1].default_value = "POWER", creux, "MULTIPLY", opacite
    e.inputs[0].default_value, e.inputs[1].default_value = (*lin(couleur), 1), force
    for x, y in ((p.outputs["UV"], mp.inputs[0]), (mp.outputs[0], g.inputs[0]), (g.outputs[1], k.inputs[0]), (k.outputs[0], q.inputs[0]), (q.outputs[0], mel.inputs[0]), (t.outputs[0], mel.inputs[1]), (e.outputs[0], mel.inputs[2]), (mel.outputs[0], s.inputs[0])):
        n.links.new(x, y)
    return m


def halo(ou, r, couleur="#ffb45a", opacite=0.5, creux=1.8):
    o = panneau(r * 2, r * 2, rond_lueur(couleur, opacite, 1.0, creux), ou)
    o.visible_shadow = o.visible_diffuse = o.visible_glossy = False
    return o


def repere(lignes):
    """Un repère en pixels à reporter dans REPERES.md."""
    print("REPERE", lignes, flush=True)
