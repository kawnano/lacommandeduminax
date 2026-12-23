"""Les statues de la maquette « progression » : une figurine sur son socle, en plâtre et en or, vue sous 24 angles.

    /tmp/b3d/bin/python statue.py nain            # essai : deux vues dans /tmp/objets/
    /tmp/b3d/bin/python statue.py fini [ids]      # les images de la maquette : images/statues/<id>-platre.webp et <id>-or.webp

Les deux finitions ont exactement le même cadre : la page montre l'or jusqu'à la hauteur gagnée, le plâtre au-dessus.
Chaque fichier est une planche de 6 x 4 vues ; la première est de face, puis on tourne de 15 degrés à chaque fois.
"""
import os, sys

sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), "../objets"))
import objets as O
from objets import *

L, H, COLS, VUES = 400, 560, 6, 24
IMAGES = os.path.abspath(os.path.join(os.path.dirname(os.path.abspath(__file__)), "../../maquette/images/statues"))
O.SORTIE = "/tmp/objets/statues"
os.makedirs(O.SORTIE, exist_ok=True)
os.makedirs(IMAGES, exist_ok=True)
EXPRESSION = {"gobelin": "neutre", "parrain": "neutre"}


def en_platre():
    """Tout devient du plâtre mat ; les parties foncées restent un peu grises pour que le visage se lise."""
    faits = {}
    for d in {o.data for o in bpy.context.scene.objects if hasattr(o.data, "materials")}:
        for i, m in enumerate(d.materials):
            if m.name not in faits:
                k = faits[m.name] = m.copy()
                n = k.node_tree
                b = n.nodes["Principled BSDF"]
                for e in ("Emission Strength", "Transmission Weight", "Coat Weight", "Subsurface Weight", "Metallic", "Roughness"):
                    for l in list(b.inputs[e].links):
                        n.links.remove(l)
                    b.inputs[e].default_value = 0
                b.inputs["Roughness"].default_value = 0.72
                base = b.inputs["Base Color"]
                gris, mel = n.nodes.new("ShaderNodeRGBToBW"), n.nodes.new("ShaderNodeValToRGB")
                if base.is_linked:
                    n.links.new(base.links[0].from_socket, gris.inputs[0])
                else:
                    gris.inputs[0].default_value = base.default_value
                n.links.new(gris.outputs[0], mel.inputs[0])
                mel.color_ramp.elements[0].color, mel.color_ramp.elements[1].color = (*lin("#cdc7bb"), 1), (*lin("#f1ece1"), 1)
                mel.color_ramp.elements[1].position = 0.16
                n.links.new(mel.outputs[0], base)
            d.materials[i] = faits[m.name]


def libere_metal():
    """La peau des figurines règle elle-même son métal : on la débranche avant `en_metal`."""
    for m in bpy.data.materials:
        if m.use_nodes and "Principled BSDF" in m.node_tree.nodes:
            b = m.node_tree.nodes["Principled BSDF"]
            for e in ("Metallic", "Roughness"):
                for l in list(b.inputs[e].links):
                    m.node_tree.links.remove(l)


def monter(id, metal):
    scene("#ffffff", 1)
    m = plastique("#ffffff")
    # Le socle : un fût carré, une plaque vide devant, deux moulures.
    boite((2.5, 2.5, 0.24), m, (0, 0, 0.12), bord=0.06)
    boite((2.16, 2.16, 0.16), m, (0, 0, 0.32), bord=0.07)
    boite((1.86, 1.86, 0.66), m, (0, 0, 0.7), bord=0.05)
    boite((2.2, 2.2, 0.16), m, (0, 0, 1.1), bord=0.06)
    cylindre(0.98, 0.14, m, (0, 0, 1.25), bord=0.05)
    f = figurine(id, EXPRESSION.get(id, "neutre"), (0, 0, 1.32), taille=1.12 if id != "nain" else 1.3)
    if metal:
        libere_metal()
        en_metal()
        teinte, creux, reflet = METAUX["or"]
        for k in bpy.data.materials:
            if k.use_nodes and "teinte" in k.node_tree.nodes:
                e = k.node_tree.nodes["teinte"].color_ramp.elements
                e[0].color, e[1].color = (*lin(creux), 1), (*lin(teinte), 1)
        lumiere(True, reflet)
    else:
        en_platre()
        lumiere(False)
    for o in bpy.context.scene.objects:
        if o.type == "LIGHT":
            o.location = Vector(o.location) * 1.7 + Vector((0, 0, 2.2))
            o.data.energy *= 3.2
            o.data.size *= 1.6
            o.rotation_euler = (Vector((0, 0, 2.3)) - o.location).to_track_quat("-Z", "Y").to_euler()
    a = math.radians(9)
    c = camera((0, -16 * math.cos(a), 2.05 + 16 * math.sin(a)), (0, 0, 2.12), 100)
    c.data.sensor_fit, c.data.sensor_height = "VERTICAL", 36
    c.data.lens = 36 * 16 / 5.1
    return f


def vues(id, metal, liste, grains):
    f = monter(id, metal)
    base = f.rotation_euler.z
    for v in liste:
        f.rotation_euler.z = base + math.radians(-15 * v)
        with mon_tour():
            calculer(f"{id}-{'or' if metal else 'platre'}-{v}", L, H, grains, 1.0)


if __name__ == "__main__":
    a = [x for x in sys.argv[1:] if x != "fini"]
    tous = a or ["nain", "gobelin", "chat", "parrain", "randonneur", "coureur", "gorille", "ours", "durag"]
    if "fini" in sys.argv:  # d'abord toutes les vues de face, pour que la maquette puisse s'en servir
        for id in tous:
            for metal in (False, True):
                n = f"{id}-{'or' if metal else 'platre'}"
                if not os.path.exists(f"{IMAGES}/{n}-face.webp"):
                    vues(id, metal, (0,), 48)
                    os.replace(f"{O.SORTIE}/{n}-0.webp", f"{IMAGES}/{n}-face.webp")
    for id in tous:
        for metal in (False, True):
            n = f"{id}-{'or' if metal else 'platre'}"
            if "fini" not in sys.argv:
                vues(id, metal, (0, 3), 24)
                continue
            if os.path.exists(f"{IMAGES}/{n}.webp"):
                continue
            vues(id, metal, range(VUES), 28)
            p = Image.new("RGBA", (L * COLS, H * (VUES // COLS)))
            for v in range(VUES):
                p.paste(Image.open(f"{O.SORTIE}/{n}-{v}.webp"), ((v % COLS) * L, (v // COLS) * H))
            p.save(f"{IMAGES}/{n}.webp", quality=80, alpha_quality=90, method=6)
            print(n, os.path.getsize(f"{IMAGES}/{n}.webp") // 1024, "Ko", flush=True)
