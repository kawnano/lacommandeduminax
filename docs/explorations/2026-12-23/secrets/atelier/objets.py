"""Les objets : ceux de l'arrière-boutique (420 x 420, posés, même lumière) et les petits à part. `objets.py [noms…] [fini]`."""
from commun import *
from studio import _poser

LAITON = lambda: matiere("#f5a52c", 0.26, metal=0.65, lueur=0.04)


def plateau(pente_=22, vise=0.95, recul=13, focale=100):
    """La lumière et l'angle communs aux objets de l'arrière-boutique ; le sol ne garde que l'ombre."""
    scene("#7f6a9a", 0.5)
    a = math.radians(pente_)
    c = camera((0, -recul * math.cos(a), vise + recul * math.sin(a)), (0, 0, vise), focale)
    c.data.sensor_fit, c.data.sensor_width, c.data.sensor_height = "HORIZONTAL", 27, 27
    s = panneau(30, 30, "#8a7a9a", (0, 0, 0), (0, 0, 0))
    s.is_shadow_catcher = True
    zone((-3.6, -4.6, 6.2), (0, 0, 0.9), 520, "#ffe8c8", 2.2)
    zone((5, -4, 2.6), (0, 0, 0.9), 130, "#b9a4ff", 3)
    zone((2.6, 4.2, 4.6), (0, 0, 1.0), 360, "#ffcf9a", 1.8)
    zone((-4, 3, 2.4), (0, 0, 1.0), 120, "#7fe0d0", 1.8)


def ombre_douce(i):
    """L'ombre s'efface avant le bord de l'image : aucun cadre ne se devine."""
    a = np.asarray(i).astype(float)
    h, w = a.shape[:2]
    y, x = np.mgrid[0:h, 0:w]
    b = np.minimum(np.minimum(x, w - 1 - x) / (w * 0.13), np.minimum(y, h - 1 - y) / (h * 0.13)).clip(0, 1)
    b = b * b * (3 - 2 * b)
    al = a[..., 3] / 255
    plein = ((al - 0.88) / 0.11).clip(0, 1)
    a[..., 3] = (al * plein + ((al - 0.03) / 0.97).clip(0, 1) * b * (1 - plein)) * 255
    return Image.fromarray(a.round().astype(np.uint8))


def ranger_objet(nom, w=420, h=420, grains=56, maxi=40, sur=1.5, brouillon=0.6):
    calculer(nom, w, h, True, grains=grains, maxi=maxi, sur=sur, brouillon=brouillon, qualite=86, rogne=ombre_douce if nom.startswith("o-") else None)


def ebrecher(o, eclats):
    """Des éclats en moins : chaque boule (centre, rayon) mord dans l'objet."""
    for c, r in eclats:
        bm = bmesh.new()
        bmesh.ops.create_icosphere(bm, subdivisions=1, radius=r)
        me = bpy.data.meshes.new("e")
        bm.to_mesh(me)
        bm.free()
        k = _poser_cache(me, c)
        b = o.modifiers.new("eclat", "BOOLEAN")
        b.object, b.operation, b.solver = k, "DIFFERENCE", "EXACT"
    d = o.modifiers.new("doux", "BEVEL")
    d.width, d.segments, d.limit_method, d.angle_limit = 0.045, 3, "ANGLE", math.radians(20)


def _poser_cache(me, c):
    k = bpy.data.objects.new("e", me)
    k.location, k.rotation_euler = c, [random.uniform(0, 6) for _ in range(3)]
    k.hide_render = True
    bpy.context.scene.collection.objects.link(k)
    return k


# ---------------------------------------------------------------- l'arrière-boutique
def pierre(clair, fonce):
    """Une pierre taillée : des taches larges, des creux, rien qui file comme du bois."""
    m = bpy.data.materials.new("pierre")
    m.use_nodes = True
    n, b, L = m.node_tree, m.node_tree.nodes["Principled BSDF"], m.node_tree.links.new
    p, t, v, r, h = (n.nodes.new("ShaderNode" + x) for x in ("TexCoord", "TexNoise", "TexNoise", "ValToRGB", "Bump"))
    t.inputs["Scale"].default_value, t.inputs["Detail"].default_value = 2.2, 4
    v.inputs["Scale"].default_value, v.inputs["Detail"].default_value = 7, 3
    e = r.color_ramp.elements
    e[0].position, e[0].color, e[1].position, e[1].color = 0.36, (*lin(fonce), 1), 0.62, (*lin(clair), 1)
    for x in (t, v):
        L(p.outputs["Object"], x.inputs["Vector"])
    L(t.outputs[0], r.inputs[0])
    L(r.outputs[0], b.inputs["Base Color"])
    L(v.outputs[0], h.inputs["Height"])
    h.inputs["Strength"].default_value, h.inputs["Distance"].default_value = 0.4, 0.12
    L(h.outputs[0], b.inputs["Normal"])
    b.inputs["Roughness"].default_value = 0.7
    return m


