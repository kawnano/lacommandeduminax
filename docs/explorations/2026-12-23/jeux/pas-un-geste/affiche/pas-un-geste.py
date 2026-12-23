"""Pas un geste : le musée la nuit. Entre deux vraies statues, un voleur retient son souffle ; le gardien l'a dans sa lampe.
    flock /tmp/blender.lock /tmp/b3d/bin/python -B pas-un-geste.py [fini]   → /tmp/affiches/pas-un-geste.png, ou ../images/affiche*.webp"""
import math, os, sys

DOSSIER = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, os.path.join(DOSSIER, "../../../../../design/affiches-jeux/atelier"))
import studio
from studio import *

scene("#10164a", 0.38)
camera((0.1, -8.4, 2.05), (0.0, 0, 2.02), 47, flou=((0, -0.2, 2.2), 1.6))

OR = matiere("#e0a63a", 0.22, metal=1.0)
BLANC = matiere("#efe8dc", 0.3, vernis=0.35)
BORDEAUX = matiere("#7d1530", 0.75)
SOMBRE = matiere("#3b1224", 0.35, vernis=0.3)


def de_marbre():
    """La figurine telle quelle, mais en pierre : ses couleurs deviennent des gris clairs veinés."""
    m = bpy.data.materials.new("marbre")
    m.use_nodes = True
    n = m.node_tree
    b, L = n.nodes["Principled BSDF"], n.links.new
    a, g, r = n.nodes.new("ShaderNodeAttribute"), n.nodes.new("ShaderNodeRGBToBW"), n.nodes.new("ShaderNodeValToRGB")
    a.attribute_name = "couleur"
    L(a.outputs["Color"], g.inputs[0])
    L(g.outputs[0], r.inputs[0])
    e = r.color_ramp.elements
    e[0].position, e[0].color = 0.0, (*lin("#b3afb4"), 1)
    e[1].position, e[1].color = 0.45, (*lin("#f3eee4"), 1)
    t, v, x = n.nodes.new("ShaderNodeTexNoise"), n.nodes.new("ShaderNodeValToRGB"), n.nodes.new("ShaderNodeMix")
    t.inputs["Scale"].default_value, t.inputs["Detail"].default_value, t.inputs["Distortion"].default_value = 1.6, 8, 2.2
    v.color_ramp.elements[0].position, v.color_ramp.elements[1].position = 0.47, 0.5
    v.color_ramp.elements[0].color = (0.62, 0.62, 0.68, 1)
    x.data_type, x.blend_type = "RGBA", "MULTIPLY"
    x.inputs[0].default_value = 0.45
    L(t.outputs[0], v.inputs[0])
    L(r.outputs[0], x.inputs[6])
    L(v.outputs[0], x.inputs[7])
    L(x.outputs[2], b.inputs["Base Color"])
    j, k = n.nodes.new("ShaderNodeAttribute"), n.nodes.new("ShaderNodeMath")
    j.attribute_name, k.operation = "dehors", "GREATER_THAN"
    k.inputs[1].default_value = 0
    L(j.outputs["Fac"], k.inputs[0])
    L(k.outputs[0], b.inputs["Alpha"])
    b.inputs["Roughness"].default_value = 0.32
    b.inputs["Subsurface Weight"].default_value = 0.2
    b.inputs["Subsurface Radius"].default_value = (0.6, 0.55, 0.5)
    b.inputs["Subsurface Scale"].default_value = 0.08
    return m


PIERRE = de_marbre()


def statue(*a, **k):
    o = figurine(*a, **k)
    o.data.materials.clear()
    o.data.materials.append(PIERRE)
    return o


def socle(x, y, h=0.95, r=0.78):
    tour([(0, 0), (r * 1.12, 0), (r * 1.14, 0.06), (r * 1.12, 0.14), (r * 0.98, 0.2), (r * 0.9, 0.3), (r * 0.88, h - 0.26), (r * 0.98, h - 0.18), (r * 1.06, h - 0.1), (r * 1.08, h - 0.04), (r * 1.04, h), (0, h)], BLANC, (x, y, 0))
    tore(r * 0.94, 0.035, OR, (x, y, 0.23))
    tore(r * 0.95, 0.035, OR, (x, y, h - 0.22))


# Le sol : de grandes dalles sombres, cirées, où tout se reflète un peu.
for i in range(-7, 8):
    for k in range(-5, 9):
        boite((1.17, 1.17, 0.2), matiere("#26305f" if (i + k) % 2 else "#1a2148", 0.16, vernis=0.5), (i * 1.2, k * 1.2, -0.1), bord=0.015)

# Le mur du fond, ses lés, sa cimaise dorée.
F = 5.4
boite((20, 0.4, 11), BORDEAUX, (0, F + 0.2, 5.5), bord=0)
for i in range(-9, 10):
    boite((0.42, 0.05, 9), matiere("#6a1028", 0.7), (i * 0.95, F, 5.6), bord=0.01)
