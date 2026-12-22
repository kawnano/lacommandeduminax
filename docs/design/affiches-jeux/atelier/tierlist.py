"""Tierlist : la salle de classe au soleil. Le Contrôleur, sa règle à la main, va coller une tête vexée tout en bas de l'ardoise."""
import math, random
import studio
from studio import *

random.seed(7)
scene("#c4dcdc", 0.38)
camera((-0.5, -7.4, 2.05), (0.0, 0, 1.55), 45, flou=((0, -0.6, 1.8), 4))


def tete(id, expression, *place, regard=(0, 0), **o):
    """Une tête seule du site (public/bande/visages/tetes/), prête comme une figurine : posée sur son menton."""
    f = f"{TMP}/tete-{id}-{expression}-{regard[0]}-{regard[1]}.bin"
    if not os.path.exists(f):
        code = open(os.path.join(ICI, "figurine.mjs")).read().replace("visages/${id}.corps", "visages/tetes/${id}.corps").replace("import.meta.dirname", repr(ICI))
        p = f"{TMP}/tete-{os.getpid()}.mjs"
        open(p, "w").write(code)
        subprocess.run(["node", p, id, expression, str(regard[0]), str(regard[1]), f], check=True)
        os.remove(p)
    return figurine("tete-" + id, expression, *place, regard=regard, **o)


def bois(clair, fonce, sens=(1, 1, 1), mat=0.45, vernis=0.15):
    """Du bois veiné ; `sens` : petit dans la direction des veines."""
    m = bpy.data.materials.new("bois")
    m.use_nodes = True
    n, b = m.node_tree, m.node_tree.nodes["Principled BSDF"]
    c, e, t, r = (n.nodes.new("ShaderNode" + x) for x in ("TexCoord", "Mapping", "TexNoise", "ValToRGB"))
    e.inputs["Scale"].default_value = sens
    t.inputs["Scale"].default_value, t.inputs["Detail"].default_value, t.inputs["Distortion"].default_value = 3, 4, 0.6
    r.color_ramp.elements[0].color, r.color_ramp.elements[1].color = (*lin(fonce), 1), (*lin(clair), 1)
    r.color_ramp.elements[0].position, r.color_ramp.elements[1].position = 0.35, 0.62
    n.links.new(c.outputs["Object"], e.inputs[0])
    n.links.new(e.outputs[0], t.inputs["Vector"])
    n.links.new(t.outputs[0], r.inputs[0])
    n.links.new(r.outputs[0], b.inputs["Base Color"])
    b.inputs["Roughness"].default_value, b.inputs["Coat Weight"].default_value = mat, vernis
    return m


# ------------------------------------------------ la salle : mur clair, soubassement, parquet
boite((14, 0.2, 9), matiere("#cfe3da", 0.8), (0, 0.42, 4), bord=0)
boite((14, 0.12, 0.5), matiere("#f3efe2", 0.5), (0, 0.3, 0.2), bord=0.03)
for i in range(-9, 10):
    k = random.uniform(-0.05, 0.05)
    lame = bois("#e2ab66", "#c98b48", (2.5, 0.25, 1), 0.35)
    boite((0.56, 12, 0.1), lame, (i * 0.575, -5.6, -0.05), bord=0.012)

# ------------------------------------------------ l'ardoise
X0, X1, Z0, Z1 = -2.0, 1.32, 0.45, 3.57
cx, cz, l, h = (X0 + X1) / 2, (Z0 + Z1) / 2, X1 - X0, Z1 - Z0
boite((l, 0.12, h), matiere("#2b4742", 0.85, grain=0.15), (cx, 0.12, cz), bord=0.01)
cote, long = bois("#b97a3f", "#8f5527", (6, 6, 0.5)), bois("#b97a3f", "#8f5527", (0.5, 6, 6))
for x in (X0 - 0.06, X1 + 0.06):
    boite((0.17, 0.3, h + 0.34), cote, (x, 0.08, cz), bord=0.045)
for z in (Z0 - 0.08, Z1 + 0.08):
    boite((l + 0.29, 0.28, 0.17), long, (cx, 0.08, z), bord=0.045)
