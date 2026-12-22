import sys
from PIL import Image
D = sys.argv[1].rstrip('/') + '/public/jeux/affiches/'
for n, nom, x, y, w in (('affiche', 'bal', 217, 243, 525), ('salle', 'bal-salle', 150, 20, 690)):
    i = Image.open(f'/tmp/{n}.png').convert('RGB')
    k = i.width / 960  # les captures sont en double (deviceScaleFactor 2)
    i = i.crop([round(v * k) for v in (x, y, x + w, y + w * 4 / 3)])
    for large, fin in ((480, ''), (640, '-moyen'), (720 if n == 'salle' else 960, '-2x')):
        i.resize((large, large * 4 // 3), Image.LANCZOS).save(D + nom + fin + '.webp', quality=80, method=6)
