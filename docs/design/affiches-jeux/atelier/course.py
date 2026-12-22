"""La course du rat : une rue de ville en jouet, le Rat détale vers nous avec le magot, le Contrôleur du fisc sur ses talons, tampon levé."""
import math, random
from PIL import Image, ImageDraw, ImageFont
from studio import *

random.seed(11)
s = scene("#a9d4f5", 0.85)
camera((0.42, -4.55, 0.62), (0.0, 0, 1.02), 27, flou=((0, -0.1, 1.5), 4.5))
s.camera.rotation_euler.rotate_axis("Z", math.radians(4))


# ---------------------------------------------------------------- le ciel : bleu franc en haut, doré au bout de la rue
def ciel(bas, milieu, haut):
    n = s.world.node_tree
    c, x, r = (n.nodes.new("ShaderNode" + k) for k in ("TexCoord", "SeparateXYZ", "ValToRGB"))
    n.links.new(c.outputs["Generated"], x.inputs[0])
    n.links.new(x.outputs["Z"], r.inputs[0])
    n.links.new(r.outputs[0], n.nodes["Background"].inputs[0])
    e = r.color_ramp.elements
    e[0].position, e[0].color = 0.02, (*lin(bas), 1)
    e[1].position, e[1].color = 0.62, (*lin(haut), 1)
    m = e.new(0.24)
    m.color = (*lin(milieu), 1)


ciel("#ffe3a8", "#7fcbf7", "#1f86e8")


def soleil(vers, force, couleur, doux=2.0):
    l = bpy.data.lights.new("soleil", "SUN")
    l.energy, l.color, l.angle = force, lin(couleur), math.radians(doux)
    o = bpy.data.objects.new("soleil", l)
    o.rotation_euler = Vector(vers).to_track_quat("-Z", "Y").to_euler()
    bpy.context.scene.collection.objects.link(o)


