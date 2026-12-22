import sys
from PIL import Image
D = sys.argv[1].rstrip('/') + '/public/jeux/bal-masque/'
for n, x, y, w in (('affiche', 175, 235, 610), ('salle', 150, 20, 690)):
    i = Image.open(f'/tmp/{n}.png').convert('RGB').crop((x, y, x + w, y + w * 4 // 3)).resize((480, 640), Image.LANCZOS)
    i.save(D + n + '.webp', quality=78, method=6)