boite((20, 0.14, 1.5), SOMBRE, (0, F - 0.06, 0.75))
for i in range(-6, 7):
    boite((1.25, 0.08, 0.9), matiere("#4c1a2f", 0.35, vernis=0.3), (i * 1.5, F - 0.14, 0.78), bord=0.04)
boite((20, 0.2, 0.12), OR, (0, F - 0.12, 1.56), bord=0.05)


def cadre(x, z, l, h, qui, exp, tourne=0, k=0.62):
    """Un portrait : une vraie tête en relief dans un cadre doré."""
    y = F - 0.2
    boite((l, 0.06, h), matiere("#2d3a2c", 0.6), (x, y, z))
    for s in (-1, 1):
        boite((l + 0.36, 0.2, 0.2), OR, (x, y - 0.05, z + s * h / 2), bord=0.08)
        boite((0.2, 0.2, h + 0.36), OR, (x + s * l / 2, y - 0.05, z), bord=0.08)
        for t in (-1, 1):
            sphere(0.17, OR, (x + s * l / 2, y - 0.1, z + t * h / 2))
    o = figurine(qui, exp, (x, y - 0.12, z - 1.62 * k - 0.1), (0, 0, tourne), (k, k * 0.35, k), garder=lambda P: P[:, 2] > 0.72)
    ampoule((x, y - 0.75, z + h / 2 + 0.5), 75, "#ffcf8a", 0.12)
    tube([(x, y - 0.05, z + h / 2 + 0.35), (x, y - 0.45, z + h / 2 + 0.5)], 0.03, OR)
    cylindre(0.07, l * 0.55, OR, (x, y - 0.5, z + h / 2 + 0.5), (0, 90, 0))
    return o


cadre(-1.85, 4.45, 1.5, 1.8, "parrain", "sceptique", 8)
cadre(1.05, 4.7, 1.7, 2.0, "ours", "choque", -4, 0.68)

# Deux vraies statues.
socle(-2.02, 1.35)
statue("gobelin", "neutre", (-2.02, 1.35, 0.95), (0, 0, 24), 0.95, jambes=(12, -12))
socle(2.75, 2.7)
statue("gorille", "neutre", (2.75, 2.7, 0.95), (0, 0, -24), 0.95, jambes=(-10, 14))

# Le voleur, sur son socle, une jambe en l'air.
socle(-0.42, -0.35, 0.95, 0.74)
figurine("chat", "gene", (-0.42, -0.35, 0.96), (0, 9, 12), 0.98, regard=(0.95, 0.1), tete=(0, -4, 6), grosse_tete=1.06)
# La gemme volée, qu'il a oublié de cacher : coincée entre le chat et lui.
GEMME = matiere("#2fe3cf", 0.04, lueur=0.7, vernis=1.0)


def gemme(ou, r, tourne):
    n = 8
    v = [(0, 0, -1.0)] + [(math.cos(i * 2 * math.pi / n), math.sin(i * 2 * math.pi / n), 0.1) for i in range(n)] + [(0.62 * math.cos((i + 0.5) * 2 * math.pi / n), 0.62 * math.sin((i + 0.5) * 2 * math.pi / n), 0.5) for i in range(n)]
    f = [(0, 1 + (i + 1) % n, 1 + i) for i in range(n)] + [(1 + i, 1 + (i + 1) % n, 9 + i) for i in range(n)] + [(1 + (i + 1) % n, 9 + (i + 1) % n, 9 + i) for i in range(n)] + [tuple(9 + i for i in range(n))]
    me = bpy.data.meshes.new("gemme")
    me.from_pydata(v, [], f)
    return studio._maille(me, GEMME, ou, tourne, r, False, 0.03, 2)


gemme((-0.42, -1.2, 1.6), 0.2, (14, 8, 20))
ampoule((-0.42, -1.5, 1.7), 4, "#4ff0de", 0.1)

# Le gardien, dans son dos, la lampe tendue.
G = (1.5, 0.5, 0)
tenus = []


def reperer(P, N):
    """La mallette et le tampon restent au vestiaire ; le bras qui tient la lampe est refait plus bas."""
    tenus[:] = [((P[:, 0] > 0.36) & (P[:, 2] < 0.7) & (P[:, 2] > 0.2)) | ((P[:, 0] < -0.37) & (P[:, 2] < 0.98) & (P[:, 2] > 0.2))]


figurine("controleur", "suspicieux", G, (0, -7, -34), 1.02, regard=(-0.7, 0.35), tete=(-4, 5, -8), jambes=(14, -10), grosse_tete=1.05, poses=(reperer,), garder=lambda P: ~tenus[0])
A, B = Vector((0.93, -0.42, 1.36)), Vector((0.0, -0.62, 2.22))
d = (B - A).normalized()
q = d.to_track_quat("Z", "Y").to_euler()
deg = tuple(math.degrees(a) for a in q)
cylindre(0.1, 0.5, matiere("#23252f", 0.3, vernis=0.6), A + d * 0.2, deg)
cylindre(0.1, 0.18, matiere("#23252f", 0.3, vernis=0.6), A + d * 0.52, deg, r2=0.17)
tore(0.17, 0.025, OR, A + d * 0.62, deg)
cylindre(0.155, 0.03, matiere("#fff2c4", lueur=22), A + d * 0.62, deg)