def o_brique():
    random.seed(3)
    plateau(vise=0.72)

    def brique():
        m = pierre("#86c25e", "#5a9a4a")
        o = boite((2.75, 1.35, 1.3), m, (0, 0, 0.65), bord=0)
        ebrecher(o, [((1.4, -0.7, 1.36), 0.5), ((-1.46, -0.72, 0.0), 0.44), ((-0.45, -0.86, 1.46), 0.36), ((1.45, 0.62, 1.4), 0.36), ((0.1, -0.82, -0.08), 0.26), ((-1.5, 0.2, 1.42), 0.36), ((-1.44, -0.76, 1.36), 0.2)])
        for x, y, z, r in ((0.2, -0.68, 0.98, 0.07), (-0.95, -0.68, 0.24, 0.06), (-1.12, -0.68, 0.85, 0.05)):  # les coups de ciseau
            sphere(r, matiere("#4d8a3a", 0.85), (x, y, z), taille=(1.6, 0.25, 0.7))
        # une couronne en creux : la marque du Roi
        forme([(-0.26, -0.17), (0.26, -0.17), (0.32, 0.2), (0.14, 0.02), (0, 0.27), (-0.14, 0.02), (-0.32, 0.2)], 0.07, matiere("#a6dc7a", 0.6), (-0.52, -0.69, 0.58), bord=0.025, taille=1.25)
        # la ficelle et l'étiquette
        f = matiere("#f1dcb0", 0.8)
        for dy in (0, 0.07):
            tube([(0.62 + dy, -0.71, 0), (0.62 + dy, -0.71, 1.33), (0.62 + dy, 0.71, 1.33), (0.62 + dy, 0.71, 0)], 0.032, f)
        for c in (-1, 1):
            tube([(0.65, -0.72, 1.36), (0.65 + c * 0.22, -0.78, 1.55), (0.65 + c * 0.34, -0.8, 1.42), (0.65, -0.72, 1.36)], 0.032, f, lisse=True)
        tube([(0.66, -0.74, 1.34), (0.72, -0.88, 1.05), (0.78, -0.86, 0.88)], 0.025, f, lisse=True)
        t = [(-0.3, -0.42), (0.3, -0.42), (0.3, 0.2), (0.15, 0.38), (-0.15, 0.38), (-0.3, 0.2)]
        forme(t, 0.05, matiere("#fff4dc", 0.6), (0.8, -0.84, 0.6), (84, -8, 6), 0.02, trous=[rond_pts(0.055, 20, 0, 0.24)])
    groupe(brique, tourne=(0, 0, -20), taille=1.02)
    ranger_objet("o-brique")


def o_slip():
    plateau(vise=1.05)

    def slip():
        velours, or_ = matiere("#5b2fa0", 0.8), LAITON()
        boite((2.7, 1.9, 0.34), velours, (0, 0.1, 0.27), bord=0.14)
        boite((2.8, 2.0, 0.12), or_, (0, 0.1, 0.1), bord=0.05)
        # le pupitre de velours
        forme([(-1.12, 0), (1.12, 0)] + [(1.12 * math.copysign(abs(math.cos(t)) ** 0.6, math.cos(t)), 1.25 + 0.8 * math.sin(t) ** 0.6) for t in np.linspace(0, math.pi, 41)], 0.3, velours, (0, 0.42, 0.36), (72, 0, 0), 0.12)
        boite((2.0, 0.2, 0.16), or_, (0, -0.32, 0.5), bord=0.06)

        def tissu():
            b = matiere("#f7f5ff", 0.7)
            jambe = lambda c: [(c * (0.86 - 0.58 * math.sin(math.pi / 2 * t / 12)), 0.62 - 0.62 * (1 - math.cos(math.pi / 2 * t / 12)) - 0.02 * t / 12) for t in range(13)]
            d = jambe(1)
            g = jambe(-1)[::-1]
            forme([(-0.84, 1.2), (-0.93, 0.95), (-0.95, 0.72)] + g[::-1] + [(-0.26, -0.12), (0.26, -0.12)] + d[::-1] + [(0.95, 0.72), (0.93, 0.95), (0.84, 1.2)], 0.34, b, (0, 0, 0), bord=0.15)
            r = matiere("#e2312c", 0.5)
            boite((2.04, 0.46, 0.34), r, (0, 0, 1.22), bord=0.12)
            for z in (1.15, 1.29):
                boite((2.05, 0.47, 0.04), matiere("#fff3ea", 0.6), (0, 0, z), bord=0.015)
            for c in (-1, 1):
                p = jambe(c)
                tube([(x, -0.13, z) for x, z in p], 0.055, r)
            # la poche devant et ses coutures
            tube([(-0.2, -0.185, 1.05), (-0.22, -0.2, 0.6), (-0.1, -0.2, 0.2), (0.0, -0.19, 0.02)], 0.022, matiere("#c9c4e6", 0.7), lisse=True)
            tube([(0.2, -0.185, 1.05), (0.24, -0.2, 0.7), (0.12, -0.2, 0.42), (-0.17, -0.2, 0.42)], 0.022, matiere("#c9c4e6", 0.7), lisse=True)
        groupe(tissu, (0, 0.02, 0.72), (-18, 0, 0), 0.98)
    groupe(slip, tourne=(0, 0, -14), taille=0.97)
    ranger_objet("o-slip")