boite((l * 0.96, 0.34, 0.07), long, (cx, -0.18, Z0 - 0.1), bord=0.03)
craie = matiere("#f5f1e4", 0.95)
for x, c, t in ((-1.6, "#f7f3e8", 8), (-1.25, "#f7a18f", -14), (-0.95, "#8fc6f2", 5)):
    cylindre(0.035, 0.27, matiere(c, 0.9), (x, -0.24, Z0 - 0.03), (0, 90, t), bord=0.01)

RANGS = [("S", "#f2a200"), ("A", "#dd4a38"), ("B", "#45ad58"), ("C", "#3a8be0"), ("D", "#8f9f9b")]
PAS = 0.615
rang = lambda i: Z1 - 0.33 - i * PAS
for i, (lettre, c) in enumerate(RANGS):
    z = rang(i)
    r_, v_, b_ = (int(c[k : k + 2], 16) / 255 for k in (1, 3, 5))
    f = (0x2B / 255, 0x47 / 255, 0x42 / 255)
    boite((l - 0.66, 0.03, PAS - 0.05), matiere(tuple(0.6 * a + 0.4 * b for a, b in zip(f, (r_, v_, b_))), 0.8), (cx + 0.29, 0.06, z), bord=0.012)
    boite((0.54, 0.16, 0.54), matiere(c, 0.75), (X0 + 0.32, 0.0, z), bord=0.06)
    texte(lettre, matiere("#26302f", 0.5), 0.85, 0.05, ou=(X0 + 0.32, -0.095, z - 0.005))


def aimant(id, expression, x, i, t=0.5, penche=0, **o):
    """Une tête aimantée sur sa ligne : un disque de craie, la tête en relief dessus."""
    z = rang(i)
    cylindre(0.27, 0.05, matiere("#f5f1e4", 0.4), (x, 0.02, z), (90, 0, 0), bord=0.02)
    tete(id, expression, (x, -0.12, z - 0.25), (0, penche, 0), (t, t * 0.6, t), **o)


COL = [-1.08, -0.42, 0.24, 0.9]
with sans_salle():
    aimant("nain", "victoire", COL[0], 0, 0.56, -4)
    aimant("chat", "content", COL[1], 0, 0.46, 5)
    aimant("gobelin", "rire", COL[0], 1, 0.45, 4)
    aimant("fee", "sourire", COL[1], 1, 0.48, -5)
    aimant("coureur", "pensif", COL[0], 2, 0.48, -3)
    aimant("randonneur", "fier", COL[2], 0, 0.42, -4)
    aimant("gorille", "victoire", COL[2], 1, 0.54, -5)
    aimant("durag", "blase", COL[0], 3, 0.48, 3)
    aimant("ours", "triste", COL[1], 2, 0.42, 6)
# La place qui l'attend, tracée à la craie.
for k in range(12):
    a = 2 * math.pi * k / 12
    tube([(COL[0] + 0.25 * math.cos(a + d), 0.035, rang(4) + 0.25 * math.sin(a + d)) for d in (0, 0.1, 0.2, 0.3)], 0.014, craie)

# ------------------------------------------------ la pendule
p = (1.95, 0.24, 3.7)
cylindre(0.4, 0.14, bois("#b97a3f", "#8f5527", (3, 3, 3)), p, (90, 0, 0), bord=0.05)
cylindre(0.33, 0.15, matiere("#fdfaf0", 0.4), (p[0], p[1] - 0.012, p[2]), (90, 0, 0), bord=0.01)
for k in range(12):
    a = math.radians(30 * k)
    boite((0.022, 0.01, 0.06), "#26302f", (p[0] + 0.27 * math.sin(a), p[1] - 0.092, p[2] + 0.27 * math.cos(a)), (0, 30 * k, 0), bord=0)
for a, lg, e in ((300, 0.15, 0.04), (55, 0.22, 0.028)):
    r = math.radians(a)
    boite((e, 0.015, lg), "#26302f", (p[0] + lg / 2 * math.sin(r), p[1] - 0.1, p[2] + lg / 2 * math.cos(r)), (0, a, 0), bord=0.004)