# ---------------------------------------------------------------- beaucoup de boîtes arrondies dans une seule pièce (les immeubles)
class Lot:
    """Des centaines de boîtes et de boules en une seule pièce, chacune sa couleur : bien plus léger que des objets séparés."""

    def __init__(self):
        bm = bmesh.new()
        bmesh.ops.create_cube(bm, size=2)
        bmesh.ops.bevel(bm, geom=bm.edges[:], offset=0.5, segments=3, profile=0.5, affect="EDGES")
        bm.verts.ensure_lookup_table()
        v = np.array([q.co for q in bm.verts])
        self.s = np.sign(v)
        self.n = (v - self.s * 0.5) / 0.5
        self.n /= np.linalg.norm(self.n, axis=1)[:, None]
        self.f = [[q.index for q in g.verts] for g in bm.faces]
        bm.free()
        self.P, self.N, self.C, self.F, self.k = [], [], [], [], 0
        self.M = Matrix.Identity(4)

    def boite(self, x0, x1, y0, y1, z0, z1, c, r=0.03, tourne=None, mat=0.42):
        h = np.array([abs(x1 - x0), abs(y1 - y0), abs(z1 - z0)]) / 2
        r = min(r, h.min() * 0.98)
        p, n = self.s * (h - r) + self.n * r, self.n
        if tourne:
            R = rotation(*tourne)
            p, n = p @ R.T, n @ R.T
        p = p + ((x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2)
        R = np.array(self.M.to_3x3())
        self.P.append(p @ R.T + np.array(self.M.translation))
        self.N.append(n @ R.T)
        self.C.append(np.tile([*lin(c), mat], (len(p), 1)))
        self.F += [[i + self.k for i in g] for g in self.f]
        self.k += len(p)

    def boule(self, x, y, z, r, c, mat=0.42):
        self.boite(x - r, x + r, y - r, y + r, z - r, z + r, c, r, mat=mat)

    def poser(self):
        me = bpy.data.meshes.new("lot")
        P, N, C = np.concatenate(self.P), np.concatenate(self.N), np.concatenate(self.C)
        me.from_pydata(P, [], self.F)
        me.shade_smooth()
        me.normals_split_custom_set_from_vertices(N.astype(np.float32))
        a = me.color_attributes.new("couleur", "FLOAT_COLOR", "POINT")
        a.data.foreach_set("color", C.astype(np.float32).ravel())
        m = bpy.data.materials.new("lot")
        m.use_nodes = True
        n, b = m.node_tree, m.node_tree.nodes["Principled BSDF"]
        t = n.nodes.new("ShaderNodeAttribute")
        t.attribute_name = "couleur"
        n.links.new(t.outputs["Color"], b.inputs["Base Color"])
        n.links.new(t.outputs["Alpha"], b.inputs["Roughness"])
        me.materials.append(m)
        o = bpy.data.objects.new("lot", me)
        bpy.context.scene.collection.objects.link(o)
        return o


# ---------------------------------------------------------------- la rue : toute droite, puis elle tourne vers la gauche
def axe(d):
    """Le milieu de la rue à la distance d, et sa direction (degrés autour de z)."""
    if d < 13:
        return Vector((0, d, 0)), 0.0
    R = 34.0
    a = (d - 13) / R
    return Vector((-R * (1 - math.cos(a)), 13 + R * math.sin(a), 0)), math.degrees(a)


def bande(x0, x1, z, m, d0=-9.0, d1=62.0, pas=1.0):
    """Un ruban de sol qui suit la rue, entre deux distances de son milieu."""
    v, f = [], []
    n = max(1, int(round((d1 - d0) / pas)))
    for i in range(n + 1):
        p, a = axe(d0 + (d1 - d0) * i / n)
        u = Vector((math.cos(math.radians(a)), math.sin(math.radians(a)), 0))
        v += [p + u * x0 + Vector((0, 0, z)), p + u * x1 + Vector((0, 0, z))]
        if i:
            f.append((2 * i - 2, 2 * i - 1, 2 * i + 1, 2 * i))
    me = bpy.data.meshes.new("r")
    me.from_pydata(v, [], f)
    me.materials.append(m)
    o = bpy.data.objects.new("r", me)
    bpy.context.scene.collection.objects.link(o)


ROUTE, TROTTOIR = 2.75, 3.55
bande(-ROUTE - 0.02, ROUTE + 0.02, 0, matiere("#8f86b4", 0.62, grain=0.12))
for c in (-1, 1):
    v = c * (ROUTE / 3)
    for i in range(16):
        bande(v - 0.055, v + 0.055, 0.006, matiere("#fff8e6", 0.5), -5.2 + i * 2.6, -3.7 + i * 2.6, 0.5)
sol = Lot()
for c in (-1, 1):
    d = -8.0
    while d < 58:
        p, a = axe(d + 0.55)
        sol.M = Matrix.Translation(p) @ Matrix.Rotation(math.radians(a), 4, "Z")
        x0, x1 = sorted((c * (ROUTE + 0.16), c * (TROTTOIR + 0.3)))
        sol.boite(x0, x1, -0.54, 0.54, -0.1, 0.13, "#e9e3d6", 0.03, mat=0.6)
        x0, x1 = sorted((c * ROUTE, c * (ROUTE + 0.15)))
        sol.boite(x0, x1, -0.54, 0.54, -0.1, 0.15, "#f7f3ea", 0.05, mat=0.5)
        d += 1.1
sol.poser()

# ---------------------------------------------------------------- les immeubles
BLANC, VERRE, SOMBRE = "#fbf7ee", "#3f7fb4", "#27303f"
ville = Lot()


def immeuble(M, L, etages, mur, bois, accent, toit, store=None, balcon=0, fleurs=False, nom=None, tuile="#dc5230"):
    """x le long de la façade, y vers l'intérieur, z vers le haut. `toit` : zinc, tuiles, terrasse, pignon."""
    b, B = ville, ville.boite
    b.M = M
    hx, H, prof = L / 2, 2.1 + etages * 1.12 + 0.25, 5.0
    NF = max(2, round((L - 0.6) / 1.15))
    B(-hx, hx, 0.12, prof, 0, H, mur, 0.04)
    pas = (L - 0.4) / NF
    wx, wy = min(0.3, pas * 0.25), 0.38
    for j in range(etages):
        cz = 2.1 + j * 1.12 + 0.55
        for i in range(NF):
            x = -hx + 0.2 + pas * (i + 0.5)
            B(x - wx, x + wx, 0.09, 0.14, cz - wy, cz + wy, VERRE, 0.01, mat=0.12)
            B(x - wx * 0.8, x - wx * 0.2, 0.082, 0.1, cz - wy * 0.1, cz + wy * 0.8, "#9fd2f2", 0.01, mat=0.15)
            B(x - 0.025, x + 0.025, 0.03, 0.12, cz - wy, cz + wy, BLANC, 0.01)
            B(x - wx, x + wx, 0.03, 0.12, cz + 0.08, cz + 0.13, BLANC, 0.01)
            for q in (-1, 1):
                B(x + q * wx - 0.045, x + q * wx + 0.045, -0.05, 0.14, cz - wy, cz + wy + 0.06, BLANC, 0.025)
                a = x + q * (wx + 0.06)
                w = min(0.3, (pas - 2 * wx - 0.12) / 2 - 0.03)
                if w > 0.08:
                    x0, x1 = sorted((a, a + q * w))
                    B(x0, x1, -0.1, 0.0, cz - wy, cz + wy + 0.03, accent, 0.03)
                    for k in range(1, 5):
                        B(x0 + 0.03, x1 - 0.03, -0.12, -0.08, cz - wy + k * 0.16 - 0.03, cz - wy + k * 0.16 + 0.02, accent, 0.015)
            B(x - wx - 0.08, x + wx + 0.08, -0.08, 0.14, cz + wy, cz + wy + 0.1, BLANC, 0.03)
            B(x - wx - 0.12, x + wx + 0.12, -0.16, 0.14, cz - wy - 0.09, cz - wy, BLANC, 0.03)
            if balcon and j == balcon - 1:
                continue
            if fleurs:
                B(x - wx - 0.03, x + wx + 0.03, -0.32, -0.12, cz - wy - 0.05, cz - wy + 0.12, "#c9653a", 0.04)
                for k in range(5):
                    b.boule(x - wx + 0.03 + k * wx * 0.48, -0.22, cz - wy + 0.17 + 0.03 * (k % 2), 0.09, ("#ff4b3a", "#48a84a", "#ffd23f", "#ff6fa3")[(k + i + j) % 4])
        if balcon and j == balcon - 1:
            B(-hx + 0.05, hx - 0.05, -0.5, 0.1, cz - wy - 0.14, cz - wy - 0.04, BLANC, 0.03)
            B(-hx + 0.05, hx - 0.05, -0.49, -0.44, cz + 0.02, cz + 0.08, SOMBRE, 0.02, mat=0.3)
            for k in range(int(L / 0.17) + 1):
                x = -hx + 0.08 + (L - 0.16) * k / int(L / 0.17)
                B(x - 0.014, x + 0.014, -0.48, -0.45, cz - wy - 0.05, cz + 0.04, SOMBRE, 0.01, mat=0.3)
    # la boutique
    vx0, vx1, px = -hx + 0.25, hx - 1.2, hx - 0.68
    B(-hx, hx, -0.07, 0.16, 0.12, 0.42, bois, 0.04)
    B(-hx, hx, -0.05, 0.16, 1.55, 2.12, bois, 0.04)
    for x0, x1 in ((-hx, vx0), (vx1, px - 0.36), (px + 0.36, hx)):
        B(x0, x1, -0.05, 0.16, 0.3, 1.7, bois, 0.04)
    B(vx0, vx1, 0.1, 0.13, 0.4, 1.6, "#fff0c4", 0.01, mat=0.2)
    x = vx0 + 0.18
    while x < vx1 - 0.12:
        c = random.choice(["#ff4b3a", "#ffc62e", "#3d86e0", "#fbf7ee", "#2fae72", "#ff8a2b"])
        B(x - 0.1, x + 0.1, 0.0, 0.1, 0.45, 0.68 + random.random() * 0.35, c, 0.04)
        x += 0.27
    B(px - 0.36, px + 0.36, 0.05, 0.16, 0.15, 1.58, accent, 0.03)
    B(px - 0.2, px + 0.2, 0.02, 0.08, 0.72, 1.42, VERRE, 0.05, mat=0.12)
    b.boule(px - 0.27, 0.0, 0.8, 0.05, "#ffc62e", 0.25)
    B(-hx + 0.15, hx - 0.15, -0.13, 0.0, 1.66, 2.0, BLANC if bois != "#f3efe2" else SOMBRE, 0.05)
    if nom:
        t = texte(nom, matiere(bois, 0.4), 0.3, 0.03)
        t.matrix_world = M @ Matrix.Translation((0, -0.14, 1.83)) @ Matrix.Rotation(math.radians(90), 4, "X")
    if store:
        n = max(5, round((vx1 - vx0 + 0.3) / 0.24))
        w = (vx1 - vx0 + 0.3) / n
        for k in range(n):
            c, x = (store if k % 2 else BLANC), vx0 - 0.15 + w * (k + 0.5)
            B(x - w / 2, x + w / 2, -0.75, 0.0, 1.38, 1.43, c, 0.02, tourne=(26, 0, 0))
            B(x - w / 2, x + w / 2, -0.75, -0.7, 1.05, 1.25, c, 0.02)
            b.boule(x, -0.725, 1.06, w / 2.02, c)
    # le bandeau, la corniche, le toit
    B(-hx - 0.03, hx + 0.03, -0.13, 0.16, 2.06, 2.18, BLANC, 0.04)
    B(-hx - 0.07, hx + 0.07, -0.24, 0.4, H - 0.2, H, BLANC, 0.06)
    if toit == "zinc":
        B(-hx + 0.05, hx - 0.05, 0.3, prof, H - 0.1, H + 1.0, "#6f93bd", 0.12, mat=0.35)
        for i in range(NF):
            x = -hx + 0.2 + pas * (i + 0.5)
            B(x - 0.26, x + 0.26, 0.05, 0.8, H - 0.05, H + 0.78, BLANC, 0.2)
            B(x - 0.15, x + 0.15, 0.02, 0.1, H + 0.12, H + 0.58, VERRE, 0.04, mat=0.12)
        h = H + 1.0
    elif toit == "tuiles":
        for k in range(9):
            y = -0.3 + k * 0.32
            B(-hx - 0.12, hx + 0.12, y - 0.05, y + 0.4, H + k * 0.2 - 0.06, H + k * 0.2 + 0.09, tuile, 0.05, tourne=(26, 0, 0))
            B(-hx + 0.02, hx - 0.02, y + 0.1, prof, H + k * 0.2 - 0.14, H + k * 0.2 + 0.04, mur, 0.01)
        h = H + 1.35
    elif toit == "pignon":
        g = L * 0.36
        for k in range(12):
            w = hx * (1 - k / 12)
            B(-w, w, 0.02, prof, H + k * g / 12 - 0.03, H + (k + 1) * g / 12, mur, 0.005)
        an = math.degrees(math.atan2(g, hx))
        lg = math.hypot(g, hx) / 2 + 0.16
        for q in (-1, 1):
            B(q * hx / 2 - lg, q * hx / 2 + lg, -0.28, prof, H + g / 2 + 0.02, H + g / 2 + 0.18, tuile, 0.06, tourne=(0, q * an, 0))
        b.boite(-0.26, 0.26, -0.06, 0.1, H + g * 0.3 - 0.05, H + g * 0.3 + 0.47, BLANC, 0.25)
        b.boite(-0.17, 0.17, -0.09, 0.1, H + g * 0.3 + 0.04, H + g * 0.3 + 0.38, VERRE, 0.16, mat=0.12)
        h = H
    else:
        B(-hx, hx, 0.05, 0.3, H - 0.05, H + 0.38, mur, 0.04)
        B(-hx - 0.04, hx + 0.04, -0.02, 0.38, H + 0.34, H + 0.44, BLANC, 0.03)
        h = H
    if toit in ("zinc", "tuiles"):
        for q in (-1, 1):
            x = q * (hx - 0.5)
            B(x - 0.24, x + 0.24, 1.5, 1.95, h - 0.4, h + 0.6, "#d9775a", 0.05)
            B(x - 0.29, x + 0.29, 1.45, 2.0, h + 0.55, h + 0.67, BLANC, 0.04)
            for d in (-0.11, 0.11):
                B(x + d - 0.07, x + d + 0.07, 1.65, 1.8, h + 0.65, h + 0.88, "#c9653a", 0.06)


ROUGE, JAUNE, BLEU, VERT, ORANGE, VIOLET, MARINE = "#e2352a", "#ffc62e", "#2f74d6", "#1f9c69", "#f5842a", "#7d55e8", "#27366f"
GAUCHE = [
    (4.0, 3, "#ffd45c", ROUGE, VERT, "tuiles", ROUGE, 0, True, "TABAC"),
    (3.6, 2, "#ff9f8e", MARINE, BLEU, "zinc", BLEU, 1, False, "LOTO"),
    (4.2, 4, "#a8dcf5", VERT, ROUGE, "terrasse", VERT, 0, True, "CAFÉ"),
    (3.4, 2, "#fff0c9", VIOLET, VIOLET, "pignon", VIOLET, 0, False, "SNACK"),
    (4.0, 3, "#f0744c", JAUNE, MARINE, "tuiles", None, 2, False, None),
    (3.6, 3, "#c9ecc0", ROUGE, ORANGE, "zinc", ROUGE, 0, True, None),
    (4.0, 2, "#dcc6f7", BLEU, BLEU, "pignon", JAUNE, 0, True, None),
    (4.0, 3, "#ffd45c", VERT, ROUGE, "tuiles", VERT, 0, False, None),
    (4.0, 3, "#ff9f8e", BLEU, VERT, "zinc", ROUGE, 0, False, None),
]
DROITE = [
    (3.8, 2, "#bfeadb", ORANGE, ORANGE, "zinc", ORANGE, 0, True, "PRESSING"),
    (4.2, 3, "#ffb8c9", BLEU, MARINE, "tuiles", BLEU, 2, False, "BANQUE"),
    (3.4, 2, "#ffe07a", VERT, VERT, "pignon", VERT, 0, True, "FLEURS"),
    (4.2, 4, "#8fbdf2", ROUGE, JAUNE, "terrasse", ROUGE, 1, False, "BIJOUX"),
    (3.6, 3, "#fff0d6", ROUGE, ROUGE, "tuiles", JAUNE, 0, True, "CAFÉ"),
    (4.0, 3, "#f58a5b", MARINE, BLEU, "zinc", BLEU, 0, False, "OPTIQUE"),
    (3.6, 2, "#d5efb4", VIOLET, VIOLET, "pignon", VIOLET, 0, True, "LOTO"),
    (4.0, 4, "#ffd45c", ROUGE, VERT, "tuiles", ROUGE, 1, False, "SNACK"),
    (4.0, 3, "#cdb4f5", BLEU, ORANGE, "zinc", JAUNE, 0, True, None),
    (4.0, 3, "#ffa891", VERT, MARINE, "tuiles", VERT, 0, False, None),
]
for cote, liste, d in ((-1, GAUCHE, 0.6), (1, DROITE, 0.2)):
    for L, et, mur, bois, acc, toit, st, bal, fl, nom in liste:
        # à l'extérieur du virage, les façades prennent un peu plus de place
        k = 1 if d < 11 else 1 / (1 - cote * -TROTTOIR / 34)
        p, a = axe(d + L / 2 * k)
        M = Matrix.Translation(p) @ Matrix.Rotation(math.radians(a), 4, "Z") @ Matrix.Translation((cote * TROTTOIR, 0, 0.1)) @ Matrix.Rotation(math.radians(-90 * cote), 4, "Z")
        immeuble(M, L - 0.06, et, mur, bois, acc, toit, st, bal, fl, nom)
        d += L * k
ville.poser()

# Un lampadaire et des nuages.
for x, y in ((-3.0, 5.2), (3.05, 9.5)):
    tube([(x, y, 0.1), (x, y, 3.0), (x * 0.97, y, 3.3), (x * 0.86, y, 3.42)], 0.05, matiere("#1f5c50", 0.35))
    cylindre(0.12, 0.35, matiere("#1f5c50", 0.35), (x, y, 0.28), r2=0.07)
    tour([(0.05, 0.16), (0.09, 0.12), (0.24, 0), (0.22, -0.01), (0, -0.01)], matiere("#1f5c50", 0.35), (x * 0.84, y, 3.28))
    sphere(0.13, matiere("#fff3c9", lueur=2), (x * 0.84, y, 3.26))
nuage = matiere("#ffffff", 0.9, lueur=0.25)
for x, y, z, k in ((-7, 60, 27, 3.0), (13, 66, 34, 3.6), (-22, 70, 38, 3.4)):
    for dx, dz, r in ((-1.9, 0, 0.75), (-0.9, 0.45, 1.05), (0.2, 0.7, 1.25), (1.3, 0.3, 0.95), (2.2, 0, 0.65)):
        sphere(r * k, nuage, (x + dx * k, y, z + dz * k), taille=(1, 0.7, 0.8))


# ---------------------------------------------------------------- les papiers qui volent
def lettre(corps, nom="bungee"):
    return ImageFont.truetype(os.path.join(RACINE, f"public/polices/{nom}.woff2"), corps)


i = Image.new("RGBA", (300, 420), "#fffdf6")
d = ImageDraw.Draw(i)
d.rectangle((0, 0, 300, 74), fill="#e2352a")
d.text((150, 37), "FACTURE", fill="#ffffff", font=lettre(44), anchor="mm")
for k in range(5):
    d.rounded_rectangle((26, 104 + k * 34, 150 + (k * 37) % 50, 116 + k * 34), 6, fill="#aab4c8")
    d.rounded_rectangle((226, 104 + k * 34, 274, 116 + k * 34), 6, fill="#aab4c8")
q = Image.new("RGBA", (250, 90), (0, 0, 0, 0))
g = ImageDraw.Draw(q)
g.rounded_rectangle((4, 4, 246, 86), 14, outline="#e2352a", width=9)
g.text((125, 45), "À PAYER", fill="#e2352a", font=lettre(44), anchor="mm")
q = q.rotate(12, expand=True, resample=Image.BICUBIC)
i.alpha_composite(q, (24, 276))
i.save(f"{TMP}/course-facture.png")
i = Image.new("RGBA", (400, 200), "#58c98a")
d = ImageDraw.Draw(i)
d.rounded_rectangle((12, 12, 388, 188), 16, outline="#e9ffe9", width=8)
d.ellipse((134, 34, 266, 166), fill="#1f9c69")
d.text((200, 98), "€", fill="#e9ffe9", font=lettre(120, "geologica-600"), anchor="mm")
i.save(f"{TMP}/course-billet.png")
FACTURE, BILLET = image(f"{TMP}/course-facture.png", 0.6), image(f"{TMP}/course-billet.png", 0.5)


def papier(m, l, h, ou, tourne, courbe=0.9, vrille=0.0):
    """Une feuille courbée par le vent."""
    v, f, uv = [], [], []
    for i in range(13):
        for j in range(9):
            a, b = i / 12 - 0.5, j / 8 - 0.5
            t = b * courbe + a * vrille
            v.append((a * l, b * h * (1 - 0.1 * courbe), 0.28 * h * math.sin(t * 3.0) * courbe + 0.06 * h * math.sin(a * 5)))
            uv.append((i / 12, j / 8))
    for i in range(12):
        for j in range(8):
            f.append((i * 9 + j, i * 9 + 9 + j, i * 9 + 10 + j, i * 9 + 1 + j))
    me = bpy.data.meshes.new("papier")
    me.from_pydata(v, [], f)
    c = me.uv_layers.new()
    for p in me.polygons:
        for k in p.loop_indices:
            c.data[k].uv = uv[me.loops[k].vertex_index]
    return _papier_pose(me, m, ou, tourne)


def _papier_pose(me, m, ou, tourne):
    me.materials.append(m)
    me.shade_smooth()
    o = bpy.data.objects.new("papier", me)
    o.location, o.rotation_euler = ou, Euler([math.radians(a) for a in tourne])
    bpy.context.scene.collection.objects.link(o)
    return o


# ---------------------------------------------------------------- les deux coureurs
class Corps:
    """Sait quels points d'une figurine sont ses bras, ses mains, ses jambes : les pièces d'un seul tenant (main, chaussure, tampon) suivent en bloc,
    sans se déchirer, et le vêtement se plie en douceur. `buste` : (demi-largeur, demi-profondeur) du tronc ; `hanche` : la hauteur du pli."""

    def __init__(self, id, buste=(0.37, 0.37), hanche=0.52, epaule=(0.42, 0.0, 1.02), coude=0.78, cou=None):
        f = f"{TMP}/{id}-neutre-0-0.bin"
        if not os.path.exists(f):
            bpy.data.objects.remove(figurine(id))
        brut = open(f, "rb").read()
        n, ni = np.frombuffer(brut, np.uint32, 2)
        P = np.frombuffer(brut, np.float32, n * 11, 8).reshape(n, 11)[:, [0, 2, 1]].astype(float) * (1, -1, 1)
        P[:, 2] -= P[:, 2].min()
        T = np.frombuffer(brut, np.uint32, ni, 8 + n * 44).reshape(-1, 3).astype(int)
        w = np.unique(np.round(P, 4), axis=0, return_inverse=True)[1].ravel()
        E = w[np.r_[T[:, [0, 1]], T[:, [1, 2]], T[:, [2, 0]]]]
        E = E[E[:, 0] != E[:, 1]]
        chef = np.arange(w.max() + 1)
        while True:
            q = chef.copy()
            m = np.minimum(chef[E[:, 0]], chef[E[:, 1]])
            np.minimum.at(q, E[:, 0], m)
            np.minimum.at(q, E[:, 1], m)
            q = q[q]
            if (q == chef).all():
                break
            chef = q
        self.P, self.w, self.E, self.piece = P, w, E, chef[w]
        self.epaule, self.coude, self.hanche = epaule, coude, hanche
        self.haut = cou or epaule[2] + 0.14
        self.poids = {}
        for c in (-1, 1):
            x, y, z = P[:, 0] * c, P[:, 1], P[:, 2]
            hors = (x / buste[0]) ** 2 + (y / buste[1]) ** 2
            self.poids["bras", c] = self._doux((x > 0.29) * (hors > 1.12) * (y < 0.28) * (z < self.haut) * ((z > 0.4) | (x > 0.43)), 7)
            self.poids["avant", c] = self.poids["bras", c] * self._doux(z < coude, 5)
            self.poids["jambe", c] = self._doux((x > 0) * (z < hanche) * (y < 0.24), 3, hanche - 0.05)
            self.poids["pied", c] = self._doux((x > 0) * (z < 0.3) * (y < 0.24), 2, 0.25)
        for c in (-1, 1):  # un bras n'est pas une jambe
            self.poids["jambe", c] = self.poids["jambe", c] * (self.poids["bras", c] < 0.5)
            self.poids["pied", c] = self.poids["pied", c] * (self.poids["bras", c] < 0.5)

    def _doux(self, choix, tours, sous=9.0):
        """0 ou 1 point par point → un poids doux : une petite pièce entière d'un seul poids, une grande lissée le long de sa surface.
        Une pièce qui commence plus haut que `sous` ne bouge pas (le bas du pull ne suit pas les jambes)."""
        n = self.w.max() + 1
        v = np.zeros(n)
        np.maximum.at(v, self.w, choix.astype(float))
        nb = np.maximum(np.bincount(self.E.ravel(), minlength=n), 1)
        for _ in range(tours):
            t = np.bincount(self.E[:, 0], v[self.E[:, 1]], n) + np.bincount(self.E[:, 1], v[self.E[:, 0]], n)
            v = 0.4 * v + 0.6 * t / nb
        v = v[self.w]
        for p in np.unique(self.piece):
            g = self.piece == p
            e = self.P[g].max(0) - self.P[g].min(0)
            if self.P[g, 2].min() > sous:
                v[g] = 0
            elif e.max() < 0.66 and e[0] < 0.45:  # main, chaussure, tampon, mallette
                v[g] = choix[g].mean() > 0.5
        return v

    def _pli(self, nom, c, pivot, tourne):
        def f(P, N):
            _t(P, N, self.poids[nom, c], pivot, rotation(*tourne))

        return f

    def bras(self, c, avant=(0, 0, 0), tout=(0, 0, 0), long=0.0):
        """`avant` plie l'avant-bras au coude, `tout` lève le bras depuis l'épaule, `long` l'étire (un bras de dessin animé)."""
        x, y, z = self.epaule

        def etire(P, N):
            P[:, 2] -= long * self.poids["bras", c] * (1 - pente(self.coude - 0.05, z, P[:, 2]))

        return [self._pli("avant", c, (c * (x + 0.16), y, self.coude), avant), etire, self._pli("bras", c, (c * x, y, z), tout)]

    def tenu(self, c, points, avant=(0, 0, 0), tout=(0, 0, 0), long=0.0):
        """Où vont des points tenus par la main (repère de la figurine)."""
        x, y, z = self.epaule
        P = np.array(points, float).reshape(-1, 3)
        q = (c * (x + 0.16), y, self.coude)
        P = (P - q) @ rotation(*avant).T + q - (0, 0, long)
        q = (c * x, y, z)
        return (P - q) @ rotation(*tout).T + q

    def jambe(self, c, avance, pied=0):
        """`avance` en degrés, positif = devant ; `pied` positif = pointe en bas."""
        return [self._pli("pied", c, (c * 0.2, 0.02, 0.3), (pied, 0, 0)), self._pli("jambe", c, (c * 0.18, 0, self.hanche), (-avance, 0, 0))]


def _t(P, N, w, pivot, R):
    p = np.array(pivot)
    P += ((P - p) @ R.T + p - P) * w[:, None]
    N += (N @ R.T - N) * w[:, None]


corps_rat, corps_fisc = Corps("rat"), Corps("controleur", (0.34, 0.33), 0.5)
MAIN_RAT = dict(avant=(-55, 0, 0), tout=(-75, -30, 0))
POSE_RAT = [*corps_rat.bras(-1, **MAIN_RAT), *corps_rat.bras(1, (-50, 0, 0), (55, 0, 0)), *corps_rat.jambe(1, 62, -28), *corps_rat.jambe(-1, -66, 42)]
MAIN_FISC = dict(avant=(10, 0, 0), tout=(-178, -9, 0), long=0.84)
POSE_FISC = [
    *corps_fisc.bras(-1, **MAIN_FISC),
    *corps_fisc.bras(1, (0, 0, 0), (50, 0, 0)),
    *corps_fisc.jambe(-1, 60, -25),
    *corps_fisc.jambe(1, -60, 38),
]
rat = figurine("rat", "peur", (-0.56, -0.35, 0.2), (17, 6, 12), 1.16, regard=(0.35, 0.15), tete=(-14, -5, -8), grosse_tete=1.06, poses=POSE_RAT)
# Les chaussures du Contrôleur se touchent dans le modèle : on ouvre le joint. Son petit tampon laisse la place à un grand.
garde = ~((np.abs(corps_fisc.P[:, 0]) < 0.02) & (corps_fisc.P[:, 2] < 0.3))
for p in np.unique(corps_fisc.piece):
    g = corps_fisc.piece == p
    m = (corps_fisc.P[g].min(0) + corps_fisc.P[g].max(0)) / 2
    if np.linalg.norm(m - (-0.52, -0.27, 0.6)) < 0.1:
        garde &= ~g
fisc = figurine("controleur", "rage", (1.52, 1.5, 0.36), (15, -11, -14), (-1.42, 1.42, 1.42), regard=(0.5, -0.3), tete=(-6, 6, -4), grosse_tete=1.02, poses=POSE_FISC, garder=lambda P: garde)  # retourné : le tampon du côté du ciel


def tampon(ou, vers, taille):
    """Le grand tampon du fisc : manche en bois tourné, socle noir cerclé d'or, caoutchouc rouge marqué d'un euro. L'origine est dans la main."""
    M = Matrix.Translation(ou) @ Vector(vers).to_track_quat("-Z", "Y").to_matrix().to_4x4() @ Matrix.Scale(taille, 4)
    bois = matiere("#a8622c", 0.3, vernis=0.5)
    for o in (
        tour([(0, 0.34), (0.1, 0.33), (0.17, 0.26), (0.17, 0.18), (0.11, 0.1), (0.08, 0.0), (0.09, -0.2), (0.15, -0.36), (0.22, -0.42)], bois),
        cylindre(0.36, 0.13, matiere("#23273a", 0.3, vernis=0.4), (0, 0, -0.47), bord=0.04),
        cylindre(0.375, 0.05, matiere("#ffc62e", 0.25, metal=0.7), (0, 0, -0.54), bord=0.02),
        cylindre(0.345, 0.12, matiere("#e2352a", 0.45), (0, 0, -0.6), bord=0.03),
        *(tore(0.13 - 0.012 * abs(k - 1.5), 0.058, matiere("#d3a688", 0.5), (0, 0, 0.12 - k * 0.095)) for k in range(4)),  # ses doigts
        tore(0.27, 0.018, matiere("#ff8f7d", 0.5), (0, 0, -0.665)),
        texte("€", matiere("#ff8f7d", 0.5), 0.52, 0.03, "geologica-600", ou=(0, 0, -0.665), tourne=(0, 180, 0)),
    ):
        bpy.context.view_layer.update()
        o.matrix_world = M @ o.matrix_world


bpy.context.view_layer.update()
main = fisc.matrix_world @ Vector(corps_fisc.tenu(-1, [(-0.515, -0.13, 0.7)], **MAIN_FISC)[0])
tampon(main + Vector((-0.02, -0.06, 0.06)), (-0.8, -0.4, -0.12), 1.1)

# Le magot : des billets en éventail dans sa main levée, d'autres s'envolent derrière lui.
bpy.context.view_layer.update()
for k in range(5):
    p = corps_rat.tenu(-1, [(-0.47, -0.29, 0.52)], **MAIN_RAT)[0]
    o = papier(BILLET, 0.52, 0.26, (0, 0, 0), (0, 0, 0), 0.25)
    o.matrix_world = rat.matrix_world @ Matrix.Translation(p + (-0.02, 0.02 * k, 0.0)) @ Euler([math.radians(82), 0, 0]).to_matrix().to_4x4() @ Matrix.Rotation(math.radians(60 + k * 17), 4, "Z") @ Matrix.Translation((0.24, 0, 0))
for x, y, z, r in ((-1.5, 0.6, 1.9, (60, 20, 30)), (-1.25, 1.6, 2.75, (110, -30, 60)), (-0.35, 2.2, 3.1, (70, 40, -20)), (-1.75, 1.2, 1.1, (50, -20, 80)), (-0.95, -1.2, 0.42, (55, 25, 20))):
    papier(BILLET, 0.5, 0.25, (x, y, z), r, 0.8, 0.8)
papier(FACTURE, 0.46, 0.64, (1.12, -1.0, 0.52), (66, 18, -30), 0.8, 0.5)
papier(FACTURE, 0.5, 0.7, (0.2, 0.9, 3.72), (72, -22, 14), 0.9, -0.6)
papier(FACTURE, 0.6, 0.84, (3.0, 3.4, 1.5), (60, -15, 30), 0.9, 0.6)
papier(FACTURE, 0.6, 0.84, (-2.5, 4.6, 2.2), (60, -15, -30), 0.9, 0.6)

soleil((0.55, 0.75, -0.72), 4.3, "#ffe9c2", 3)
zone((-2.6, -5.5, 3.0), (0, 0, 1.2), 260, "#fff1dc", 2.6)
zone((1.5, 4.6, 5.4), (0, 0, 1.4), 420, "#ffd79a", 2.5)
rendre("course")