def verre(teinte="#dff6ff", force=0.16):
    """Un verre de jouet : presque transparent, brillant sur les bords. Il reste transparent dans l'image."""
    m = bpy.data.materials.new("verre")
    m.use_nodes = True
    n = m.node_tree
    n.nodes.clear()
    s, t, g, mel, lw, k = (n.nodes.new("ShaderNode" + x) for x in ("OutputMaterial", "BsdfTransparent", "BsdfPrincipled", "MixShader", "LayerWeight", "MapRange"))
    g.inputs["Base Color"].default_value = (*lin(teinte), 1)
    g.inputs["Roughness"].default_value = 0.06
    lw.inputs["Blend"].default_value = 0.35
    k.inputs[1].default_value, k.inputs[2].default_value, k.inputs[3].default_value, k.inputs[4].default_value = 0.1, 1.0, force, 0.85
    L = n.links.new
    L(lw.outputs["Facing"], k.inputs[0])
    L(k.outputs[0], mel.inputs[0])
    L(t.outputs[0], mel.inputs[1])
    L(g.outputs[0], mel.inputs[2])
    L(mel.outputs[0], s.inputs[0])
    return m


def o_bocal():
    random.seed(5)
    plateau(vise=1.22)
    o = tour([(0, 0.03), (0.75, 0.03), (0.92, 0.1), (1.0, 0.3), (1.0, 1.45), (0.93, 1.7), (0.72, 1.88), (0.68, 1.95), (0.68, 2.08), (0.74, 2.12), (0.74, 2.2), (0.66, 2.22)], verre())
    o.visible_shadow = False
    tour([(0, 0.02), (0.8, 0.02), (0.93, 0.12), (0.9, 0.2), (0, 0.16)], matiere("#bfe6f2", 0.1, alpha=0.55))
    tore(0.72, 0.055, matiere("#e6fbff", 0.08, alpha=0.75), (0, 0, 2.16))
    # le bouchon
    lg = matiere("#d29a5c", 0.8, grain=0.8)
    tour([(0, 1.95), (0.6, 1.95), (0.72, 2.5), (0.68, 2.58), (0, 2.6)], lg, bord=0.03)
    for i in range(16):
        a, h = random.uniform(-2.9, -0.2), random.uniform(2.26, 2.5)
        sphere(0.03, "#8f5c30", (0.69 * math.cos(a), 0.69 * math.sin(a), h), taille=(1.3, 1.3, 0.7))
    # la ficelle
    f = matiere("#f3dcae", 0.8)
    for z in (1.98, 2.045):
        tore(0.735, 0.036, f, (0, 0, z))
    for c in (-1, 1):
        tube([(0.1, -0.76, 2.0), (0.1 + c * 0.26, -0.86, 2.14), (0.1 + c * 0.36, -0.88, 1.96), (0.1, -0.78, 1.99)], 0.034, f, lisse=True)
        tube([(0.1, -0.78, 1.99), (0.1 + c * 0.1, -0.92, 1.8), (0.1 + c * 0.17, -1.02, 1.56)], 0.034, f, lisse=True)
    sphere(0.07, f, (0.1, -0.79, 2.0))
    # le nuage
    m = matiere("#eef0ff", 0.9, lueur=0.28)
    for x, y, z, r in ((0, 0, 0.92, 0.42), (-0.42, 0.02, 0.8, 0.3), (0.42, -0.02, 0.82, 0.32), (0.18, -0.12, 1.16, 0.3), (-0.2, -0.05, 1.12, 0.27), (0, -0.22, 0.76, 0.3), (-0.62, 0, 0.7, 0.18), (0.64, 0, 0.72, 0.19), (0.24, -0.28, 0.78, 0.24), (-0.26, -0.26, 0.78, 0.23)):
        sphere(r, m, (x, y, z), taille=(1, 0.9, 0.92))
    for x, y, z, r in ((-0.45, -0.3, 1.45, 0.07), (0.5, -0.25, 1.42, 0.09), (0.1, -0.4, 0.4, 0.08), (-0.5, -0.4, 0.42, 0.055), (0.55, -0.35, 0.4, 0.05)):
        sphere(r, m, (x, y, z))
    ampoule((0, -0.3, 1.5), 7, "#d8e0ff", 0.3)
    ranger_objet("o-bocal", grains=80)


