"""Le contrat : la nuit, dans le bureau du parrain. Il tend la photo de la cible, la lampe verte éclaire le dossier scellé."""
import math
from studio import *
from studio import _maille

scene("#16302b", 0.35)
camera((0, -7.2, 2.35), (0, -0.6, 1.52), 56)

ACAJOU, LAITON, CUIR = matiere("#7a3418", 0.28, vernis=0.5), matiere("#e8b04a", 0.2, metal=0.9), matiere("#8e3a1c", 0.33, vernis=0.35)
VERT = matiere("#2c6650", 0.7)

# Les murs lambrissés, vert bouteille.
boite((14, 0.3, 8), VERT, (0, 2.6, 3), bord=0)
for i in range(-4, 5):
    boite((1.12, 0.1, 1.5), matiere("#174a39", 0.5), (i * 1.35 + 0.67, 2.43, 0.7), bord=0.05)
boite((14, 0.24, 0.12), ACAJOU, (0, 2.4, 1.62))

# La fenêtre et son store.
fx, fz, fl, fh = -1.55, 3.15, 1.7, 2.3
panneau(fl, fh, matiere("#2b78b8", lueur=1.1), (fx, 2.42, fz))
for x, z, l, h in ((fx, fz + fh / 2, fl + 0.24, 0.14), (fx, fz - fh / 2, fl + 0.24, 0.14), (fx - fl / 2, fz, 0.14, fh), (fx + fl / 2, fz, 0.14, fh)):
    boite((l, 0.22, h), ACAJOU, (x, 2.36, z), bord=0.03)
for i in range(15):
    boite((fl - 0.08, 0.13, 0.014), matiere("#b99f72", 0.5), (fx, 2.24, fz - fh / 2 + 0.16 + i * 0.147), (38, 0, 0), bord=0.004)


def capiton(large, haut, m, ou, tourne=(90, 0, 0), pas=0.42, creux=0.09):
    """Un dossier de cuir capitonné, au bord arrondi, avec ses boutons."""
    nx, nz = 150, 170
    X, Z = np.meshgrid(np.linspace(-1, 1, nx), np.linspace(-1, 1, nz))
    x, z = X * large / 2, Z * haut / 2
    a, b = (x / pas + z / (pas * 1.15)) * math.pi, (x / pas - z / (pas * 1.15)) * math.pi
    h = creux * np.sqrt(np.abs(np.sin(a) * np.sin(b)) + 0.002)
    bord = np.clip(1 - np.maximum(np.abs(X) ** 7 + np.abs(Z) ** 9, 0), 0, 1) ** 0.4
    y = h * bord + 0.16 * bord
    me = bpy.data.meshes.new("capiton")
    me.from_pydata(np.c_[x.ravel(), z.ravel(), y.ravel()].tolist(), [], [(j * nx + i, j * nx + i + 1, (j + 1) * nx + i + 1, (j + 1) * nx + i) for j in range(nz - 1) for i in range(nx - 1)])
    o = _maille(me, m, ou, tourne, 1)
    for i in range(-8, 9):
        for j in range(-8, 9):
            bx, bz = (i + j) * pas / 2, (i - j) * pas * 1.15 / 2
            if abs(bx) < large / 2 - 0.12 and abs(bz) < haut / 2 - 0.12:
                sphere(0.035, m, (ou[0] + bx, ou[1] - 0.17, ou[2] + bz), taille=(1, 0.5, 1))
    return o


# Le grand fauteuil.
L, Hf, zf, yf = 2.0, 2.5, 2.0, 0.75
arrondi = [(-L / 2, -Hf / 2)] + [(-L / 2 * math.cos(t * math.pi / 32), Hf / 2 - 0.55 + 0.55 * math.sin(t * math.pi / 32) ** 0.8) for t in range(33)] + [(L / 2, -Hf / 2)]
forme([(x * 1.09, z * 1.05) for x, z in arrondi], 0.3, CUIR, (-0.1, yf + 0.2, zf), bord=0.1)
capiton(L - 0.1, Hf - 0.45, CUIR, (-0.1, yf + 0.06, zf - 0.17))
for c in (-1, 1):
    cylindre(0.2, 1.3, CUIR, (c * 1.05 - 0.1, yf - 0.55, 1.12), (90, 0, 0), bord=0.08)

# Le parrain : la photo de la cible est dans sa main.
with sans_salle():
    figurine("parrain", "malicieux", (-0.12, 0, 0.27), (0, 0, 0), 1.15, regard=(0, -0.1), tete=(4, 0, 0))