# Son bras : la manche, le poignet blanc, la main sur la lampe.
MAIN = A + d * 0.06 + Vector((0.02, -0.03, -0.1))
COUDE = Vector((0.98, 0.02, 0.86))
tube([(1.16, 0.62, 1.12), (1.03, 0.36, 0.98), COUDE, COUDE.lerp(MAIN, 0.62)], 0.125, matiere("#5d626b", 0.7), lisse=True)
tube([COUDE.lerp(MAIN, 0.58), COUDE.lerp(MAIN, 0.8)], 0.135, matiere("#f4f2ee", 0.5))
sphere(0.135, matiere("#e2a384", 0.5), MAIN)
for i in range(3):
    sphere(0.055, matiere("#e2a384", 0.5), MAIN + Vector((-0.09 + 0.02 * i, -0.09, 0.02 + 0.07 * i)))

# La lumière : la lampe, la lune par la verrière, l'or des tableaux.
projecteur(A + d * 0.66, (-0.5, -0.5, 2.5), 500, "#ffe2a0", 58, 0.3, 0.05)
# Le même rayon, un peu en avant : il éclaire la joue sans cacher le visage.
projecteur((1.5, -2.2, 1.5), (-0.4, -0.5, 2.45), 500, "#ffdc92", 26, 0.6, 0.1)
projecteur((-3.6, 3.6, 9.5), (-0.4, 0.2, 0), 9000, "#8fb0ff", 24, 0.25, 0.25)
zone((-4.2, -6, 5), (0, 0, 1.8), 520, "#b4c4ff", 3)
zone((3.6, -5, 3.4), (0.8, 0, 1.6), 330, "#ffd9b0", 2.4)
zone((0.6, 3.4, 5.6), (0, 0, 2.2), 650, "#9fb8ff", 2.6)
brume((14, 9, 9), (0, 1.0, 4.6), 0.005, "#dfe6ff", 0.2)

# Le cône de la lampe, un voile de lumière.
voile = bpy.data.materials.new('voile')
voile.use_nodes = True
n = voile.node_tree
n.nodes.clear()
so, em, tr, mi, tc, se, ra = (n.nodes.new('ShaderNode' + x) for x in ('OutputMaterial', 'Emission', 'BsdfTransparent', 'MixShader', 'TexCoord', 'SeparateXYZ', 'ValToRGB'))
em.inputs[0].default_value, em.inputs[1].default_value = (*lin('#ffe6a8'), 1), 1.5
n.links.new(tc.outputs['Generated'], se.inputs[0])
n.links.new(se.outputs['Z'], ra.inputs[0])
ra.color_ramp.elements[0].color, ra.color_ramp.elements[1].color = (0.6, 0.6, 0.6, 1), (0, 0, 0, 1)
# Les bords du cône s'effacent : de la lumière, pas du papier.
bo, ex, pr = n.nodes.new('ShaderNodeLayerWeight'), n.nodes.new('ShaderNodeMath'), n.nodes.new('ShaderNodeMath')
bo.inputs[0].default_value = 0.5
ex.operation, pr.operation = 'SUBTRACT', 'MULTIPLY'
ex.inputs[0].default_value = 1.0
n.links.new(bo.outputs['Facing'], ex.inputs[1])
n.links.new(ex.outputs[0], pr.inputs[0])
n.links.new(ra.outputs[0], pr.inputs[1])
n.links.new(pr.outputs[0], mi.inputs[0])
n.links.new(tr.outputs[0], mi.inputs[1])
n.links.new(em.outputs[0], mi.inputs[2])
n.links.new(mi.outputs[0], so.inputs[0])
long = 1.0
o = cylindre(0.14, long, voile, A + d * (0.64 + long / 2), deg, r2=0.5, bord=0)
o.visible_shadow = False

# Un cordon de velours au premier plan.
for x in (-2.15, 2.0):
    tour([(0, 0), (0.24, 0), (0.24, 0.05), (0.06, 0.12), (0.05, 0.95), (0.1, 0.98), (0.06, 1.04), (0, 1.05)], OR, (x, -2.35, 0))
    sphere(0.11, OR, (x, -2.35, 1.1))
tube([(-2.15 + 4.15 * i / 16, -2.35, 0.92 - 0.42 * math.sin(math.pi * i / 16)) for i in range(17)], 0.075, matiere("#c01f42", 0.6), lisse=True)

if not FINI:
    rendre("pas-un-geste", large=720 if "grand" in sys.argv else None)
else:
    # Rangé dans ce dossier, pas dans les affiches du site.
    studio.RACINE = studio.TMP + "/pas-un-geste"
    rendre("pas-un-geste")
    import shutil

    for f in ("", "-moyen", "-2x"):
        shutil.copy(f"{studio.RACINE}/public/jeux/affiches/pas-un-geste{f}.webp", os.path.join(DOSSIER, "../images", f"affiche{f}.webp"))