sphere(0.03, "#d9402f", (p[0], p[1] - 0.105, p[2]))

# ------------------------------------------------ le Contrôleur, sa règle, et la tête qu'il va coller
def bras_leve(P, N):
    """Lève le bras du Contrôleur sans tirer sur sa veste : le partage suit la couture de l'épaule, de l'aisselle à l'ourlet."""
    couture = 0.30 + 0.055 * np.clip((1.08 - P[:, 2]) / 0.3, 0, 1)
    w = pente(couture, couture + 0.04, -P[:, 0]) * (P[:, 2] < 1.19)
    S.update(tampon=(P[:, 0] < -0.38) & (P[:, 2] < 0.705) & ((P[:, 1] < -0.2) | (P[:, 2] < 0.625)))  # le tampon, qu'il a posé
    S["main"] = np.array((-0.515, -0.115, 0.7))
    p = np.array((-0.33, -0.02, 1.06))
    R = rotation(0, 100, 0)
    S["main"] = (S["main"] - p) @ R.T + p
    studio._tourner(P, N, w, p, R)


S = {}
with sans_salle():
    K, ou, tourne = 1.14, (0.82, -1.55, 0), (0, 0, -12)
    figurine("controleur", "colere", ou, tourne, K, regard=(-0.5, 0.1), tete=(3, 5, 0), jambes=(9, -9), garder=lambda P: ~((P[:, 0] > 0.4) & (P[:, 2] < 0.7)) & ~S["tampon"],
             poses=[bras_leve])
    M = Matrix.Translation(ou) @ Euler([math.radians(a) for a in tourne]).to_matrix().to_4x4() @ Matrix.Scale(K, 4)
    main = M @ Vector(S["main"])
    sphere(0.112 * K, matiere("#cba388", 0.55), main, taille=(1, 0.95, 1.05))  # le poing, refermé là où il tenait le tampon
    tete("parrain", "rage", main + Vector((-0.27, -0.32, -0.6)), (0, -8, 8), 0.68)
    # La règle d'école, jaune, graduée.
    g = M @ Vector((0.53, -0.14, 0.75))
    R = Euler((0, math.radians(7), 0)).to_matrix()
    boite((0.17, 0.035, 1.9), matiere("#f7c64b", 0.35, vernis=0.4), g + R @ Vector((0, 0, 0.55)), (0, 7, 0), bord=0.012)
    for k in range(20):
        boite((0.07 if k % 5 == 0 else 0.04, 0.012, 0.012), "#3a2a10", g + R @ Vector((-0.08 + (0.035 if k % 5 == 0 else 0.02), -0.018, -0.36 + k * 0.095)), (0, 7, 0), bord=0)

# ------------------------------------------------ la lumière : le soleil par la fenêtre, sur le mur et l'ardoise
s = bpy.data.lights.new("soleil", "SUN")
s.energy, s.color, s.angle = 3.3, lin("#ffe2ab"), math.radians(0.8)
so = bpy.data.objects.new("soleil", s)
so.rotation_euler = Vector((1.0, 1.25, -0.75)).to_track_quat("-Z", "Y").to_euler()
bpy.context.scene.collection.objects.link(so)
# Le châssis de la fenêtre, hors champ à gauche : son ombre dessine les carreaux.
for y in (-6.4, -5.3, -4.2, -3.1):
    boite((0.1, 0.16, 7), "#ffffff", (-4.6, y, 4), bord=0)
for z in (2.4, 4.0, 5.6, 7.2):
    boite((0.1, 3.4, 0.16), "#ffffff", (-4.6, -4.75, z), bord=0)
boite((0.1, 8, 9), "#ffffff", (-4.6, 0.95, 4), bord=0)
zone((-2.4, -6, 4.2), (0.6, -1, 1.5), 230, "#fff6e6", 2.6)
zone((4, -4.5, 3), (0.8, -1, 1.5), 110, "#cfe4ff", 2.4)
zone((2.6, -0.2, 4.4), (0.9, -1.5, 1.9), 160, "#fff0cf", 1.2)
rendre("tierlist")