# Le bureau et son sous-main.
B = 0.86
boite((9, 2.6, 0.16), ACAJOU, (0, -2.1, B - 0.08), bord=0.05)
boite((8.6, 2.4, 2), ACAJOU, (0, -2.1, B - 1.1), bord=0)
boite((2.3, 1.2, 0.03), matiere("#1d6b4f", 0.55), (0, -2.35, B + 0.01), bord=0.015)

# La photo de la cible, cerclée de rouge.
def photo(ou, tourne, l=0.82):
    M = Matrix
    base = M.Translation(ou) @ Euler([math.radians(a) for a in tourne]).to_matrix().to_4x4()
    pieces = [
        (boite((l, 0.025, l * 1.2), matiere("#fbf6e8", 0.4), bord=0.01), (0, 0, 0), (0, 0, 0)),
        (panneau(l * 0.86, l * 0.86, matiere("#f3c55a", 0.6)), (0, -0.015, l * 0.1), (90, 0, 0)),
        (panneau(l * 1.02, l * 1.02, image(os.path.join(RACINE, "public/bande/portraits/ours-512.webp"), 0.6, 0.25)), (0, -0.02, l * 0.1), (90, 0, 0)),
        (tube([(l * 0.44 * math.cos(t * 0.42 + 0.9) * (1 + 0.008 * t), -0.035, l * 0.1 + l * 0.44 * math.sin(t * 0.42 + 0.9) * (0.97 + 0.004 * t)) for t in range(17)], 0.019, matiere("#e0261c", 0.35), lisse=True), (0, 0, 0), (0, 0, 0)),
    ]
    for o, p, t in pieces:
        o.matrix_world = base @ M.Translation(p) @ Euler([math.radians(a) for a in t]).to_matrix().to_4x4()


with sans_salle():
    photo((0.58, -0.86, 1.43), (8, 11, 0))

# Le dossier et son sceau de cire.
boite((1.0, 0.72, 0.05), matiere("#d9b06a", 0.6), (-0.05, -2.05, B + 0.05), (0, 0, -12), bord=0.015)
boite((0.95, 0.66, 0.03), matiere("#f6ecd0", 0.6), (-0.05, -2.08, B + 0.09), (0, 0, -6), bord=0.01)
cylindre(0.13, 0.06, matiere("#c3211a", 0.25, vernis=0.6), (0.0, -2.2, B + 0.12), bord=0.025)

# La lampe de banquier.
lx, ly = -1.12, -1.6
cylindre(0.2, 0.07, LAITON, (lx, ly, B + 0.035), bord=0.03)
tube([(lx, ly, B), (lx, ly, B + 0.72)], 0.03, LAITON)
n = 28
coque = [(0.42 * u, 0.2 * math.cos(math.pi * v), 0.2 * math.sin(math.pi * v)) for u in (-1, 1) for v in [i / n for i in range(n + 1)]]
me = bpy.data.meshes.new("abat")
me.from_pydata(coque, [], [(i, i + 1, n + 2 + i, n + 1 + i) for i in range(n)])
o = _maille(me, matiere("#12a06a", 0.12, lueur=0.35, vernis=0.8), (lx, ly, B + 0.72), (0, 0, 0), 1)
s = o.modifiers.new("e", "SOLIDIFY"); s.thickness = 0.03
for c in (-1, 1):
    cylindre(0.2, 0.03, LAITON, (lx + c * 0.42, ly, B + 0.72), (0, 90, 0))
tube([(lx - 0.33, ly, B + 0.78), (lx + 0.33, ly, B + 0.78)], 0.05, matiere("#ffe2a0", lueur=14))
zone((lx, ly, B + 0.7), (lx + 0.2, ly - 0.3, B), 55, "#ffcf80", 0.5)

# La lumière : la lampe chaude, la lune par la fenêtre, les rais du store sur le mur.
zone((-2.2, -4.6, 3.6), (0, -0.4, 1.6), 420, "#ffd9a0", 1.4)
zone((3.4, -3.2, 3.0), (0, 0, 1.6), 90, "#7fb8ff", 1.8)
zone((1.5, 1.6, 4.6), (0, 0, 1.8), 85, "#a8dcff", 1.2)
ouc = Vector((-2.4, -2.5, 4.6)); vers = Vector((1.7, 2.45, 2.9))
projecteur(tuple(ouc), tuple(vers), 5000, "#ffdca6", 30, 0.15, 0.015)
q = (vers - ouc).to_track_quat("-Z", "Y")
for i in range(-9, 10):
    g = boite((2, 0.045, 0.004), "#000000", tuple(ouc + (vers - ouc).normalized() * 1.2 + q @ Vector((0, i * 0.075, 0))), bord=0)
    g.rotation_euler = q.to_euler()
    g.visible_camera = False
rendre("contrat")