CARTON = lambda: matiere("#cf9558", 0.75, grain=0.15)


def boite_carton(ouverte):
    plateau(vise=0.98 if not ouverte else 1.05)
    l, p, h, e = 2.2, 1.9, 1.75, 0.07
    c, c2 = CARTON(), matiere("#b47c42", 0.8, grain=0.15)
    ruban = matiere("#f6d79a", 0.35, vernis=0.4)

    def faire():
        if ouverte:
            for s in (-1, 1):
                boite((l, e, h), c, (0, s * (p / 2 - e / 2), h / 2), bord=0.03)
                boite((e, p, h), c, (s * (l / 2 - e / 2), 0, h / 2), bord=0.03)
            boite((l - 0.1, p - 0.1, e), matiere("#5e3a1e", 0.9), (0, 0, e), bord=0)
            q = p / 2 - 0.04
            for s, a in ((-1, 170), (1, 66)):  # les rabats longs
                groupe(lambda: boite((l - 0.05, q, e), c2 if s < 0 else c, (0, q / 2, 0), bord=0.03), (0, s * (p / 2 - 0.03), h), (a if s < 0 else a, 0, 0))
            for s, a in ((-1, -148), (1, -30)):
                groupe(lambda: boite((q, p - 0.1, e), c, (q / 2, 0, 0), bord=0.03), (s * (l / 2 - 0.03), 0, h), (0, a, 0))
            ampoule((0, 0, 0.9), 26, "#ffcf6a", 0.3)
            for x, y, z, r in ((-0.35, -0.1, 2.15, 0.055), (0.3, 0.1, 2.45, 0.075), (0.05, -0.2, 2.75, 0.045), (0.55, -0.1, 2.05, 0.04)):
                sphere(r, matiere("#ffd86a", lueur=3), (x, y, z))
        else:
            boite((l, p, h), c, (0, 0, h / 2), bord=0.06)
            for s in (-1, 1):
                boite((l - 0.02, p / 2 - 0.015, e), c, (0, s * p / 4, h + 0.02), bord=0.025)
            boite((l + 0.02, 0.46, 0.03), ruban, (0, 0, h + 0.065), bord=0.012)
            for s in (-1, 1):
                boite((0.03, 0.46, 0.55), ruban, (s * (l / 2 + 0.01), 0, h - 0.2), bord=0.012)
        texte("?", matiere("#e2312c", 0.35, vernis=0.5), 4.2 if not ouverte else 3.4, 0.16, "bungee", (0, -p / 2 - 0.06, h * (0.49 if not ouverte else 0.42)), bord=0.035)
    groupe(faire, tourne=(0, 0, -24), taille=1.0 if not ouverte else 0.78)
    ranger_objet("o-boite-ouverte" if ouverte else "o-boite")


def bouton(couleur, enfonce=False, r=1.0):
    """Le bouton du site : même profil que celui de `docs/design/bouton-inutile/maquette/modele/faire.mjs`."""
    s = matiere("#3a3150", 0.5, vernis=0.15)
    tour([(0, 0), (0.92, 0), (0.99, 0.03), (1.02, 0.1), (1.02, 0.4), (0.99, 0.47), (0.92, 0.5), (0, 0.5)], s)
    tore(0.74, 0.08, LAITON(), (0, 0, 0.51))
    for i in range(4):
        a = math.pi / 4 + i * math.pi / 2
        sphere(0.055, LAITON(), (0.9 * math.cos(a), 0.9 * math.sin(a), 0.5), taille=(1, 1, 0.75))
    b = 0.12 if not enfonce else -0.1
    z0 = 0.32 + b
    p = [(0.655, 0.3), (0.655, z0 + 0.12)] + [(0.655 * math.cos(t), z0 + 0.12 + 0.52 * math.sin(t)) for t in np.linspace(0.02, math.pi / 2, 24)]
    tour(p, matiere(couleur, 0.12, vernis=1.0, lueur=0.06))


