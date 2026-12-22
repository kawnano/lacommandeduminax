"""Le poids lourd : l'Ours a pris du poids, il lève le poing. Le Roi gobelin passe par-dessus les cordes, sa couronne derrière lui ; un autre le suit. Devant, le bord du ring tombe."""
import math, random
from studio import *
from studio import _objet, _poser

random.seed(11)


# ---------------------------------------------------------------- le ring, vu d'un coin
ROUGE, JAUNE, CREME, TURQ, ACIER = "#e5341f", "#ffc928", "#fff4e0", "#2fc4b5", "#b9c2cf"
scene("#4a1c8a", 0.3)
camera((0.0, -8.3, 2.0), (0.0, 0, 1.05), 44, flou=((0, -0.4, 1.8), 1.8))

# Le coin est au fond, un peu à droite ; u et v longent les deux côtés de cordes.
COIN, ANGLE = np.array((1.25, 4.0)), 37
U = np.array((-math.cos(math.radians(ANGLE)), -math.sin(math.radians(ANGLE))))
V = np.array((math.sin(math.radians(ANGLE)), -math.cos(math.radians(ANGLE))))
ici = lambda u, v, z=0: (*(COIN + U * u + V * v), z)
T = 1.3

for i in range(8):
    for j in range(8):
        x, y, _ = ici((i + 0.5) * T - 0.45, (j + 0.5) * T - 0.45)
        k = min(i, j)
        bord = y + 0.12 * x < -1.55
        coul = [TURQ, "#46d3c4", "#7fe3d3", "#f6e2ae"][min(k, 3)]
        if not bord:
            boite((T - 0.02, T - 0.02, 0.3), matiere(coul, 0.55), (x, y, -0.15), (0, 0, ANGLE), bord=0.035)
            boite((T - 0.02, T - 0.02, 0.8), matiere("#c22a1c", 0.5), (x, y, -0.71), (0, 0, ANGLE), bord=0.03)
        elif y + 0.12 * x > -3.2:  # le bord qui tombe
            loin = -1.55 - (y + 0.12 * x)
            d = (x, y - 0.1 - loin * 0.12, -0.55 - loin * 0.75 - random.uniform(0, 0.35))
            t = (random.uniform(12, 34), random.uniform(-26, 26), ANGLE + random.uniform(-14, 14))
            boite((T - 0.06, T - 0.06, 0.3), matiere("#d92a06", 0.5, lueur=0.1), d, t, bord=0.04)

# Les lignes et les étoiles du tapis.
def etoile(r, m, ou, tourne=(0, 0, 0), epais=0.02, bord=0.004):
    return forme([((r if k % 2 == 0 else r * 0.45) * math.sin(k * math.pi / 5), (r if k % 2 == 0 else r * 0.45) * math.cos(k * math.pi / 5)) for k in range(10)], epais, m, ou, tourne, bord=bord)


blanc = matiere(CREME, 0.5)
for k in (1, 2):
    for i in range(k, 8):
        for a, b in (((k, i), (k, i + 1)), ((i, k), (i + 1, k))):
            p, q = (Vector(ici(u * T - 0.45, v * T - 0.45, 0.004)) for u, v in (a, b))
            m = (p + q) / 2
            if m.y + 0.12 * m.x > -0.75:
                boite((T + 0.06, 0.07, 0.014), blanc, m, (0, 0, math.degrees(math.atan2(q.y - p.y, q.x - p.x))), bord=0.004)
etoile(0.42, blanc, ici(T * 1.5 - 0.45, T * 1.5 - 0.45, 0.01), (0, 0, 10))
cylindre(1.12, 0.02, blanc, (0.45, 0.42, 0.006), bord=0.005, cotes=96)
cylindre(1.05, 0.02, matiere(ROUGE, 0.5), (0.45, 0.42, 0.012), bord=0.005, cotes=96)

# Les poteaux, leurs coussins, les cordes.
def poteau(u, v):
    x, y, _ = ici(u, v)
    cylindre(0.13, 3.3, matiere(ACIER, 0.25, metal=1), (x, y, 0.65))
    boite((0.5, 0.5, 1.75), matiere(ROUGE, 0.35, vernis=0.5), (x, y, 1.25), (0, 0, ANGLE), bord=0.16)
    sphere(0.25, matiere(JAUNE, 0.25, vernis=0.6), (x, y, 2.42))


