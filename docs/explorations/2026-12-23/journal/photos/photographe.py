"""Le studio du journal : chaque figurine détourée dans neuf attitudes de presse, et sa tête dans huit réactions.
Le site compose ensuite n'importe quelle photo (décor + figurines) sans calculer une seule image de plus.

    /tmp/b3d/bin/python photographe.py essai gobelin,ours        # brouillon rapide dans /tmp/journal
    /tmp/b3d/bin/python photographe.py corps|tetes [ids]         # les images : ../images/corps et ../images/tetes
Même atelier que les affiches des jeux : docs/design/affiches-jeux/atelier/ (LISEZMOI.md).
"""
import os, sys, time
ICI = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, os.path.abspath(os.path.join(ICI, "../../../../design/affiches-jeux/atelier")))
from studio import *
from PIL import Image

ICI = os.path.dirname(os.path.abspath(__file__))  # studio.py a le sien

IDS = ["nain", "gobelin", "chat", "parrain", "randonneur", "coureur", "gorille", "ours", "durag", "fee"]
# nom : (expression, tourne, regard, tête, jambes, hauteur du saut)
ATTITUDES = {
    "victoire": ("victoire", (-6, -8, 16), (0, 0), (-8, -6, 0), (30, -26), 0.42),
    "fier": ("fier", (-4, 0, 20), (0, 0), (-9, 4, 6), (0, 0), 0),
    "moqueur": ("fourire", (10, 6, -20), (0, 0), (4, 8, 0), (8, -8), 0),
    "choc": ("choque", (-10, 0, 12), (0, 0), (-7, 9, 0), (-14, 10), 0),
    "larmes": ("larmes", (9, 0, 14), (0, 0), (17, 6, 0), (0, 0), 0),
    "rage": ("rage", (9, 0, -16), (0, 0), (5, 0, 0), (20, -18), 0),
    "duel-g": ("colere", (7, 0, 40), (0, 0), (4, 0, 6), (12, -12), 0),
    "duel-d": ("defi", (7, 0, -40), (0, 0), (4, 0, -6), (-12, 12), 0),
    "ko": ("ko", (0, 0, 0), (0, 0), (0, 0, 0), (12, -8), 0),
}
REACTIONS = {"rire": "fourire", "respect": "emerveille", "choc": "choque", "larmes": "larmes", "rage": "rage", "malin": "malicieux", "blase": "blase", "ko": "ko"}


def eclairer():
    """Le flash du photographe, de face et un peu haut, puis un contre-jour froid qui détache les épaules."""
    zone((-1.6, -7, 4.2), (0, 0, 1.4), 620, "#fff6ea", 1.1)
    zone((4.5, -3, 2.2), (0, 0, 1.4), 170, "#ffd0dc", 2.5)
    zone((-3.4, 3.2, 4.2), (0, 0, 1.6), 520, "#cfdcff", 1.6)
    zone((3.4, 3.2, 4.0), (0, 0, 1.6), 380, "#ffe2c4", 1.6)


def tirer(sortie, l, h, grains):
    s = bpy.context.scene
    r, c = s.render, s.cycles
    r.resolution_x, r.resolution_y, r.film_transparent = l, h, True
    c.samples, c.use_adaptive_sampling, c.adaptive_threshold = grains, True, 0.03
    c.use_denoising, c.denoiser, c.denoising_input_passes = True, "OPENIMAGEDENOISE", "RGB_ALBEDO_NORMAL"
    c.max_bounces, c.diffuse_bounces, c.glossy_bounces, c.transparent_max_bounces = 5, 2, 2, 8
    c.sample_clamp_indirect = 6
    r.image_settings.file_format, r.image_settings.color_mode = "PNG", "RGBA"
    r.filepath = sortie
    bpy.ops.render.render(write_still=True)


def corps(id, nom, sortie, l=880, grains=48):
    expr, tourne, regard, tete, jambes, saut = ATTITUDES[nom]
    scene("#c9c6d8", 0.42)
    # Le même cadre pour toutes : les tailles relatives restent vraies (le Nain est petit) et les pieds sont sur la même ligne.
    camera((0, -9.6, 1.75), (0, 0, 1.52), 72)
    eclairer()
    f = figurine(id, expr, (0, 0, 0), tourne, 1.0, regard=regard, tete=tete, jambes=jambes)
    P = np.array([v.co[:] for v in f.data.vertices])
    if nom == "ko":  # couché sur le dos, la tête à gauche, le visage tourné vers nous
        axe, face = Vector((-1, 0.12, 0.1)).normalized(), Vector((0, -0.8, 0.6))
        face = (face - axe * face.dot(axe)).normalized()
        R = Matrix((face.cross(axe) * -1, -face, axe)).transposed()
        f.rotation_euler = R.to_euler()
        Q = P @ np.array(R).T
        f.location = (-(Q[:, 0].min() + Q[:, 0].max()) / 2, 0, -Q[:, 2].min())
    else:
        f.location.z = saut - (P @ np.array(f.rotation_euler.to_matrix()).T)[:, 2].min()
    tirer(sortie, l, l * 4 // 3, grains)


def tete_seule(id, nom, sortie, l=240, grains=40):
    expr = REACTIONS[nom]
    f = f"{TMP}/tete_{id}-{expr}-0-0.bin"
    if not os.path.exists(f):
        subprocess.run(["node", os.path.join(ICI, "tete.mjs"), f"tetes/{id}", expr, "0", "0", f], check=True)
    scene("#c9c6d8", 0.5)
    o = figurine(f"tete_{id}", expr, (0, 0, 0), (0, {"rire": 9, "malin": 7, "blase": -6, "ko": -12, "choc": -4}.get(nom, 0), 14))
    P = np.array([v.co[:] for v in o.data.vertices]) @ np.array(o.rotation_euler.to_matrix()).T
    bas, haut = P.min(0), P.max(0)
    milieu, taille = (bas + haut) / 2, max(haut[0] - bas[0], haut[2] - bas[2]) * 1.06
    c = camera((milieu[0], -9.6, milieu[2]), (milieu[0], 0, milieu[2]), 50)
    c.data.sensor_width = c.data.sensor_height = 36
    c.data.lens = 36 * 9.6 / taille
    eclairer()
    tirer(sortie, l, l, grains)


if __name__ == "__main__":
    mode = sys.argv[1]
    ids = sys.argv[2].split(",") if len(sys.argv) > 2 else IDS
    noms = sys.argv[3].split(",") if len(sys.argv) > 3 else None
    os.makedirs("/tmp/journal", exist_ok=True)
    for id in ids:
        for nom in noms or (REACTIONS if mode == "tetes" else ATTITUDES):
            t = time.time()
            if mode == "essai":
                corps(id, nom, f"/tmp/journal/{id}-{nom}.png", 240, 12)
            else:
                brut = f"/tmp/journal/{mode}-{id}-{nom}.png"
                (corps if mode == "corps" else tete_seule)(id, nom, brut)
                ou = os.path.join(ICI, "../images", mode)
                os.makedirs(ou, exist_ok=True)
                Image.open(brut).save(f"{ou}/{id}-{nom}.webp", quality=82, method=6)
            print(id, nom, f"{time.time() - t:.1f} s", flush=True)