def o_bouton():
    plateau(pente_=26, vise=0.62)
    groupe(lambda: bouton("#17b04a"), taille=1.42)
    ranger_objet("o-bouton")


def paille(n, graine):
    """Le nid : des brins courbes, en couronne."""
    random.seed(graine)
    for m, k in ((matiere("#f2c14e", 0.6), 0), (matiere("#d99a2e", 0.65), 1), (matiere("#ffdc7a", 0.6), 2)):
        c = bpy.data.curves.new("paille", "CURVE")
        c.dimensions, c.bevel_depth, c.bevel_resolution, c.use_fill_caps = "3D", 0.032, 3, True
        for _ in range(n // 3):
            a = random.uniform(0, math.tau)
            z = random.uniform(0.06, 0.62)
            r = 1.02 + 0.32 * math.sin(math.pi * min(1, z / 0.7)) * random.uniform(0.2, 1.1) + random.uniform(-0.12, 0.05)
            long = random.uniform(0.5, 1.15)
            dz, dr = random.uniform(-0.2, 0.22), random.uniform(-0.16, 0.2)
            s = c.splines.new("POLY")
            s.points.add(6)
            for i, p in enumerate(s.points):
                t = i / 6 - 0.5
                q = a + t * long
                rr = r + dr * t * 2 + 0.05 * math.cos(t * 6)
                p.co = (rr * math.cos(q), rr * math.sin(q), max(0.04, z + dz * t * 2), 1)
        c.materials.append(m)
        _poser(bpy.data.objects.new("paille", c))
    tour([(0, 0.03), (1.05, 0.03), (1.2, 0.2), (1.15, 0.42), (0.9, 0.5), (0.6, 0.25), (0, 0.15)], matiere("#a86f1e", 0.9))


def oeuf(fele):
    plateau(vise=0.98)
    paille(620, 6)
    H_, R_ = 2.05, 0.92

    def rayon(t):  # t de 0 (bas) à 1 (haut)
        a = math.pi * t
        return R_ * math.sin(a) * (1 - 0.16 * math.cos(math.pi * (1 - t)))
    haut = lambda t: 0.28 + H_ * (1 - math.cos(math.pi * t)) / 2
    m = matiere("#1fc4bd", 0.28, vernis=0.6)
    tour([(max(rayon(i / 40), 0), haut(i / 40)) for i in range(41)], m)
    random.seed(12)

    def sur_oeuf(a, t, d=0.0):
        r = rayon(t) + d
        return Vector((r * math.cos(a), r * math.sin(a), haut(t)))

    def normale(a, t):
        u, v = sur_oeuf(a, t + 0.01) - sur_oeuf(a, t - 0.01), sur_oeuf(a + 0.01, t) - sur_oeuf(a - 0.01, t)
        n = v.cross(u).normalized()
        return n if n.dot(sur_oeuf(a, t) - Vector((0, 0, haut(0.5)))) > 0 else -n
    fissure = [(-2.8, 0.55), (-2.55, 0.6), (-2.42, 0.54), (-2.15, 0.62), (-2.05, 0.57), (-1.86, 0.64), (-1.5, 0.555), (-1.24, 0.66), (-1.14, 0.61), (-0.86, 0.71), (-0.74, 0.65), (-0.45, 0.72), (-0.3, 0.69)]
    faites = 0
    while faites < 34:  # les taches
        a, t = random.uniform(-3.2, 0.1), random.uniform(0.2, 0.93)
        if fele and 0.5 < t < 0.76:
            continue
        r = random.uniform(0.03, 0.095)
        o = sphere(r, matiere(random.choice(("#0b7f86", "#0d6f7c", "#c8fff2")), 0.35, vernis=0.4), tuple(sur_oeuf(a, t)))
        o.rotation_euler = normale(a, t).to_track_quat("Z", "Y").to_euler()
        o.scale = (1, random.uniform(0.75, 1), 0.12)
        faites += 1
    if fele:
        lum, nuit = matiere("#050300", 0.9).copy(), matiere("#075a60", 0.6)
        b = lum.node_tree.nodes["Principled BSDF"]
        b.inputs["Emission Color"].default_value, b.inputs["Emission Strength"].default_value = (*lin("#ffc21a"), 1), 1.5

        def trait(pts, r, m, d):
            fin = []
            for (a0, t0), (a1, t1) in zip(pts, pts[1:]):
                fin += [(a0 + (a1 - a0) * k / 6, t0 + (t1 - t0) * k / 6) for k in range(6)]
            fin.append(pts[-1])
            o = tube([tuple(sur_oeuf(a, t, d)) for a, t in fin], r, m)
            for i, p in enumerate(o.data.splines[0].points):
                p.radius = max(0.15, min(1, min(i, len(fin) - 1 - i) / 9))
        branches = ([(-1.5, 0.555), (-1.6, 0.48), (-1.42, 0.42), (-1.5, 0.35)], [(-1.24, 0.66), (-1.1, 0.75), (-1.2, 0.82)], [(-2.15, 0.62), (-2.25, 0.7)], [(-0.86, 0.71), (-0.8, 0.8)])
        for pts in (fissure, *branches):
            trait(pts, 0.075 if pts is fissure else 0.05, nuit, -0.022)
            trait(pts, 0.048 if pts is fissure else 0.028, lum, 0.012)
        # l'éclat qui manque, au milieu : la lumière sort
        def morceau(pts, m, d, e):
            v = [tuple(sur_oeuf(a, t, d)) for a, t in pts]
            me = bpy.data.meshes.new("m")
            g = sum((Vector(x) for x in v), Vector()) / len(v)
            g += normale(-1.55, 0.64) * 0.04
            me.from_pydata([tuple(g)] + v, [], [(0, i + 1, (i + 1) % len(v) + 1) for i in range(len(v))])
            o = maille(me, m, (0, 0, 0), (0, 0, 0), 1, False)
            s = o.modifiers.new("e", "SOLIDIFY")
            s.thickness = e
            return o
        trou = [(-1.86, 0.64), (-1.68, 0.6), (-1.5, 0.555), (-1.36, 0.615), (-1.24, 0.66), (-1.36, 0.71), (-1.42, 0.78), (-1.62, 0.735), (-1.76, 0.755), (-1.78, 0.69)]
        morceau(trou, nuit, 0.0, 0.02)
        gx = sum(a for a, _ in trou) / len(trou), sum(t for _, t in trou) / len(trou)
        morceau([(gx[0] + (a - gx[0]) * 0.8, gx[1] + (t - gx[1]) * 0.8) for a, t in trou], lum, 0.02, 0.02)
        n = normale(*gx)
        ampoule(tuple(sur_oeuf(*gx) + n * 0.5), 12, "#ffc83a", 0.15)
        g = sur_oeuf(*gx) + Vector((0, -0.35, 0.1))
        halo(tuple(g), 0.75, "#ffc83a", 0.5, 1.6)
        # les éclats de coquille tombés sur la paille
        for x, y, z, r, t in ((0.62, -1.18, 0.66, 0.15, (20, 30, 10)), (0.28, -1.32, 0.56, 0.1, (-15, 20, 70)), (-0.72, -1.15, 0.64, 0.11, (25, -20, 40))):
            forme([(r, 0), (0.1 * r, 0.9 * r), (-r, 0.35 * r), (-0.6 * r, -0.8 * r), (0.4 * r, -0.7 * r)], 0.05, m, (x, y, z), t, 0.015)
    ranger_objet("o-oeuf-fele" if fele else "o-oeuf")


# ---------------------------------------------------------------- les petits objets à part
def bouton_rouge(enfonce):
    scene("#cfcbe6", 0.55)
    a = math.radians(36)
    c = camera((0, -13 * math.cos(a), 0.42 + 13 * math.sin(a)), (0, 0, 0.42), 100)
    c.data.sensor_fit, c.data.sensor_width, c.data.sensor_height = "HORIZONTAL", 29, 29
    zone((-3, -4, 6.5), (0, 0, 0.4), 420, "#fff2e0", 1.8)
    zone((4, -3, 3), (0, 0, 0.4), 90, "#c9b8ff", 3)
    zone((1, 5, 4), (0, 0, 0.4), 220, "#ffe0c0", 2)
    groupe(lambda: bouton("#f0201c", enfonce), (0, 0, 0.12), taille=1.0)
    n = 20
    for i in range(n):  # la couronne jaune et noire, en biais
        a0, a1 = math.tau * i / n, math.tau * (i + 1) / n
        v, f = [], []
        k = 5
        for j in range(k + 1):
            t = a0 + (a1 - a0) * j / k
            for r, z, d in ((1.1, 0.0, 0), (1.52, 0.0, 0), (1.56, 0.05, 0.0), (1.56, 0.27, 0.13), (1.5, 0.33, 0.15), (1.12, 0.33, 0.15), (1.08, 0.28, 0.12)):
                v.append((r * math.cos(t + d), r * math.sin(t + d), z))
        for j in range(k):
            for q in range(7):
                f.append((j * 7 + q, (j + 1) * 7 + q, (j + 1) * 7 + (q + 1) % 7, j * 7 + (q + 1) % 7))
        me = bpy.data.meshes.new("bande")
        me.from_pydata(v, [], f)
        maille(me, matiere("#ffc414" if i % 2 else "#1d1a26", 0.35, vernis=0.4), (0, 0, 0), (0, 0, 0), 1)
    acier = matiere("#dfe5f2", 0.25, metal=0.55)
    P = 8
    for i in range(P):  # la petite barrière
        t = math.tau * (i + 0.5) / P
        x, y = 1.33 * math.cos(t), 1.33 * math.sin(t)
        cylindre(0.045, 0.5, acier, (x, y, 0.5), bord=0.01)
        sphere(0.085, matiere("#f0201c", 0.25, vernis=0.6), (x, y, 0.8))
    tore(1.33, 0.032, acier, (0, 0, 0.66))
    ranger_objet("bouton-rouge-bas" if enfonce else "bouton-rouge", 264, 220, grains=80, maxi=30, sur=2, brouillon=1)


def pancarte():
    random.seed(1)
    scene("#d8d0ea", 0.55)
    cadre(8, 6, 24, 3.4)
    zone((-4, -8, 9), (0, 0, 3), 900, "#fff0d8", 3)
    zone((6, -7, 3), (0, 0, 3), 200, "#c9b8ff", 3)
    zone((2, 5, 7), (0, 0, 3), 260, "#ffe0b0", 2)
    p = bois("#a8662f", 0.75, 0.55, 0.1, "z")
    forme([(-0.32, 0.55), (0, 0.06), (0.32, 0.55), (0.32, 5.35), (0.2, 5.62), (-0.2, 5.62), (-0.32, 5.35)], 0.34, p, (0, 0.38, 0), bord=0.07)
    m = bois("#dba05a", 0.86, 0.55, 0.12, "x")
    for i, (z, x0, x1) in enumerate(((4.62, -3.55, 3.5), (3.57, -3.42, 3.62), (2.52, -3.6, 3.4))):
        d = 0.5
        g = [(x0 + 0.1, z - d + 0.02), (x1 - 0.06, z - d + 0.02), (x1, z - 0.15), (x1 - 0.14, z + 0.12), (x1 - 0.02, z + d - 0.03), (x0 + 0.05, z + d - 0.03), (x0, z + 0.1), (x0 + 0.13, z - 0.12)]
        forme(g, 0.32, m, (0, 0, 0), (90, (-0.5, 0.4, -0.3)[i], 0), 0.08)
    fer = matiere("#4a5270", 0.35, metal=0.6)
    for z in (4.72, 2.42):
        for x in (-3.05, 3.05):
            sphere(0.12, fer, (x, -0.17, z), taille=(1, 0.5, 1))
    ranger_objet("pancarte", 400, 300, maxi=30, sur=1.5, brouillon=1)


def boule_de_neige():
    scene("#c3d0f5", 0.7)
    cadre(4, 4, 14)
    zone((-3, -5, 6), (0, 0, 2), 300, "#fff6ea", 1.6)
    zone((4, -3, 0.5), (0, 0, 2), 70, "#8fb0ff", 2)
    zone((2, 4, 5), (0, 0, 2), 200, "#ffffff", 2)
    random.seed(4)
    bm = bmesh.new()
    bmesh.ops.create_icosphere(bm, subdivisions=6, radius=1.68)
    B = [(Vector([random.gauss(0, 1) for _ in range(3)]).normalized(), random.uniform(0.25, 0.6), random.uniform(-0.07, 0.09)) for _ in range(46)]
    for v in bm.verts:
        d = v.co.normalized()
        h = sum(k * math.exp(-((d - n).length / l) ** 2) for n, l, k in B)
        v.co *= 1 + h * 0.62
    me = bpy.data.meshes.new("neige")
    bm.to_mesh(me)
    bm.free()
    m = matiere("#f4f7ff", 0.85, grain=0.55)
    m.node_tree.nodes["Principled BSDF"].inputs["Subsurface Weight"].default_value = 0.25
    m.node_tree.nodes["Principled BSDF"].inputs["Subsurface Radius"].default_value = (0.3, 0.45, 0.8)
    maille(me, m, (0, 0, 2), (0, 0, 0), 1)
    ranger_objet("boule-de-neige", 200, 200, maxi=20, sur=2, brouillon=1)


def piece(pile):
    scene("#fff2d0", 0.5)
    cadre(6, 6, 20)
    zone((-4, -7, 8), (0, 0, 3), 620, "#ffffff", 2.0)
    zone((5, -6, 0), (0, 0, 3), 150, "#ffd890", 3)
    zone((0, -14, 3), (0, 0, 3), 110, "#fff6e0", 5)
    o1, o2 = matiere("#ffbe1a", 0.27, metal=0.5, lueur=0.07, vernis=0.3), matiere("#ffd84a", 0.24, metal=0.45, lueur=0.1, vernis=0.4)
    f = matiere("#ec9f0c", 0.4, metal=0.45, lueur=0.05)

    def faire():
        n = 72  # la tranche cannelée
        forme([(2.86 * (1 - 0.012 * (i % 2)) * math.cos(math.tau * i / (2 * n)), 2.86 * (1 - 0.012 * (i % 2)) * math.sin(math.tau * i / (2 * n))) for i in range(2 * n)], 0.5, o1, bord=0.06)
        tour([(2.42, 0), (2.44, 0.1), (2.52, 0.17), (2.68, 0.17), (2.78, 0.1), (2.8, 0)], o1, (0, -0.24, 0), (90, 0, 0), cotes=120)
        cylindre(2.42, 0.06, f, (0, -0.25, 0), (90, 0, 0), bord=0.01, cotes=128)
        tore(2.2, 0.035, o2, (0, -0.28, 0), (90, 0, 0))
        for i in range(32):
            a = math.tau * (i + 0.5) / 32
            sphere(0.06, o2, (2.31 * math.cos(a), -0.28, 2.31 * math.sin(a)), taille=(1, 0.8, 1))
        if not pile:
            texte("M", o2, 9.0, 0.3, "bungee", (0, -0.32, 0.0), bord=0.08)
        else:  # la sonnette de comptoir
            d = [(1.18 * math.cos(math.pi * t / 30), 1.12 * math.sin(math.pi * t / 30) ** 0.85) for t in range(31)]
            y = -0.4
            forme([(x, z - 0.32) for x, z in d], 0.36, o2, (0, y, 0), bord=0.16)
            forme([(-1.42, -0.86), (1.42, -0.86), (1.42, -0.5), (1.3, -0.4), (-1.3, -0.4), (-1.42, -0.5)], 0.36, o2, (0, y, 0), bord=0.1)
            boite((0.2, 0.3, 0.3), o2, (0, y, 0.92), bord=0.05)
            sphere(0.25, o2, (0, y, 1.12), taille=(1.15, 0.8, 0.8))
            tube([(-0.72, y - 0.19, 0.0), (-0.62, y - 0.19, 0.28), (-0.4, y - 0.19, 0.48)], 0.05, matiere("#fff0b8", 0.2, lueur=0.3), lisse=True)
            for c in (-1, 1):  # elle sonne
                for r in (0.0, 0.32):
                    tube([(c * (1.42 + r + 0.1 * math.cos(math.radians(a))), -0.3, 0.55 + (0.3 + r * 0.6) * math.sin(math.radians(a))) for a in range(-50, 51, 10)], 0.055, o2, lisse=True)
    groupe(faire, (0, 0, 3), (0, 0, 0))
    ranger_objet("piece-pile" if pile else "piece", 300, 300, maxi=35, sur=1.5, brouillon=1)


TOUS = {"o-brique": o_brique, "o-slip": o_slip, "o-bocal": o_bocal, "o-boite": lambda: boite_carton(False), "o-boite-ouverte": lambda: boite_carton(True), "o-bouton": o_bouton, "o-oeuf": lambda: oeuf(False), "o-oeuf-fele": lambda: oeuf(True),
        "bouton-rouge": lambda: bouton_rouge(False), "bouton-rouge-bas": lambda: bouton_rouge(True), "pancarte": pancarte, "boule-de-neige": boule_de_neige, "piece": lambda: piece(False), "piece-pile": lambda: piece(True)}
for nom in [a for a in sys.argv[1:] if a in TOUS] or TOUS:
    TOUS[nom]()