poteau(0, 0)
poteau(7.2, 0)
poteau(0, 7.2)
for z, coul in ((0.7, JAUNE), (1.25, CREME), (1.8, ROUGE)):
    m = matiere(coul, 0.4, vernis=0.3)
    if z < 1.7:
        tube([ici(0.3, 0, z), ici(1.9, -0.02, z - 0.03), ici(3.6, -0.04, z - 0.05), ici(7, 0, z)], 0.062, m, lisse=True)
    else:  # celle du haut a cassé : les deux bouts fouettent l'air
        tube([ici(0.3, 0, z), ici(1.0, 0, z - 0.02), ici(1.65, -0.1, z + 0.1), ici(1.95, -0.3, z + 0.5), ici(1.7, -0.45, z + 0.72)], 0.062, m, lisse=True)
        tube([ici(7, 0, z), ici(5.4, 0, z - 0.05), ici(4.6, -0.15, z - 0.3), ici(4.2, -0.5, z - 0.75), ici(4.4, -0.8, z - 1.0)], 0.062, m, lisse=True)
    tube([ici(0, 0.3, z), ici(-0.02, 1.9, z - 0.03), ici(-0.04, 3.6, z - 0.05), ici(0, 7, z)], 0.062, m, lisse=True)

# ---------------------------------------------------------------- le public, debout, bras en l'air
def fondre(objets):
    """Plusieurs volumes en une seule pièce, facile à répéter."""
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
    me = bpy.data.meshes.new("foule")
    me.from_pydata(v, [], f)
    for m in mats:
        me.materials.append(m)
    me.polygons.foreach_set("material_index", quoi)
    me.shade_smooth()
    o = bpy.data.objects.new("foule", me)
    o.location = (0, 60, 0)
    bpy.context.scene.collection.objects.link(o)
    return o


