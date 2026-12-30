"""Outils communs du storyboard du film : l'atelier des affiches, plus une caméra de cinéma (2:1), un ciel, un rocher, la pluie, le colis."""
import os, random, sys, time
ICI_FILM = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, os.path.join(ICI_FILM, "../affiches-jeux/atelier"))
from studio import *
from studio import _objet, _maille, _poser, _tourner

SORTIE = "/tmp/film/plans"
os.makedirs(SORTIE, exist_ok=True)


def cam(ou, vise, focale=35, flou=None, roulis=0):
    c = bpy.data.cameras.new("cam")
    c.lens, c.sensor_fit, c.sensor_width = focale, "HORIZONTAL", 36
    o = bpy.data.objects.new("cam", c)
    o.location = ou
    o.rotation_euler = (Vector(vise) - Vector(ou)).to_track_quat("-Z", "Y").to_euler()
    if roulis:
        o.rotation_euler.rotate_axis("Z", math.radians(roulis))
    bpy.context.scene.collection.objects.link(o)
    bpy.context.scene.camera = o
    c.clip_end = 500
    if flou:
        d, f = flou
        c.dof.use_dof = True
        c.dof.focus_distance = d if isinstance(d, (int, float)) else (Vector(d) - Vector(ou)).length
        c.dof.aperture_fstop = f
    return o


def plan(nom, grains=None):
    s = bpy.context.scene
    r, c = s.render, s.cycles
    r.resolution_x, r.resolution_y = (1280, 640) if FINI else (720, 360)
    c.samples = grains or (36 if FINI else 16)
    c.use_adaptive_sampling, c.adaptive_threshold = True, 0.04 if FINI else 0.06
    c.use_denoising, c.denoiser, c.denoising_input_passes, c.denoising_prefilter = True, "OPENIMAGEDENOISE", "RGB_ALBEDO_NORMAL", "ACCURATE" if FINI else "FAST"
    c.max_bounces, c.diffuse_bounces, c.glossy_bounces, c.transmission_bounces, c.transparent_max_bounces, c.volume_bounces = 8, 2, 3, 4, 8, 0
    c.caustics_reflective = c.caustics_refractive = False
    c.sample_clamp_indirect = 6
    r.image_settings.file_format = "PNG"
    r.filepath = f"{SORTIE}/{nom}{'-fini' if FINI else ''}.png"
    t = time.time()
    bpy.ops.render.render(write_still=True)
    print(f"{nom} {time.time() - t:.0f}s", flush=True)
