"""Voir une figurine de face et de côté sur une grille, pour lire où sont ses mains, ses coudes, sa hanche (les `membre(…)` de studio.py).
    /tmp/b3d/bin/python regarder.py <id> [expression]   → /tmp/affiches/voir-<id>.png   (traits tous les 0,25 ; gros traits tous les 1)"""
import sys

import studio as S

id, exp = sys.argv[1], (sys.argv[2:] or ["neutre"])[0]
S.scene("#e9eef0", 0.9)
for k, x in ((0, -1.6), (90, 1.6)):
    S.figurine(id, exp, (x, 0, 0), (0, 0, k))
    for i in range(-6, 7):
        S.boite((0.012 if i % 4 else 0.03, 0.01, 3.2), "#c0392b" if i == 0 else "#7d8c96", (x + i * 0.25, 1.6, 1.6), bord=0)
for i in range(0, 13):
    S.boite((6.3, 0.01, 0.012 if i % 4 else 0.03), "#7d8c96", (0, 1.6, i * 0.25), bord=0)
S.zone((-3, -6, 6), (0, 0, 1), 500, taille=4)
c = S.camera((0, -10, 1.5), (0, 0, 1.5), 50)
c.data.type, c.data.sensor_fit, c.data.ortho_scale = "ORTHO", "HORIZONTAL", 6.6
s = S.bpy.context.scene
s.render.resolution_x, s.render.resolution_y, s.cycles.samples, s.cycles.use_denoising, s.render.filepath = 1000, 520, 12, True, f"{S.TMP}/voir-{id}.png"
S.bpy.ops.render.render(write_still=True)