HABITS = ["#ff4636", "#ffb52e", "#22c0b0", "#ff6fb0", "#8a5cf0", "#ffe9c4", "#3d86ff", "#ff8a3c"]
PEAUX = ["#f2c09c", "#c98a62", "#7a4a34", "#ffd7b8"]
modeles = []
for i in range(16):
    h, p = matiere(HABITS[i % 8], 0.6), matiere(PEAUX[(i * 3 + i // 8) % 4], 0.6)
    leve = i % 3
    o = [sphere(0.33, h, (0, 0, 0.42), taille=(1, 0.8, 1.4)), sphere(0.25, p, (0, 0, 1.08))]
    for c in (-1, 1):
        haut = leve != 2 or c == 1
        o.append(tube([(c * 0.26, 0, 0.62), (c * 0.46, -0.05, 0.95 if haut else 0.5), (c * (0.42 if leve else 0.52), -0.08, 1.42 if haut else 0.3)], 0.085, h, lisse=True))
        o.append(sphere(0.11, p, (c * (0.42 if leve else 0.52), -0.08, 1.5 if haut else 0.24)))
    bpy.context.view_layer.update()
    modeles.append(fondre(o))
for r in range(9):
    R = 7.6 + r * 1.05
    for i in range(-15, 16):
        a = (i + 0.5 * (r % 2)) * 0.92 / R
        if abs(a) < 1.1 and random.random() < 0.95:
            copie(random.choice(modeles), (R * math.sin(a), R * math.cos(a) - 0.6, -0.9 + r * 0.62 + random.uniform(-0.05, 0.28)), (0, 0, -math.degrees(a) + random.uniform(-14, 14)), random.uniform(0.92, 1.1))
    tore(R + 0.05, 0.3, matiere("#2a0f3d", 0.7), (0, -0.6, -1.2 + r * 0.62), (0, 0, 20), arc=140)
# Les barrières rembourrées, au premier rang.
for i in range(-6, 7):
    a = i * 0.235
    boite((1.5, 0.3, 0.75), matiere([ROUGE, JAUNE, TURQ][i % 3], 0.4, vernis=0.3), (6.7 * math.sin(a), 6.7 * math.cos(a) - 0.6, -0.55), (0, 0, -math.degrees(a)), bord=0.12)
boite((40, 40, 0.1), matiere("#3b1157", 0.5), (0, 5, -3.2), bord=0)
panneau(60, 30, matiere("#1a0a33", 0.9), (0, 20, 8))

# ---------------------------------------------------------------- la rampe de projecteurs et ses faisceaux
def faisceau(ou, vers, r, coul, force):
    m = bpy.data.materials.new("faisceau")
    m.use_nodes = True
    n = m.node_tree
    n.nodes.clear()
    so, em, tr, mi, co, se, ra, fr = (n.nodes.new("ShaderNode" + x) for x in ("OutputMaterial", "Emission", "BsdfTransparent", "MixShader", "TexCoord", "SeparateXYZ", "ValToRGB", "LayerWeight"))
    em.inputs[0].default_value, em.inputs[1].default_value = (*lin(coul), 1), 1.4
    n.links.new(co.outputs["Generated"], se.inputs[0])
    n.links.new(se.outputs["Z"], ra.inputs[0])
    ra.color_ramp.elements[0].color, ra.color_ramp.elements[1].color = (0, 0, 0, 1), (force,) * 3 + (1,)
    fr.inputs[0].default_value = 0.5
    # Le bord du cône s'efface : on dirait de l'air, pas du verre.
    inv, mul = n.nodes.new("ShaderNodeMath"), n.nodes.new("ShaderNodeMath")
    inv.operation, inv.inputs[0].default_value = "SUBTRACT", 1
    mul.operation = "MULTIPLY"
    n.links.new(fr.outputs["Facing"], inv.inputs[1])
    n.links.new(inv.outputs[0], mul.inputs[0])
    n.links.new(ra.outputs[0], mul.inputs[1])
    n.links.new(mul.outputs[0], mi.inputs[0])
    n.links.new(tr.outputs[0], mi.inputs[1])
    n.links.new(em.outputs[0], mi.inputs[2])
    n.links.new(mi.outputs[0], so.inputs[0])
    d = Vector(ou) - Vector(vers)
    bm = bmesh.new()
    bmesh.ops.create_cone(bm, cap_ends=False, segments=64, radius1=r, radius2=0.16, depth=d.length)
    o = _objet(bm, m, (Vector(ou) + Vector(vers)) / 2, (0, 0, 0), 1)
    o.rotation_euler = d.to_track_quat("Z", "Y").to_euler()
    o.visible_shadow = o.visible_diffuse = o.visible_glossy = False


for x, c, vx in ((-2.7, "#ff7ad0", -4.2), (-1.35, "#ffd9f2", -1.2), (1.35, "#e6ddff", 1.4), (2.7, "#7ad8ff", 4.4)):
    cylindre(0.3, 0.6, matiere("#3a2350", 0.3, metal=0.6), (x, 5, 6.35), (25, 0, 0), r2=0.2)
    sphere(0.24, matiere(c, lueur=9), (x, 4.9, 6.1), taille=(1, 1, 0.5))
    faisceau((x, 4.9, 6.1), (vx, 4.6, 0.2), 1.5, c, 0.13)
for z in (6.65, 7.05):
    tube([(-5, 5.1, z), (5, 5.1, z)], 0.06, matiere("#8d7bb0", 0.3, metal=0.8))
for i in range(-9, 10):
    tube([(i * 0.5, 5.1, 6.65), (i * 0.5 + 0.25, 5.1, 7.05)], 0.035, matiere("#8d7bb0", 0.3, metal=0.8))

# ---------------------------------------------------------------- les lutteurs
def rentrer(P, N):
    """L'Ours rentre son bras droit dans son manteau : le bras levé, plus bas, est modelé à neuf."""
    c, r = np.array((0, 0.06, 0.72)), np.array((0.5, 0.52, 0.5))
    d = (P - c) / r
    l = np.linalg.norm(d, axis=1)
    m = (P[:, 0] < -0.37) & (P[:, 2] > 0.4) & (P[:, 2] < 1.1) & (l > 1)
    main = (P[:, 0] < -0.36) & (P[:, 1] < -0.24) & (P[:, 2] > 0.48) & (P[:, 2] < 0.82)
    P[m] = c + d[m] / l[m][:, None] * r * np.where(main[m], 0.8, 1)[:, None]
    n = d[m] / l[m][:, None] / r
    N[m] = n / np.linalg.norm(n, axis=1)[:, None]


def bras_leve(o, points, rayons):
    """Un bras neuf, du même tissu, accroché à la figurine `o` : manche, poignet, poing fermé."""
    k, M = o.scale[0], o.matrix_basis
    pts = [M @ Vector(p) for p in points]
    brun, brun2, peau = matiere("#855433", 0.55), matiere("#5c3822", 0.5), matiere("#c98f68", 0.45)
    c = bpy.data.curves.new("bras", "CURVE")
    c.dimensions, c.bevel_depth, c.bevel_resolution, c.use_fill_caps, c.resolution_u = "3D", k, 12, True, 32
    s = c.splines.new("BEZIER")
    s.bezier_points.add(len(pts) - 1)
    for b, p, r in zip(s.bezier_points, pts, rayons):
        b.co, b.radius, b.handle_left_type, b.handle_right_type = p, r, "AUTO", "AUTO"
    c.materials.append(brun)
    _poser(bpy.data.objects.new("bras", c))
    sphere(rayons[0] * k * 1.0, brun, pts[0])
    axe = (pts[-1] - pts[-2]).normalized()
    q = axe.to_track_quat("Z", "Y")
    p = tore(rayons[-1] * k * 0.9, 0.062 * k, brun2, pts[-1])
    p.rotation_euler, p.scale = q.to_euler(), (1, 1, 1.5)
    main = pts[-1] + axe * 0.2 * k
    sphere(0.2 * k, peau, main, taille=(1, 0.95, 0.95))
    for i in range(4):  # les doigts repliés, face à nous
        sphere(0.066 * k, peau, main + Vector(((i - 1.5) * 0.088 * k, -0.155 * k, (0.075 - abs(i - 1.4) * 0.018) * k)), taille=(0.8, 0.9, 1.35))
    tube([main + Vector(v) * k for v in ((0.17, -0.06, -0.06), (0.13, -0.18, -0.045), (-0.02, -0.215, -0.04))], 0.052 * k, peau, lisse=True)


with sans_salle():
    # L'Ours : le poing en l'air, le pot de miel bien serré.
    ours = figurine("ours", "victoire", (0.45, 0.1, 0.03), (0, 7, -10), 1.36, jambes=(14, -18), poses=(rentrer,))
    flanc = sphere(1, matiere("#855433", 0.55))  # le flanc que le bras cachait, bien lisse
    flanc.matrix_basis = ours.matrix_basis @ Matrix.LocRotScale(Vector((-0.17, 0.1, 0.72)), None, Vector((0.385, 0.46, 0.47)))
    bras_leve(ours, [(-0.36, 0.0, 0.93), (-0.72, -0.06, 1.0), (-0.95, -0.12, 1.28), (-0.93, -0.16, 1.6)], [0.2, 0.2, 0.185, 0.165])
    # Le Roi gobelin s'envole, sa couronne le suit.
    roi = figurine("gobelin", "choque", (-1.2, 2.3, 1.72), (16, -44, 10), 1.18, jambes=(42, -36), garder=lambda P: P[:, 2] < 1.84)
    crane = sphere(1, matiere("#5aa33c", 0.5))  # le haut du crâne, que la couronne cachait
    crane.matrix_basis = roi.matrix_basis @ Matrix.LocRotScale(Vector((0, 0.0, 1.5)), None, Vector((0.485, 0.45, 0.42)))
    figurine("gobelin", "choque", (-0.85, 1.9, 1.55), (10, 20, 0), 1.1, garder=lambda P: P[:, 2] > 1.84)
    # Un autre part de l'autre côté, son chat dans les bras.
    figurine("chat", "peur", (1.86, 2.8, 2.5), (6, 36, -14), 0.92, jambes=(55, -45))

    # Le choc : des étoiles, et la trace du lancer.
    for x, y, z, t, a in ((-1.02, 0.0, 2.95, 0.15, 15), (-0.72, 0.2, 3.2, 0.08, 40), (2.02, 0.2, 2.1, 0.15, -15), (1.95, 0.2, 1.55, 0.09, 25), (-2.0, 0.6, 1.5, 0.1, 30)):
        etoile(t, matiere(JAUNE, 0.25, vernis=0.6, lueur=0.5), (x, y, z), (90, a, random.uniform(-25, 25)), 0.07, 0.02)
    for _ in range(46):
        boite((0.09, 0.012, 0.055), matiere(random.choice(HABITS), 0.4), (random.uniform(-2.6, 2.6), random.uniform(0.2, 3), random.uniform(0.6, 4.4)), [random.uniform(0, 360) for _ in range(3)], bord=0.004)

# ---------------------------------------------------------------- la lumière
projecteur((-3.6, -3.6, 5), (-1.9, 2.2, 2.6), 950, "#fff0d8", 26, 0.7, 0.4)
projecteur((3.8, -3.2, 4.6), (2.3, 2.7, 3.2), 1000, "#ffe8f4", 24, 0.7, 0.4)
projecteur((-1.6, -5.5, 6.5), (0, 0, 1.3), 3000, "#fff0d2", 42, 0.6, 0.45)
zone((3.8, -5, 2.4), (0.3, 0, 1.5), 260, "#ff9fd8", 2.4)
zone((-2.6, 3.4, 5), (0, 0, 1.7), 900, "#ff62c4", 1.8)
zone((3.0, 3.4, 5), (0, 0, 1.7), 900, "#5fcaff", 1.8)
projecteur((0, 0.5, 9), (0, 0.6, 0), 2600, "#fff2da", 60, 0.7, 0.6)
zone((0, 3, 7.5), (0, 9, 1), 620, "#a06bff", 4)
zone((0.6, -4.2, -1.6), (0.6, -1.9, -1.2), 90, "#ff7a3a", 2)
rendre("poids", salle=True)
